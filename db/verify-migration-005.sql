-- Verify one-time conversion from the legacy snapshot without retaining that table.
\set ON_ERROR_STOP on
do $$
declare n integer;
begin
  if to_regclass('remi.states') is not null then
    raise exception 'FAIL: migration did not drop remi.states';
  end if;
  if exists (select 1 from pg_trigger where not tgisinternal and tgname = 'states_sync') then
    raise exception 'FAIL: migration did not remove the sync trigger';
  end if;
  if (select version from remi.state_versions where user_id = '33333333-3333-3333-3333-333333333333') <> 7 then
    raise exception 'FAIL: state version was not migrated';
  end if;
  select count(*) into n from remi.tasks where client_id = 'legacy-task';
  if n <> 1 then raise exception 'FAIL: legacy task count mismatch: %', n; end if;
  select count(*) into n from remi.task_items i join remi.tasks t on t.id = i.task_id
    where t.client_id = 'legacy-task' and i.item = 'Đã giữ';
  if n <> 1 then raise exception 'FAIL: legacy task item was not migrated'; end if;
  select count(*) into n from remi.habits h
    join remi.habit_days d on d.habit_id = h.id
    join remi.habit_times t on t.habit_id = h.id
    join remi.habit_logs l on l.habit_id = h.id
    where h.client_id = 'legacy-habit' and d.weekday = 1 and t.at = '08:00' and l.count = 2;
  if n <> 1 then raise exception 'FAIL: legacy habit relations were not migrated'; end if;
  if (select note from remi.day_notes where day = '2026-11-26') <> 'Ghi chú cũ' then
    raise exception 'FAIL: legacy day note was not migrated';
  end if;
  if (select is_awake from remi.user_preferences where user_id = '33333333-3333-3333-3333-333333333333') is distinct from false then
    raise exception 'FAIL: legacy sleep setting was not migrated';
  end if;
  if (select count(*) from remi.pantry_memory where item_key = 'rau' and item_count = 2) <> 1 then
    raise exception 'FAIL: legacy pantry memory was not migrated';
  end if;
  if (select count(*) from remi.dish_memory_items i join remi.dish_memory d on d.id = i.dish_id
      where d.dish_key = 'pho' and i.item = 'Bánh phở') <> 1 then
    raise exception 'FAIL: legacy dish memory was not migrated';
  end if;
  if (select count(*) from remi.pantry_items where client_id = 'stock-1') <> 1
     or (select count(*) from remi.recipes where client_id = 'recipe-1') <> 1
     or (select count(*) from remi.meal_plans where dish_id = 'recipe-1') <> 1 then
    raise exception 'FAIL: legacy kitchen records were not migrated';
  end if;
end $$;
\echo 'OK: migration 005 giữ dữ liệu, bỏ bảng snapshot và trigger.'
