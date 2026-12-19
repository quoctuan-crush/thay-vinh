[Thư mục cha](../README.MD)

# src/backend/src/middleware/

## Chức năng

Kiểm tra yêu cầu cục bộ và gắn thông tin theo dõi vào phản hồi HTTP.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`local.ts`](local.ts) | `LocalMiddleware` kiểm tra yêu cầu cục bộ. `ApiErrors` chuẩn hóa phản hồi lỗi. |
| [`response.interceptor.ts`](response.interceptor.ts) | `ResponsePolicy` gắn mã yêu cầu và tiêu đề `X-Content-Type-Options` cho phản hồi. |
