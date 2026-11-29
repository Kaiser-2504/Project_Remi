'use strict';
/**
 * Lớp truy cập dữ liệu của Remi trên Supabase Postgres.
 *
 * - Mọi truy vấn dùng tagged template của postgres.js: THAM SỐ HOÁ, không ghép chuỗi
 *   (an toàn trước SQL injection).
 * - Dùng TÊN BẢNG ĐẦY ĐỦ "remi.<bảng>" vì pooler ở chế độ transaction không giữ search_path.
 * - Tham số có ép kiểu rõ (::bigint, ::uuid[]...) vì với prepare:false kiểu tham số do máy chủ suy ra.
 * - Các hàm khớp "hợp đồng repo" mà lib/api.js và lib/dispatch.js dùng (và test dùng bản giả cùng hình dạng).
 */
const { getSql } = require('./db');

/* ---------------- tiện ích ---------------- */
async function ping() {
  const sql = getSql();
  const r = await sql`select 1 as ok`;
  return r[0].ok === 1;
}

/* ---------------- người dùng ---------------- */
/** Ném lỗi có code 'email_taken' nếu email đã có (không phân biệt hoa thường). */
async function createUser({ email, name, passHash }) {
  const sql = getSql();
  try {
    const rows = await sql`
      insert into remi.users (email, name, pw_hash) values (${email}, ${name}, ${passHash})
      returning id, email, name`;
    return rows[0];
  } catch (e) {
    if (e && e.code === '23505') throw Object.assign(new Error('email_taken'), { code: 'email_taken' });
    throw e;
  }
}

async function getUserByEmail(email) {
  const sql = getSql();
  const rows = await sql`
    select id, email, name, pw_hash as pass from remi.users where lower(email) = lower(${email}) limit 1`;
  return rows[0] || null;
}

async function getUserPass(userId) {
  const sql = getSql();
  const rows = await sql`select pw_hash from remi.users where id = ${userId}::uuid`;
  return rows[0] ? rows[0].pw_hash : null;
}

async function deleteUser(userId) {
  const sql = getSql();
  await sql`delete from remi.users where id = ${userId}::uuid`; // cascade: phiên, trạng thái, thiết bị, lời nhắc, lượt AI
}

/* ---------------- phiên ---------------- */
async function createSession(userId, tokenHash, expiresAtMs, ua) {
  const sql = getSql();
  await sql`
    insert into remi.sessions (token_hash, user_id, expires_at, ua)
    values (${tokenHash}, ${userId}::uuid, to_timestamp(${expiresAtMs}::bigint / 1000.0), ${ua || null})`;
}

/** Trả người dùng của phiên, hoặc null nếu phiên không có/đã hết hạn. */
async function getSessionUser(tokenHash) {
  const sql = getSql();
  const rows = await sql`
    select u.id, u.email, u.name
    from remi.sessions s join remi.users u on u.id = s.user_id
    where s.token_hash = ${tokenHash} and s.expires_at > now() limit 1`;
  return rows[0] || null;
}

async function deleteSession(tokenHash) {
  const sql = getSql();
  await sql`delete from remi.sessions where token_hash = ${tokenHash}`;
}

/* ---------------- dữ liệu người dùng + khoá lạc quan ---------------- */
async function getState(userId) {
  const sql = getSql();
  return readNormalizedState(sql, userId);
}

/**
 * Ghi trực tiếp các bảng miền nếu baseVersion khớp (0 = chưa có), cùng lịch nhắc,
 * trong MỘT giao dịch. `data` chỉ là hợp đồng đồng bộ của client; không được lưu
 * thành một bản sao JSON trong CSDL.
 * Trả { ok:true, version } hoặc { ok:false, version, state } khi xung đột (API trả 409 kèm bản mới nhất).
 */
async function saveState(userId, baseVersion, data, schedule) {
  const sql = getSql();
  return sql.begin(async (tx) => {
    let rows;
    if (baseVersion === 0) {
      rows = await tx`
        insert into remi.state_versions (user_id, version, sync_meta)
        values (${userId}::uuid, 1, ${tx.json(data.meta || {})})
        on conflict (user_id) do nothing returning version`;
    } else {
      rows = await tx`
        update remi.state_versions
        set sync_meta = ${tx.json(data.meta || {})}, version = version + 1, updated_at = now()
        where user_id = ${userId}::uuid and version = ${baseVersion}::int returning version`;
    }
    if (!rows[0]) {
      const current = await readNormalizedState(tx, userId);
      return { ok: false, version: current ? current.version : 0, state: current ? current.data : null };
    }
    await replaceNormalizedState(tx, userId, data);
    if (schedule) await applySchedule(tx, userId, schedule);
    return { ok: true, version: rows[0].version };
  });
}

