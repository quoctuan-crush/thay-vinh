[Thư mục cha](../README.MD)

# src/frontend/src/features/scheduling/

Cấu hình thuật toán, bắt đầu hoặc hủy và nhận tiến độ xếp lịch.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`SchedulingPage.tsx`](SchedulingPage.tsx) | Chọn thuật toán, seed, giới hạn thời gian và Deep RL. Hiển thị tiến độ trong khi chạy. |
| [`scheduling.api.ts`](scheduling.api.ts) | Mở luồng xếp lịch hoặc gửi yêu cầu hủy đợt hiện tại. |
| [`summarize.ts`](summarize.ts) | Đếm cạnh xung đột, số chỗ và nhu cầu phòng máy trước khi chạy. |
| [`useScheduling.ts`](useScheduling.ts) | Kiểm tra cấu hình và xử lý từng sự kiện tiến độ, lỗi và kết quả. |
