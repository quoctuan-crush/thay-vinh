[Thư mục cha](../README.MD)

# src/backend/

## Chức năng

Máy chủ NestJS nhận yêu cầu từ React, điều phối bộ giải và lưu lịch sử vào MongoDB.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`app/`](app/README.MD) | Khởi động phiên ExamDesk, mở cửa sổ trình duyệt và ghép các mô-đun NestJS. |
| [`src/`](src/README.MD) | Xử lý yêu cầu HTTP, quản lý phiên, chạy đợt xếp lịch và truy cập dữ liệu. |
| [`tests/`](tests/README.MD) | Kiểm tra các hàm nghiệp vụ, kết nối cơ sở dữ liệu và API của NestJS. |
| [`tsconfig.json`](tsconfig.json) | Cấu hình TypeScript cho ứng dụng, phần dùng chung và Deep RL. Kết quả biên dịch nằm dưới `dist/` ở gốc dự án. |
