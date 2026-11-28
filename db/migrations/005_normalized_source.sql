-- Replace the state snapshot as the application data source with normalized tables.
-- Safe to rerun: data is copied with conflict handling and legacy storage is dropped
-- only after the row-count checks below succeed.
begin;

create table if not exists remi.user_preferences (
  user_id       uuid primary key references remi.users(id) on delete cascade,
  profile_set   boolean not null default false,
  profile_name  text,
  profile_tone  text,
  profile_wake  text check (profile_wake is null or profile_wake ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  profile_bed   text check (profile_bed is null or profile_bed ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  sleep_day     date,
  is_awake      boolean,
  wake_at       text,
  greeted       text not null default '',
  badges        jsonb not null default '{"seeded":0,"got":{}}'::jsonb,
  updated_at    timestamptz not null default now()
);

create table if not exists remi.pantry_memory (
  user_id     uuid not null references remi.users(id) on delete cascade,
  item_key    text not null,
  name        text not null,
  item_count  integer not null default 0 check (item_count >= 0),
  primary key (user_id, item_key)
);

create table if not exists remi.dish_memory (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references remi.users(id) on delete cascade,
  dish_key   text not null,
  servings   integer not null default 0 check (servings between 0 and 20),
  unique (user_id, dish_key)
);

create table if not exists remi.dish_memory_items (
  dish_id   bigint not null references remi.dish_memory(id) on delete cascade,
  position  integer not null check (position > 0),
  item      text not null,
  qty       text not null default '',
  primary key (dish_id, position)
);

create table if not exists remi.habit_days (
  habit_id  bigint not null references remi.habits(id) on delete cascade,
  weekday   smallint not null check (weekday between 0 and 6),
  primary key (habit_id, weekday)
);

create table if not exists remi.habit_times (
  habit_id  bigint not null references remi.habits(id) on delete cascade,
  position  smallint not null check (position > 0),
  at        text not null check (at ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  primary key (habit_id, position),
  unique (habit_id, at)
);

alter table remi.tasks add column if not exists extra jsonb not null default '{}'::jsonb;
alter table remi.habits add column if not exists extra jsonb not null default '{}'::jsonb;
alter table remi.pantry_items add column if not exists extra jsonb not null default '{}'::jsonb;
alter table remi.recipes add column if not exists extra jsonb not null default '{}'::jsonb;
alter table remi.meal_plans add column if not exists extra jsonb not null default '{}'::jsonb;
alter table remi.state_versions add column if not exists sync_meta jsonb not null default '{}'::jsonb;

do $$
begin
  if not exists (select 1 from pg_constraint where conrelid = 'remi.state_versions'::regclass and conname = 'state_versions_version_check') then
    alter table remi.state_versions add constraint state_versions_version_check check (version > 0);
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'remi.tasks'::regclass and conname = 'tasks_extra_object_check') then
    alter table remi.tasks add constraint tasks_extra_object_check check (jsonb_typeof(extra) = 'object');
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'remi.habits'::regclass and conname = 'habits_extra_object_check') then
    alter table remi.habits add constraint habits_extra_object_check check (jsonb_typeof(extra) = 'object');
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'remi.pantry_items'::regclass and conname = 'pantry_items_extra_object_check') then
    alter table remi.pantry_items add constraint pantry_items_extra_object_check check (jsonb_typeof(extra) = 'object');
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'remi.recipes'::regclass and conname = 'recipes_extra_object_check') then
    alter table remi.recipes add constraint recipes_extra_object_check check (jsonb_typeof(extra) = 'object');
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'remi.meal_plans'::regclass and conname = 'meal_plans_extra_object_check') then
    alter table remi.meal_plans add constraint meal_plans_extra_object_check check (jsonb_typeof(extra) = 'object');
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'remi.state_versions'::regclass and conname = 'state_versions_meta_object_check') then
    alter table remi.state_versions add constraint state_versions_meta_object_check check (jsonb_typeof(sync_meta) = 'object');
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'remi.user_preferences'::regclass and conname = 'user_preferences_badges_object_check') then
    alter table remi.user_preferences add constraint user_preferences_badges_object_check check (jsonb_typeof(badges) = 'object');
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'remi.task_items'::regclass and conname = 'task_items_position_check') then
    alter table remi.task_items add constraint task_items_position_check check (position > 0);
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'remi.meal_plans'::regclass and conname = 'meal_plans_position_check') then
    alter table remi.meal_plans add constraint meal_plans_position_check check (position > 0);
  end if;
