[Thư mục cha](../README.MD)

# src/solver/tests/unit/

## Chức năng

Kiểm tra quy tắc xếp lịch, kết quả tham chiếu của chín thuật toán và cơ chế giữ lịch gốc.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`parity.spec.ts`](parity.spec.ts) | So sánh mã băm của lịch, phân phòng và điểm phạt với 42 kết quả tham chiếu cho mỗi thuật toán. |
| [`policy.spec.ts`](policy.spec.ts) | Kiểm tra hành động dừng, mô hình hỏng, thời hạn và điều kiện chấp nhận lịch mới. |
| [`schedule.spec.ts`](schedule.spec.ts) | Kiểm tra xung đột, thời lượng, giới hạn thời gian, ghép phòng và đối chiếu EXACT với vét cạn. |
