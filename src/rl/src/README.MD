[Thư mục cha](../README.MD)

# src/rl/src/

## Chức năng

Tính điểm Q cho các hành động, kiểm tra phiên bản mô hình và quản lý quá trình học.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`training/`](training/README.MD) | Tạo dữ liệu tổng hợp, huấn luyện Double DQN, chọn mô hình theo tập VAL và đánh giá trên tập TEST. |
| [`network.ts`](network.ts) | `AttentionDqn` tạo điểm Q cho từng đề xuất. `observation()` kiểm tra kích thước, kiểu dữ liệu và hành động dừng. |
| [`registry.ts`](registry.ts) | Đọc manifest, xác minh SHA-256 và kích thước trọng số. Ghi phiên bản khi huấn luyện đạt yêu cầu. |
