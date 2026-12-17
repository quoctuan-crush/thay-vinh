[Thư mục cha](../README.MD)

# src/backend/app/

## Chức năng

Khởi động phiên ExamDesk, mở cửa sổ trình duyệt và ghép các mô-đun NestJS.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`app.module.ts`](app.module.ts) | Ghép hai module nghiệp vụ và đăng ký controller phiên, bộ lọc lỗi, interceptor và ValidationPipe. |
| [`launcher.ts`](launcher.ts) | Kiểm tra phiên hiện tại bằng PID và heartbeat. Tìm cổng, chạy tiến trình máy chủ và mở cửa sổ hoặc in URL. |
| [`main.ts`](main.ts) | Tạo NestJS trên Express, cấu hình middleware, JSON, Swagger và tệp tĩnh. Theo dõi điều kiện dừng phiên. |
