[Thư mục cha](../README.MD)

# src/frontend/src/features/import/

Đọc, xem trước và sửa tệp đang chờ nhập.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`FileEditor.tsx`](FileEditor.tsx) | Hiển thị từng dòng tệp gốc và bản xem trước, cho phép sửa nội dung. |
| [`ImportPage.config.ts`](ImportPage.config.ts) | Nhãn, định dạng và màu nhận diện của bốn vùng nhập tệp. |
| [`ImportPage.tsx`](ImportPage.tsx) | Chọn tệp nguồn và xem mẫu để nhập môn, ca, phòng, xung đột. |
| [`IssueList.tsx`](IssueList.tsx) | Lọc lỗi của các tệp đã chọn theo mức độ và chuyển tới dòng liên quan. |
| [`Templates.tsx`](Templates.tsx) | Tải mẫu môn, đăng ký, ca và phòng dưới dạng CSV. |
| [`useFileReview.ts`](useFileReview.ts) | Điều phối xem trước, chọn dòng và sửa tệp trước khi nhập. |
| [`useImport.ts`](useImport.ts) | Đọc và phân loại tệp, giữ bản chờ, gọi API nhập dữ liệu rồi đưa kết quả vào bảng. |
