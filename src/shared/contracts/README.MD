[Thư mục cha](../README.MD)

# src/shared/contracts/

Mô tả kiểu dữ liệu qua ranh giới giữa giao diện, API và bộ giải.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`api.types.ts`](api.types.ts) | Mô tả trạng thái kết nối, lỗi và ba kiểu sự kiện trên luồng NDJSON. |
| [`catalog.types.ts`](catalog.types.ts) | Phân biệt dữ liệu nhập từ giao diện, danh mục chuẩn và kết quả đọc tệp. |
| [`history.types.ts`](history.types.ts) | Dữ liệu gửi khi lưu lại và thông tin tóm tắt lịch sử. |
| [`index.ts`](index.ts) | Tập hợp các kiểu và hằng số công khai cho ba phần của ứng dụng. |
| [`scheduling.types.ts`](scheduling.types.ts) | Cấu hình, lịch thi, số lần vi phạm từng tiêu chí và kết quả mỗi lượt. |
