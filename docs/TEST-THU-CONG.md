# Kiểm thử thủ công và responsive (mục 2c, 2d)

Tài liệu gồm bảng test thủ công (thao tác, kết quả mong đợi, kết quả thực tế) và ảnh chụp ở 3 cỡ màn hình: điện thoại, tablet, máy tính.

**Bản chạy thử:** https://project-remi.vercel.app

## Thông tin lần kiểm thử

| Mục | Nội dung |
|---|---|
| Người kiểm thử | _(điền)_ |
| Ngày kiểm thử | _(điền)_ |
| Commit được kiểm | _(điền, lấy bằng `git rev-parse --short HEAD`)_ |
| Môi trường | _(bản Vercel hay chạy ở máy)_ |
| Trình duyệt, thiết bị | _(ví dụ: Chrome + DevTools Device Toolbar, hoặc tên điện thoại thật)_ |

Ký hiệu cho các dòng mới: ✅ Đạt · ⚠️ Đạt một phần · ❌ Không đạt · ⬜ Chưa kiểm. Khi điền, ghi điều **thực sự nhìn thấy** sau ký hiệu.

## 1. Bảng test thủ công

### 1.1. Thói quen, thống kê, bố cục (kết quả đã ghi từ lần kiểm trước)

Các kết quả dưới đây ghi trên bản giao diện cũ hơn. Nếu kiểm lại, cập nhật cột kết quả thực tế.

| STT | Thao tác | Kết quả mong đợi | Kết quả thực tế |
|---|---|---|---|
| 1 | Mở tab Thói quen, xem dòng chuỗi ngày của từng thói quen | Mỗi thói quen hiện chuỗi ngày và tỉ lệ hoàn thành theo lịch | Đúng. Mỗi thói quen hiện "1 ngày liên tiếp" và tỉ lệ. Thói quen lịch T2 T3 T4 T6 CN tính trên 5 ngày, thói quen hằng ngày tính trên 7 ngày. |
| 2 | Mở tab Thống kê | Hiện biểu đồ cột và tỉ lệ hoàn thành | Đúng. Hiện các biểu đồ nước uống và số lần làm thói quen, tỉ lệ hoàn thành từng thói quen, và khu huy hiệu. |
| 3 | Đổi xem 7 ngày sang 30 ngày | Biểu đồ đổi theo | Đúng. Ở 7 ngày, nước uống trung bình 4.000 ml, trục biểu đồ hiện T5 đến T4, tỉ lệ hoàn thành 14% (1/7 ngày) và 20% (1/5 ngày). Ở 30 ngày, 3.333 ml, 16% (3/19) và 18% (2/11). Số liệu đổi theo khoảng thời gian. |
| 4 | Đạt một cột mốc | Hiện thông báo huy hiệu một lần | Đúng một phần. Trang Thống kê hiện 4/12 huy hiệu đã mở khoá và tiến độ các huy hiệu còn lại. Chưa kiểm được thông báo huy hiệu hiện đúng một lần. |
| 5 | Mở app ở khung 390 px | Một cột, thanh điều hướng dưới | Đúng. Nội dung xếp theo một cột dọc, ba ô tạo nhanh (Đặt nhắc hẹn, Hẹn lịch, Thêm thói quen) nằm vừa trên một hàng, thanh điều hướng dưới có 6 mục: Hôm nay, Lịch, Sắp tới, Thói quen, Bếp, Thống kê. Xem [dien-thoai.png](anh-test/dien-thoai.png) (bản giao diện cũ). |

### 1.2. Tài khoản và tạo nhanh

| STT | Thao tác | Kết quả mong đợi | Kết quả thực tế |
|---|---|---|---|
| 6 | Ở màn Đăng ký, gõ mật khẩu rồi bấm nút con mắt hai lần | Có dòng "Tối thiểu 8 ký tự". Bấm lần đầu thấy mật khẩu, bấm lần hai ẩn lại | ⬜ _Chưa kiểm_ |
| 7 | Đăng ký với mật khẩu 5 ký tự (tên và email hợp lệ) | Báo "Mật khẩu cần ít nhất 8 ký tự.", không tạo tài khoản | ⬜ _Chưa kiểm_ |
| 8 | Bấm "Thêm thói quen", bật chia lượng nước, chọn 1 lít, chia theo khung 13:00 đến 17:00, 4 lần | Tóm tắt "Mỗi lần 250 ml", giờ 13:00, 14:20, 15:40, 17:00 | ⬜ _Chưa kiểm_ |
| 9 | Bấm "Đặt nhắc hẹn", chọn ngày mai, 19:00, bấm + một lần, nhắc trước 1 giờ, lặp hằng ngày, nhập tên rồi lưu | Việc được lưu lúc 19:05 ngày mai, đúng mức nhắc trước và kiểu lặp | ⬜ _Chưa kiểm_ |

