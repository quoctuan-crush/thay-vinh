# Kiến trúc bản web cũ

Xem [luồng WinForms](../architecture/decisions.md) để theo dõi bản desktop hiện tại.

[Lưu đồ](../legacy/luong-xep-lich-thi.html) mô tả thiết kế và cây thư mục dự kiến. Các liên kết dưới đây dẫn đến mã thực thi. Dự án giữ cùng luồng, gộp các lớp nhỏ cùng trách nhiệm và dùng npm với hai tệp khóa độc lập cho React và NestJS. Python dùng gói cục bộ và requirements.txt. Cấu hình replica set nằm trong trình khởi động và Compose, chỉ mục nằm ở lớp Database.

## Một lần gửi biểu mẫu

1. [Component và hook](../../apps/web/src/features/batches/LiveBatch.tsx) chọn phòng, kiểm tra seed duy nhất và giới hạn 240 lượt. [Bước nhập môn](../../apps/web/src/features/catalog/CourseIntake.tsx) nhận dữ liệu nhập tay hoặc [phân tích tệp CSV và DIMACS](../../apps/web/src/features/catalog/dataFiles.ts). Bước kiểm tra ca và phòng đối chiếu sĩ số, thời lượng, phòng máy và số giám thị trước khi chọn thuật toán và RL. [Lớp gọi API](../../apps/web/src/shared/contracts.ts) dùng kiểu cấu hình sinh từ OpenAPI, kiểm tra phản hồi bằng Zod. [HTTP client](../../apps/web/src/shared/http/client.ts) gọi fetch và kiểm tra mã HTTP, kiểu nội dung và Location.
2. [Node.js và NestJS trên Express](../../apps/api/src/main.ts) nhận POST, gắn traceId, đọc JSON, chạy guard với thao tác sửa danh mục, interceptor đặt thời hạn, pipe xác thực và [controller](../../apps/api/src/controllers.ts) chuyển dữ liệu cho dịch vụ. Guard xét trạng thái học kỳ. Bản cục bộ chưa có tài khoản đăng nhập.
3. [BatchService](../../apps/api/src/modules/batches/batch.service.ts) kiểm tra khóa trước khi xét học kỳ bận. Hai lần gửi cùng khóa ở một kỳ và cùng nội dung được trả cùng mã. Đổi nội dung nhưng dùng lại khóa nhận 409. Khi mạng bị ngắt, gửi lại nguyên nội dung và khóa, hoặc tra lịch sử.
4. Repository đọc kỳ, môn, đăng ký và phòng đã chọn trong một giao dịch. FastAPI kiểm tra điều kiện cần trên bản chụp trước khi khóa học kỳ. Có đủ sức chứa sơ bộ vẫn có thể thiếu cách chia ca hợp lệ. Python không giữ giao dịch MongoDB trong khi giải.
5. Giao dịch tạo đợt đối chiếu lại phiên bản và khóa kỳ, lưu bản chụp, đợt và mọi lượt. Trạng thái INITIALIZING chỉ tồn tại bên trong giao dịch. Khi commit, controller trả 202. Interceptor bọc dữ liệu và mã tra cứu. Lỗi qua exception filter. Tệp CSV và phản hồi 204 đi riêng.
6. React Query hỏi tiến độ theo mã đợt, không lấy toàn bộ lịch mỗi lần. Ở phía máy chủ, worker nhận các lượt chờ bằng cập nhật có điều kiện. Mỗi lượt có mã thực thi và hạn giữ quyền ghi 12 giây, được gia hạn mỗi 4 giây theo giờ MongoDB.
7. [Bộ giải](../../packages/exam-core/src/exam_core/) tạo cạnh giữa hai môn khi có người học chung. Mỗi môn phải có đúng một ca hợp lệ. Phòng phải mở, đúng loại, đủ sức chứa và chỉ phục vụ một môn trong một ca. Tổng số phòng dùng trong ca không vượt trần đã nhập hoặc số giám thị chia nguyên cho định mức mỗi phòng.
8. [Máy chủ kiểm tra lại](../../apps/api/src/modules/runs/verify.ts) số chỗ, phòng, ca, cặp trùng và điểm dựa trên đăng ký gốc. Mỗi cặp môn của từng sinh viên bị cộng 3 điểm nếu liền ca cùng ngày, cộng 1 nếu cùng ngày, nên cặp liền ca chịu cả hai khoản. Mỗi phòng thêm bị cộng 5 điểm, mỗi tòa thêm cộng 2. Trọng số có thể chỉnh theo đợt.
9. Nếu bật RL, chỉ dùng lịch mới khi đúng phiên bản mô hình, qua kiểm tra và điểm thấp hơn. Khi so các lượt thành công, ưu tiên ít ca, kế đến ít điểm và thời gian ngắn. [Giao diện](../../apps/web/src/app/OnlineApp.tsx) kiểm tra học kỳ, mã đợt và mã lượt rồi cập nhật trạng thái. Lịch sử và CSV luôn đọc dữ liệu của thời điểm tạo đợt.

## Hợp đồng

- [API công khai](../../packages/api-contracts/openapi/public.json) có tiền tố `/api/v1`. [API nội bộ](../../packages/api-contracts/openapi/internal.json) dùng cho tiền kiểm và giải từng lượt. JSON là định dạng OpenAPI được xuất trực tiếp từ mã.
- Tạo lại bằng `python apps/scheduler-ai/openapi.py` rồi `npm --prefix apps/api run contracts`. Hai tệp TypeScript được sinh vào [generated](../../packages/api-contracts/src/generated/).
- Ví dụ nội dung POST nằm trong [small-exam.json](../../tests/fixtures/small-exam.json). Dùng với kỳ HK01 ban đầu và header `Idempotency-Key` duy nhất. Khi danh mục đã đổi, đọc lại phiên bản và danh sách phòng trước khi tạo đợt.

| Yêu cầu | Hành vi |
| --- | --- |
| POST /semesters | Tạo kỳ, ca và tùy chọn danh sách phòng, trả 201. |
| POST /semesters/{id}/enrollments/import | Ghi toàn bộ danh mục cùng phiên bản, trả 200. |
| POST /schedule-batches | Tạo đợt và trả 202 kèm Location. |
| GET /schedule-batches/{id} | Đọc tiến độ và danh sách lượt. |
| PUT /schedule-batches/{id}/cancellation | Đề nghị hủy. Gửi lặp sau khi hủy trả trạng thái hiện có. |
| GET /solver-runs/{id} | Đọc lịch và thông tin bản chụp, bỏ danh sách đăng ký cá nhân. |
| GET /solver-runs/{id}/neighbors?courseId=MATH | Đọc số sinh viên chung theo môn. |
| GET /exports/runs/{id}?groupBy=room | Trả CSV theo phòng. Dùng groupBy=course để nhóm theo môn. |

## Dữ liệu

[Database](../../apps/api/src/database/mongo.ts) tạo tám collection. `semesters` quản lý ca, phiên bản và khóa kỳ. `courses`, `exam_rooms` và `enrollments` lưu danh mục. `dataset_snapshots` giữ dữ liệu theo mã băm. `batches` và `solver_runs` lưu đợt và lượt. `model_versions` lưu dấu vết mô hình. Chỉ xóa bản chụp khi không còn đợt tham chiếu.
