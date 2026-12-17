[Thư mục cha](../README.MD)

# src/solver/src/

## Chức năng

Chuẩn bị dữ liệu một lần cho mỗi đợt, phân công các lượt giải và xếp hạng kết quả.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`algorithms/`](algorithms/README.MD) | Cài đặt chín thuật toán tìm lịch. Mỗi lượt trả về lịch đã kiểm tra hoặc lý do không tìm được lịch. |
| [`graph/`](graph/README.MD) | Dựng đồ thị xung đột và phát hiện nhóm môn thiếu ca hoặc thiếu tài nguyên. |
| [`rl_env/`](rl_env/README.MD) | Tạo và kiểm tra các phương án dời môn, đổi ca hoặc dồn phòng cho cả huấn luyện và suy luận. |
| [`rl_policy/`](rl_policy/README.MD) | Kết nối lịch gốc với TensorFlow.js và chỉ thay lịch khi phương án mới hợp lệ, có điểm phạt thấp hơn. |
| [`rooms/`](rooms/README.MD) | Xác định sức chứa theo ca và tìm tổ hợp phòng phù hợp với sĩ số, loại phòng và số giám thị. |
| [`schemas/`](schemas/README.MD) | Kiểm tra kiểu và giới hạn của dữ liệu JSON trước khi lập lịch. |
| [`scoring/`](scoring/README.MD) | Đếm các thành phần vi phạm mềm và tính tổng điểm phạt theo bốn trọng số. |
| [`validation/`](validation/README.MD) | Đối chiếu từng môn, ca, phòng và số ghế với dữ liệu ban đầu trước khi chấp nhận lịch. |
| [`problem.ts`](problem.ts) | Chuẩn hóa ca theo thời gian, tính sĩ số, lập đồ thị và xác định các ca phù hợp cho từng môn. |
| [`solve.ts`](solve.ts) | Nhận một đợt thi, phân lượt theo thuật toán và seed, phát tiến độ rồi xếp hạng các lịch. |
| [`worker.ts`](worker.ts) | Chạy từng lượt trên luồng Node.js riêng và trả lịch gốc về tiến trình điều phối. |
