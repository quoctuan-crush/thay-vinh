[Thư mục cha](../README.MD)

# src/backend/tests/e2e/

## Chức năng

Kiểm tra các tuyến HTTP từ khi nhận yêu cầu đến khi trả dữ liệu cho giao diện.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`api.spec.ts`](api.spec.ts) | Kiểm tra tài liệu API, giới hạn đầu vào, truyền tiến độ, hủy đợt, phiên bản TensorFlow.js, lưu lại và xuất CSV. |
| [`frontend-api.spec.ts`](frontend-api.spec.ts) | Dùng mã gọi API của React để gửi yêu cầu đến NestJS, đọc NDJSON, thử lưu lại và kiểm tra hai CSV. |
| [`fixtures/`](fixtures/README.MD) | Chứa bốn CSV nhỏ dùng để tái hiện các khác biệt giữa giao diện và bộ giải. |
