# Lược đồ cơ sở dữ liệu

Ứng dụng Next.js dùng PostgreSQL trên Supabase, schema `remi`, driver `postgres.js`.
Các migration trong `db/migrations/` được chạy theo thứ tự tên bằng `npm run db:migrate`.

| Migration | Nội dung |
|---|---|
| `001_init.sql` | Tài khoản, phiên, phiên bản đồng bộ, thiết bị đẩy, lời nhắc, lượt AI, giới hạn |
| `002_app.sql` | Tên người dùng, thông tin thiết bị, điều kiện nhắc và dọn dữ liệu cũ |
| `003_contact.sql` | Lời nhắn từ trang Liên hệ |
| `004_tach_bang.sql` | Các bảng miền cho việc, thói quen, ghi chú và dữ liệu Bếp |
| `005_normalized_source.sql` | Chuyển dữ liệu cũ, chuẩn hoá lịch thói quen và bỏ bảng snapshot/trigger |

## Nguồn dữ liệu

Các bảng miền là nguồn dữ liệu duy nhất cho việc, checklist, thói quen, nhật ký,
ghi chú ngày, tủ đồ, món và thực đơn. `lib/repo.js` đọc/ghi trực tiếp các bảng
này trong giao dịch; các trang `/lich` và `/thong-ke` nhận dữ liệu đã JOIN qua
repo. API `/api/state` vẫn nhận/trả hình dạng snapshot để tương thích đồng bộ
offline ở trình duyệt, nhưng máy chủ dựng hình dạng đó từ các bảng quan hệ và
không lưu một bản JSON thứ hai.

`state_versions` chỉ giữ số phiên bản khoá lạc quan và metadata gộp/xoá của
client; `user_preferences` giữ tuỳ chọn cá nhân và trạng thái ngủ. Không bảng
nào chứa bản sao tổng hợp của các bản ghi miền. Các cột `extra` trên một số bảng
chỉ giữ thuộc tính mở rộng chưa có cột riêng, không gồm các trường chuẩn hoá.

Migration 005 chuyển dữ liệu đang có trước khi xoá `remi.states`, trigger
`states_sync` và hàm đồng bộ cũ. Migration có kiểm tra số dòng miền trước/sau và
đối chiếu mọi người dùng với phiên bản mới. Nó chạy lặp an toàn; bộ chạy migration
hiện không có quản lý phiên bản/down migration, vì vậy rollback sau khi đã áp dụng
cần khôi phục bản sao lưu PostgreSQL trước migration.

## ERD

