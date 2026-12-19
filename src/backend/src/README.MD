[Thư mục cha](../README.MD)

# src/backend/src/

Điểm vào của NestJS, mô-đun nghiệp vụ và kết nối với MongoDB, Engine.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [common/](common/README.MD) | Kiểm tra nguồn gửi, chuẩn hóa lỗi và phản hồi HTTP cho toàn bộ API. |
| [config/](config/README.MD) | Nạp cấu hình chạy từ YAML và các biến môi trường. |
| [desktop/](desktop/README.MD) | Khởi chạy, tìm lại và dừng phiên cục bộ trên Windows. |
| [infrastructure/](infrastructure/README.MD) | Kết nối API với hai tài nguyên bên ngoài luồng HTTP. |
| [modules/](modules/README.MD) | Năm nhóm chức năng của API. Mỗi nhóm chứa controller, service và kiểu yêu cầu của mình. |
| [`app.module.ts`](app.module.ts) | Ghép năm mô-đun nghiệp vụ, bộ kiểm tra DTO, bộ lọc lỗi và interceptor. |
| [`main.ts`](main.ts) | Tạo NestJS trên Express, cấu hình middleware, JSON, Swagger và tệp tĩnh. Mở cửa sổ sau khi máy chủ lắng nghe nếu chạy ở chế độ ứng dụng. Theo dõi điều kiện dừng phiên. |
