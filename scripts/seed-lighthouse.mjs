import postgres from 'postgres';
import auth from '../lib/auth.js';

const REQUIRED = [
  'DATABASE_URL',
  'DATABASE_URL_DIRECT',
  'LIGHTHOUSE_USERNAME',
  'LIGHTHOUSE_PASSWORD',
];
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

class SeedConfigError extends Error {}

function readConfig() {
  if (process.env.NODE_ENV !== 'development') {
    throw new SeedConfigError('Refusing to seed unless NODE_ENV=development.');
  }

  const missing = REQUIRED.filter((name) => !process.env[name]);
  if (missing.length) {
    throw new SeedConfigError(`Missing required environment variable names: ${missing.join(', ')}`);
  }

  const urls = {};
  for (const name of ['DATABASE_URL', 'DATABASE_URL_DIRECT']) {
    let url;
    try {
      url = new URL(process.env[name]);
    } catch {
      throw new SeedConfigError(`${name} must be a valid PostgreSQL URL.`);
    }
    if (!['postgres:', 'postgresql:'].includes(url.protocol) ||
        !LOOPBACK_HOSTS.has(url.hostname) ||
        decodeURIComponent(url.pathname.slice(1)) !== 'remi_test') {
      throw new SeedConfigError(`${name} must target local database remi_test.`);
    }
    urls[name] = url;
  }

  const email = process.env.LIGHTHOUSE_USERNAME.trim();
  const password = process.env.LIGHTHOUSE_PASSWORD;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
    throw new SeedConfigError('LIGHTHOUSE_USERNAME must be an email and LIGHTHOUSE_PASSWORD must be at least 8 characters.');
  }

  return { url: urls.DATABASE_URL_DIRECT.href, email, password };
}

function dateKey(date) {
  return date.toISOString().slice(0, 10);
}

function vietnamToday() {
  return dateKey(new Date(Date.now() + 7 * 60 * 60 * 1000));
}

async function seed(sql, config) {
  const [user] = await sql`
    insert into remi.users (email, name, pw_hash)
    values (${config.email}, 'Lighthouse', ${auth.hashPassword(config.password)})
    on conflict (lower(email)) do update
      set name = excluded.name, pw_hash = excluded.pw_hash
    returning id`;
  const userId = user.id;
  const today = new Date(`${vietnamToday()}T00:00:00Z`);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - (6 - index));
    return dateKey(date);
  });

  await sql.begin(async (tx) => {
    await tx`
      insert into remi.state_versions (user_id, version, sync_meta)
      values (${userId}::uuid, 1, '{}')
      on conflict (user_id) do nothing`;
    await tx`
      delete from remi.tasks
      where user_id = ${userId}::uuid and client_id like 'lighthouse-%'`;
    await tx`
      delete from remi.habits
      where user_id = ${userId}::uuid and client_id like 'lighthouse-%'`;
    await tx`
      delete from remi.day_notes
      where user_id = ${userId}::uuid and note like 'Dữ liệu đo Lighthouse:%'`;

    const taskSeeds = [
      { offset: -5, hour: '09:00', title: 'Hoàn thành bản nháp', done: true },
      { offset: -3, hour: '14:30', title: 'Đi chợ cuối tuần', done: true },
      { offset: -1, hour: '18:00', title: 'Chuẩn bị lịch tuần', done: false },
      { offset: 0, hour: '10:00', title: 'Gọi điện xác nhận', done: false },
      { offset: 2, hour: '16:00', title: 'Đọc tài liệu', done: false },
    ];
    for (const [index, task] of taskSeeds.entries()) {
      const taskDate = new Date(today);
      taskDate.setUTCDate(taskDate.getUTCDate() + task.offset);
      await tx`
        insert into remi.tasks
          (user_id, client_id, title, emoji, due_at, repeat, done, note)
        values (
          ${userId}::uuid, ${`lighthouse-task-${index + 1}`}, ${task.title},
          '📝', ${`${dateKey(taskDate)}T${task.hour}:00`}, 'none', ${task.done}, ''
        )`;
    }

    const [water] = await tx`
      insert into remi.habits
        (user_id, client_id, title, emoji, portion_ml, once)
      values (${userId}::uuid, 'lighthouse-water', 'Uống nước', '💧', 250, false)
      returning id`;
    const [walk] = await tx`
      insert into remi.habits
        (user_id, client_id, title, emoji, once)
      values (${userId}::uuid, 'lighthouse-walk', 'Đi bộ', '🚶', false)
      returning id`;

    for (const habit of [water, walk]) {
      await tx`
        insert into remi.habit_days (habit_id, weekday)
        select ${habit.id}, weekday from generate_series(0, 6) as weekday`;
    }
    for (const [habit, times] of [
      [water, ['08:00', '10:00', '12:00', '14:00']],
      [walk, ['17:00']],
    ]) {
      for (const [index, at] of times.entries()) {
        await tx`
          insert into remi.habit_times (habit_id, position, at)
          values (${habit.id}, ${index + 1}, ${at})`;
      }
    }

    for (const [index, day] of days.entries()) {
      await tx`
        insert into remi.habit_logs (habit_id, day, count)
        values (${water.id}, ${day}::date, ${2 + (index % 3)})`;
      if (index !== 2) {
        await tx`
          insert into remi.habit_logs (habit_id, day, count)
          values (${walk.id}, ${day}::date, ${index % 2 + 1})`;
      }
    }

    for (const [index, offset] of [-2, 0].entries()) {
      const noteDate = new Date(today);
      noteDate.setUTCDate(noteDate.getUTCDate() + offset);
      await tx`
        insert into remi.day_notes (user_id, day, note)
        values (
          ${userId}::uuid,
          ${dateKey(noteDate)}::date,
          ${`Dữ liệu đo Lighthouse: ghi chú ${index + 1}`}
        )`;
    }
  });

  return { taskCount: 5, habitCount: 2, dayCount: days.length };
}

async function main() {
  const config = readConfig();
  const sql = postgres(config.url, { max: 1, prepare: false, connect_timeout: 5 });
  try {
    const counts = await seed(sql, config);
    process.stdout.write(
      `Lighthouse seed ready: ${counts.taskCount} tasks, ${counts.habitCount} habits, ${counts.dayCount} log days.\n`,
    );
  } finally {
    await sql.end();
  }
}

main().catch((error) => {
  const reason = error instanceof SeedConfigError
    ? error.message
    : `database operation failed (${error.code || error.name})`;
  process.stderr.write(`Lighthouse seed failed: ${reason}\n`);
  process.exitCode = 1;
});
