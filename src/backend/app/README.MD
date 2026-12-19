[Thư mục cha](../README.MD)

# src/backend/app/

## Chức năng

Khởi động phiên ExamDesk, mở cửa sổ trình duyệt và ghép các mô-đun NestJS.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`app.module.ts`](app.module.ts) | Ghép hai module nghiệp vụ và đăng ký controller phiên, bộ lọc lỗi, interceptor và ValidationPipe. |
| [`launcher.ts`](launcher.ts) | Kiểm tra phiên bằng PID và heartbeat. Mở lại cửa sổ của phiên cũ hoặc chọn cổng và khởi động máy chủ. In URL khi chạy với --no-browser. |
| [`main.ts`](main.ts) | Tạo NestJS trên Express, cấu hình middleware, JSON, Swagger và tệp tĩnh. Mở cửa sổ sau khi máy chủ lắng nghe nếu chạy ở chế độ ứng dụng. Theo dõi điều kiện dừng phiên. |
| [`window.ts`](window.ts) | Mở cửa sổ ExamDesk. Trên Windows, Koffi chọn biểu tượng theo DPI cho đúng tiến trình Edge hoặc Chrome. Nếu thiếu Koffi, trình duyệt dùng logo SVG. |