end $$;

alter table remi.user_preferences enable row level security;
alter table remi.pantry_memory enable row level security;
alter table remi.dish_memory enable row level security;
alter table remi.dish_memory_items enable row level security;
alter table remi.habit_days enable row level security;
alter table remi.habit_times enable row level security;
revoke all on remi.user_preferences, remi.pantry_memory, remi.dish_memory,
              remi.dish_memory_items, remi.habit_days, remi.habit_times
  from anon, authenticated;

create temporary table migration_005_legacy_users (
  user_id uuid primary key
) on commit drop;

do $$
begin
  if to_regclass('remi.states') is not null
     and exists (
       select 1 from information_schema.columns
       where table_schema = 'remi' and table_name = 'states' and column_name = 'data'
     ) then
    insert into migration_005_legacy_users (user_id)
    select user_id from remi.states;
  end if;
end $$;

-- A legacy installation may still have the old trigger. Remove it before the
-- one-time conversion so the migration, not a trigger, owns the data movement.
do $$
begin
  if to_regclass('remi.states') is not null then
    execute 'drop trigger if exists states_sync on remi.states';
    if to_regprocedure('remi.sync_state(uuid,jsonb)') is not null
       and exists (
         select 1 from information_schema.columns
         where table_schema = 'remi' and table_name = 'states' and column_name = 'data'
       ) then
      perform remi.sync_state(user_id, data)
      from remi.states
      order by user_id;
    end if;
  end if;
end $$;

create temporary table migration_005_counts (
  table_name text primary key,
  row_count bigint not null
) on commit drop;

insert into migration_005_counts
select 'tasks', count(*) from remi.tasks union all
select 'task_items', count(*) from remi.task_items union all
select 'habits', count(*) from remi.habits union all
select 'habit_logs', count(*) from remi.habit_logs union all
select 'day_notes', count(*) from remi.day_notes union all
select 'pantry_items', count(*) from remi.pantry_items union all
select 'recipes', count(*) from remi.recipes union all
select 'recipe_items', count(*) from remi.recipe_items union all
select 'meal_plans', count(*) from remi.meal_plans;

