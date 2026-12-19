[Thư mục cha](../README.MD)

# src/backend/

Máy chủ NestJS nhận yêu cầu từ React, điều phối bộ giải và lưu lịch sử vào MongoDB.

Bắt đầu từ [main.ts](src/main.ts) và [AppModule](src/app.module.ts). Tìm endpoint theo [nhóm nghiệp vụ](src/modules/README.MD). Controller nhận DTO, service xử lý và nhóm lịch sử ghi MongoDB. Xem [danh mục API](../../docs/REPORT.md#muc-07).

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [src/](src/README.MD) | Điểm vào của NestJS, mô-đun nghiệp vụ và kết nối với MongoDB, Engine. |
| [tests/](tests/README.MD) | Kiểm tra các hàm nghiệp vụ, kết nối cơ sở dữ liệu và API của NestJS. |
| [`tsconfig.json`](tsconfig.json) | Dùng NodeNext để biên dịch NestJS, bộ giải, nhập liệu, phần dùng chung và Deep RL vào dist/. TypeScript tự chọn cách tìm mô-đun theo NodeNext. |
| [`tsconfig.test.json`](tsconfig.test.json) | Kế thừa kiểm tra kiểu nghiêm ngặt của backend. Jest dùng CommonJS để chạy các bài thử TypeScript. Lệnh tsc kiểm tra cấu hình này không ghi tệp vào dist/. |
