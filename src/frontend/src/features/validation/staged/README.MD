[Thư mục cha](../README.MD)

# src/frontend/src/features/validation/staged/

Kiểm tra từng tệp theo thứ tự ca, phòng, đăng ký và đồ thị trước khi nhập vào bảng.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`courses.ts`](courses.ts) | Kiểm tra tiêu đề CSV và đối chiếu môn với đăng ký sinh viên. |
| [`graph.ts`](graph.ts) | Kiểm tra dạng DIMACS và số đỉnh đối chiếu với số môn. |
| [`index.ts`](index.ts) | Thu thập lỗi theo tệp và cảnh báo khi không có phòng máy phù hợp. |
| [`rooms.ts`](rooms.ts) | Kiểm tra phòng, tòa nhà, sức chứa và danh sách ca mở. |
| [`slots.ts`](slots.ts) | Lập danh sách mã ca hợp lệ trước khi kiểm tra các tệp khác. |
