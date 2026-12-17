[Thư mục cha](../README.MD)

# src/backend/src/services/

## Chức năng

Xử lý nghiệp vụ nhập liệu, xếp lịch, xuất CSV, quản lý phiên và lịch sử.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`catalog.service.ts`](catalog.service.ts) | Tạo dữ liệu mẫu, đối chiếu lịch rồi xuất CSV theo môn hoặc phòng. |
| [`history.service.ts`](history.service.ts) | Đối chiếu cấu hình, lượt và trạng thái. Khi nhận gói lưu lại từ React, kiểm tra lịch và điểm trước khi ghi. |
| [`session.service.ts`](session.service.ts) | Theo dõi heartbeat, đóng cửa sổ, yêu cầu dừng và trạng thái sẵn sàng của MongoDB và RL. |
| [`solver.service.ts`](solver.service.ts) | Điều phối nhập liệu và xếp lịch, chuyển tiến độ, hủy đợt và lưu kết quả qua dịch vụ lịch sử. |