### 1.3. Lịch

| STT | Thao tác | Kết quả mong đợi | Kết quả thực tế |
|---|---|---|---|
| 10 | Tab Lịch: đổi Tháng, Tuần, Ngày | Mỗi chế độ hiện đúng khung xem, việc nằm đúng ngày giờ | ⬜ _Chưa kiểm_ |
| 11 | Ở xem Tuần hoặc Ngày, kéo một việc sang giờ khác (điện thoại: giữ khoảng 0,35 giây rồi kéo) | Việc đổi sang giờ mới. Nếu trùng việc khác thì có báo trùng giờ | ⬜ _Chưa kiểm_ |
| 12 | Bấm nút "⬇ .ics" | Tải về file `remi-lich.ics` và có thông báo số việc đã xuất | ⬜ _Chưa kiểm_ |

### 1.4. Bếp

| STT | Thao tác | Kết quả mong đợi | Kết quả thực tế |
|---|---|---|---|
| 13 | Tab Bếp, mục Tủ đồ: để trống tên rồi bấm thêm | Báo "Nhập tên món đồ." | ⬜ _Chưa kiểm_ |
| 14 | Thêm "Thịt gà" 300 g, rồi thêm "Thịt gà" 0,2 kg, cả hai chọn hạn 3 ngày | Gộp thành một dòng 500 g, nhãn "Còn 3 ngày" | ⬜ _Chưa kiểm_ |
| 15 | Thêm một món vào thực đơn tuần rồi gộp danh sách đi chợ | Tạo việc đi chợ, lượng cần mua đã trừ đồ còn hạn trong tủ | ⬜ _Chưa kiểm_ |

### 1.5. Trang động và form Liên hệ

Trang Liên hệ chỉ nhận 5 lần gửi mỗi giờ từ một địa chỉ IP.

| STT | Thao tác | Kết quả mong đợi | Kết quả thực tế |
|---|---|---|---|
| 16 | Chưa đăng nhập, mở `/lich` và `/thong-ke` | Cả hai hiện "Cần đăng nhập" và nút "Đăng nhập" | ⬜ _Chưa kiểm_ |
| 17 | Đăng nhập, thêm một việc ở trang chủ, chờ đồng bộ, mở `/lich` | Việc vừa thêm hiện đúng ngày trong lịch tháng | ⬜ _Chưa kiểm_ |
| 18 | Ở `/lich`, bấm "‹ Trước", "Sau ›", "Tháng này" | Đổi đúng tháng, tham số `?thang=` trên đường dẫn đổi theo | ⬜ _Chưa kiểm_ |
| 19 | Ở `/thong-ke`, bấm "7 ngày" rồi "30 ngày" | Đường dẫn đổi `?n=7` / `?n=30`, số liệu tính theo khoảng đã chọn | ⬜ _Chưa kiểm_ |
| 20 | Ở `/lien-he`, để trống form rồi bấm "Gửi lời nhắn" | Báo lỗi tại ô tên, email, nội dung; con trỏ về ô lỗi đầu tiên | ⬜ _Chưa kiểm_ |
| 21 | Ở `/lien-he`, nhập hợp lệ (nội dung từ 10 ký tự) rồi gửi | Báo "Đã gửi. Cảm ơn bạn, nhóm sẽ đọc sớm!", form được xoá trắng | ⬜ _Chưa kiểm_ |

### 1.6. AI, đồng bộ, ngoại tuyến

| STT | Thao tác | Kết quả mong đợi | Kết quả thực tế |
|---|---|---|---|
| 22 | Nhập một câu ở ô trang chủ, ví dụ "Nhắc tôi uống nước lúc 15:00", bấm "Tạo việc" | AI tạo lời nhắc lúc 15:00. Nếu AI lỗi thì báo nguyên nhân và giữ nguyên câu đã gõ | ⬜ _Chưa kiểm_ |
| 23 | Đăng nhập cùng tài khoản trên hai thiết bị, thêm một việc ở máy A | Máy B thấy việc đó sau khi đồng bộ | ⬜ _Chưa kiểm_ |
| 24 | Tắt mạng, thêm một việc, bật mạng lại | Thêm được khi mất mạng, sau đó việc được đẩy lên máy chủ | ⬜ _Chưa kiểm_ |

