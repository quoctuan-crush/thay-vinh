[Thư mục cha](../README.md)

# src/

## Chức năng

Mã TypeScript của React, NestJS, nhập liệu, chín thuật toán xếp lịch và Deep RL.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`backend/`](backend/README.MD) | Máy chủ NestJS nhận yêu cầu từ React, điều phối bộ giải và lưu lịch sử vào MongoDB. |
| [`frontend/`](frontend/README.MD) | Giao diện React và TypeScript cho phép nhập dữ liệu, cấu hình đợt thi, theo dõi tiến độ và xem lịch. |
| [`intake/`](intake/README.MD) | Nhập tệp và kiểm tra dữ liệu bằng TypeScript trước khi đưa lên giao diện hoặc chuyển sang bộ giải. |
| [`rl/`](rl/README.MD) | Huấn luyện và chạy mạng Double DQN bằng TensorFlow.js để chọn hành động cải thiện lịch. |
| [`shared/`](shared/README.MD) | Chứa kiểu TypeScript và các giới hạn mà giao diện, API và bộ giải dùng chung. |
| [`solver/`](solver/README.MD) | Bộ giải TypeScript xếp ca, ghép phòng và kiểm định lịch cho từng thuật toán và seed. |
