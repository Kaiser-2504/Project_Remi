# Lighthouse các màn chính (mục 4a)

Đo bằng Lighthouse CLI, chế độ **Navigation**, giả lập **điện thoại**, trên bản đang chạy `https://project-remi.vercel.app`, ngày 26/11/2026.

| Màn | URL đo | Performance | Accessibility | Best practices | SEO | Report |
|---|---|---|---|---|---|---|
| Trang chủ (Hôm nay) | `/` | 76 | 100 | 96 | 100 | [trang-chu.html](trang-chu.html) |
| Lịch tháng | `/lich` | 98 | 95 | 100 | 100 | [lich.html](lich.html) |
| Thống kê | `/thong-ke` | 99 | 95 | 100 | 100 | [thong-ke.html](thong-ke.html) |
| Bếp | `/?tab=kitchen` | 84 | 100 | 96 | 100 | [bep.html](bep.html) |
| Thói quen | `/?tab=habits` | 90 | 100 | 96 | 100 | [thoi-quen.html](thoi-quen.html) |

Mở report: tải file `.html` về rồi mở bằng trình duyệt.

## Ghi chú

- Bếp và Thói quen là tab trong trang chính, không có đường dẫn riêng (`/bep`, `/thoi-quen` trả về 404). Từ bản này, app mở thẳng tab qua tham số `?tab=` (`today`, `cal`, `soon`, `habits`, `kitchen`, `stats`), nên đo được từng màn.
- `/lich` và `/thong-ke` đo khi chưa đăng nhập, nên đây là màn mời đăng nhập. Muốn đo màn có dữ liệu: đăng nhập trong Chrome, dùng Lighthouse trong DevTools và bỏ chọn **Clear storage**.

## Việc cần sửa theo report trang chủ

| Chỉ số | Giá trị | Gợi ý của Lighthouse |
|---|---|---|
| LCP | 5.9 s (điểm thấp) | Phần tử lớn nhất hiện muộn |
| Tài nguyên chặn hiển thị | tiết kiệm ~870 ms | Nạp CSS/script không chặn (`defer`, preload) |
| JavaScript không dùng | ~101 KiB | Tách hoặc nạp sau các phần không cần ngay |
| FCP / TBT / CLS | 2.2 s / 70 ms / 0 | Đạt |

## Đã sửa cho trang chủ (issue #92)

Đo lại bằng Lighthouse 12, chế độ Navigation, giả lập điện thoại, trên bản chạy cục bộ (`server/index.js`, chưa đăng nhập). Số trên máy khác số trên Vercel (mạng và CPU khác), nên chỉ so **trước và sau** cùng một máy; chưa đo lại trên Vercel. Môi trường đo chặn Google Fonts nên phần phông chữ chưa được đo.

| Chỉ số | Trước | Sau | Cách sửa |
|---|---|---|---|
| Performance | 84 | 94 đến 95 (hai lần đo) | |
| CLS | 0.212 | 0.011 | Giữ sẵn chiều cao dòng ngày giờ (`.dl`) và dòng việc sắp tới (`.next`); thẻ ngủ (`#sleep`) ẩn sẵn trong HTML. Trước đó JS điền nội dung làm ô nhập dịch xuống |
| Tài nguyên chặn hiển thị | 3 (phông Google, `cal-ui.css`, `app.css`) | 1 (`app.css`) | Phông nạp bằng `preload`, `cal-ui.css` nạp bằng `media="print"`; script ngoài `web/js/css-async.js` đổi sang `stylesheet` / `all` (không dùng `onload` nội tuyến vì CSP chỉ cho `script-src 'self'`); có `<noscript>` dự phòng |
| TBT | 60 ms | 30 đến 40 ms | |
| LCP | 2.9 s | 2.9 s | Chưa đổi: phần tử LCP là `<h1>`, còn chờ `app.css` (45 KB) |

Còn lại: LCP trên Vercel (báo cáo gốc 5.9 s) cần đo lại sau khi merge; JavaScript không dùng (~101 KiB) chưa tách.

## `/lich` và `/thong-ke` khi đã đăng nhập (đo cục bộ)

Đo bằng Lighthouse 12, mobile, 3 lần mỗi trang, trên bản `next build` chạy với Postgres cục bộ có đủ migration 001–005. Tài khoản thử có 30 việc và 4 thói quen (40 ngày nhật ký). Lighthouse gửi cookie phiên nên URL cuối vẫn là `/lich`, `/thong-ke`, không bị chuyển về trang đăng nhập.

| Trang | Điểm (3 lần) | LCP | CLS | TBT | FCP |
|---|---|---|---|---|---|
| `/lich` | 97 / 99 / 100 | 1.8–2.0 s | 0 | 60–180 ms | 0.8 s |
| `/thong-ke` | 99 / 98 / 99 | 1.9 s | 0 | 80–140 ms | 0.8 s |

Cả hai trang đạt mục tiêu và không có vấn đề cần sửa thêm. Hạn chế: số đo cục bộ không tính độ trễ mạng/CDN của Vercel, và phông Google không tải được trong môi trường đo. Bản trên Vercel nên đo lại theo mục dưới sau khi merge.

## Đo lại

```bash
mkdir -p ~/Desktop/lighthouse && cd ~/Desktop/lighthouse && \
BASE="https://project-remi.vercel.app" && \
for page in "trang-chu:/" "lich:/lich" "thong-ke:/thong-ke" "bep:/?tab=kitchen" "thoi-quen:/?tab=habits"; do
  name="${page%%:*}"; route="${page#*:}"
  npx -y lighthouse "$BASE$route" --form-factor=mobile \
    --output html --output-path "./$name.html" --chrome-flags="--headless=new" --quiet
done && open .
```

Không đặt tên biến là `path` trong zsh, vì nó ghi đè `PATH`.
