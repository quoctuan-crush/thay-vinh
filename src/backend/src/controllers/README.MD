[Thư mục cha](../README.MD)

# src/backend/src/controllers/

## Chức năng

Nhận yêu cầu HTTP, gọi dịch vụ tương ứng và gửi phản hồi hoặc luồng tiến độ.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`history.controller.ts`](history.controller.ts) | Danh sách lịch sử, mở đợt, xóa đợt và thử lưu lại. |
| [`scheduling.controller.ts`](scheduling.controller.ts) | Dữ liệu mẫu, nhập dữ liệu, điều phối luồng xếp lịch, hủy và xuất CSV. |
| [`session.controller.ts`](session.controller.ts) | Khởi tạo phiên, nhận nhịp hoạt động, ghi nhận đóng cửa sổ và yêu cầu dừng. |
