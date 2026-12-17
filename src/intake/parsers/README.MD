[Thư mục cha](../README.MD)

# src/intake/parsers/

## Chức năng

Đọc môn thi, đăng ký, ca, phòng và đồ thị xung đột từ CSV, STU/CRS và DIMACS.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`csv.ts`](csv.ts) | Tách cột theo dấu phẩy hoặc chấm phẩy, xử lý dấu ngoặc kép và giữ số dòng bắt đầu của từng bản ghi. |
| [`dimacs.ts`](dimacs.ts) | Đọc khai báo đỉnh và cạnh trong tệp COL. Ghép cạnh xung đột vào môn hoặc tạo bản nháp khi chỉ có đồ thị. |
| [`registrations.ts`](registrations.ts) | Gộp đăng ký theo môn, đối chiếu sĩ số, xử lý số đỉnh và kiểm tra dữ liệu nhập tay. |
| [`resources.ts`](resources.ts) | Kiểm tra ngày giờ, số giám thị, số phòng, sức chứa, phòng máy và các ca mở phòng. |
| [`stu-crs.ts`](stu-crs.ts) | Đọc danh sách môn theo sinh viên từ STU rồi đối chiếu mã môn và sĩ số trong CRS. |
