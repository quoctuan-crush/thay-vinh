[Thư mục cha](../README.MD)

# src/frontend/src/features/validation/draft/

Kiểm tra các bảng đã chỉnh sửa, sức chứa và mâu thuẫn giữa những môn bị cố định ca.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`conflicts.ts`](conflicts.ts) | Phát hiện xung đột đăng ký, giảng viên, ca cố định và thiếu chỗ. |
| [`courses.ts`](courses.ts) | Kiểm tra mã, tên, sĩ số, đăng ký và miền ca của mỗi môn. |
| [`index.ts`](index.ts) | Tổng hợp lỗi theo bảng, hàng, ô và thống kê khả năng xếp lịch. |
| [`rooms.ts`](rooms.ts) | Tính giới hạn ghế theo phòng, số giám thị và từng ca. |
| [`slots.ts`](slots.ts) | Kiểm tra ngày, giờ, mã ca và số lượng ca từng ngày. |
