[Thư mục cha](../README.MD)

# src/shared/

Hợp đồng dữ liệu, giới hạn và quy tắc thuần TypeScript dùng chung giữa React, NestJS và Engine.

Kiểu TypeScript mô tả dữ liệu khi biên dịch. DTO và Engine vẫn kiểm tra dữ liệu thực nhận. Ví dụ, `Run.penaltyBreakdown` có thể vắng mặt khi đọc lịch cũ.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [constants/](constants/README.MD) | Nguồn chung cho danh sách thuật toán, giới hạn và cấu hình mặc định. |
| [contracts/](contracts/README.MD) | Mô tả kiểu dữ liệu qua ranh giới giữa giao diện, API và bộ giải. |
| [validation/](validation/README.MD) | Chuẩn hóa mã, tên giảng viên, ngày thi và tiêu đề CSV. |
| [`penalty.ts`](penalty.ts) | Áp dụng bốn trọng số cho các số đếm đã kiểm định để bộ giải và biểu đồ dùng cùng công thức. |
