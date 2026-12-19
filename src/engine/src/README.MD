[Thư mục cha](../README.MD)

# src/engine/src/

Nhận yêu cầu từ NestJS qua runtime và gọi các hàm nghiệp vụ độc lập với giao diện.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [intake/](intake/README.MD) | Đọc dữ liệu CSV, DIMACS và kiểm tra các dòng đăng ký. |
| [rl/](rl/README.MD) | Tinh chỉnh lịch hợp lệ bằng Double DQN với TensorFlow.js. Huấn luyện tách khỏi phiên xếp lịch. |
| [runtime/](runtime/README.MD) | Điểm vào cho tiến trình con và luồng tính toán. Đọc đầu vào, điều phối lượt và trả kết quả. |
| [scheduling/](scheduling/README.MD) | Dựng bài toán, tạo lịch gốc bằng một trong chín thuật toán và xác minh kết quả. |
