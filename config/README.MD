[Thư mục cha](../README.md)

# config/

## Chức năng

Chứa tham số huấn luyện, cách chia dữ liệu và các phiên bản mô hình RL.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`manifests/`](manifests/README.MD) | Quy định nguồn dữ liệu tổng hợp dành riêng cho huấn luyện, chọn mô hình và kiểm thử. |
| [`registry/`](registry/README.MD) | Lưu trọng số mạng và thông tin xác minh phiên bản được phép dùng khi xếp lịch. |
| [`training.json`](training.json) | Đặt seed, số tập học, cỡ nhóm mẫu, tốc độ học, hệ số chiết khấu và lịch đánh giá. |
