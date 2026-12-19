[Thư mục cha](../README.md)

# src/

Bốn phần của ExamDesk dùng chung một dự án TypeScript. Mở frontend để theo dõi thao tác, backend để tìm endpoint, engine để đọc thuật toán và shared để xem dữ liệu trao đổi.

## Một lần bấm Xếp lịch

1. [Header](frontend/src/app/Header.tsx) gọi [useScheduling](frontend/src/features/scheduling/useScheduling.ts). React gửi danh mục và cấu hình đến `POST /api/solve/stream`.
2. [SchedulingController](backend/src/modules/scheduling/scheduling.controller.ts) tiếp nhận yêu cầu. [SchedulingService](backend/src/modules/scheduling/scheduling.service.ts) tạo mã đợt rồi gọi [EngineClient](backend/src/infrastructure/engine/engine-client.service.ts).
3. [Engine](engine/src/runtime/solve-batch.ts) dựng đồ thị, chia lượt thử, phân phòng, kiểm định và tinh chỉnh nếu bật Deep RL. Tiến độ trở về qua `stdout` rồi NDJSON.
4. [HistoryRepository](backend/src/modules/history/history.repository.ts) ghi đợt và lượt trong một giao dịch. React nhận kết quả kèm trạng thái lưu, cập nhật Zustand và mở [màn hình kết quả](frontend/src/features/results/ResultsPage.tsx).

[Kiểu dữ liệu](shared/contracts/README.MD) · [Lưu đồ 48 bước](../docs/architecture/luong-xep-lich-thi.html) · [Báo cáo](../docs/REPORT.md)

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [backend/](backend/README.MD) | Máy chủ NestJS nhận yêu cầu từ React, điều phối bộ giải và lưu lịch sử vào MongoDB. |
| [engine/](engine/README.MD) | Khối xử lý TypeScript dùng Node.js cho nhập liệu, xếp lịch, kiểm định và Deep RL. |
| [frontend/](frontend/README.MD) | Giao diện React và TypeScript cho phép nhập dữ liệu, cấu hình đợt thi, theo dõi tiến độ và xem lịch. |
| [shared/](shared/README.MD) | Hợp đồng dữ liệu, giới hạn và quy tắc thuần TypeScript dùng chung giữa React, NestJS và Engine. |