const objectValue = (value) => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const listValue = (value) => Array.isArray(value) ? value : [];
const asText = (value, limit, fallback = '') => String(value == null ? fallback : value).slice(0, limit);
const localMinute = (value) => {
  const text = String(value || '');
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(text);
  if (!match) return null;
  const [year, month, day] = match[1].split('-').map(Number);
  const [hour, minute] = match[2].split(':').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day || hour > 23) return null;
  return `${match[1]}T${match[2]}`;
};
const validDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value || '')) &&
  !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) &&
  new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
const validTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value || ''));
const integerIn = (value, min, max, fallback = null) => {
  if (value === null || value === undefined || value === '') return fallback;
  const n = Number(value);
  return Number.isInteger(n) && n >= min && n <= max ? n : fallback;
};
const without = (source, keys) => Object.fromEntries(Object.entries(objectValue(source)).filter(([key]) => !keys.includes(key)));
const uniqueBy = (list, keyOf) => {
  const seen = new Set();
  return list.filter((item) => {
    const key = keyOf(item);
    if (key == null || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

async function readNormalizedState(db, userId) {
  const versions = await db`
    select version, sync_meta, (extract(epoch from updated_at) * 1000)::float8 as updated_at
    from remi.state_versions where user_id = ${userId}::uuid limit 1`;
  if (!versions[0]) return null;

  const [tasks, taskItems, habits, habitDays, habitTimes, habitLogs, notes, stock,
    recipes, recipeItems, meals, pantryMemory, dishMemory, dishMemoryItems, preferences] = await Promise.all([
    db`select id, client_id, title, emoji,
       to_char(due_at, 'YYYY-MM-DD"T"HH24:MI') as due_at,
       duration_min, lead_min, repeat, done, is_shopping, note, extra
       from remi.tasks where user_id = ${userId}::uuid order by id`,
    db`select i.task_id, i.position, i.item, i.qty, i.done from remi.task_items i
       join remi.tasks t on t.id = i.task_id where t.user_id = ${userId}::uuid order by i.task_id, i.position`,
    db`select id, client_id, title, emoji, portion_ml, once, extra from remi.habits
       where user_id = ${userId}::uuid order by id`,
    db`select d.habit_id, d.weekday from remi.habit_days d
       join remi.habits h on h.id = d.habit_id where h.user_id = ${userId}::uuid order by d.habit_id, d.weekday`,
    db`select t.habit_id, t.at from remi.habit_times t
       join remi.habits h on h.id = t.habit_id where h.user_id = ${userId}::uuid order by t.habit_id, t.position`,
    db`select l.habit_id, to_char(l.day, 'YYYY-MM-DD') as day, l.count from remi.habit_logs l
       join remi.habits h on h.id = l.habit_id where h.user_id = ${userId}::uuid order by l.habit_id, l.day`,
    db`select to_char(day, 'YYYY-MM-DD') as day, note from remi.day_notes
       where user_id = ${userId}::uuid order by day`,
    db`select client_id, name, qty, to_char(expires_on, 'YYYY-MM-DD') as expires_on, extra
       from remi.pantry_items where user_id = ${userId}::uuid order by id`,
    db`select id, client_id, name, servings, note, extra from remi.recipes
       where user_id = ${userId}::uuid order by id`,
    db`select i.recipe_id, i.position, i.item, i.qty from remi.recipe_items i
       join remi.recipes r on r.id = i.recipe_id where r.user_id = ${userId}::uuid order by i.recipe_id, i.position`,
    db`select to_char(day, 'YYYY-MM-DD') as day, slot, position, dish_id, dish_name, servings, extra
       from remi.meal_plans where user_id = ${userId}::uuid order by day, slot, position`,
    db`select item_key, name, item_count from remi.pantry_memory where user_id = ${userId}::uuid order by item_key`,
    db`select id, dish_key, servings from remi.dish_memory where user_id = ${userId}::uuid order by id`,
    db`select i.dish_id, i.position, i.item, i.qty from remi.dish_memory_items i
       join remi.dish_memory d on d.id = i.dish_id where d.user_id = ${userId}::uuid order by i.dish_id, i.position`,
    db`select profile_set, profile_name, profile_tone, profile_wake, profile_bed,
       to_char(sleep_day, 'YYYY-MM-DD') as sleep_day, is_awake, wake_at, greeted, badges
       from remi.user_preferences where user_id = ${userId}::uuid`,
  ]);

  const itemsByTask = new Map();
  for (const item of taskItems) {
    const key = String(item.task_id);
    if (!itemsByTask.has(key)) itemsByTask.set(key, []);
    itemsByTask.get(key).push({ item: item.item, qty: item.qty, done: item.done });
  }
  const taskData = tasks.map((task) => ({
    ...objectValue(task.extra),
    id: task.client_id,
    title: task.title,
    emoji: task.emoji,
    when: task.due_at ? `${task.due_at}`.slice(0, 16).replace(' ', 'T') : undefined,
    durMin: task.duration_min,
    leadMin: task.lead_min,
    repeat: task.repeat,
    done: task.done,
    shop: task.is_shopping,
    note: task.note,
    checklist: itemsByTask.get(String(task.id)) || [],
  }));
  const daysByHabit = new Map();
  for (const row of habitDays) {
    if (!daysByHabit.has(String(row.habit_id))) daysByHabit.set(String(row.habit_id), []);
    daysByHabit.get(String(row.habit_id)).push(row.weekday);
  }
  const timesByHabit = new Map();
  for (const row of habitTimes) {
    if (!timesByHabit.has(String(row.habit_id))) timesByHabit.set(String(row.habit_id), []);
    timesByHabit.get(String(row.habit_id)).push(row.at);
  }
  const logsByHabit = new Map();
  for (const row of habitLogs) {
    const key = String(row.habit_id);
    if (!logsByHabit.has(key)) logsByHabit.set(key, {});
    logsByHabit.get(key)[row.day] = row.count;
  }
  const habitData = habits.map((habit) => ({
    ...objectValue(habit.extra),
    id: habit.client_id,
    title: habit.title,
    emoji: habit.emoji,
    days: daysByHabit.get(String(habit.id)) || [],
    times: timesByHabit.get(String(habit.id)) || [],
    portionMl: habit.portion_ml,
    once: habit.once,
    log: logsByHabit.get(String(habit.id)) || {},
  }));
  const stockData = stock.map((item) => ({
    ...objectValue(item.extra),
    id: item.client_id,
    name: item.name,
    qty: item.qty,
    exp: item.expires_on || '',
  }));
  const recipeItemsByRecipe = new Map();
  for (const item of recipeItems) {
    const key = String(item.recipe_id);
    if (!recipeItemsByRecipe.has(key)) recipeItemsByRecipe.set(key, []);
    recipeItemsByRecipe.get(key).push({ item: item.item, qty: item.qty });
  }
  const recipeData = recipes.map((recipe) => ({
    ...objectValue(recipe.extra),
    id: recipe.client_id,
    name: recipe.name,
    servings: recipe.servings,
    note: recipe.note,
    items: recipeItemsByRecipe.get(String(recipe.id)) || [],
  }));
  const mealData = {};
  for (const meal of meals) {
    const key = `${meal.day}|${meal.slot}`;
    if (!mealData[key]) mealData[key] = [];
    mealData[key].push({
      ...objectValue(meal.extra),
      d: meal.dish_id,
      n: meal.dish_name,
      s: meal.servings,
    });
  }
  const pantryData = {};
  for (const item of pantryMemory) pantryData[item.item_key] = { name: item.name, n: item.item_count };
  const dishItemsByDish = new Map();
  for (const item of dishMemoryItems) {
    const key = String(item.dish_id);
    if (!dishItemsByDish.has(key)) dishItemsByDish.set(key, []);
    dishItemsByDish.get(key).push({ item: item.item, qty: item.qty });
  }
  const dishData = {};
  for (const dish of dishMemory) {
    dishData[dish.dish_key] = { s: dish.servings, items: dishItemsByDish.get(String(dish.id)) || [] };
  }
  const pref = preferences[0];
  const syncMeta = objectValue(versions[0].sync_meta);
  const dayNotes = Object.fromEntries(notes.map((row) => [row.day, row.note]));
  Object.keys(objectValue(syncMeta.dnU)).forEach((day) => {
    if (!(day in dayNotes)) dayNotes[day] = '';
  });
  const dishesWithTombstones = { ...dishData };
  Object.keys(objectValue(syncMeta.dishU)).forEach((key) => {
    if (!(key in dishesWithTombstones)) dishesWithTombstones[key] = null;
  });
  const data = {
    v: 1,
    tasks: taskData,
    habits: habitData,
    dayNotes,
    pantry: pantryData,
    dishes: dishesWithTombstones,
    profile: pref && pref.profile_set ? {
      ...(pref.profile_name == null ? {} : { name: pref.profile_name }),
      ...(pref.profile_tone == null ? {} : { tone: pref.profile_tone }),
      ...(pref.profile_wake == null ? {} : { wake: pref.profile_wake }),
      ...(pref.profile_bed == null ? {} : { bed: pref.profile_bed }),
    } : null,
    sleep: pref && (pref.sleep_day || pref.is_awake !== null || pref.wake_at) ? {
      ...(pref.sleep_day ? { day: pref.sleep_day } : {}),
      ...(pref.is_awake === null ? {} : { awake: pref.is_awake }),
      ...(pref.wake_at ? { wakeAt: pref.wake_at } : {}),
    } : null,
    greeted: pref ? pref.greeted : '',
    kitchen: { stock: stockData, recipes: recipeData, meals: mealData },
    badges: pref ? objectValue(pref.badges) : { seeded: 0, got: {} },
    meta: syncMeta,
  };
  return {
    version: versions[0].version,
    data,
    updatedAt: Math.round(versions[0].updated_at),
  };
}

async function replaceNormalizedState(tx, userId, input) {
  const data = objectValue(input);
  await tx`delete from remi.tasks where user_id = ${userId}::uuid`;
  await tx`delete from remi.habits where user_id = ${userId}::uuid`;
  await tx`delete from remi.day_notes where user_id = ${userId}::uuid`;
  await tx`delete from remi.pantry_items where user_id = ${userId}::uuid`;
  await tx`delete from remi.recipes where user_id = ${userId}::uuid`;
  await tx`delete from remi.meal_plans where user_id = ${userId}::uuid`;
  await tx`delete from remi.pantry_memory where user_id = ${userId}::uuid`;
  await tx`delete from remi.dish_memory where user_id = ${userId}::uuid`;

  const taskSources = uniqueBy(listValue(data.tasks).filter((task) =>
    task && typeof task.id === 'string' && task.id && typeof task.title === 'string' && task.title.trim()),
  (task) => task.id);
  const taskRows = taskSources.map((task) => ({
    user_id: userId,
    client_id: task.id,
    title: asText(task.title, 200),
    emoji: asText(task.emoji, 16),
    due_at: localMinute(task.when),
    duration_min: integerIn(task.durMin, 0, 1440),
    lead_min: integerIn(task.leadMin, 0, 10080),
    repeat: ['daily', 'weekly'].includes(task.repeat) ? task.repeat : 'none',
    done: task.done === true,
    is_shopping: task.shop === true,
    note: asText(task.note, 2000),
    extra: without(task, ['id', 'title', 'emoji', 'when', 'durMin', 'leadMin', 'repeat', 'done', 'shop', 'note', 'checklist']),
  }));
  const taskIds = new Map();
  if (taskRows.length) {
    const inserted = await tx`
      insert into remi.tasks ${tx(taskRows, 'user_id', 'client_id', 'title', 'emoji', 'due_at', 'duration_min',
        'lead_min', 'repeat', 'done', 'is_shopping', 'note', 'extra')}
      on conflict (user_id, client_id) do nothing
      returning id, client_id`;
    for (const row of inserted) taskIds.set(row.client_id, row.id);
  }
  const taskItemRows = [];
  for (const task of taskRows) {
    const taskId = taskIds.get(task.client_id);
    if (!taskId) continue;
    let position = 0;
    const source = taskSources.find((candidate) => candidate.id === task.client_id);
    for (const item of listValue(source && source.checklist)) {
      if (!item || typeof item.item !== 'string' || !item.item.trim()) continue;
      position += 1;
      taskItemRows.push({
        task_id: taskId, position, item: asText(item.item, 120), qty: asText(item.qty, 40), done: item.done === true,
      });
    }
  }
  if (taskItemRows.length) {
    await tx`insert into remi.task_items ${tx(taskItemRows, 'task_id', 'position', 'item', 'qty', 'done')}`;
  }

  const habitRows = uniqueBy(listValue(data.habits).filter((habit) =>
    habit && typeof habit.id === 'string' && habit.id && typeof habit.title === 'string' && habit.title.trim()),
  (habit) => habit.id).map((habit) => ({
    user_id: userId,
    client_id: habit.id,
    title: asText(habit.title, 200),
    emoji: asText(habit.emoji, 16),
    portion_ml: integerIn(habit.portionMl, 1, 2147483647),
    once: habit.once === true,
    extra: without(habit, ['id', 'title', 'emoji', 'days', 'times', 'portionMl', 'once', 'log']),
  }));
  const habitIds = new Map();
  if (habitRows.length) {
    const inserted = await tx`
      insert into remi.habits ${tx(habitRows, 'user_id', 'client_id', 'title', 'emoji', 'portion_ml', 'once', 'extra')}
      on conflict (user_id, client_id) do nothing returning id, client_id`;
    for (const row of inserted) habitIds.set(row.client_id, row.id);
  }
  const habitDayRows = [], habitTimeRows = [], habitLogRows = [];
  for (const habit of uniqueBy(listValue(data.habits), (item) => item && item.id)) {
    const habitId = habitIds.get(habit.id);
    if (!habitId) continue;
    const days = uniqueBy(listValue(habit.days).map((day) => integerIn(day, 0, 6)).filter((day) => day !== null), (day) => day);
    const times = uniqueBy(listValue(habit.times).map((time) => asText(time, 5)).filter(validTime), (time) => time);
    (days.length ? days : [0, 1, 2, 3, 4, 5, 6]).forEach((weekday) => habitDayRows.push({ habit_id: habitId, weekday }));
    (times.length ? times : ['07:00']).forEach((at, index) => habitTimeRows.push({ habit_id: habitId, position: index + 1, at }));
    for (const [day, count] of Object.entries(objectValue(habit.log))) {
      const n = integerIn(count, 1, 2147483647);
      if (validDay(day) && n !== null) habitLogRows.push({ habit_id: habitId, day, count: n });
    }
  }
  if (habitDayRows.length) await tx`insert into remi.habit_days ${tx(habitDayRows, 'habit_id', 'weekday')} on conflict do nothing`;
  if (habitTimeRows.length) await tx`insert into remi.habit_times ${tx(habitTimeRows, 'habit_id', 'position', 'at')} on conflict do nothing`;
  if (habitLogRows.length) await tx`insert into remi.habit_logs ${tx(habitLogRows, 'habit_id', 'day', 'count')} on conflict do nothing`;

  const noteRows = Object.entries(objectValue(data.dayNotes))
    .filter(([day, note]) => validDay(day) && typeof note === 'string' && note.trim())
    .map(([day, note]) => ({ user_id: userId, day, note: asText(note, 2000) }));
  if (noteRows.length) await tx`insert into remi.day_notes ${tx(noteRows, 'user_id', 'day', 'note')}`;

  const kitchen = objectValue(data.kitchen);
  const stockRows = uniqueBy(listValue(kitchen.stock).filter((item) =>
    item && typeof item.id === 'string' && item.id && typeof item.name === 'string' && item.name.trim()),
  (item) => item.id).map((item) => ({
    user_id: userId, client_id: item.id, name: asText(item.name, 120), qty: asText(item.qty, 40),
    expires_on: validDay(item.exp) ? item.exp : null,
    extra: without(item, ['id', 'name', 'qty', 'exp']),
  }));
  if (stockRows.length) {
    await tx`insert into remi.pantry_items ${tx(stockRows, 'user_id', 'client_id', 'name', 'qty', 'expires_on', 'extra')}`;
  }

  const recipeRows = uniqueBy(listValue(kitchen.recipes).filter((recipe) =>
    recipe && typeof recipe.id === 'string' && recipe.id && typeof recipe.name === 'string' && recipe.name.trim()),
  (recipe) => recipe.id).map((recipe) => ({
    user_id: userId, client_id: recipe.id, name: asText(recipe.name, 120),
    servings: integerIn(recipe.servings, 1, 20, 4), note: asText(recipe.note, 2000),
    extra: without(recipe, ['id', 'name', 'servings', 'note', 'items']),
  }));
  const recipeIds = new Map();
  if (recipeRows.length) {
    const inserted = await tx`
      insert into remi.recipes ${tx(recipeRows, 'user_id', 'client_id', 'name', 'servings', 'note', 'extra')}
      on conflict (user_id, client_id) do nothing returning id, client_id`;
    for (const row of inserted) recipeIds.set(row.client_id, row.id);
  }
  const recipeItemRows = [];
  for (const recipe of recipeRows) {
    const recipeId = recipeIds.get(recipe.client_id);
    if (!recipeId) continue;
    let position = 0;
    const source = listValue(kitchen.recipes).find((candidate) => candidate && candidate.id === recipe.client_id);
    for (const item of listValue(source && source.items)) {
      if (!item || typeof item.item !== 'string' || !item.item.trim()) continue;
      position += 1;
      recipeItemRows.push({ recipe_id: recipeId, position, item: asText(item.item, 120), qty: asText(item.qty, 40) });
    }
  }
  if (recipeItemRows.length) {
    await tx`insert into remi.recipe_items ${tx(recipeItemRows, 'recipe_id', 'position', 'item', 'qty')}`;
  }

  const mealRows = [];
  for (const [key, entries] of Object.entries(objectValue(kitchen.meals))) {
    const match = /^(\d{4}-\d{2}-\d{2})\|(sang|trua|toi)$/.exec(key);
    if (!match || !validDay(match[1])) continue;
    listValue(entries).forEach((entry, index) => {
      if (!entry || typeof entry.d !== 'string' || !entry.d) return;
      mealRows.push({
        user_id: userId, day: match[1], slot: match[2], position: index + 1,
        dish_id: asText(entry.d, 200), dish_name: asText(entry.n, 120),
        servings: integerIn(entry.s, 1, 20, 4), extra: without(entry, ['d', 'n', 's']),
      });
    });
  }
  if (mealRows.length) {
    await tx`insert into remi.meal_plans ${tx(mealRows, 'user_id', 'day', 'slot', 'position', 'dish_id', 'dish_name', 'servings', 'extra')}`;
  }

  const pantryRows = Object.entries(objectValue(data.pantry))
    .filter(([key, item]) => key && item && typeof item === 'object')
    .map(([item_key, item]) => ({
      user_id: userId, item_key: asText(item_key, 200), name: asText(item.name || item_key, 120),
      item_count: integerIn(item.n, 0, 2147483647, 0),
    }));
  if (pantryRows.length) {
    await tx`insert into remi.pantry_memory ${tx(pantryRows, 'user_id', 'item_key', 'name', 'item_count')}`;
  }

  const dishRows = Object.entries(objectValue(data.dishes))
    .filter(([key, dish]) => key && dish && typeof dish === 'object')
    .map(([dish_key, dish]) => ({
      user_id: userId, dish_key: asText(dish_key, 200),
      servings: integerIn(Array.isArray(dish) ? 0 : dish.s, 0, 20, 0),
    }));
  const dishIds = new Map();
  if (dishRows.length) {
    const inserted = await tx`
      insert into remi.dish_memory ${tx(dishRows, 'user_id', 'dish_key', 'servings')}
      returning id, dish_key`;
    for (const row of inserted) dishIds.set(row.dish_key, row.id);
  }
  const dishItemRows = [];
  for (const [dishKey, dish] of Object.entries(objectValue(data.dishes))) {
    const dishId = dishIds.get(dishKey);
    if (!dishId) continue;
    const items = Array.isArray(dish) ? dish : listValue(dish.items);
    let position = 0;
    for (const item of items) {
      if (!item || typeof item.item !== 'string' || !item.item.trim()) continue;
      position += 1;
      dishItemRows.push({ dish_id: dishId, position, item: asText(item.item, 120), qty: asText(item.qty, 40) });
    }
  }
  if (dishItemRows.length) {
    await tx`insert into remi.dish_memory_items ${tx(dishItemRows, 'dish_id', 'position', 'item', 'qty')}`;
  }

  const profile = data.profile && typeof data.profile === 'object' ? data.profile : null;
  const sleep = data.sleep && typeof data.sleep === 'object' ? data.sleep : null;
  await tx`
    insert into remi.user_preferences
      (user_id, profile_set, profile_name, profile_tone, profile_wake, profile_bed,
       sleep_day, is_awake, wake_at, greeted, badges, updated_at)
    values (
      ${userId}::uuid, ${!!profile}, ${profile ? asText(profile.name, 60) || null : null},
      ${profile ? asText(profile.tone, 40) || null : null},
      ${profile && validTime(profile.wake) ? profile.wake : null},
      ${profile && validTime(profile.bed) ? profile.bed : null},
      ${sleep && validDay(sleep.day) ? sleep.day : null},
      ${sleep && typeof sleep.awake === 'boolean' ? sleep.awake : null},
      ${sleep ? (localMinute(sleep.wakeAt) || null) : null},
      ${asText(data.greeted, 40)}, ${tx.json(objectValue(data.badges))}, now()
    )
    on conflict (user_id) do update set
      profile_set = excluded.profile_set, profile_name = excluded.profile_name,
      profile_tone = excluded.profile_tone, profile_wake = excluded.profile_wake,
      profile_bed = excluded.profile_bed, sleep_day = excluded.sleep_day,
      is_awake = excluded.is_awake, wake_at = excluded.wake_at,
      greeted = excluded.greeted, badges = excluded.badges, updated_at = now()`;
}

/**
 * Thay trọn bộ lời nhắc sắp tới của một người: upsert danh sách mới, rồi xoá những dòng CHƯA GỬI
 * không còn trong danh sách. Dòng đã gửi được giữ. Đổi giờ (at) thì sent_at về null để nhắc lại;
 * giữ nguyên giờ thì giữ sent_at (không nhắc lại lời nhắc đã gửi).
 */
async function applySchedule(tx, userId, schedule) {
  const byKey = new Map();
  for (const r of schedule) byKey.set(r.key, r); // trùng key: bản sau thắng (Postgres không cho upsert một dòng hai lần)
  const list = [...byKey.values()];
  if (list.length) {
    const rows = list.map((r) => ({
      user_id: userId, key: r.key, at: new Date(r.at), title: r.title, body: r.body || '', cond: r.cond || '',
    }));
    await tx`
      insert into remi.reminders ${tx(rows, 'user_id', 'key', 'at', 'title', 'body', 'cond')}
      on conflict (user_id, key) do update set
        at = excluded.at, title = excluded.title, body = excluded.body, cond = excluded.cond,
        sent_at = case when remi.reminders.at is distinct from excluded.at then null else remi.reminders.sent_at end`;
  }
  const keys = list.map((r) => r.key);
  await tx`
    delete from remi.reminders
    where user_id = ${userId}::uuid and sent_at is null and key not like 'z:%' and key <> all(${tx.array(keys)}::text[])`;
}

/**
 * Nhắc lại: sao chép lời nhắc gốc thành bản "z:<key>" sau `minutes` phút.
 * Trả {at: mili giây} hoặc null nếu không còn lời nhắc gốc.
 */
async function snoozeReminder(userId, key, minutes) {
  const sql = getSql();
  const rows = await sql`
    insert into remi.reminders (user_id, key, at, title, body, cond)
    select user_id, ${'z:' + key}, now() + make_interval(mins => ${minutes}::int), title, body, ''
    from remi.reminders where user_id = ${userId}::uuid and key = ${key}
    on conflict (user_id, key) do update set at = excluded.at, sent_at = null
    returning (extract(epoch from at) * 1000)::float8 as at`;
  return rows.length ? { at: rows[0].at } : null;
}

/* ---------------- thông báo đẩy ---------------- */
async function upsertPushSub({ userId, endpoint, p256dh, auth, ua }) {
  const sql = getSql();
  await sql`
    insert into remi.push_subs (user_id, endpoint, p256dh, auth, ua)
    values (${userId}::uuid, ${endpoint}, ${p256dh}, ${auth}, ${ua || null})
    on conflict (endpoint) do update set
      user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, ua = excluded.ua`;
}

async function deletePushSub(endpoint) {
  const sql = getSql();
  await sql`delete from remi.push_subs where endpoint = ${endpoint}`;
}

async function deletePushSubForUser(userId, endpoint) {
  const sql = getSql();
  await sql`delete from remi.push_subs where user_id = ${userId}::uuid and endpoint = ${endpoint}`;
}

async function listSubsForUsers(userIds) {
  if (!userIds.length) return [];
  const sql = getSql();
  return sql`
    select user_id, endpoint, p256dh, auth from remi.push_subs
    where user_id = any(${sql.array(userIds)}::uuid[])`;
}

/* ---------------- lời nhắc đến hạn ---------------- */
/**
 * Nhận NGUYÊN TỬ các lời nhắc đến hạn (trong cửa sổ 30 phút) và đánh dấu đã gửi.
 * FOR UPDATE SKIP LOCKED: hai lần gọi chồng nhau không bao giờ nhận trùng một dòng.
 */
async function claimDueReminders(limit) {
  const sql = getSql();
  return sql`
    with due as (
      select id from remi.reminders
      where sent_at is null and at <= now() and at > now() - interval '30 minutes'
      order by at limit ${limit}::int for update skip locked
    )
    update remi.reminders r set sent_at = now() from due where r.id = due.id
    returning r.id, r.user_id, r.key, r.title, r.body, r.cond, r.at`;
}

/** Những người đang ngủ (state.sleep.awake === false), cho lời nhắc có điều kiện 'asleep'. */
async function usersAsleep(userIds) {
  if (!userIds.length) return [];
  const sql = getSql();
  const rows = await sql`
    select user_id from remi.user_preferences
    where user_id = any(${sql.array(userIds)}::uuid[]) and is_awake = false`;
  return rows.map((r) => r.user_id);
}

/** Lời nhắc "kẹt": quá hạn hơn 5 phút mà chưa gửi, vẫn trong cửa sổ 30 phút (để giám sát). */
async function countStuckReminders() {
  const sql = getSql();
  const rows = await sql`
    select count(*)::int as n from remi.reminders
    where sent_at is null and at < now() - interval '5 minutes' and at > now() - interval '30 minutes'`;
  return rows[0].n;
}

/* ---------------- giới hạn ---------------- */
/** Tăng bộ đếm lượt AI nguyên tử, không vượt `limit`. */
async function bumpAiUsage(userId, day, limit) {
  const sql = getSql();
  const rows = await sql`
    with up as (
      insert into remi.ai_usage (user_id, day, count) values (${userId}::uuid, ${day}::date, 1)
      on conflict (user_id, day) do update set count = remi.ai_usage.count + 1
      where remi.ai_usage.count < ${limit}::int
      returning count
    )
    select count from up`;
  return { ok: rows.length > 0, count: rows[0] ? rows[0].count : null };
}

/** Giới hạn tần suất theo cửa sổ: cho phép tối đa `max` lần trong `windowSec` giây cho mỗi key. */
async function hitRateLimit(key, windowSec, max) {
  const sql = getSql();
  const rows = await sql`
    with up as (
      insert into remi.rate_limits (key, window_start, count) values (${key}, now(), 1)
      on conflict (key) do update set
        window_start = case when remi.rate_limits.window_start < now() - (${windowSec}::int * interval '1 second')
                            then now() else remi.rate_limits.window_start end,
        count = case when remi.rate_limits.window_start < now() - (${windowSec}::int * interval '1 second')
                     then 1 else remi.rate_limits.count + 1 end
      returning count
    )
    select count from up`;
  const count = rows[0].count;
  return { ok: count <= max, count };
}

async function clearRateLimit(key) {
  const sql = getSql();
  await sql`delete from remi.rate_limits where key = ${key}`;
}

/** Lưu lời nhắn từ trang Liên hệ. */
async function addContactMessage({ userId, name, email, topic, message }) {
  const sql = getSql();
  const rows = await sql`
    insert into remi.contact_messages (user_id, name, email, topic, message)
    values (${userId || null}::uuid, ${name}, ${email}, ${topic}, ${message})
    returning id`;
  return { id: Number(rows[0].id) };
}

/** Dọn dữ liệu cũ (hàm SQL remi.housekeeping, cũng được pg_cron gọi hằng đêm). */
async function housekeeping() {
  const sql = getSql();
  const rows = await sql`select remi.housekeeping() as r`;
  return rows[0].r;
}

module.exports = {
  addContactMessage,
  ping, createUser, getUserByEmail, getUserPass, deleteUser,
  createSession, getSessionUser, deleteSession,
  getState, saveState,
  upsertPushSub, deletePushSub, deletePushSubForUser, listSubsForUsers,
  claimDueReminders, snoozeReminder, usersAsleep, countStuckReminders,
  bumpAiUsage, hitRateLimit, clearRateLimit, housekeeping,
};
