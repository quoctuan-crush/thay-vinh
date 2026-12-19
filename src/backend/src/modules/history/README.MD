[Thư mục cha](../README.MD)

# src/backend/src/modules/history/

Ghi một đợt, thử lưu lại khi mất kết nối và truy vấn hai collection của lịch sử.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`history.controller.ts`](history.controller.ts) | Danh sách lịch sử, mở đợt, xóa đợt và thử lưu lại. |
| [`history.dto.ts`](history.dto.ts) | Kiểm tra mã đợt, cấu hình, danh sách lượt và trạng thái khi lưu lại. |
| [`history.module.ts`](history.module.ts) | Đăng ký controller, service và các phụ thuộc của nhóm history. |
| [`history.repository.ts`](history.repository.ts) | Lưu mỗi đợt cùng các lượt trong một giao dịch. Sắp lịch sử mới nhất trước, kiểm tra số lượt, mã đợt và thứ tự khi mở, lưu lại hoặc xóa. |
| [`history.schema.ts`](history.schema.ts) | Khai báo native_history và native_runs, gồm chi tiết điểm phạt tùy chọn cho lịch mới. |
| [`history.service.ts`](history.service.ts) | Đối chiếu cấu hình, lượt và trạng thái. Khi nhận gói lưu lại từ React, kiểm tra lịch và điểm trước khi ghi. |
