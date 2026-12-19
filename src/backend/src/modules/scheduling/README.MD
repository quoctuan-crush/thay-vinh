[Thư mục cha](../README.MD)

# src/backend/src/modules/scheduling/

Tạo, theo dõi và hủy đợt xếp lịch, phát tiến độ qua NDJSON.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`scheduling.controller.ts`](scheduling.controller.ts) | Nhận yêu cầu chạy hoặc hủy, trả từng sự kiện theo định dạng NDJSON. |
| [`scheduling.dto.ts`](scheduling.dto.ts) | Nhận danh mục kèm cấu hình giải tùy chọn. |
| [`scheduling.module.ts`](scheduling.module.ts) | Đăng ký controller, service và các phụ thuộc của nhóm scheduling. |
| [`scheduling.service.ts`](scheduling.service.ts) | Kiểm tra giới hạn lượt, mở bộ giải, phát tiến độ, xử lý hủy và chuyển kết quả tới HistoryService. |
