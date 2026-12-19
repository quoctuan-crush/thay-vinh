[Thư mục cha](../README.MD)

# src/backend/src/modules/export/

Kiểm định một lịch trước khi xuất CSV theo môn hoặc theo phòng.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`export.controller.ts`](export.controller.ts) | Nhận POST /api/export/csv và đặt tên tệp tải xuống. |
| [`export.dto.ts`](export.dto.ts) | Nhận một lịch và tùy chọn xuất theo phòng hoặc môn. |
| [`export.module.ts`](export.module.ts) | Đăng ký controller, service và các phụ thuộc của nhóm export. |
| [`export.service.ts`](export.service.ts) | Kiểm định lịch, bảo vệ ô CSV và tách dữ liệu theo môn hoặc phòng. |
