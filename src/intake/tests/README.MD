[Thư mục cha](../README.MD)

# src/intake/tests/

## Chức năng

Kiểm tra việc nhập dữ liệu, báo lỗi theo dòng, chuyển đổi tệp và đối chiếu hai dạng CSV xuất ra.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`intake.spec.ts`](intake.spec.ts) | Kiểm tra giao tiếp JSON, nhập nhiều tệp, bảng nhập tay, thông báo lỗi theo ô và danh sách 20.000 lượt đăng ký. |
| [`parsers.spec.ts`](parsers.spec.ts) | Kiểm tra STU/CRS, DIMACS, CSV, chuyển đổi an toàn và đối chiếu kết quả xuất theo môn và phòng. |
