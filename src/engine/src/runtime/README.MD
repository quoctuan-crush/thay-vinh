[Thư mục cha](../README.MD)

# src/engine/src/runtime/

Điểm vào cho tiến trình con và luồng tính toán. Đọc đầu vào, điều phối lượt và trả kết quả.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`intake.worker.ts`](intake.worker.ts) | Nhận JSON từ NestJS qua đầu vào chuẩn và trả một dòng JSON chứa dữ liệu hoặc lỗi. |
| [`solve-batch.ts`](solve-batch.ts) | Nhận một đợt thi, phân lượt theo thuật toán và seed, phát tiến độ rồi xếp hạng các lịch. |
| [`solver.worker.ts`](solver.worker.ts) | Chạy từng lượt trên luồng Node.js riêng và trả lịch gốc về tiến trình điều phối. |
| [`verification.worker.ts`](verification.worker.ts) | Dựng lại dữ liệu xếp lịch một lần, kiểm tra từng lịch và tính lại điểm khi có trọng số trước khi lưu lại hoặc xuất CSV. |
