[Thư mục cha](../README.MD)

# src/solver/src/rl_policy/

## Chức năng

Kết nối lịch gốc với TensorFlow.js và chỉ thay lịch khi phương án mới hợp lệ, có điểm phạt thấp hơn.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`optimize.ts`](optimize.ts) | Nạp một mô hình cho mỗi đợt bật RL, chọn hành động và kiểm định lại lịch tốt nhất trước khi thay lịch gốc. |
