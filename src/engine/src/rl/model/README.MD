[Thư mục cha](../README.MD)

# src/engine/src/rl/model/

Kiến trúc mạng và cách kiểm tra phiên bản trọng số trước khi dùng.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`network.ts`](network.ts) | AttentionDqn tạo điểm Q cho từng đề xuất. observation() kiểm tra kích thước, kiểu dữ liệu và hành động dừng. |
| [`registry.ts`](registry.ts) | Đọc manifest, xác minh SHA-256 và kích thước trọng số. Ghi phiên bản khi huấn luyện đạt yêu cầu. |
