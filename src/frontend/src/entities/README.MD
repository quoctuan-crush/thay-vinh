[Thư mục cha](../README.MD)

# src/frontend/src/entities/

## Chức năng

Quản lý dữ liệu đang chỉnh sửa, định dạng hiển thị và thông báo lỗi.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`diagnostics.ts`](diagnostics.ts) | Kiểm tra tệp trước khi nhập, phát hiện bất thường trong bản nháp, gợi ý sửa và xuất danh sách lỗi. |
| [`format.ts`](format.ts) | Tách mã và seed, đổi định dạng ngày, nhận dạng tệp và tải dữ liệu xuống. |
| [`store.ts`](store.ts) | `useDesk` giữ bản nháp, cấu hình, tệp chờ, tiến độ, kết quả và các đợt chưa lưu được. |
