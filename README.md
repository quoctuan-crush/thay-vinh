# <img src="src/frontend/assets/ExamDesk.svg" width="34" height="34" alt=""> ExamDesk · Xếp lịch thi và phân phòng

ExamDesk giúp cán bộ khảo thí xếp ca cho các môn có sinh viên chung, phân phòng đủ chỗ và so sánh các phương án. Ứng dụng chạy cục bộ trên Windows. Giao diện, máy chủ, bộ giải và Deep RL đều dùng TypeScript.

**[Báo cáo kỹ thuật](docs/REPORT.md) · [Báo cáo HTML](docs/REPORT.html) · [Bản Word](docs/REPORT.docx) · [Lưu đồ 48 bước](docs/architecture/luong-xep-lich-thi.html) · [Kiểm thử](docs/testing/acceptance.md)**

> Để kéo, phóng to hoặc chọn từng bước trên lưu đồ, mở `docs/REPORT.html` trong trình duyệt từ thư mục dự án. Giữ nguyên cấu trúc thư mục để các liên kết tới mã nguồn hoạt động.

## Bắt đầu với ExamDesk

| Bạn muốn tìm | Thư mục | Điểm bắt đầu |
|---|---|---|
| Giao diện và thao tác | [frontend](src/frontend/README.MD) | `main.tsx` → `App` → `Layout` → `features` |
| Endpoint và dữ liệu lưu | [backend](src/backend/README.MD) | `main.ts` → `AppModule` → `modules` |
| Xếp ca, phòng và Deep RL | [engine](src/engine/README.MD) | `runtime/solve-batch.ts` → `scheduling` → `rl` |
| Hợp đồng và công thức | [shared](src/shared/README.MD) | `contracts`, `validation`, `constants`, `penalty.ts` |

### Chạy thử trên Windows

1. Cài **Node.js từ 22.12**, npm và **MongoDB Server** có `mongod.exe`. MongoDB Compass dùng để xem dữ liệu, có thể cài thêm nếu cần.
2. Mở [Khoi-dong.cmd](Khoi-dong.cmd) tại thư mục gốc. Lần đầu cần mạng để tải các gói npm. Chương trình tự biên dịch, mở NestJS và hiển thị giao diện React. Có thể giữ nguyên cấu hình mặc định.
3. Ở **Tổng quan**, chọn **Dùng dữ liệu mẫu**. Bạn sẽ thấy 6 môn, 4 ca và 3 phòng. Bấm **Tiếp tục xếp lịch** để kiểm tra dữ liệu.
4. Giữ DSATUR và WP với hai seed 17 và 31 rồi bấm **Bắt đầu xếp lịch tự động**. Đây là một đợt gồm bốn lượt. Deep RL mặc định tắt. Muốn thử tinh chỉnh, bật Deep RL trong cấu hình trước khi chạy.
5. Xem kết quả, so sánh số ca và điểm phạt, rồi xuất CSV theo môn hoặc phòng. Chọn **Lịch sử đã lưu → Dữ liệu** để xem lại đầu vào và từng lượt của một đợt đã lưu.

### Từ một cú bấm đến lịch thi

| Chặng | Dữ liệu đi đâu? | Điểm vào trong mã |
|---|---|---|
| Nhập và kiểm tra | React chuẩn hóa ca, phòng. NestJS chuyển bảng môn cho bộ nhập liệu kiểm tra đăng ký. | [navigate.ts](src/frontend/src/app/navigate.ts) · [intake](src/engine/src/intake/README.MD) |
| Gửi yêu cầu | React gửi đầu vào `catalog` và cấu hình `config` qua `POST /api/solve/stream`. | [api.ts](src/frontend/src/services/api.ts) · [SchedulingController](src/backend/src/modules/scheduling/scheduling.controller.ts) |
| Tạo đợt | NestJS kiểm tra đầu vào, tạo mã đợt và gửi bản chụp cho tiến trình Node.js qua `stdin`. | [SchedulingService](src/backend/src/modules/scheduling/scheduling.service.ts) |
| Xếp lịch | Bộ giải dựng đồ thị xung đột, chia lượt cho các luồng, xếp ca, phân phòng và kiểm định. Nếu bật RL, mô hình TensorFlow.js đề xuất thay đổi. Chỉ nhận lịch hợp lệ có điểm phạt thấp hơn. | [solve-batch.ts](src/engine/src/runtime/solve-batch.ts) · [optimize.ts](src/engine/src/rl/inference/optimize.ts) |
| Báo tiến độ | Bộ giải ghi sự kiện ra `stdout`. NestJS gửi từng dòng JSON qua cùng phản hồi HTTP. React cập nhật tiến độ ngay khi nhận được. | [engine-client.service.ts](src/backend/src/infrastructure/engine/engine-client.service.ts) · [useScheduling.ts](src/frontend/src/features/scheduling/useScheduling.ts) |
| Lưu và trả kết quả | NestJS thử ghi đợt và các lượt trong cùng giao dịch MongoDB. React nhận lịch cùng trạng thái lưu. Nếu lưu lỗi, giữ cửa sổ mở, xuất CSV và thử lưu lại. | [HistoryRepository](src/backend/src/modules/history/history.repository.ts) · [HistoryPage.tsx](src/frontend/src/features/history/HistoryPage.tsx) |