## 2. Responsive trên 3 cỡ màn hình

Cách chụp trên Chrome: mở DevTools (F12), bật Device Toolbar (Ctrl+Shift+M, macOS: Cmd+Shift+M), nhập đúng kích thước, mở menu ⋮ của thanh này rồi chọn **Capture screenshot**. Dùng tài khoản thử có dữ liệu mẫu, không để lộ email hay thông tin thật.

Cách dán: sửa file này trên GitHub, bấm vào dòng "📷 _Dán ảnh vào đây_", xoá dòng đó rồi dán hoặc kéo thả ảnh. Nếu muốn lưu ảnh trong repo, chép vào `docs/anh-test/demo/` theo tên gợi ý và thay dòng đó bằng `![mô tả](anh-test/demo/ten-file.png)`. Nên chọn cách này vì bằng chứng nằm trong repo.

### 2.1. Kiểm tra bố cục

| Điều cần kiểm | Điện thoại 390px | Tablet 768px | Máy tính 1440px |
|---|---|---|---|
| Điều hướng mong đợi | Thanh dưới | Thanh dưới | Thanh bên trái có chữ |
| Bố cục Hôm nay mong đợi | Một cột | Một cột rộng | Hai cột |
| Cửa sổ chi tiết mong đợi | Trượt từ đáy lên | Giữa màn hình | Giữa màn hình |
| Không phải cuộn ngang | ⬜ | ⬜ | ⬜ |
| Điều hướng đúng mong đợi | ⬜ | ⬜ | ⬜ |
| Bố cục đúng mong đợi | ⬜ | ⬜ | ⬜ |
| Cửa sổ chi tiết đúng mong đợi | ⬜ | ⬜ | ⬜ |
| Chữ và nút không bị che, cắt, chồng lên nhau | ⬜ | ⬜ | ⬜ |

### 2.2. Hôm nay: `/`

**Điện thoại 390 × 844**

> 📷 _Dán ảnh vào đây_ (gợi ý tên file: `hom-nay-phone.png`)

**Tablet 768 × 1024**

> 📷 _Dán ảnh vào đây_ (gợi ý tên file: `hom-nay-tablet.png`)

**Máy tính 1440 × 900**

> ![Hôm nay trên máy tính](Project_Remi\docs\anh-test\HomNay_Desktop.png)

### 2.3. Lịch tháng (trang Next.js, đã đăng nhập): `/lich`

**Điện thoại 390 × 844**

> 📷 _Dán ảnh vào đây_ (gợi ý tên file: `lich-phone.png`)

**Tablet 768 × 1024**

> 📷 _Dán ảnh vào đây_ (gợi ý tên file: `lich-tablet.png`)

**Máy tính 1440 × 900**

> ![Lịch tháng trên máy tính](Project_Remi\docs\anh-test\Lich_Desktop.png)

### 2.4. Thống kê (trang Next.js, đã đăng nhập): `/thong-ke`

**Điện thoại 390 × 844**

> 📷 _Dán ảnh vào đây_ (gợi ý tên file: `thong-ke-phone.png`)

**Tablet 768 × 1024**

> 📷 _Dán ảnh vào đây_ (gợi ý tên file: `thong-ke-tablet.png`)

**Máy tính 1440 × 900**

> ![Thống kê trên máy tính](Project_Remi\docs\anh-test\ThongKe_Desktop.png)

### 2.5. Bếp: `/?tab=kitchen`

**Điện thoại 390 × 844**

> 📷 _Dán ảnh vào đây_ (gợi ý tên file: `bep-phone.png`)

**Tablet 768 × 1024**

> 📷 _Dán ảnh vào đây_ (gợi ý tên file: `bep-tablet.png`)

**Máy tính 1440 × 900**

> ![Bếp trên máy tính](Project_Remi\docs\anh-test\Bep_Desktop.png)

### 2.6. Ảnh chụp trước đó

Ảnh màn Hôm nay chụp trước khi đổi nút "Thêm" thành "Tạo việc", "Hẹn lịch" thành "Đặt lịch hẹn" và đổi icon tab "Sắp tới". Giữ lại để đối chiếu, không đại diện cho giao diện hiện tại.

