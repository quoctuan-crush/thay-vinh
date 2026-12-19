[Thư mục cha](../README.MD)

# src/backend/src/infrastructure/database/

Quản lý vòng đời kết nối Mongoose và MongoDB cục bộ hoặc bên ngoài.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`database.module.ts`](database.module.ts) | Cung cấp một MongoStore cho các mô-đun cần dùng dữ liệu. |
| [`mongo.service.ts`](mongo.service.ts) | Chọn kho ngoài hoặc MongoDB cục bộ, kiểm tra replica set, khởi tạo hai bộ sưu tập và đóng tiến trình do ứng dụng quản lý. |
