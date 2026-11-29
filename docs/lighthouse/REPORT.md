# Báo cáo Lighthouse có đăng nhập

Đo ngày 2026-11-29 trên production server chạy local, Chrome, mobile 390 × 844,
Lighthouse mô phỏng throttling. Mỗi trang được đo ba lần; bảng dưới là trung vị.
Các trang `/lich` và `/thong-ke` đã đăng nhập bằng tài khoản thử cục bộ.

| Trang | Performance | LCP | FCP | TBT | CLS | Speed Index |
|---|---:|---:|---:|---:|---:|---:|
| `/` | 96 → 98 | 2.05 → 1.98 s | 1.41 → 0.91 s | 18 → 0 ms | 0.095 → 0.087 | 1.41 → 0.91 s |
| `/lich` | 100 → 100 | 1.90 → 1.84 s | 0.77 → 0.77 s | 54 → 46 ms | 0.000 → 0.000 | 0.77 → 0.77 s |
| `/thong-ke` | 100 → 100 | 1.81 → 1.83 s | 0.78 → 0.76 s | 53 → 46 ms | 0.000 → 0.000 | 0.78 → 0.76 s |

Mỗi ô là **trước → sau**. Đơn vị thời gian được ghi ngay trong tiêu đề cột.
Các báo cáo JSON/HTML từng lượt nằm trong [`before/`](./before/) và
[`after/`](./after/).

## Thay đổi

Baseline trang chủ xác định stylesheet Be Vietnam Pro từ Google Fonts là một tài
nguyên chặn hiển thị; Lighthouse ước tính tiết kiệm 797 ms cho riêng stylesheet
này ở lượt đầu và 2,160 ms cho toàn bộ tài nguyên chặn hiển thị. Đã bỏ hai
preconnect và stylesheet Google Fonts khỏi `web/index.html`; CSS vốn đã có
fallback `system-ui`, nên trang dùng font hệ thống thay vì đợi font ngoài.

Sau thay đổi, stylesheet Google Fonts không còn trong danh sách chặn hiển thị.
Ước tính tiết kiệm của nhóm tài nguyên chặn hiển thị còn 290 ms ở lượt đầu.
Không thay đổi `/lich`, `/thong-ke` hoặc CSP nonce trong `middleware.js`.

## Còn tồn tại

- Trang chủ vẫn có hai stylesheet cùng nguồn chặn hiển thị (`/css/app.css` và
  `/css/cal-ui.css`); chỉ xử lý vấn đề lớn nhất trong phạm vi mục 4(a).
- CLS trang chủ giảm từ 0.095 xuống 0.087 nhưng chưa hết.
- LCP trang chủ trung vị 1.98 s và Performance 98 sau tối ưu; `/thong-ke` có LCP
  trung vị tăng nhẹ từ 1.81 lên 1.83 s giữa hai đợt đo.
- Script chỉ đo mobile theo yêu cầu hiện tại; chưa có số liệu desktop.

Script chỉ ghi các báo cáo sau khi loại cookie, header xác thực và giá trị bí mật
đã cấu hình. Không lưu thông tin trong `.env` vào báo cáo.
