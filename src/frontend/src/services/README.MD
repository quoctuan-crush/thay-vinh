[Thư mục cha](../README.MD)

# src/frontend/src/services/

## Chức năng

Chuyển dữ liệu biểu mẫu thành yêu cầu HTTP và đọc phản hồi từ máy chủ.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`api.ts`](api.ts) | Dùng `fetch` gọi các đường dẫn dưới `/api/`, xử lý lỗi, đọc tiến độ và tải CSV. |
| [`catalog.ts`](catalog.ts) | `prepare()` kiểm tra bản nháp, chuẩn hóa ca và phòng rồi yêu cầu kiểm tra môn. `imported()` ghép dữ liệu từ tệp vào bản nháp. |
