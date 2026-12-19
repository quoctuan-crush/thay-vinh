[Thư mục cha](../README.MD)

# src/engine/src/rl/

Tinh chỉnh lịch hợp lệ bằng Double DQN với TensorFlow.js. Huấn luyện tách khỏi phiên xếp lịch.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [environment/](environment/README.MD) | Tạo quan sát, lọc hành động và tính phần thưởng khi đổi lịch. |
| [inference/](inference/README.MD) | Dùng mô hình đã huấn luyện để chọn hành động và giữ lịch tốt nhất hợp lệ. |
| [model/](model/README.MD) | Kiến trúc mạng và cách kiểm tra phiên bản trọng số trước khi dùng. |
| [training/](training/README.MD) | Sinh dữ liệu, huấn luyện, chọn mô hình trên VAL và đánh giá trên TEST. |
