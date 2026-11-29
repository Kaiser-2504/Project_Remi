# Remi

Trợ lý nhắc việc và thói quen cho cá nhân: nói một câu tự nhiên, AI hiểu và tạo nhắc hẹn, danh sách đi chợ, thói quen uống nước chia giờ theo lúc bạn thức dậy, gọi dậy buổi sáng, và gọi đúng tên bạn ("Xíu ơi, đến giờ uống nước rồi nè!").

Ứng dụng web cài được (PWA) chạy bằng **Next.js** trên **Vercel**, dữ liệu lưu ở **PostgreSQL (Supabase)**.

**Bản đang chạy:** https://project-remi.vercel.app

**Video demo:** [Xem video demo](https://drive.google.com/drive/folders/1gkxJf2uMjJyXffHviWsuoDHYWwOqyL6E?usp=sharing)

## Chạy thử ở máy

Cần Node.js **22.13 trở lên** và một CSDL PostgreSQL (Supabase miễn phí là đủ).

```bash
npm install
cp .env.example .env   # điền DATABASE_URL, GEMINI_API_KEY (hoặc ANTHROPIC_API_KEY)
npm run db:migrate     # tạo bảng lần đầu (cần DATABASE_URL_DIRECT)
npm run dev            # mở http://localhost:3000
```

- Chưa có khoá AI: app vẫn mở, câu nói chưa được hiểu, chỉ các nút tạo nhanh (Đặt nhắc hẹn, Hẹn lịch, Thêm thói quen) dùng được.
- Không có CSDL mà chỉ muốn xem giao diện: `npm run start:legacy` chạy bản máy chủ Node cũ với SQLite.

## Tài liệu nhóm

- [Kế hoạch, milestone, việc còn lại](docs/KE-HOACH.md)
- [Phân vai và trách nhiệm](docs/team/PHAN-CONG.md) · [Biên bản họp](docs/team/bien-ban/)
- [Wireframe 5 màn chính](docs/wireframes/README.md)
- [Góp ý chéo giữa các nhóm](docs/GOP-Y.md)
- [Quy trình issue, nhánh, commit, PR](CONTRIBUTING.md#quy-trình-mỗi-việc)

## Tính năng chính

- Nói hoặc gõ một câu, AI tạo nhắc hẹn, việc đi chợ, thói quen. Lời nhắc gọi đúng tên bạn.
- **Chia lượng nước uống**: "uống 1 lít nước chia làm 4 lần từ 1h-5h" thành 4 lần 250 ml, nhắc đúng từng mốc.
- **Chọn ngày giờ bằng nút bấm**: ngày nhanh, giờ có nút + và −, giờ chọn nhanh, nhắc trước, lặp lại.
- Danh sách đi chợ có gợi ý, tìm kiếm, định lượng chỉnh bằng nút và co giãn theo số người ăn.
- Thanh ngủ và thức dậy, gọi dậy buổi sáng, thói quen theo ngày trong tuần, Lịch có ghi chú.
- **Bếp** (nhóm B): thực đơn tuần 7 ngày x 3 bữa, gộp nguyên liệu cả tuần thành một danh sách đi chợ đã trừ đồ có sẵn, tủ đồ nhà có hạn dùng và nhắc trước khi hết hạn, gợi ý "hôm nay nấu gì" theo đồ trong tủ, món của riêng mình. Trạng thái client dùng `state.kitchen`; máy chủ lưu vào các bảng PostgreSQL chuẩn hoá. Chi tiết ở `docs/NHOM-B-THUC-DON-TU-DO.md`.
- Đồng bộ nhiều thiết bị, thông báo đẩy, cài như app, chạy tốt từ điện thoại tới máy tính.

## Kiểm thử

```bash
npm test               # bài test cho máy chủ và bộ tính định lượng, không cần mạng
npm run test:e2e       # trình duyệt thật + máy chủ thật + "Anthropic" giả (cần puppeteer)
```

`npm run test:features` kiểm chia lượng nước và bộ chọn ngày giờ, kèm việc dữ liệu và lịch nhắc có lên máy chủ đúng không.

`npm run test:kitchen` đi hết luồng tab Bếp: tủ đồ và hạn dùng, gợi ý món, lên thực đơn, gộp danh sách đi chợ đã trừ tủ, nấu xong trừ tủ, món của tôi, cất đồ sau khi đi chợ, đồng bộ hai máy, bố cục ở 320px, 390px, 1440px.

`npm run test:mutation` kiểm thử đột biến cho logic tab Bếp: tự làm hỏng mã từng chút và đếm số lần test bắt được.

`npm run test:responsive` kiểm bố cục ở 7 cỡ màn hình (320px đến 1440px, cả xoay ngang): không tràn ngang, đúng kiểu điều hướng và số cột, cửa sổ chi tiết nằm đúng chỗ.

`npm run test:e2e` đi qua: đăng ký, AI tạo việc đi chợ, đồng bộ sang thiết bị thứ hai, sửa ngoại tuyến rồi gộp, xoá lan truyền, máy chủ đẩy thông báo đúng giờ, đăng xuất xoá dữ liệu trên máy.

### Đo Lighthouse có đăng nhập (local)

Điền `DATABASE_URL`, `DATABASE_URL_DIRECT` (cùng trỏ tới `remi_test` trên
localhost), `LIGHTHOUSE_BASE_URL` (`http://localhost:3000`), `LIGHTHOUSE_LOGIN_PATH`,
`LIGHTHOUSE_USERNAME` (email) và `LIGHTHOUSE_PASSWORD` trong `.env`. Không chia sẻ
file `.env`. Trên DB, tạo role `anon` và `authenticated` như job `db` trong CI,
rồi chạy migration bằng `npm.cmd run db:migrate`.

Trên Windows PowerShell, dùng hai cửa sổ:

```powershell
# Cửa sổ 1: build và chạy production chỉ trên máy này
$env:PORT = '3000'
$env:COOKIE_SECURE = '0'
npm.cmd run build
npm.cmd start -- --hostname 127.0.0.1

# Cửa sổ 2: tạo dữ liệu thử, rồi đo ba trang mobile ba lần
$env:PUPPETEER_SKIP_DOWNLOAD = 'true'
$env:NODE_ENV = 'development'
npm.cmd run lighthouse:seed
npm.cmd run lighthouse -- before
# Sau khi tối ưu, chạy lại:
npm.cmd run lighthouse -- after
```

Script seed từ chối môi trường khác `development` hoặc DB không phải localhost.
Lighthouse chỉ đo mobile (390 × 844) tại `/`, `/lich`, `/thong-ke`; báo cáo JSON/HTML
được lưu trong `docs/lighthouse/<giai-đoạn>/`. Cookie, header xác thực và mật khẩu
được loại bỏ khỏi báo cáo. Chrome/Edge cài sẵn được tự tìm; nếu đặt ở vị trí khác,
đặt `CHROME_PATH` trỏ tới file thực thi.

## Giao diện thích ứng theo màn hình

Cùng một trang tự đổi bố cục theo chiều rộng và chiều cao màn hình (`web/css/app.css`, phần cuối file):

| Màn hình | Điều hướng | Bố cục | Cửa sổ chi tiết |
|---|---|---|---|
| Điện thoại dọc (dưới 640px) | Thanh dưới | Một cột | Trượt từ đáy lên |
| Máy tính bảng dọc (640 đến 959px) | Thanh dưới | Một cột rộng, thói quen chia hai cột | Hiện giữa màn hình |
| Máy tính bảng ngang, laptop nhỏ, điện thoại xoay ngang | Thanh bên hẹp (biểu tượng) | Hai cột: việc bên trái, tạo nhanh và thói quen bên phải | Hiện giữa màn hình |
| Từ 1280px | Thanh bên đầy đủ có chữ | Hai cột rộng (cột phụ 380px, từ 1700px là 420px) | Hiện giữa màn hình |

Thêm: Lịch hiện tháng bên trái và chi tiết ngày bên phải, việc sắp tới xếp lưới theo ngày, hiệu ứng khi rê chuột, phím **/** để về Hôm nay và gõ nhanh, phím **Esc** để đóng cửa sổ.

## Kiến trúc

```
Trình duyệt / app cài trên màn hình chính
 ├─ web/js/app.js      giao diện, logic nhắc việc, lưu cục bộ (chạy được khi mất mạng)
 ├─ web/js/api.js      gọi API
 └─ web/sw.js          mở app khi mất mạng + nhận thông báo đẩy
          │  HTTPS, cookie phiên
Next.js trên Vercel
 ├─ app/api/[...path]/route.js  mọi API, chuyển cho lib/api.js
 ├─ app/api/cron/dispatch       pg_cron gọi mỗi phút để gửi lời nhắc đến hạn
 ├─ lib/auth.js                 mật khẩu (scrypt), phiên, giới hạn thử
 ├─ lib/ai.js                   gọi Gemini/Anthropic, khoá API chỉ nằm ở máy chủ
 ├─ lib/push.js                 Web Push (VAPID)
 └─ lib/repo.js ── PostgreSQL (Supabase, schema remi, bật RLS)
```

Giao diện nằm ở `web/` và được chép sang `public/` lúc build (`scripts/sync-public.js`). Thư mục `server/` là bản máy chủ Node + SQLite cũ, vẫn giữ để chạy thử không cần CSDL và cho các bài test trình duyệt.

### Dữ liệu và đồng bộ

- App lưu dữ liệu ngay trên máy (localStorage) nên dùng được khi mất mạng.
- Dữ liệu máy chủ là các bảng PostgreSQL chuẩn hoá (`tasks`, `habits`, `day_notes`, `pantry_items`, `recipes`, `meal_plans` và bảng con). `state_versions` chỉ giữ số phiên bản và metadata đồng bộ; không lưu snapshot JSON.
- Giao diện gửi snapshot qua `PUT /api/state` kèm `baseVersion`; repo ghi trực tiếp các bảng miền trong một giao dịch. Khi xung đột (409), app tự **gộp** hai snapshot đã được dựng từ các bảng rồi đẩy lại.
- Gộp theo từng mục: mỗi việc, thói quen, ghi chú ngày có dấu thời gian `u`; bản mới hơn thắng. Xoá được ghi bằng "bia mộ" để việc đã xoá không sống lại từ thiết bị khác.
- Hạn chế đã biết: gộp theo mục, chưa theo từng trường. Hai máy sửa **cùng một việc** cùng lúc thì bản sửa sau thắng.

### Thông báo khi app đóng

App tính sẵn lịch nhắc 48 giờ tới (nhắc trước, đúng giờ, giờ uống nước, gọi dậy) và gửi kèm khi lưu. Máy chủ giữ lịch trong bảng `reminders` và đẩy đúng giờ qua Web Push.

- Gọi dậy chỉ được gửi nếu lúc đó máy chủ thấy bạn vẫn đang ở trạng thái "ngủ".
- Nhắc trễ hơn 30 phút (ví dụ máy chủ vừa khởi động lại) bị bỏ, tránh dội thông báo cũ.
- Mỗi lời nhắc đánh dấu "đã gửi" **trước** khi gửi: thà lỡ một thông báo còn hơn gửi trùng.
- App đang mở: thông báo hiện ngay trong app, không báo hai lần.

### AI

`POST /api/ai/parse` nhận câu của người dùng, ghép với prompt nằm trên máy chủ rồi gọi Anthropic. Mặc định dùng `claude-haiku-5-5` (đổi bằng `AI_MODEL`). Mỗi người tối đa `AI_DAILY_LIMIT` lượt mỗi ngày để chặn chi phí phát sinh.

Khi AI lỗi, hết lượt hoặc mất mạng, app báo rõ nguyên nhân và **giữ nguyên câu đã gõ** để thử lại; các nút tạo nhanh vẫn dùng được. Không có bộ đoán thay thế, nên không bao giờ tạo ra một việc sai âm thầm.

### Đi chợ và định lượng

- AI gợi ý nguyên liệu kèm định lượng dạng số + đơn vị ("500 g", "3 củ") và số người ăn.
- Mỗi món trong danh sách có nút **−** và **+** đi theo bước hợp lý: gam theo 10 hoặc 50, kg và lít theo 0,25 hoặc 0,5, muỗng theo 0,5, còn củ, quả, gói theo 1. Không bao giờ giảm xuống 0. Gõ tay vẫn được.
- **Số người ăn** co giãn mọi định lượng theo tỉ lệ rồi làm tròn gọn: gam và ml tròn đến 5 hoặc 10, kg và lít tròn đến 0,25, còn củ, quả, gói, hộp tròn số nguyên (không bao giờ ra "1,5 gói").
- Remi nhớ danh sách và số người của từng món; lần sau nấu lại món đó, định lượng tự co giãn theo số người mới.
- Logic nằm ở `web/js/qty.js`, có test riêng.

### Bếp: thực đơn tuần và tủ đồ

- Logic thuần ở `web/js/kitchen.js` (chạy cả trong Node để test), giao diện ở `web/js/kitchen-ui.js`, kho món ở `web/data/dishes.json`.
- Gộp nguyên liệu quy đổi g với kg, ml với lít, co giãn theo số người, làm tròn lên để mua đủ, rồi trừ đồ còn hạn trong tủ.
- Dữ liệu nằm trong `state.kitchen`, đồng bộ như phần còn lại: tủ đồ và món của tôi gộp theo từng mục, thực đơn gộp theo từng bữa (`meta.mealU`).

## API

| Phương thức | Đường dẫn | Việc |
|---|---|---|
| POST | `/api/auth/register` | Đăng ký `{email, name, password}` |
| POST | `/api/auth/login` | Đăng nhập |
| POST | `/api/auth/logout` | Đăng xuất |
| GET / DELETE | `/api/me` | Xem tài khoản / xoá tài khoản (cần mật khẩu) |
| GET / PUT | `/api/state` | Đọc / ghi dữ liệu, PUT kèm `baseVersion` và `schedule` |
| GET | `/api/push/key` | Khóa công khai VAPID |
| POST / DELETE | `/api/push/subscribe` | Đăng ký / huỷ thiết bị nhận thông báo |
| POST | `/api/push/test` | Gửi thông báo thử cho chính mình |
| POST | `/api/ai/parse` | AI hiểu câu nói |
| GET | `/api/health` | Kiểm tra sống |

Mọi yêu cầu ghi cần header `X-Remi: 1` (chống CSRF); app tự thêm.

## Bảo mật

- Mật khẩu băm bằng scrypt có muối; không lưu dạng chữ thường.
- Phiên: cookie `HttpOnly`, `SameSite=Lax`, thêm `Secure` khi chạy production; token chỉ lưu dạng băm trong DB.
- Đăng nhập sai quá 10 lần/15 phút bị chặn; trả thông báo chung nên không lộ email nào có tài khoản.
- Tiêu đề bảo mật: CSP chỉ cho script cùng nguồn, `nosniff`, HSTS khi production.
- Khóa Anthropic không bao giờ gửi xuống trình duyệt (có test kiểm tra).
- File tĩnh chặn thoát thư mục (path traversal) và có test.
- Xoá tài khoản xoá luôn dữ liệu, phiên, thiết bị.

Việc **nên làm trước khi mở cho người ngoài**: đặt sau HTTPS, đặt `TRUST_PROXY=1` nếu có proxy, sao lưu file `data/remi.sqlite`, thêm xác minh email và quên mật khẩu (hiện chưa có), cân nhắc đặt `ALLOW_REGISTRATION=0` khi chỉ dùng cho gia đình.

## Triển khai lên Vercel (Next.js + Supabase)

Repo này chạy được dưới **một ứng dụng Next.js duy nhất** trên Vercel. Giao diện (`web/`) được chép sang `public/` lúc build, API nằm ở `app/api/[...path]/route.js`, dữ liệu ở Supabase Postgres (schema `remi`, bật RLS). Bản Express + SQLite cũ vẫn giữ (`npm run start:legacy`, Docker) để dùng nội bộ.

**Có trên Vercel:** đăng ký/đăng nhập, đồng bộ trạng thái nhiều thiết bị, thông báo đẩy khi đóng app (qua pg_cron), nhập nhanh bằng AI.
**Chỉ để trong repo (không chạy trên Vercel):** `ml/`, `remi-ai/` (AI chạy trên máy), `standalone/`, `nhap-nhanh/`, bản SQLite/Docker trong `server/`.

Các bước:

1. **Supabase:** chạy `npm run db:migrate` (đặt `DATABASE_URL_DIRECT` trong `.env`) để áp toàn bộ migration từ `001_init.sql` đến `005_normalized_source.sql`. Migration 005 chuyển dữ liệu cũ, kiểm tra số dòng rồi bỏ bảng snapshot/trigger. Kiểm tra bằng `npm run db:verify-rls` và `npm run db:smoke`.
2. **Vercel:** Import repo, Framework Preset *Next.js* (đã có `vercel.json`). Thêm biến môi trường: `DATABASE_URL` (Transaction pooler, cổng 6543), `CRON_SECRET`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `ANTHROPIC_API_KEY`, và tuỳ chọn `AI_MODEL`, `AI_DAILY_LIMIT`, `ALLOW_REGISTRATION`. Đặt biến xong phải **Redeploy**.
3. **Nhắc việc:** mở `db/cron.sql`, thay địa chỉ web và `CRON_SECRET`, chạy trong SQL Editor của Supabase. pg_cron gọi `/api/cron/dispatch` mỗi phút. Nếu Vercel bật Deployment Protection cho production thì pg_net sẽ bị chặn: tắt nó hoặc dùng tên miền riêng.
4. **Thử:** `https://<app>.vercel.app/api/health?db=1` phải trả `{"ok":true,...,"db":true}`; đăng ký tài khoản, đăng nhập, bật thông báo, gọi thử nhập nhanh.

Chạy ở máy: `npm install && npm run dev` (cần `DATABASE_URL`). Kiểm thử: `npm test` (không cần CSDL) và `npm run test:db` (cần `DATABASE_URL`).

## Triển khai bằng Docker (bản SQLite cũ)

**Docker** (khuyên dùng):

```bash
cp .env.example .env     # điền khóa, đặt TRUST_PROXY=1 khi có HTTPS phía trước
docker compose up -d --build
```

Dữ liệu nằm trong volume `remi-data`. Thông báo đẩy và cài app lên màn hình chính **bắt buộc HTTPS** (trừ `localhost`). Fly.io, Render, Railway, hay một VPS có Caddy đều dùng được: chỉ cần chạy container, gắn một ổ đĩa vào `/data`, và đặt các biến trong `.env.example`.

Chỉ chạy **một bản sao** của máy chủ vì dữ liệu nằm trong một file SQLite và bộ giới hạn thử đăng nhập nằm trong bộ nhớ. Dùng cho vài trăm người là đủ.

## AI chạy trên máy (dữ liệu không rời máy)

Thư mục `ml/` chứa nền tảng để thay AI đám mây bằng AI chạy ngay trên điện thoại: bộ hiểu câu theo luật, bộ sinh dữ liệu huấn luyện, bộ đo chất lượng và kịch bản tinh chỉnh model nhỏ. **Chưa nối vào giao diện** và chưa có model tự huấn luyện. Xem `ml/README.md`.

## Lên điện thoại thật

- **iPhone**: mở trang bằng Safari, chọn "Thêm vào Màn hình chính" rồi bật thông báo trong app (iOS 16.4 trở lên, thông báo đẩy chỉ hoạt động khi đã thêm vào Màn hình chính).
- **Android**: Chrome sẽ gợi ý cài app, thông báo đẩy hoạt động ngay.
- **Lên App Store / Google Play**: bọc bằng [Capacitor](https://capacitorjs.com) (dùng nguyên `web/`), thay Web Push bằng thông báo đẩy gốc (APNs/FCM). Máy chủ đã tách lịch nhắc nên chỉ cần thêm một bộ gửi trong `server/push.js`.

Biểu tượng nằm ở `web/icons/`; xuất lại PNG từ SVG bằng `npm run icons`.

## Làm việc nhóm

Hướng dẫn đẩy lên GitHub ở `docs/GITHUB.md`, quy ước làm việc ở `CONTRIBUTING.md`. Việc cần làm và ai làm gì do nhóm trao đổi rồi tạo issue và gán trên GitHub. Bản HTML đơn chạy không cần máy chủ nằm ở `standalone/`.

## Đã kiểm tra và chưa kiểm tra

Đã chạy được trong môi trường phát triển: toàn bộ test máy chủ, bài test đầu-cuối trên Chromium, kiểm tra đột biến (cố tình làm hỏng kiểm tra CSRF, đánh dấu đã gửi, kiểm tra phiên bản thì test phải đỏ).

**Chưa kiểm tra** (môi trường phát triển không có mạng, khóa API hay thiết bị thật):
- Gọi Anthropic thật (test dùng máy chủ giả đúng định dạng API).
- Gửi Web Push thật qua gói `web-push` tới Chrome/Safari (test dùng bộ gửi giả; phần mã hoá và gửi do thư viện `web-push` đảm nhiệm).
- `docker build`, workflow GitHub Actions, triển khai trên HTTPS.
- Chạy trên iPhone/Android thật và hành vi thông báo khi bật Tiết kiệm pin.
- `package-lock.json` chưa có: chạy `npm install` một lần rồi commit file đó.

## Việc nên làm tiếp

1. Chạy thử trên điện thoại thật qua HTTPS, chỉnh độ tin cậy của thông báo và gọi dậy.
2. Quên mật khẩu và xác minh email (cần dịch vụ gửi email).
4. Chia sẻ việc và danh sách đi chợ với người thân.
5. Gộp theo từng trường nếu cần nhiều người sửa chung một việc.
