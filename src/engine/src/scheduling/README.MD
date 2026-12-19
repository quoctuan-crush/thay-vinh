[Thư mục cha](../README.MD)

# src/engine/src/scheduling/

Dựng bài toán, tạo lịch gốc bằng một trong chín thuật toán và xác minh kết quả.

[problem.ts](problem.ts) dựng bài toán. [registry.ts](algorithms/registry.ts) gọi thuật toán được chọn. [verify.ts](validation/verify.ts) kiểm tra lịch và trả bốn số đếm. [penalty.ts](scoring/penalty.ts) áp dụng trọng số. [optimize.ts](../rl/inference/optimize.ts) chỉ thay lịch gốc khi có lịch hợp lệ với tổng điểm thấp hơn.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [algorithms/](algorithms/README.MD) | Cài đặt chín thuật toán tìm lịch. Mỗi lượt trả về lịch đã kiểm tra hoặc lý do không tìm được lịch. |
| [graph/](graph/README.MD) | Dựng đồ thị xung đột và phát hiện nhóm môn thiếu ca hoặc thiếu tài nguyên. |
| [rooms/](rooms/README.MD) | Xác định sức chứa theo ca và tìm tổ hợp phòng phù hợp với sĩ số, loại phòng và số giám thị. |
| [scoring/](scoring/README.MD) | Đếm các thành phần vi phạm mềm và tính tổng điểm phạt theo bốn trọng số. |
| [validation/](validation/README.MD) | Kiểm tra đầu vào của bộ giải và kiểm định độc lập từng lịch thi. |
| [`problem.ts`](problem.ts) | Chuẩn hóa ca theo thời gian, tính sĩ số, lập đồ thị và xác định các ca phù hợp cho từng môn. |
