[Thư mục cha](../README.MD)

# src/backend/src/schemas/

## Chức năng

Định nghĩa cấu trúc bản ghi và chỉ mục dùng khi lưu lịch sử.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`history.ts`](history.ts) | Khai báo hai schema, tạo `native_history` và `native_runs` nếu thiếu. Chỉ mục duy nhất theo `batchId` và `ordinal` ngăn trùng thứ tự trong một đợt. |
