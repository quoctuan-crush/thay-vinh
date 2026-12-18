# ExamDesk · Xếp lịch thi và phân phòng

ExamDesk giúp cán bộ khảo thí xếp ca, phân phòng và so sánh các phương án. Người dùng chọn một hoặc nhiều trong 9 thuật toán để tạo lịch. Khi bật Deep RL, mô hình Double DQN dùng TensorFlow.js để thử giảm điểm phạt. Hệ thống chỉ giữ lịch mới khi lịch hợp lệ và điểm phạt giảm.

**[Mở README đầy đủ](../README.md)** · [Demo 5 phút và 10 câu hỏi](../docs/testing/fe-be-demo.md) · [Báo cáo kỹ thuật](../docs/REPORT.md)

## Chạy thử trên Windows

1. Cài Node.js từ 22.12 kèm npm. Tải mã nguồn rồi nhấp đúp [`Khoi-dong.cmd`](../Khoi-dong.cmd). Lần đầu chạy cần Internet để cài thư viện.
2. Chọn **Dùng dữ liệu mẫu → Tiếp tục xếp lịch**. Trong **Nâng cao**, bật **Tối ưu bằng Deep RL** rồi bấm **Bắt đầu xếp lịch tự động**.
3. Mở **So sánh phương án**. Ở lượt DSATUR với seed 17, điểm phạt của lịch 6 môn giảm **từ 81 xuống 5** và số ca vẫn là 3.

Bạn có thể xuất CSV theo môn hoặc theo phòng ngay khi có lịch. Để lưu và mở lại lịch sử, xem [cách cấu hình MongoDB](../README.md#cấu-hình-và-lưu-trữ).

## Phạm vi của nhánh `test/react-nestjs-integration`

Nhánh này giữ nguyên giao diện React và máy chủ NestJS của `feature/react-nestjs` tại `435f3f1`. Các bài kiểm thử mới theo dõi dữ liệu từ lúc bấm xếp lịch đến lúc xuất CSV.

| Phần kiểm tra | Nội dung |
|---|---|
| [10 bài Jest](../src/backend/tests/e2e/frontend-api.spec.ts) | Gọi NestJS qua HTTP bằng mã của giao diện, đọc tiến độ NDJSON, thử lưu lại và kiểm tra hai tệp CSV. |
| [5 bài Vitest](../src/frontend/tests/solve-stream.test.tsx) | Kiểm tra cách React xử lý mất kết nối, bấm lặp, hủy và giữ dữ liệu chờ lưu. |
| [3 tình huống còn mở](../docs/testing/fe-be-review.md) | Đối chiếu tên giảng viên khác dấu, thời lượng môn vượt ca và vị trí báo lỗi khi trùng mã ca. |

## Kiểm tra tự động trong `.github/`

Thư mục [`workflows/`](workflows/README.MD) chứa [`ci.yml`](workflows/ci.yml). Mỗi lần đẩy mã hoặc mở yêu cầu gộp nhánh, GitHub Actions cài thư viện, chạy ESLint, dựng giao diện và chạy `npm test` trên Windows với Node.js 24.

[Xem các lần kiểm tra của nhánh](https://github.com/quoctuan-crush/thay-vinh/actions?query=branch%3Atest%2Freact-nestjs-integration) · [Chạy kiểm thử trên máy](../README.md#kiểm-thử-và-phát-triển)
