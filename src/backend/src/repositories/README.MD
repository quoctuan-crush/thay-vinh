[Thư mục cha](../README.MD)

# src/backend/src/repositories/

## Chức năng

Lưu và truy vấn đợt thi, lượt chạy và kết quả trong MongoDB.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`history.repository.ts`](history.repository.ts) | `list()` liệt kê, `save()` ghi, `load()` đọc, `remove()` xóa. `digest()` tính mã băm để kiểm tra lần lưu lại. |