-- Carry the version and conflict-merge metadata, not a second copy of app data.
do $$
begin
  if to_regclass('remi.states') is not null
     and exists (
       select 1 from information_schema.columns
       where table_schema = 'remi' and table_name = 'states' and column_name = 'data'
     ) then
    insert into remi.state_versions (user_id, version, sync_meta, updated_at)
    select user_id, greatest(version, 1),
           case when jsonb_typeof(data->'meta') = 'object' then data->'meta' else '{}'::jsonb end,
           updated_at
    from remi.states
    on conflict (user_id) do update set
      version = greatest(remi.state_versions.version, excluded.version),
      sync_meta = excluded.sync_meta,
      updated_at = greatest(remi.state_versions.updated_at, excluded.updated_at);

    insert into remi.user_preferences
      (user_id, profile_set, profile_name, profile_tone, profile_wake, profile_bed,
       sleep_day, is_awake, wake_at, greeted, badges)
    select user_id,
      jsonb_typeof(data->'profile') = 'object',
      nullif(data->'profile'->>'name', ''),
      nullif(data->'profile'->>'tone', ''),
      case when data->'profile'->>'wake' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then data->'profile'->>'wake' end,
      case when data->'profile'->>'bed' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then data->'profile'->>'bed' end,
      remi.try_date(data->'sleep'->>'day'),
      case when data->'sleep'->>'awake' in ('true', 'false') then (data->'sleep'->>'awake')::boolean end,
      case when remi.try_ts(data->'sleep'->>'wakeAt') is not null
           then to_char(remi.try_ts(data->'sleep'->>'wakeAt'), 'YYYY-MM-DD"T"HH24:MI') end,
      coalesce(data->>'greeted', ''),
      case when jsonb_typeof(data->'badges') = 'object' then data->'badges' else '{"seeded":0,"got":{}}'::jsonb end
    from remi.states
    on conflict (user_id) do update set
      profile_set = excluded.profile_set,
      profile_name = excluded.profile_name,
      profile_tone = excluded.profile_tone,
      profile_wake = excluded.profile_wake,
      profile_bed = excluded.profile_bed,
      sleep_day = excluded.sleep_day,
      is_awake = excluded.is_awake,
      wake_at = excluded.wake_at,
      greeted = excluded.greeted,
      badges = excluded.badges;

    insert into remi.pantry_memory (user_id, item_key, name, item_count)
    select s.user_id, e.key, coalesce(nullif(e.value->>'name', ''), e.key),
           greatest(coalesce(remi.try_int(e.value->>'n'), 0), 0)
    from remi.states s
    cross join lateral jsonb_each(
      case when jsonb_typeof(s.data->'pantry') = 'object' then s.data->'pantry' else '{}'::jsonb end
    ) e
    where jsonb_typeof(e.value) = 'object'
    on conflict (user_id, item_key) do update set
      name = excluded.name, item_count = excluded.item_count;

    insert into remi.dish_memory (user_id, dish_key, servings)
    select s.user_id, e.key,
           least(greatest(coalesce(remi.try_int(e.value->>'s'), 0), 0), 20)
    from remi.states s
    cross join lateral jsonb_each(
      case when jsonb_typeof(s.data->'dishes') = 'object' then s.data->'dishes' else '{}'::jsonb end
    ) e
    where jsonb_typeof(e.value) in ('object', 'array')
    on conflict (user_id, dish_key) do update set servings = excluded.servings;

    insert into remi.dish_memory_items (dish_id, position, item, qty)
    select dm.id, x.position, left(x.value->>'item', 120), left(coalesce(x.value->>'qty', ''), 40)
    from remi.states s
    cross join lateral jsonb_each(
      case when jsonb_typeof(s.data->'dishes') = 'object' then s.data->'dishes' else '{}'::jsonb end
    ) e
    join remi.dish_memory dm on dm.user_id = s.user_id and dm.dish_key = e.key
    cross join lateral jsonb_array_elements(
      case
        when jsonb_typeof(e.value) = 'array' then e.value
        when jsonb_typeof(e.value->'items') = 'array' then e.value->'items'
        else '[]'::jsonb
      end
    ) with ordinality as x(value, position)
    where jsonb_typeof(x.value) = 'object' and coalesce(trim(x.value->>'item'), '') <> ''
    on conflict (dish_id, position) do update set
      item = excluded.item, qty = excluded.qty;

    -- Preserve forward-compatible fields which have no dedicated relational column.
    update remi.tasks t set extra = coalesce((
      select e - array['id','title','emoji','when','durMin','leadMin','repeat','done','shop','note','checklist']
      from remi.states s
      cross join lateral jsonb_array_elements(
        case when jsonb_typeof(s.data->'tasks') = 'array' then s.data->'tasks' else '[]'::jsonb end
      ) e
      where s.user_id = t.user_id and e->>'id' = t.client_id
      limit 1
    ), '{}'::jsonb);

    update remi.habits h set extra = coalesce((
      select e - array['id','title','emoji','days','times','portionMl','once','log']
      from remi.states s
      cross join lateral jsonb_array_elements(
        case when jsonb_typeof(s.data->'habits') = 'array' then s.data->'habits' else '[]'::jsonb end
      ) e
      where s.user_id = h.user_id and e->>'id' = h.client_id
      limit 1
    ), '{}'::jsonb);

    update remi.pantry_items p set extra = coalesce((
      select e - array['id','name','qty','exp']
      from remi.states s
      cross join lateral jsonb_array_elements(
        case when jsonb_typeof(s.data->'kitchen'->'stock') = 'array' then s.data->'kitchen'->'stock' else '[]'::jsonb end
      ) e
      where s.user_id = p.user_id and e->>'id' = p.client_id
      limit 1
    ), '{}'::jsonb);

    update remi.recipes r set extra = coalesce((
      select e - array['id','name','servings','note','items']
      from remi.states s
      cross join lateral jsonb_array_elements(
        case when jsonb_typeof(s.data->'kitchen'->'recipes') = 'array' then s.data->'kitchen'->'recipes' else '[]'::jsonb end
      ) e
      where s.user_id = r.user_id and e->>'id' = r.client_id
      limit 1
    ), '{}'::jsonb);

    update remi.meal_plans m set extra = coalesce((
      select e.value - array['d','n','s']
      from remi.states s
      cross join lateral jsonb_each(
        case when jsonb_typeof(s.data->'kitchen'->'meals') = 'object' then s.data->'kitchen'->'meals' else '{}'::jsonb end
      ) g
      cross join lateral jsonb_array_elements(
        case when jsonb_typeof(g.value) = 'array' then g.value else '[]'::jsonb end
      ) with ordinality as e(value, position)
      where s.user_id = m.user_id
        and split_part(g.key, '|', 1) = m.day::text
        and split_part(g.key, '|', 2) = m.slot
        and e.position = m.position
      limit 1
    ), '{}'::jsonb);
  end if;
