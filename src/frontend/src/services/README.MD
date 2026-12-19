[Thư mục cha](../README.MD)

# src/frontend/src/services/

Gửi HTTP và giải mã sự kiện NDJSON cho các nhóm tính năng.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`api.ts`](api.ts) | Tập hợp các phương thức API của từng tính năng thành một đối tượng. |
| [`http-client.ts`](http-client.ts) | Gọi fetch, mã hóa JSON và chuyển phản hồi HTTP lỗi thành ApiError. |
| [`stream.ts`](stream.ts) | Giải mã từng đoạn UTF-8 và ghép các dòng NDJSON thành sự kiện. |