**Đọc đúng kết quả.** `4/4` nghĩa là cả bốn lượt đã xử lý xong. `status` cho biết đợt có lịch hợp lệ hay đã dừng hoặc thất bại. `saved` cho biết MongoDB đã xác nhận lưu hay chưa.

### Tìm dữ liệu của một đợt

Kho cục bộ `exam_timetabling` có hai bộ sưu tập. Sao chép mã đợt ở **Lịch sử đã lưu → Dữ liệu** rồi tra theo bảng dưới đây.

| Bộ sưu tập | Tìm theo | Nội dung |
|---|---|---|
| `native_history` | `_id` | Mỗi đợt một bản ghi gồm môn, ca, phòng, đăng ký, cấu hình và trạng thái |
| `native_runs` | `batchId` | Mỗi lượt một bản ghi gồm thuật toán, seed, lịch, điểm và thông tin RL. Sắp theo `ordinal` tăng dần |

Xem [hướng dẫn kết nối Compass](docs/operations/recovery.md#compass) để xác định đúng cổng. Cổng HTTP ưu tiên là `13790`. Khi ứng dụng đang chạy, mở `/docs` trên cùng địa chỉ để tra API.

### Kiểm tra mã và mô hình

Chạy từ thư mục gốc sau khi cài các gói npm. Nếu mới tải mã về và muốn kiểm thử ngay, chạy `npm ci` trước.

| Lệnh | Mục đích |
|---|---|
| `npm run check` | Chạy cùng quy trình với GitHub Actions, gồm ESLint, kiểm tra kiểu, dựng giao diện và toàn bộ kiểm thử |
| `npm run typecheck` | Kiểm tra mã nguồn và các tệp kiểm thử TypeScript |
| `npm run lint` | Kiểm tra mã bằng ESLint |
| `npm run build` | Biên dịch TypeScript và đóng gói React bằng Vite |
| `npm test` | Chạy Jest và Vitest. Nhóm tích hợp dùng MongoDB tạm |
| `npm run rl:evaluate` | Đánh giá mô hình có sẵn trên bộ thử tổng hợp |
| `scripts\Dung.cmd` | Dừng phiên cục bộ sau khi đã lưu kết quả |

## Cấu trúc thư mục

Đọc [src/README.MD](src/README.MD) để lần theo từng phần của ứng dụng. Mỗi thư mục mã nguồn có README mô tả nhiệm vụ và liên kết tới các tệp bên trong.

| Thành phần | Chức năng |
|---|---|
| [`.github/`](.github/README.MD) | Chứa cấu hình tự động kiểm tra dự án trên GitHub. |
| [`config/`](config/README.MD) | Chứa tham số huấn luyện, cách chia dữ liệu và các phiên bản mô hình RL. |
| [`docs/`](docs/README.MD) | Tập hợp báo cáo kiến trúc, lưu đồ, tài liệu vận hành và tiêu chí nghiệm thu. |
| [`scripts/`](scripts/README.MD) | Quản lý phiên cục bộ, công cụ dòng lệnh và kết quả thực nghiệm. |
| [`src/`](src/README.MD) | Mã TypeScript của React, NestJS, nhập liệu, chín thuật toán xếp lịch và Deep RL. |
| [`.env.example`](.env.example) | Mẫu biến môi trường cho kết nối cơ sở dữ liệu và đường dẫn dữ liệu. |
| [`.gitattributes`](.gitattributes) | Quy định cách Git xử lý định dạng và ký tự xuống dòng. |
| [`.gitignore`](.gitignore) | Loại trừ thư viện đã cài, dữ liệu cục bộ và bản dựng khỏi Git. |
| [`app.mts`](app.mts) | Kiểm tra các gói npm và bản dựng trước khi khởi chạy máy chủ. |
| [`config.yaml`](config.yaml) | Đặt cổng máy chủ, cổng MongoDB, số luồng giải và thời gian chờ của phiên. |
| [`eslint.config.mjs`](eslint.config.mjs) | Quy định cách kiểm tra mã TypeScript và React. |
| [`Khoi-dong.cmd`](Khoi-dong.cmd) | Kiểm tra môi trường và khởi động ExamDesk trên Windows. |
| [`package-lock.json`](package-lock.json) | Cố định phiên bản các gói npm và phụ thuộc đi kèm. |
| [`package.json`](package.json) | Khai báo gói npm và lệnh dựng, kiểm thử, huấn luyện, đánh giá. |
