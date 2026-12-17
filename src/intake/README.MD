[Thư mục cha](../README.MD)

# src/intake/

## Chức năng

Nhập tệp và kiểm tra dữ liệu bằng TypeScript trước khi đưa lên giao diện hoặc chuyển sang bộ giải.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`parsers/`](parsers/README.MD) | Đọc môn thi, đăng ký, ca, phòng và đồ thị xung đột từ CSV, STU/CRS và DIMACS. |
| [`tests/`](tests/README.MD) | Kiểm tra việc nhập dữ liệu, báo lỗi theo dòng, chuyển đổi tệp và đối chiếu hai dạng CSV xuất ra. |
| [`check-exports.ts`](check-exports.ts) | Đối chiếu lịch theo môn và lịch theo phòng với danh sách đăng ký, ca thi và sức chứa. |
| [`convert.ts`](convert.ts) | Chuyển cặp STU/CRS thành CSV đăng ký hoặc chuyển đồ thị COL thành JSON. |
| [`intake.ts`](intake.ts) | Nhận yêu cầu nhập tệp hoặc kiểm tra bảng, ghép dữ liệu và trả kết quả theo cấu trúc dùng chung. |
| [`validation.ts`](validation.ts) | Kiểm tra mã, số nguyên và danh sách mã. Gắn nguồn, số dòng, tên trường và mã lỗi cho dữ liệu sai. |
| [`worker.ts`](worker.ts) | Nhận JSON từ NestJS qua đầu vào chuẩn và trả một dòng JSON chứa dữ liệu hoặc lỗi. |
