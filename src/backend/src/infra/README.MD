[Thư mục cha](../README.MD)

# src/backend/src/infra/

## Chức năng

Đọc cấu hình, quản lý kết nối MongoDB và trao đổi dữ liệu với các tiến trình bên ngoài.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`mongo.ts`](mongo.ts) | Chọn kết nối ngoài hoặc khởi động MongoDB cục bộ, kiểm tra thư mục dữ liệu và replica set, đóng tiến trình do ứng dụng quản lý. |
| [`settings.ts`](settings.ts) | Đọc `config.yaml`, biến môi trường, đường dẫn bản build và thư mục dữ liệu. |
| [`worker.ts`](worker.ts) | Mở tiến trình Node.js để nhập dữ liệu, giải hoặc kiểm tra lại lịch. Truyền JSON và chuyển kết quả về NestJS. |
