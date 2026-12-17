[Thư mục cha](../README.MD)

# src/backend/src/

## Chức năng

Xử lý yêu cầu HTTP, quản lý phiên, chạy đợt xếp lịch và truy cập dữ liệu.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`controllers/`](controllers/README.MD) | Nhận yêu cầu HTTP, gọi dịch vụ tương ứng và gửi phản hồi hoặc luồng tiến độ. |
| [`dto/`](dto/README.MD) | Quy định kiểu dữ liệu, trường bắt buộc và giới hạn của từng yêu cầu gửi đến API. |
| [`infra/`](infra/README.MD) | Đọc cấu hình, quản lý kết nối MongoDB và trao đổi dữ liệu với các tiến trình bên ngoài. |
| [`middleware/`](middleware/README.MD) | Kiểm tra yêu cầu cục bộ và gắn thông tin theo dõi vào phản hồi HTTP. |
| [`repositories/`](repositories/README.MD) | Lưu và truy vấn đợt thi, lượt chạy và kết quả trong MongoDB. |
| [`schemas/`](schemas/README.MD) | Định nghĩa cấu trúc bản ghi và chỉ mục dùng khi lưu lịch sử. |
| [`services/`](services/README.MD) | Xử lý nghiệp vụ nhập liệu, xếp lịch, xuất CSV, quản lý phiên và lịch sử. |
| [`history.module.ts`](history.module.ts) | Ghép HistoryController, HistoryService, HistoryRepository và MongoStore. |
| [`scheduling.module.ts`](scheduling.module.ts) | Ghép SchedulingController, CatalogService và SolverService. Nhập HistoryModule để lưu kết quả. |
