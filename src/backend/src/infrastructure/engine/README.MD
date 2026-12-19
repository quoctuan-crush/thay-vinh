[Thư mục cha](../README.MD)

# src/backend/src/infrastructure/engine/

Chuyển yêu cầu sang tiến trình Engine và đọc phản hồi theo từng dòng.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`engine-client.service.ts`](engine-client.service.ts) | Mở tiến trình con cho nhập liệu, giải và kiểm định. Đọc trạng thái phiên bản RL. |
| [`engine.module.ts`](engine.module.ts) | Đăng ký EngineClient để NestJS có thể tiêm phụ thuộc. |
