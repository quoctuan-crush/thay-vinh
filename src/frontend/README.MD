[Thư mục cha](../README.MD)

# src/frontend/

Giao diện React và TypeScript cho phép nhập dữ liệu, cấu hình đợt thi, theo dõi tiến độ và xem lịch.

Đọc [main.tsx](src/main.tsx) → [App](src/app/App.tsx) → [Layout](src/app/Layout.tsx). Từ một thao tác, lần theo màn hình, hook, phương thức của tính năng và [HTTP client](src/services/http-client.ts). Khi có tiến độ, [stream.ts](src/services/stream.ts) ghép dòng trước khi hook cập nhật Zustand.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [assets/](assets/README.MD) | Chứa hình ảnh, biểu tượng và giấy phép tài nguyên giao diện. |
| [src/](src/README.MD) | Điểm vào React, bố cục, tính năng, trạng thái Zustand và dịch vụ HTTP. |
| [tests/](tests/README.MD) | Kiểm tra thao tác trên giao diện, định dạng dữ liệu, biểu đồ và thông báo lỗi. |
| [`index.html`](index.html) | Tạo phần tử root, chọn giao diện sáng hoặc tối và nạp src/main.tsx. |
| [`tsconfig.json`](tsconfig.json) | Kiểm tra TypeScript, JSX và mã thử với strict cùng noImplicitAny. |
| [`vite.config.ts`](vite.config.ts) | Chọn thư mục gốc, tích hợp React và Tailwind CSS, xuất bản build vào dist/frontend. |
