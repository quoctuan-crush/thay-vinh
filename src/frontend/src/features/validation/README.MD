[Thư mục cha](../README.MD)

# src/frontend/src/features/validation/

Kiểm tra dữ liệu trên giao diện. Đọc staged cho tệp chờ nhập, draft cho bảng đã nhập.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [draft/](draft/README.MD) | Kiểm tra các bảng đã chỉnh sửa, sức chứa và mâu thuẫn giữa những môn bị cố định ca. |
| [staged/](staged/README.MD) | Kiểm tra từng tệp theo thứ tự ca, phòng, đăng ký và đồ thị trước khi nhập vào bảng. |
| [`DraftIssues.tsx`](DraftIssues.tsx) | Hiện lỗi của bảng và dẫn tới ô cần sửa. |
| [`FileIssues.tsx`](FileIssues.tsx) | Xem lỗi theo từng tệp, bản xem trước và nội dung nguồn. |
| [`HealthOverview.tsx`](HealthOverview.tsx) | Tóm tắt mức sẵn sàng, số lỗi và cảnh báo của bộ dữ liệu. |
| [`ValidationPage.config.ts`](ValidationPage.config.ts) | Nhãn của bốn loại tệp tại màn hình kiểm tra. |
| [`ValidationPage.tsx`](ValidationPage.tsx) | Hiển thị lỗi, cảnh báo và vị trí dữ liệu cần sửa. |
| [`auto-fix.ts`](auto-fix.ts) | Chuẩn hóa một số trường có thể sửa an toàn trên tệp hoặc bản nháp. |
| [`csv.ts`](csv.ts) | Đọc CSV theo dòng vật lý, kiểm tra danh sách mã và thoát ký tự đặc biệt. |
| [`diagnostics.ts`](diagnostics.ts) | Tập hợp các hàm kiểm tra, xem trước, sửa và xuất lỗi. |
| [`export.ts`](export.ts) | Tạo CSV báo cáo lỗi đầu vào và cảnh báo. |
| [`preview.ts`](preview.ts) | Tạo bảng xem trước, giữ số dòng của tệp gốc. |
| [`selectors.ts`](selectors.ts) | Chia sẻ báo cáo cho cùng bản nháp và tệp, tính lại khi dữ liệu thay đổi. |
| [`useValidation.ts`](useValidation.ts) | Điều phối lọc lỗi, xem trước, tự sửa và xuất báo cáo kiểm tra. |
| [`validation.types.ts`](validation.types.ts) | Khai báo kiểu lỗi, báo cáo và ngữ cảnh cho từng phép kiểm tra. |
