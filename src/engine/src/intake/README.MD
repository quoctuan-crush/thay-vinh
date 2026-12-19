[Thư mục cha](../README.MD)

# src/engine/src/intake/

Đọc dữ liệu CSV, DIMACS và kiểm tra các dòng đăng ký.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [parsers/](parsers/README.MD) | Đọc môn thi, đăng ký, ca, phòng và đồ thị xung đột từ CSV, STU/CRS và DIMACS. |
| [`intake.ts`](intake.ts) | Nhận yêu cầu nhập tệp hoặc kiểm tra bảng, ghép dữ liệu và trả kết quả theo cấu trúc dùng chung. |
| [`validation.ts`](validation.ts) | Kiểm tra mã, số nguyên và danh sách mã. Gắn nguồn, số dòng, tên trường và mã lỗi cho dữ liệu sai. |
