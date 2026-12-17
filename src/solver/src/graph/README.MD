[Thư mục cha](../README.MD)

# src/solver/src/graph/

## Chức năng

Dựng đồ thị xung đột và phát hiện nhóm môn thiếu ca hoặc thiếu tài nguyên.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`bounds.ts`](bounds.ts) | Phát hiện xung đột ca bắt buộc, thiếu tài nguyên và nhóm môn có quá ít ca cho phép. |
| [`conflicts.ts`](conflicts.ts) | Tạo cạnh giữa các môn có sinh viên chung, cùng giảng viên hoặc xung đột khai báo. Chỉ sinh viên chung tạo trọng số. |
