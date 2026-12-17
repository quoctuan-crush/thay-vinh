[Thư mục cha](../README.MD)

# src/frontend/

## Chức năng

Giao diện React và TypeScript cho phép nhập dữ liệu, cấu hình đợt thi, theo dõi tiến độ và xem lịch.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`assets/`](assets/README.MD) | Chứa hình ảnh, biểu tượng và giấy phép tài nguyên giao diện. |
| [`src/`](src/README.MD) | Ghép các màn hình, quản lý trạng thái biểu mẫu và gửi yêu cầu tới NestJS. |
| [`tests/`](tests/README.MD) | Kiểm tra thao tác trên giao diện, định dạng dữ liệu, biểu đồ và thông báo lỗi. |
| [`index.html`](index.html) | Tạo phần tử `root`, chọn giao diện sáng hoặc tối và nạp `src/app.tsx`. |
| [`tsconfig.json`](tsconfig.json) | Kiểm tra TypeScript, JSX và mã thử với `strict` cùng `noImplicitAny`. |
| [`vite.config.ts`](vite.config.ts) | Chọn thư mục gốc, tích hợp React và Tailwind CSS, xuất bản build vào `dist/frontend`. |
