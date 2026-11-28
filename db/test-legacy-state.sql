-- CI fixture: emulate a database that has the old snapshot table and sync trigger.
\set ON_ERROR_STOP on

create table remi.states (
  user_id uuid primary key references remi.users(id) on delete cascade,
  version integer not null,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create function remi.states_sync_trigger() returns trigger
language plpgsql as $$
begin
  perform remi.sync_state(new.user_id, new.data);
  return new;
end $$;

create trigger states_sync after insert or update of data on remi.states
for each row execute function remi.states_sync_trigger();

insert into remi.users (id, email, pw_hash, name)
values ('33333333-3333-3333-3333-333333333333', 'legacy@x.vn', 'h3', 'Legacy');

insert into remi.states (user_id, version, data) values (
  '33333333-3333-3333-3333-333333333333',
  7,
  '{
    "tasks":[{"id":"legacy-task","title":"Từ dữ liệu cũ","when":"2026-11-26T09:00","checklist":[{"item":"Đã giữ","qty":"1"}]}],
    "habits":[{"id":"legacy-habit","title":"Thói quen cũ","days":[1,3],"times":["08:00"],"log":{"2026-11-25":2}}],
    "dayNotes":{"2026-11-26":"Ghi chú cũ"},
    "profile":{"name":"Legacy","wake":"06:30","bed":"22:30"},
    "sleep":{"day":"2026-11-26","awake":false},
    "greeted":"2026-11-26",
    "badges":{"seeded":1,"got":{"first":123}},
    "pantry":{"rau":{"name":"Rau","n":2}},
    "dishes":{"pho":{"s":2,"items":[{"item":"Bánh phở","qty":"200 g"}]}},
    "kitchen":{"stock":[{"id":"stock-1","name":"Trứng","qty":"2 quả","exp":"2026-11-30"}],
      "recipes":[{"id":"recipe-1","name":"Món cũ","items":[{"item":"Rau","qty":"1 bó"}]}],
      "meals":{"2026-11-30|toi":[{"d":"recipe-1","n":"Món cũ","s":2}]}}
  }'
);
