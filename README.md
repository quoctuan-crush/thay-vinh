# ExamDesk · Xếp lịch thi và gán phòng

Ứng dụng chạy cục bộ cho người phụ trách kỳ thi. Bạn có thể nhập đăng ký sinh viên, cấu hình ca và phòng, chạy nhiều thuật toán, so sánh kết quả rồi xuất CSV theo môn hoặc phòng.

## Chạy trên Windows

1. Mở **Khoi-dong.cmd** để dùng cửa sổ [WinForms](apps/desktop/README.md). Lần đầu chương trình tải gói WebView2 từ Microsoft qua NuGet, biên dịch C# và chuẩn bị các dịch vụ. Máy cần có kết nối mạng ở lần cài đặt đầu.
2. Bấm **Mở bản web** dưới cửa sổ hoặc truy cập [ExamDesk](http://127.0.0.1:3000). Web và WinForms dùng cùng máy chủ. Khi chỉ cần bản web và máy chủ chưa chạy, mở **Khoi-dong-web.cmd** và giữ cửa sổ lệnh mở. Xem [trạng thái](http://127.0.0.1:3000/api/v1/health) và [21 thao tác API](http://127.0.0.1:3000/docs).
3. Đóng WinForms vẫn giữ dịch vụ để tiếp tục xếp lịch và sử dụng bản web. Chạy **Dung.cmd** từ thư mục đã khởi động dịch vụ khi muốn dừng tất cả. Cơ sở dữ liệu được giữ tại `.runtime/` của thư mục đó.

### Sử dụng song song

Hai cửa sổ đọc chung danh mục, đợt và kết quả. Trang Tổng quan và Lịch sử cập nhật sau vài giây, nút mũi tên tròn bên cạnh học kỳ cho phép cập nhật ngay. Màn hình chỉnh sửa giữ nguyên dữ liệu đang nhập. Nếu cửa sổ khác đã đổi danh mục, máy chủ đối chiếu phiên bản khi lưu và yêu cầu đọc lại nếu cần.

Mỗi học kỳ có tối đa một đợt đang chạy. Bên trong đợt, mặc định hai lượt có thể chạy đồng thời. Cấu hình máy chủ cho phép từ một đến tám lượt. Đổi số cửa sổ không làm tăng số tiến trình xếp lịch. Tùy chọn giao diện và học kỳ đang chọn được lưu riêng ở mỗi trình duyệt.

Mở riêng `giao-dien-xep-lich-thi.html` từ ổ đĩa sẽ vào chế độ minh họa ngoại tuyến, có dữ liệu trình duyệt và mẫu CSV riêng. Dùng địa chỉ HTTP ở trên để xếp lịch theo đăng ký cá nhân và lưu vào MongoDB.

### Cài trên máy mới

WinForms cần Windows x64, .NET Framework 4.7.2 trở lên và WebView2 Runtime. Để chạy các dịch vụ, cần Node.js 22.12+ hoặc 24, npm, Python 3.12+ và chương trình `mongod` của MongoDB 7 trở lên. Trong PowerShell ở thư mục gốc, tạo môi trường Python một lần.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r apps/scheduler-ai/requirements.txt
node run.cjs
```

Khi đã thay mã nguồn, dừng bản đang chạy rồi dùng `node run.cjs --build`. Sau khi đổi tệp khóa, chạy lại `npm ci` trong ứng dụng tương ứng. Để phát triển giao diện với tải lại tự động, xem [hướng dẫn React](apps/web/README.md).

## Thử luồng trong lưu đồ

Học kỳ **HK01** có hai môn, năm sinh viên, sáu lượt đăng ký, ba phòng và hai ca ngày 21/12/2026.

1. Chọn **Xếp lịch**. Giữ DSATUR và WP, hai giá trị khởi tạo 17 và 31. Bốn tổ hợp tạo bốn lượt. Có thể bật **Dùng học tăng cường** ở phần điểm phạt.
2. Bấm **Bắt đầu xếp lịch**. Khi đợt hoàn tất, chọn **Xem lịch** của một lượt hợp lệ. Bấm vào môn Toán để thấy một sinh viên chung với Lập trình Web.
3. Đối chiếu lịch. SV02 thi cả hai môn nên hai môn phải ở hai ca khác nhau. Mỗi môn có ba chỗ. Hai ca liền nhau cùng ngày khiến điểm phạt là 3 + 1 = **4** với trọng số mặc định.
4. Trong **Lịch thi**, chọn **Danh sách** hoặc **Theo ca** để xem lịch. Bấm **Theo môn** hoặc **Theo phòng**. Mỗi tệp chứa toàn bộ lịch đã chọn. Tổng sĩ số hoặc số chỗ đã phân phải bằng sáu.
5. Vào **Lịch sử** để xem đợt đã đóng, theo dõi đợt đang chạy hoặc yêu cầu hủy. Đóng tab không dừng tiến trình. Đợt bị hủy giữ lịch sử và khóa chức năng xuất của đợt đó.

### Nhập dữ liệu riêng

Tạo học kỳ mới để giữ ví dụ HK01. Khai báo từ 2 đến 6 ca mỗi ngày, số giám thị và trần số phòng từng ca. Trong **Danh mục**, thêm phòng, số ghế, loại phòng và các ca mở, sau đó tải CSV mẫu và chọn tệp đã điền.

```csv
ma_sv,ma_mon,ten_mon,ca_cho_phep,phong_may
SV01,MATH,Toán,,0
SV02,MATH,Toán,,0
SV02,WEB,Lập trình Web,C1|C2,1
```

Mỗi dòng là một đăng ký duy nhất. Tên môn, ca cho phép và loại phòng phải nhất quán theo mã môn. Dùng đúng mã ca đã khai báo hoặc để trống để cho phép mọi ca hiện có. Giá trị 1 yêu cầu phòng máy. **Lưu danh mục thay thế toàn bộ môn và đăng ký của học kỳ được chọn** trong một giao dịch. Mẫu CSV trên chỉ mô tả định dạng. Tệp mẫu có đủ sáu dòng nằm trong giao diện.

## Từ thao tác đến kết quả

| Bước | Nơi xử lý chính | Kết quả và nhánh lỗi |
| --- | --- | --- |
| Nhập | [Catalog](apps/web/src/features/catalog/Catalog.tsx) và [trình đọc CSV](apps/web/src/features/catalog/importRegistrations.ts) | Hiện dòng lỗi trước khi gửi. Máy chủ đối chiếu mã, tính lại sĩ số, ghi đăng ký và tăng phiên bản. |
| Gửi | [LiveBatch](apps/web/src/features/batches/LiveBatch.tsx) → [hợp đồng](apps/web/src/shared/contracts.ts) → [HTTP client](apps/web/src/shared/http/client.ts) | Kiểm tra thuật toán, phòng, seed và số lượt. Lưu khóa theo nội dung để gửi lại sau lỗi mạng. |
| Nhận | [NestJS](apps/api/src/main.ts) → [middleware, guard, interceptor và pipe](apps/api/src/common/http.ts) → [controller](apps/api/src/controllers.ts) | Gắn mã tra cứu, chặn sửa kỳ đang chạy, giới hạn thời gian và kiểm tra kiểu. Lỗi được trả cùng mã HTTP và traceId. |
| Tạo đợt | [BatchService](apps/api/src/modules/batches/batch.service.ts) → [CatalogRepository](apps/api/src/modules/catalog/catalog.repository.ts) → [MongoDB](apps/api/src/database/mongo.ts) | Đọc dữ liệu cùng phiên bản, gọi Python tiền kiểm, lưu bản chụp, khóa học kỳ và tạo đủ lượt trong một giao dịch. Trả 202, Location và mã đợt sau khi ghi thành công. |
| Chạy nền | [Worker](apps/api/src/jobs/batch-worker.ts) → [client nội bộ](apps/api/src/integrations/scheduler-ai/client.ts) → [FastAPI](apps/scheduler-ai/src/scheduler_ai/application/solve_run.py) → [bộ giải](packages/exam-core/src/exam_core/solvers/registry.py) | Mỗi lượt nhận một thuật toán và một seed. Bộ giải chia ca, gán phòng, kiểm tra ràng buộc và thử cải thiện nếu được bật. |
| Chốt | [Kiểm định](apps/api/src/modules/runs/verify.ts) → [Worker](apps/api/src/jobs/batch-worker.ts) | Máy chủ tính lại điểm, loại kết quả đến muộn, giữ lịch gốc hợp lệ nếu lịch mới không tốt hơn. Đợt hoàn tất khi mọi lượt đã kết thúc và có ít nhất một lượt thành công. |
| Trả về | [OnlineApp](apps/web/src/app/OnlineApp.tsx) và [xuất CSV](apps/api/src/modules/exports/csv-writer.ts) | Giao diện đọc tiến độ, dừng hỏi khi đợt đóng, lấy chi tiết đúng lượt và hiển thị. CSV được tạo lại từ bản chụp và lịch đã kiểm định. |

Xem [lưu đồ gốc](luong-xep-lich-thi.html), [quyết định triển khai](docs/architecture/decisions.md), [kiểm thử](docs/testing/acceptance.md) và [khôi phục](docs/operations/recovery.md).

## Giới hạn vận hành

- Bản cục bộ dùng cho một nhóm tin cậy trên cùng máy. Chưa có đăng nhập và phân quyền người dùng. Chỉ dùng dữ liệu giả hoặc đã ẩn danh để trình diễn. Các dịch vụ nội bộ dùng khóa sinh ngẫu nhiên khi khởi chạy.
- Hệ thống tính đủ **số lượng** giám thị theo phòng, chưa xếp đích danh từng giám thị. Phân phòng trả số chỗ cho mỗi môn, chưa phát số ghế cá nhân. Một ca được xác định bởi ngày và giờ bắt đầu.
- Mỗi đợt tối đa 240 lượt. EXACT bỏ qua bộ dữ liệu trên 16 môn. Khi phương pháp gần đúng hết giờ hoặc chưa tìm được lịch, cần xem lại ràng buộc hoặc thử cấu hình khác.
- [Mô hình Double DQN](ml/README.md) được huấn luyện và đánh giá trên dữ liệu tổng hợp. Mô hình là tùy chọn, chưa đánh giá bằng lịch thực tế của trường.
