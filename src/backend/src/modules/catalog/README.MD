[Thư mục cha](../README.MD)

# src/backend/src/modules/catalog/

Cấp dữ liệu mẫu, đọc tệp và kiểm tra danh sách đăng ký.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`catalog.controller.ts`](catalog.controller.ts) | Xử lý GET /api/sample và POST /api/intake/parse, /api/intake/validate. |
| [`catalog.dto.ts`](catalog.dto.ts) | Mô tả tệp cần đọc và các dòng cần kiểm tra. |
| [`catalog.module.ts`](catalog.module.ts) | Đăng ký controller, service và các phụ thuộc của nhóm catalog. |
| [`catalog.service.ts`](catalog.service.ts) | Tạo dữ liệu mẫu và gọi EngineClient để đọc, kiểm tra dữ liệu nhập. |