[Điện thoại](anh-test/dien-thoai.png) · [Tablet](anh-test/tablet.png) · [Máy tính](anh-test/desktop.png)

Ảnh các trang Next.js với dữ liệu mẫu (chụp khi chuyển sang Tailwind) nằm ở [TAILWIND.md](TAILWIND.md#bằng-chứng).

## 3. Kiểm thử tự động

| Lệnh | Kiểm gì | Mã test |
|---|---|---|
| `npm test` | Máy chủ, API, trang động, bộ tính định lượng, thống kê | [server/test](../server/test), [lib/test](../lib/test) |
| `npm run test:responsive` | 7 cỡ màn hình: 1440×900, 1280×720, 1024×768, 768×1024, 390×844, 844×390, 320×568. Kiểm tràn ngang (5 tab: Hôm nay, Lịch, Sắp tới, Thói quen, Bếp), điều hướng, số cột, cửa sổ chi tiết, phím Esc và `/` | [responsive.js](../e2e/responsive.js) |
| `npm run test:e2e` | Đăng ký, AI (máy chủ giả), đồng bộ, sửa ngoại tuyến, xoá lan truyền, đẩy thông báo, đăng xuất | [run.js](../e2e/run.js) |
| `npm run test:features` | Chia lượng nước, bộ chọn ngày giờ | [features.js](../e2e/features.js) |
| `npm run test:kitchen` | Luồng tab Bếp | [kitchen.js](../e2e/kitchen.js) |

Các bộ test trình duyệt chạy trên máy chủ thử `server/` với giao diện `web/`; chúng không kiểm các trang Next.js (`/lich`, `/thong-ke`, `/gioi-thieu`, `/lien-he`). Bốn trang này kiểm bằng mục 1.5 và ảnh ở mục 2.

CI: [GitHub Actions](https://github.com/Kaiser-2504/Project_Remi/actions/workflows/ci.yml). Job `browser` đang đặt `continue-on-error`, nên cần mở job này để xem từng bước, không chỉ nhìn dấu xanh của cả lượt chạy.

**Kết quả `npm test` (job `test` hoặc terminal)**

> 📷 _Dán ảnh vào đây_ (gợi ý tên file: `ci-npm-test.png`)

**Log job `browser`: e2e, responsive, features, kitchen**

> 📷 _Dán ảnh vào đây_ (gợi ý tên file: `ci-browser.png`)

## 4. Chỉ mục bằng chứng liên quan

| Mục | Bằng chứng | Còn cần bổ sung |
|---|---|---|
| 2c. Tương tác JavaScript | Mục 1 và 3 của tài liệu này | Điền kết quả các dòng ⬜ |
| 2d. Responsive | Mục 2 và 3 của tài liệu này | Ảnh giao diện hiện tại |
| 3c. Trang động đọc CSDL | [TRANG.md](TRANG.md), [pages.test.js](../lib/test/pages.test.js) | Kết quả mục 1.5, ảnh mục 2.3 và 2.4 |
| 4a. Lighthouse | [Report 5 màn](lighthouse/README.md) | Đo `/lich`, `/thong-ke` khi đã đăng nhập (ô bên dưới); sửa vấn đề hiệu năng trang chủ |
| 4b. Tracking, logging | [THEO-DOI.md](THEO-DOI.md), [ảnh GA Realtime](theo-doi/ga-realtime.png), [ảnh Sentry Issues](theo-doi/sentry-issues.png) | |
| 5a, 5b. Góp ý | [GOP-Y.md](GOP-Y.md) | |

### Lighthouse khi đã đăng nhập (mục 4a)

Đăng nhập, mở trang cần đo, vào DevTools → Lighthouse, chọn Navigation và Mobile, **bỏ chọn "Clear storage"**. Kiểm tra report đúng là màn có dữ liệu, không phải "Cần đăng nhập". Lưu report HTML vào `docs/lighthouse/` (đặt tên khác để không ghi đè report cũ).

| Trang | Performance | Accessibility | Best practices | SEO | Ngày đo |
|---|---|---|---|---|---|
| `/lich` (đã đăng nhập) | | | | | |
| `/thong-ke` (đã đăng nhập) | | | | | |

**Lighthouse `/lich`**

> 📷 _Dán ảnh vào đây_ (gợi ý tên file: `lighthouse-lich.png`)

**Lighthouse `/thong-ke`**

> 📷 _Dán ảnh vào đây_ (gợi ý tên file: `lighthouse-thong-ke.png`)