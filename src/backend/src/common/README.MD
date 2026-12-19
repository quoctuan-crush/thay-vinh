[Thư mục cha](../README.MD)

# src/backend/src/common/

Kiểm tra nguồn gửi, chuẩn hóa lỗi và phản hồi HTTP cho toàn bộ API.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`api-exception.filter.ts`](api-exception.filter.ts) | Chuyển ngoại lệ NestJS thành phản hồi lỗi thống nhất. |
| [`local.middleware.ts`](local.middleware.ts) | Kiểm tra Host và Origin, tắt bộ nhớ đệm cho yêu cầu cục bộ. |
| [`request.dto.ts`](request.dto.ts) | Kiểm tra cấu trúc danh mục và cấu hình dùng chung cho xếp lịch, lưu lại và xuất tệp. |
| [`response.interceptor.ts`](response.interceptor.ts) | ResponsePolicy gắn mã yêu cầu và tiêu đề X-Content-Type-Options cho phản hồi. |
