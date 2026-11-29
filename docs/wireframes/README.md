# Wireframe Remi

Wireframe low-fi cho 5 màn chính và 3 trang phụ (Lịch tháng, Giới thiệu, Liên hệ), mỗi màn có 2 bản: **điện thoại** (dưới 640px, thanh điều hướng dưới) và **máy tính** (từ 1280px, thanh bên + cột phụ). Bản máy tính bảng nằm giữa hai bản này, xem bảng bố cục trong README gốc.

Số màu cam trên hình ứng với *Ghi chú hành vi* bên cạnh.

| Màn | Điện thoại | Máy tính | Đường dẫn trong app |
|---|---|---|---|
| Hôm nay | ![](hom-nay-mobile.svg) | ![](hom-nay-desktop.svg) | `/` |
| Lịch tháng | ![](lich-mobile.svg) | ![](lich-desktop.svg) | `/lich?thang=YYYY-MM` (trang Next.js) và `/?tab=cal` |
| Thói quen | ![](thoi-quen-mobile.svg) | ![](thoi-quen-desktop.svg) | `/?tab=habits` |
| Bếp | ![](bep-mobile.svg) | ![](bep-desktop.svg) | `/?tab=kitchen` |
| Thống kê | ![](thong-ke-mobile.svg) | ![](thong-ke-desktop.svg) | `/thong-ke` (trang Next.js) và `/?tab=stats` |
| Giới thiệu | ![](gioi-thieu-mobile.svg) | ![](gioi-thieu-desktop.svg) | `/gioi-thieu` (trang Next.js) |
| Liên hệ | ![](lien-he-mobile.svg) | ![](lien-he-desktop.svg) | `/lien-he` (trang Next.js + form) |

Các trang Next.js (`/lich`, `/gioi-thieu`, `/lien-he`) dùng thanh điều hướng ngang ở trên cùng (Ứng dụng, Lịch, Thống kê, Giới thiệu, Liên hệ), một cột nội dung và chân trang có liên kết Góp ý, giống bản chạy thật. Trên điện thoại thanh này xuống dòng và không có thanh tab dưới. Thanh bên (máy tính) và thanh tab dưới (điện thoại) chỉ còn ở ứng dụng chính `/`.

## Duyệt wireframe

- 26/11/2026: cả nhóm duyệt 5 màn chính ở issue [#22](https://github.com/Kaiser-2504/Project_Remi/issues/22), mỗi màn một người, comment theo mẫu (Màn, Khớp với app hiện tại, Nên sửa hoặc thêm, Đồng ý chốt).
- Góp ý ở #22 rằng app mặc định xem theo tháng dẫn tới wireframe **Lịch tháng**; Giới thiệu và Liên hệ cũng được vẽ sau đợt duyệt đó (PR #75).
- 29/11/2026: Lịch tháng, Giới thiệu, Liên hệ được vẽ lại theo thanh điều hướng thật của app (PR #97, có người duyệt khác tác giả approve).
- Chưa có comment duyệt riêng cho ba màn mới ở #22; đã đăng yêu cầu duyệt ở đó ngày 29/11/2026.

## Công cụ vẽ

Wireframe vẽ bằng mã: script Python `make_wireframes.py` sinh ra file SVG, không dùng Figma hay Adobe XD. Ưu điểm: sửa được qua PR như mã nguồn, xem lịch sử thay đổi trên GitHub. File gốc chính là script này.

## Sửa wireframe

Nội dung nằm trong `make_wireframes.py`, mỗi màn là một hàm. Sửa xong thì chạy:

```bash
python3 docs/wireframes/make_wireframes.py
```


## Lịch sử duyệt

Nhóm duyệt wireframe trên issue [#22](https://github.com/Kaiser-2504/Project_Remi/issues/22): mỗi thành viên comment góp ý cho màn mình phụ trách. Người tổng hợp (Nguyễn Quang Thông) chép kết quả vào bảng dưới, kèm link comment.

Ngày duyệt: 26/11/2026. Kết quả: 5/5 màn đã duyệt, Lịch cần bổ sung khung xem tháng.

| Màn | Người góp ý | Góp ý | Xử lý | Link comment |
|---|---|---|---|---|
| Hôm nay | @spector-255006 | Thêm trạng thái "Chưa có việc nào sắp tới" khi danh sách trống | Chốt; app đã có dòng này, bổ sung vào wireframe sau | [comment](https://github.com/Kaiser-2504/Project_Remi/issues/22#issuecomment-7184052948) |
| Lịch | @vubui240932-cell | Wireframe vẽ xem tuần, app mặc định xem tháng | Chốt có điều kiện: bổ sung khung xem tháng vào wireframe | [comment](https://github.com/Kaiser-2504/Project_Remi/issues/22#issuecomment-7183812691) |
| Thói quen | @quangthong3005-ai | Vẽ thêm trạng thái chưa có thói quen nào | Chốt | [comment](https://github.com/Kaiser-2504/Project_Remi/issues/22#issuecomment-7183827316) |
| Bếp | @Kaiser-2504 | Bản điện thoại nên vẽ rõ 4 mục con cuộn ngang | Chốt | [comment](https://github.com/Kaiser-2504/Project_Remi/issues/22#issuecomment-7183604817) |
| Thống kê | @tuyettran240929-cell | Ghi chú thêm trang `/thong-ke` (Next.js đọc CSDL) | Chốt; đã ghi ở bảng Khác biệt bên dưới | [comment](https://github.com/Kaiser-2504/Project_Remi/issues/22#issuecomment-7183799274) |

## Khác biệt giữa wireframe và app hiện tại

| Màn | Wireframe | App hiện tại |
|---|---|---|
| Lịch | Xem theo tuần, có nút Tuần/Ngày | Có thêm chế độ Tháng (mặc định), và trang Next.js `/lich` hiển thị tháng |
| Thói quen, Bếp | Route dự kiến `/thoi-quen`, `/bep` | Là tab trong trang chính, mở thẳng bằng `/?tab=habits`, `/?tab=kitchen` |
| Thống kê | Một màn trong app | Có thêm trang Next.js `/thong-ke` đọc từ CSDL |
| Hôm nay (chân trang) | Chưa vẽ chân trang | Cuối trang chính có hai liên kết **Giới thiệu** và **Liên hệ** (`.sitefoot`); trên máy tính nằm dưới cột phụ. Wireframe 3 trang phụ mới thêm chưa qua vòng duyệt ở issue #22 |
