[Thư mục cha](../README.MD)

# src/backend/src/repositories/

## Chức năng

Lưu và truy vấn đợt thi, lượt chạy và kết quả trong MongoDB.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`history.repository.ts`](history.repository.ts) | Lưu mỗi đợt cùng các lượt trong một giao dịch. Sắp lịch sử mới nhất trước, kiểm tra số lượt, mã đợt và thứ tự khi mở, lưu lại hoặc xóa. |
