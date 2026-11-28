-- Kiểm tra schema chuẩn hoá và thao tác CRUD trực tiếp trên các bảng miền.
\set ON_ERROR_STOP on
begin;

truncate remi.users cascade;
insert into remi.users (id, email, pw_hash, name)
values ('11111111-1111-1111-1111-111111111111', 'a@x.vn', 'h1', 'A');

do $$
begin
  if to_regclass('remi.states') is not null then
    raise exception 'FAIL: bảng snapshot cũ remi.states vẫn tồn tại';
  end if;
  if exists (
    select 1 from pg_trigger
    where not tgisinternal and tgname in ('states_sync', 'states_sync_trigger')
  ) then
    raise exception 'FAIL: trigger đồng bộ snapshot vẫn tồn tại';
  end if;
  if to_regprocedure('remi.sync_state(uuid,jsonb)') is not null then
    raise exception 'FAIL: bộ đồng bộ snapshot vẫn tồn tại sau migration';
  end if;
end $$;

insert into remi.state_versions (user_id, version, sync_meta)
values ('11111111-1111-1111-1111-111111111111', 1, '{}');
insert into remi.tasks (user_id, client_id, title, due_at, duration_min, lead_min)
values ('11111111-1111-1111-1111-111111111111', 't1', 'Việc kiểm tra', '2026-11-26 09:00', 30, 10);
insert into remi.task_items (task_id, position, item, qty, done)
select id, 1, 'Rau', '1 bó', true from remi.tasks where client_id = 't1';
insert into remi.habits (user_id, client_id, title, portion_ml)
values ('11111111-1111-1111-1111-111111111111', 'h1', 'Uống nước', 250);
insert into remi.habit_days (habit_id, weekday)
select id, 1 from remi.habits where client_id = 'h1';
insert into remi.habit_times (habit_id, position, at)
select id, 1, '08:00' from remi.habits where client_id = 'h1';
insert into remi.habit_logs (habit_id, day, count)
select id, '2026-11-26', 4 from remi.habits where client_id = 'h1';
insert into remi.day_notes (user_id, day, note)
values ('11111111-1111-1111-1111-111111111111', '2026-11-26', 'Ghi chú');

do $$
begin
  if (select count(*) from remi.tasks t join remi.task_items i on i.task_id = t.id
      where t.client_id = 't1' and i.item = 'Rau') <> 1 then
    raise exception 'FAIL: CRUD việc và mục việc qua JOIN không đúng';
  end if;
  if (select count(*) from remi.habits h
      join remi.habit_days d on d.habit_id = h.id
      join remi.habit_times t on t.habit_id = h.id
      join remi.habit_logs l on l.habit_id = h.id
      where h.client_id = 'h1' and d.weekday = 1 and t.at = '08:00' and l.count = 4) <> 1 then
    raise exception 'FAIL: CRUD thói quen chuẩn hoá qua JOIN không đúng';
  end if;
  if (select note from remi.day_notes where day = '2026-11-26') <> 'Ghi chú' then
    raise exception 'FAIL: CRUD ghi chú ngày không đúng';
  end if;
end $$;

-- Khoá lạc quan chỉ giữ phiên bản đồng bộ, không giữ JSON trạng thái.
do $$
declare v integer;
begin
  update remi.state_versions set version = version + 1
  where user_id = '11111111-1111-1111-1111-111111111111' and version = 1
  returning version into v;
  if v <> 2 then raise exception 'FAIL: optimistic version không tăng'; end if;
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'remi' and table_name = 'state_versions' and column_name = 'data'
  ) then
    raise exception 'FAIL: state_versions không được chứa bản sao JSON';
  end if;
end $$;

do $$
begin
  if has_table_privilege('anon', 'remi.tasks', 'select')
     or has_table_privilege('authenticated', 'remi.habit_logs', 'select') then
    raise exception 'FAIL: anon/authenticated không được đọc bảng dữ liệu';
  end if;
end $$;

delete from remi.users where id = '11111111-1111-1111-1111-111111111111';
do $$ begin
  if exists (select 1 from remi.tasks) or exists (select 1 from remi.habits) then
    raise exception 'FAIL: ON DELETE CASCADE không xoá dữ liệu liên quan';
  end if;
end $$;

rollback;
\echo 'OK: schema chuẩn hoá là nguồn dữ liệu duy nhất.'
