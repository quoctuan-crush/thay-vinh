[Thư mục cha](../README.MD)

# src/backend/src/middleware/

## Chức năng

Kiểm tra yêu cầu cục bộ và gắn thông tin theo dõi vào phản hồi HTTP.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`local.ts`](local.ts) | Chứa `LocalMiddleware`, `HistoryGuard` và bộ lọc lỗi `ApiErrors`. |
| [`response.interceptor.ts`](response.interceptor.ts) | `ResponsePolicy` gắn mã yêu cầu và tiêu đề `X-Content-Type-Options` cho phản hồi. |
