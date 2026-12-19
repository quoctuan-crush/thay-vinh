[Thư mục cha](../README.MD)

# src/engine/tests/intake/

Kiểm thử định dạng tệp, quy tắc chung và công cụ dòng lệnh.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`intake.spec.ts`](intake.spec.ts) | Kiểm tra giao tiếp JSON, nhập nhiều tệp, bảng nhập tay, thông báo lỗi theo ô và danh sách 20.000 lượt đăng ký. |
| [`parsers.spec.ts`](parsers.spec.ts) | Kiểm tra STU/CRS, DIMACS, CSV, chuyển đổi an toàn và đối chiếu kết quả xuất theo môn và phòng. |
| [`shared.spec.ts`](shared.spec.ts) | Kiểm thử ngày nhuận, dấu tiếng Việt, mã và tên cột dùng chung. |