```mermaid
erDiagram
  users ||--o{ sessions : has
  users ||--o| state_versions : sync_version
  users ||--o| user_preferences : preferences
  users ||--o{ push_subs : devices
  users ||--o{ reminders : schedules
  users ||--o{ ai_usage : quota
  users ||--o{ contact_messages : sends
  users ||--o{ tasks : owns
  tasks ||--o{ task_items : contains
  users ||--o{ habits : owns
  habits ||--o{ habit_days : scheduled_on
  habits ||--o{ habit_times : reminded_at
  habits ||--o{ habit_logs : records
  users ||--o{ day_notes : writes
  users ||--o{ pantry_items : stores
  users ||--o{ recipes : owns
  recipes ||--o{ recipe_items : contains
  users ||--o{ meal_plans : plans
  users ||--o{ pantry_memory : remembers
  users ||--o{ dish_memory : remembers
  dish_memory ||--o{ dish_memory_items : contains

  users {
    uuid id PK
    text email UK
    text pw_hash
    text name
    timestamptz created_at
  }
  sessions {
    text token_hash PK
    uuid user_id FK
    timestamptz expires_at
    text ua
  }
  state_versions {
    uuid user_id PK,FK
    int version
    jsonb sync_meta
    timestamptz updated_at
  }
  user_preferences {
    uuid user_id PK,FK
    text profile_name
    text profile_tone
    text profile_wake
    text profile_bed
    date sleep_day
    bool is_awake
    text wake_at
    text greeted
    jsonb badges
  }
  push_subs {
    bigint id PK
    uuid user_id FK
    text endpoint UK
    text p256dh
    text auth
  }
  reminders {
    bigint id PK
    uuid user_id FK
    text key
    timestamptz at
    text title
    timestamptz sent_at
    text cond
  }
  ai_usage {
    uuid user_id PK,FK
    date day PK
    int count
  }
  rate_limits {
    text key PK
    timestamptz window_start
    int count
  }
  contact_messages {
    bigint id PK
    uuid user_id FK
    text name
    text email
    text topic
    text message
  }
  tasks {
    bigint id PK
    uuid user_id FK
    text client_id UK
    text title
    timestamp due_at
    int duration_min
    int lead_min
    text repeat
    bool done
    bool is_shopping
  }
  task_items {
    bigint task_id PK,FK
    int position PK
    text item
    text qty
    bool done
  }
  habits {
    bigint id PK
    uuid user_id FK
    text client_id UK
    text title
    int portion_ml
    bool once
  }
  habit_days {
    bigint habit_id PK,FK
    smallint weekday PK
  }
  habit_times {
    bigint habit_id PK,FK
    smallint position PK
    text at UK
  }
  habit_logs {
    bigint habit_id PK,FK
    date day PK
    int count
  }
  day_notes {
    uuid user_id PK,FK
    date day PK
    text note
  }
  pantry_items {
    bigint id PK
    uuid user_id FK
    text client_id UK
    text name
    text qty
    date expires_on
  }
  recipes {
    bigint id PK
    uuid user_id FK
    text client_id UK
    text name
    int servings
  }
  recipe_items {
    bigint recipe_id PK,FK
    int position PK
    text item
    text qty
  }
  meal_plans {
    uuid user_id PK,FK
    date day PK
    text slot PK
    int position PK
    text dish_id
    text dish_name
    int servings
  }
  pantry_memory {
    uuid user_id PK,FK
    text item_key PK
    text name
    int item_count
  }
  dish_memory {
    bigint id PK
    uuid user_id FK
    text dish_key UK
    int servings
  }
  dish_memory_items {
    bigint dish_id PK,FK
    int position PK
    text item
    text qty
  }
```

`meal_plans.dish_id` tham chiếu mã món có sẵn trong `web/data/dishes.json` hoặc
`client_id` của `recipes`; món dựng sẵn không nằm trong CSDL nên trường này
không có FK.

## Ràng buộc, index và bảo mật

- Bảng con dùng `ON DELETE CASCADE`; `contact_messages.user_id` dùng
  `ON DELETE SET NULL` để giữ lời nhắn khi tài khoản bị xoá.
- Email có unique index không phân biệt hoa thường; client ID là unique trong
  phạm vi người dùng; các bảng phụ dùng khoá chính ghép để không trùng mục.
- Có CHECK cho trạng thái lặp, khung giờ/ngày thói quen, số lượng, slot bữa ăn,
  khẩu phần và loại điều kiện thông báo.
- Index phục vụ `user_id + due_at` cho việc, `user_id + expires_on` cho tủ đồ,
  `sessions.expires_at`, lời nhắc chưa gửi theo thời gian và lời nhắn mới nhất.
  Khoá chính/unique của bảng con đồng thời index các FK được truy vấn qua JOIN.
- Mọi bảng bật RLS, không có policy cho `anon`/`authenticated`; ứng dụng máy chủ
  kết nối PostgreSQL trực tiếp bằng vai trò backend. Truy vấn trong repo dùng
  tagged template tham số hoá của postgres.js.

## Kiểm thử

- `db/test-legacy-state.sql` dựng dữ liệu/trigger kiểu cũ để kiểm thử chuyển đổi.
- `db/verify-migration-005.sql` kiểm tra giữ dữ liệu, bỏ bảng snapshot và trigger.
- `db/test-tach-bang.sql` kiểm thử CRUD trực tiếp bằng JOIN, RLS và cascade.
- CI áp tất cả migration, chạy kiểm tra trên PostgreSQL 16, rồi chạy migration
  lại để xác minh idempotency.
