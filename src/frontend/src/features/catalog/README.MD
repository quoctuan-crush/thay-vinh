[Thư mục cha](../README.MD)

# src/frontend/src/features/catalog/

Chỉnh môn, ca và phòng. Chuyển bản nháp thành danh mục có kiểu dữ liệu chuẩn.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`Editor.config.ts`](Editor.config.ts) | Định nghĩa cột và trường mã của ba bảng nhập liệu. |
| [`Editor.tsx`](Editor.tsx) | Chỉnh bảng môn, ca hoặc phòng theo chế độ đang chọn. |
| [`EditorIssues.tsx`](EditorIssues.tsx) | Lọc lỗi theo bảng và chuyển con trỏ tới dòng cần sửa. |
| [`EditorTable.tsx`](EditorTable.tsx) | Hiển thị các dòng trong trang hiện tại và tô ô sai. |
| [`EditorToolbar.tsx`](EditorToolbar.tsx) | Chọn công cụ cho từng bảng, thêm dòng hoặc xem cảnh báo. |
| [`Planner.tsx`](Planner.tsx) | Sinh nhiều ca từ ngày đầu, số ngày, các mốc giờ, số phòng và giám thị. |
| [`catalog.api.ts`](catalog.api.ts) | Lấy mẫu và gửi tệp hoặc bảng đăng ký cho NestJS kiểm tra. |
| [`catalog.service.ts`](catalog.service.ts) | prepare() kiểm tra bản nháp, chuẩn hóa ca và phòng rồi yêu cầu kiểm tra môn. imported() ghép dữ liệu từ tệp vào bản nháp. |
| [`useEditor.ts`](useEditor.ts) | Quản lý dòng đang chọn, tìm kiếm, phân trang và cập nhật bản nháp. |
