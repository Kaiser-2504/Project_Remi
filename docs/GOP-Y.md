# Góp ý chéo giữa các nhóm (Task 5)

## 5a. Góp ý đã gửi cho nhóm khác

Theo dõi ở issue [#31](https://github.com/Kaiser-2504/Project_Remi/issues/31). Mỗi góp ý là một issue trên repo của nhóm được góp ý, gồm ưu điểm, vấn đề và đề xuất.

| Nhóm | Repo | Issue góp ý | Người đăng | Ngày | Nội dung chính |
|---|---|---|---|---|---|
| CaRảnh | [letuanlocc/basic_web](https://github.com/letuanlocc/basic_web) | [#77](https://github.com/letuanlocc/basic_web/issues/77) | @quangthong3005-ai | 26/11/2026 | Bản Next.js phụ thuộc bản triển khai thứ hai; các trang đều `'use client'`; thiếu trang Giới thiệu/Liên hệ; hai giao diện song song; chưa có video demo |
| NutriVN | [Tl4826/Myproject](https://github.com/Tl4826/Myproject) | [#42](https://github.com/Tl4826/Myproject/issues/42) | @quangthong3005-ai | 26/11/2026 | README chưa khớp code (Next.js, API đăng nhập); CSDL MySQL và nhật ký lưu `localStorage`; bảng `meals` thiếu `user_id`; thiếu trang Giới thiệu/Liên hệ; backend nằm ở nhánh chưa gộp |
| CaRảnh | [letuanlocc/basic_web](https://github.com/letuanlocc/basic_web) | [#112](https://github.com/letuanlocc/basic_web/issues/112) (UI/UX dùng thử) | @quangthong3005-ai | 29/11/2026 | Trang chủ hiện "0 việc" khi đang tải; ảnh đại diện thẻ việc chỉ hiện "["; "Địa điểm —" ở việc Online; nút ứng tuyển nằm cuối trang chi tiết; ô nhập lại mật khẩu trông như đã điền sẵn |
| NutriVN | [Tl4826/Myproject](https://github.com/Tl4826/Myproject) | [#100](https://github.com/Tl4826/Myproject/issues/100) (UI/UX dùng thử) | @quangthong3005-ai | 29/11/2026 | Link Vercel cũ trả 404; header rớt dòng trên điện thoại; icon emoji; chữ gợi ý khó đọc; dòng chữ về cấu hình OAuth; trang Liên hệ chưa có form gửi thật |

### Bảng 5a-2: Trao đổi hai chiều với nhóm bạn (29/11/2026)

Hai nhóm đã trả lời góp ý UI/UX của nhóm 2. Nhóm 2 mở lại bản chạy thật, đối chiếu từng mục và phản hồi lại trên chính issue đó (chỉ kiểm tra các trang công khai trên điện thoại).

| Nhóm | Issue | Nhóm bạn trả lời | Nhóm 2 đối chiếu bản chạy thật | Còn lại |
|---|---|---|---|---|
| CaRảnh | [#112](https://github.com/letuanlocc/basic_web/issues/112) | Xác nhận 3 mục sẽ sửa (trạng thái tải, "Làm việc từ xa", placeholder nhập lại mật khẩu); giải thích "Xem công việc" và "Việc làm mới nhất" cùng một nguồn dữ liệu; sửa trong [#115](https://github.com/letuanlocc/basic_web/pull/115) | Ảnh đại diện hiện "S" thay vì "["; "Địa điểm" hiện "Làm việc từ xa" | Ô nhập lại mật khẩu ở `/register` vẫn là "••••••••"; chưa bắt được dòng "Đang tải việc làm…" vì dữ liệu về rất nhanh. Đã nhắn lại nhóm kiểm tra |
| NutriVN | [#100](https://github.com/Tl4826/Myproject/issues/100) | Chấp nhận 6/6 mục; đã sửa header, icon SVG, tương phản, bỏ dòng OAuth, đổi thông tin liên hệ; form gửi email trực tiếp để ngoài phạm vi bản nộp | Trang Liên hệ không còn emoji, dòng OAuth, số Zalo/Facebook cá nhân; header một hàng ở 601px | Chưa đo lại header ở 375px và độ tương phản chữ gợi ý (tin theo bài kiểm thử tự động của nhóm) |

### Bảng 5b: Tiếp nhận và xử lý góp ý UI/UX từ nhóm bạn (Issue #55)

| STT | Nội dung góp ý từ nhóm bạn | Quyết định | Lý do / Hướng xử lý | Tình trạng |
| :-: | :--- | :---: | :--- | :---: |
| 1 | Thêm nút ẩn/hiện mật khẩu và gợi ý độ dài "Tối thiểu 8 ký tự" tại trang Đăng ký. | **Làm ngay** | Tránh người dùng gõ sai mật khẩu trên điện thoại khi không có ô nhập lại. | Đã hoàn thành (PR #58) |
| 2 | Bổ sung placeholder gợi ý vào ô nhập trang chủ; đổi nút "Thêm" rõ nghĩa. | **Làm ngay** | Giúp người dùng mới hiểu rõ công dụng tạo việc nhanh bằng AI; đổi nút thành "Tạo việc →". | Đã hoàn thành (PR #58) |
| 3 | Trùng lặp nhận thức giữa nút "Hẹn lịch" và tab "Lịch". | **Làm ngay** | Tránh nhầm lẫn giữa hành động nhanh (Action) và màn hình xem (View); đổi thành "Đặt lịch hẹn". | Đã hoàn thành (PR #58) |
| 4 | Thanh điều hướng 6 tab bị chật; icon "Lịch" và "Sắp tới" bị trùng biểu tượng. | **Làm ngay** | Đổi icon tab "Sắp tới" sang hình đồng hồ (Clock) để phân biệt rõ ràng trên màn hình nhỏ. | Đã hoàn thành (PR #58) |
| 5 | Thanh trượt Ngủ/Thức khó thao tác khi ngái ngủ; hướng kéo khó nhận biết. | **Backlog** | Cần thiết kế lại cơ chế chạm 1-tap kết hợp thông báo Toast; chuyển sang đợt cập nhật tính năng sau. | Đang chờ |
| 6 | Tích hợp dữ liệu giờ ngủ/thức dậy vào tab Lịch để xem và chỉnh sửa lại. | **Backlog** | Cần cập nhật schema lưu trữ và truy vấn timeline sự kiện; chuyển sang đợt cập nhật sau. | Đang chờ |


### Bảng 5b-2: Góp ý UI/UX từ nhóm NutriVN (Issue #76)

| STT | Nội dung góp ý | Quyết định | Lý do / Hướng xử lý | Tình trạng |
|---|---|---|---|---|
| 1 | Lịch trên mobile: chip việc thu thành vạch màu, ô ngày chưa có liên kết tới agenda của ngày; thiếu trạng thái trống. | Làm ngay | Thêm aria-label (ngày và số việc) cho từng ô ngày, liên kết tới agenda tương ứng; thêm empty state khi tháng chưa có việc. Kiểm tra ở 320px và 375px. | Đã xong (PR #81) |
| 2 | Sau đăng nhập, NeedLogin đưa về trang chủ, người dùng phải tự quay lại. | Làm ngay | Lưu đích nội bộ theo allowlist (/lich, /thong-ke), chặn chuyển hướng ra domain ngoài. | Đã xong (PR #80) |
| 3 | Form liên hệ chưa nói rõ mục đích dùng email. | Làm ngay | Thêm một câu ngắn đúng với cách nhóm thực sự xử lý dữ liệu, giữ nguyên hành vi hiện có của form. | Đã xong (PR #78) |

### Bảng 5b-3: Góp ý từ nhóm NoteSpace (Issue #74)

| STT | Nội dung góp ý | Quyết định | Lý do / Hướng xử lý | Tình trạng |
|---|---|---|---|---|
| 1 | Nút Hoàn tác khi đánh dấu xong việc lặp lại. | Backlog | Cần lưu trạng thái trước khi chuyển lịch (ngày hẹn và các mục đã tích) và phải khớp với cơ chế gộp đồng bộ nhiều thiết bị (dấu thời gian u), nên cần thiết kế riêng. | Đang chờ |
| 2 | Thông báo nhắc trước đếm cả mục đã tích, lệch với thẻ việc. | Làm ngay | Dùng cùng cách đếm như thẻ việc: chỉ đếm mục chưa tích, ghi tên mục còn thiếu. | Đã xong (PR #79) |
