# ExamDesk · Xếp lịch thi và phân phòng tự động

ExamDesk giúp cán bộ khảo thí xếp ca, phân phòng và so sánh các phương án lịch thi trên Windows. Từ danh sách đăng ký, chương trình xác định những môn có sinh viên chung để xếp khác ca. Khi phân phòng, bộ giải kiểm tra sức chứa, yêu cầu phòng máy và số giám thị của từng ca.

**[Hướng dẫn đầy đủ](../README.md) · [Cấu trúc mã nguồn](../src/README.MD) · [Báo cáo kỹ thuật](../docs/REPORT.md) · [Bản Word](../docs/REPORT.docx)**

## Chạy thử trên Windows

Cần **Node.js 22.12 trở lên**, npm và **MongoDB Server** có `mongod.exe`. Lần đầu khởi động cần kết nối mạng để tải các gói npm.

1. Tải mã nguồn của nhánh này, giải nén rồi nhấp đúp [`Khoi-dong.cmd`](../Khoi-dong.cmd) ở thư mục gốc.
2. Tại **Tổng quan**, chọn **Dùng dữ liệu mẫu**. Bạn sẽ thấy 6 môn, 4 ca và 3 phòng.
3. Bấm **Tiếp tục xếp lịch** để kiểm tra dữ liệu. Giữ hai thuật toán DSATUR và Welsh–Powell cùng hai giá trị seed 17 và 31.
4. Bấm **Bắt đầu xếp lịch tự động**. Mỗi thuật toán chạy hai lần, tổng cộng 4 lượt.
5. Mở **So sánh phương án** để đối chiếu số ca và điểm phạt. Chọn một lịch hợp lệ rồi xuất CSV theo môn hoặc theo phòng.

**Cách đọc kết quả**

`4/4` cho biết cả bốn lượt đã xử lý xong. Thông báo kết quả cho biết bao nhiêu lượt tìm được lịch hợp lệ. Khi thấy **Đã lưu lịch sử**, bạn có thể mở lại đợt thi trong mục **Lịch sử đã lưu**.

## Từ thao tác trên giao diện đến lịch thi

| Bước | Thành phần | Công việc |
|---|---|---|
| 1. Nhập dữ liệu | [React](../src/frontend/README.MD) | Nhận dữ liệu từ bảng hoặc tệp CSV. Khi bạn bấm **Tiếp tục xếp lịch**, giao diện chuẩn hóa ca và phòng rồi gửi danh sách môn cho máy chủ kiểm tra. |
| 2. Tạo đợt | [NestJS](../src/backend/README.MD) | Nhận dữ liệu và cấu hình qua `POST /api/solve/stream`, kiểm tra yêu cầu và chuyển từng đợt cho bộ giải. |
| 3. Xếp lịch | [Bộ giải TypeScript](../src/engine/src/scheduling/README.MD) | Dựng đồ thị xung đột, xếp ca, phân phòng và kiểm định từng phương án. |
| 4. Tối ưu nếu bật | [Double DQN với TensorFlow.js](../src/engine/src/rl/README.MD) | Đề xuất thay đổi cho lịch gốc. Bộ giải chỉ nhận lịch mới nếu vẫn hợp lệ và có điểm phạt thấp hơn. |
| 5. Trả kết quả | [NestJS và MongoDB](../src/backend/src/modules/history/README.MD) | NestJS gửi tiến độ về React trong lúc giải. Khi có kết quả, máy chủ thử lưu đợt và các lượt chạy rồi trả lịch kèm trạng thái lưu. |

Deep RL mặc định tắt. Để so sánh, hãy giữ nguyên dữ liệu, thuật toán và seed, mở **Nâng cao**, bật **Tối ưu bằng Deep RL** rồi chạy lại. Đối chiếu cả điểm phạt và thời gian chạy.

Để xem **lưu đồ 48 bước**, mở `docs/REPORT.html` trong trình duyệt sau khi tải dự án. Bạn có thể kéo, thu phóng và chọn từng bước để xem dữ liệu vào, cách xử lý và kết quả.

## Kiểm tra tự động trên GitHub

Thư mục [`.github/workflows/`](workflows/README.MD) chứa [`ci.yml`](workflows/ci.yml), tệp cấu hình GitHub Actions của ExamDesk. Quy trình chạy khi đẩy mã, khi có sự kiện pull request hoặc khi được khởi chạy thủ công.

Trên Windows Server 2022 với Node.js 24, GitHub Actions chạy `npm ci` rồi `npm run check`. Lệnh kiểm tra gồm bốn bước dưới đây.

| Lệnh | Mục đích |
|---|---|
| `npm run lint` | Kiểm tra mã bằng ESLint. |
| `npm run typecheck` | Kiểm tra kiểu TypeScript trong ứng dụng và các bài kiểm thử. |
| `npm run build:ui` | Kiểm tra kiểu TypeScript và đóng gói giao diện React bằng Vite. |
| `npm test` | Biên dịch phía máy chủ, chạy Jest cho NestJS, bộ nhập liệu, bộ giải và Deep RL, sau đó chạy Vitest cho giao diện. |

Nếu máy chạy kiểm thử thiếu `mongod`, Jest sẽ bỏ qua [nhóm kiểm thử tích hợp MongoDB](../src/backend/tests/integration/mongo.spec.ts). Khi kiểm tra chức năng lưu và mở lại lịch, hãy xem số bài bị bỏ qua trong nhật ký và đối chiếu [kịch bản nghiệm thu](../docs/testing/acceptance.md).
