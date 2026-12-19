[Thư mục cha](../README.MD)

# src/engine/

Khối xử lý TypeScript dùng Node.js cho nhập liệu, xếp lịch, kiểm định và Deep RL.

NestJS gửi JSON qua `stdin`. [runtime](src/runtime/README.MD) nhận đầu vào và trả kết quả qua `stdout`. Bộ giải và mô hình chạy trong tiến trình Node.js. [Huấn luyện](src/rl/training/README.MD) chạy riêng.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [src/](src/README.MD) | Nhận yêu cầu từ NestJS qua runtime và gọi các hàm nghiệp vụ độc lập với giao diện. |
| [tests/](tests/README.MD) | Kiểm thử Jest cho nhập liệu, bộ giải và Deep RL. |