end $$;

-- Convert day/time arrays to atomic rows before dropping the legacy columns.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'remi' and table_name = 'habits' and column_name = 'days'
  ) then
    insert into remi.habit_days (habit_id, weekday)
    select h.id, d.weekday
    from remi.habits h cross join lateral unnest(h.days) as d(weekday)
    on conflict do nothing;
    alter table remi.habits drop column days;
  end if;
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'remi' and table_name = 'habits' and column_name = 'times'
  ) then
    insert into remi.habit_times (habit_id, position, at)
    select h.id, t.position::smallint, left(t.at, 5)
    from remi.habits h
    cross join lateral unnest(h.times) with ordinality as t(at, position)
    where t.at ~ '^([01][0-9]|2[0-3]):[0-5][0-9]'
    on conflict do nothing;
    alter table remi.habits drop column times;
  end if;
end $$;

-- Fail the migration if any relational rows changed during the conversion.
do $$
declare r record; actual bigint; legacy_count bigint; migrated_count bigint;
begin
  for r in select table_name, row_count from migration_005_counts loop
    execute format('select count(*) from remi.%I', r.table_name) into actual;
    if actual <> r.row_count then
      raise exception '005 row-count check failed for %: before %, after %',
        r.table_name, r.row_count, actual;
    end if;
  end loop;

  select count(*) into legacy_count from migration_005_legacy_users;
  select count(*) into migrated_count
  from migration_005_legacy_users l join remi.state_versions v on v.user_id = l.user_id;
  if legacy_count <> migrated_count then
    raise exception '005 row-count check failed for state versions: legacy %, migrated %',
      legacy_count, migrated_count;
  end if;
end $$;

do $$
begin
  if to_regclass('remi.states') is not null then
    drop table remi.states;
  end if;
end $$;

drop function if exists remi.states_sync_trigger();
drop function if exists remi.sync_state(uuid, jsonb);
drop function if exists remi.try_date(text);
drop function if exists remi.try_ts(text);
drop function if exists remi.try_int(text);
drop function if exists remi.try_int_between(text, integer, integer);

commit;
