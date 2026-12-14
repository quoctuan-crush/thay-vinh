# ExamDesk · Bản web và WebView2 cũ

Các lệnh dưới đây chỉ dành cho bản cũ. Dừng ứng dụng WinForms thuần trước khi chạy bộ dịch vụ cũ trên cùng thư mục MongoDB. Để mở ứng dụng mới, xem [hướng dẫn WinForms](../../apps/desktop-native/README.md).

## Chạy trên Windows

1. Mở `node apps/desktop/build.cjs` để dùng cửa sổ [WinForms](../../apps/desktop/README.md). Lần đầu chương trình tải gói WebView2 từ Microsoft qua NuGet, biên dịch C# và chuẩn bị các dịch vụ. Máy cần có kết nối mạng ở lần cài đặt đầu.
2. Bấm **Mở bản web** dưới cửa sổ hoặc truy cập [ExamDesk](http://127.0.0.1:3000). Web và WinForms dùng cùng máy chủ. Khi chỉ cần bản web và máy chủ chưa chạy, mở **tools/legacy-web/Khoi-dong-web.cmd** và giữ cửa sổ lệnh mở. Xem [trạng thái](http://127.0.0.1:3000/api/v1/health) và [21 thao tác API](http://127.0.0.1:3000/docs).
3. Đóng WinForms vẫn giữ dịch vụ để tiếp tục xếp lịch và sử dụng bản web. Chạy **tools/legacy-web/Dung-web.cmd** từ thư mục đã khởi động dịch vụ khi muốn dừng tất cả. Cơ sở dữ liệu được giữ tại `.runtime/` của thư mục đó.

### Sử dụng song song

Hai cửa sổ đọc chung danh mục, đợt và kết quả. Trang Tổng quan và Lịch sử cập nhật sau vài giây, nút mũi tên tròn bên cạnh học kỳ cho phép cập nhật ngay. Màn hình chỉnh sửa giữ nguyên dữ liệu đang nhập. Nếu cửa sổ khác đã đổi danh mục, máy chủ đối chiếu phiên bản khi lưu và yêu cầu đọc lại nếu cần.

Mỗi học kỳ có tối đa một đợt đang chạy. Bên trong đợt, mặc định hai lượt có thể chạy đồng thời. Cấu hình máy chủ cho phép từ một đến tám lượt. Đổi số cửa sổ không làm tăng số tiến trình xếp lịch. Tùy chọn giao diện và học kỳ đang chọn được lưu riêng ở mỗi trình duyệt.

Mở riêng [bản HTML](giao-dien-xep-lich-thi.html) từ ổ đĩa sẽ vào chế độ minh họa ngoại tuyến, có dữ liệu trình duyệt và mẫu CSV riêng. Dùng địa chỉ HTTP ở trên để xếp lịch theo đăng ký cá nhân và lưu vào MongoDB.

### Cài trên máy mới

WinForms cần Windows x64, .NET Framework 4.7.2 trở lên và WebView2 Runtime. Để chạy các dịch vụ, cần Node.js 22.12+ hoặc 24, npm, Python 3.12+ và chương trình `mongod` của MongoDB 7 trở lên. Trong PowerShell ở thư mục gốc, tạo môi trường Python một lần.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r apps/scheduler-ai/requirements.txt
node tools/legacy-web/run.cjs
```

Khi đã thay mã nguồn, dừng bản đang chạy rồi dùng `node tools/legacy-web/run.cjs --build`. Sau khi đổi tệp khóa, chạy lại `npm ci` trong ứng dụng tương ứng. Để phát triển giao diện với tải lại tự động, xem [hướng dẫn React](../../apps/web/README.md).

## Thiết lập xếp lịch

Chọn học kỳ rồi bấm **Xếp lịch**. Để thử dữ liệu riêng mà vẫn giữ được ví dụ HK01, chọn **+ Học kỳ mới** trước khi nhập.

### 1. Dữ liệu môn thi

| Cách nhập | Thao tác |
| --- | --- |
| **Tải tệp DIMACS / CSV** | Tải mẫu phù hợp, chọn tệp CSV, DIMACS hoặc cả hai rồi bấm **Xem trước dữ liệu**. Sửa các dòng báo lỗi và kiểm tra mã môn, sĩ số, giảng viên và xung đột. |
| **Nhập từng môn** | Điền mã, tên môn, sĩ số và giảng viên (nếu đã phân công). Bổ sung thời lượng, ca được phép, yêu cầu phòng máy và các môn không được thi cùng ca. Nếu có danh sách sinh viên, nhập đủ mã theo sĩ số. Bấm **Thêm môn** sau mỗi lần nhập. |

Nếu học kỳ đã có dữ liệu, chọn **Sửa danh sách** để xem lại hoặc **Dùng danh mục đã lưu** để đi tiếp. **Lưu và tiếp tục** sẽ thay thế toàn bộ môn và đăng ký của học kỳ đang chọn. Kiểm tra cả những môn muốn giữ trước khi lưu.

#### Chọn mẫu tệp

Chọn tối đa một CSV và một DIMACS, mỗi tệp tối đa 15 MiB. Trong giao diện có ba mẫu tải về.

**CSV môn thi** phù hợp khi chỉ có sĩ số. Mỗi môn một dòng, có thể dùng riêng bốn cột đầu hoặc bổ sung các cột chi tiết như mẫu dưới đây.

```csv
ma_mon,ten_mon,so_sv,giang_vien,thoi_luong,ca_cho_phep,phong_may,dinh
MATH,Toán,25,Nguyễn Minh,90,,0,1
WEB,Lập trình Web,32,Trần Huy,60,,0,2
```

**CSV đăng ký** dùng một dòng cho mỗi cặp sinh viên và môn. Hệ thống đếm số mã theo môn. Nếu có thêm cột `so_sv`, con số phải khớp số lượt đăng ký của môn đó. Các thông tin của cùng môn phải thống nhất trên mọi dòng. Ví dụ dưới đây có hai môn và một sinh viên chung là SV02.

```csv
ma_sv,ma_mon,ten_mon,giang_vien,thoi_luong,ca_cho_phep,phong_may
SV01,MATH,Toán,Nguyễn Minh,90,,0
SV02,MATH,Toán,Nguyễn Minh,90,,0
SV03,MATH,Toán,Nguyễn Minh,90,,0
SV02,WEB,Lập trình Web,Trần Huy,60,,0
SV04,WEB,Lập trình Web,Trần Huy,60,,0
SV05,WEB,Lập trình Web,Trần Huy,60,,0
```

Cả hai mẫu CSV dùng UTF-8, phân cách cột bằng dấu phẩy hoặc chấm phẩy. Để trống `ca_cho_phep` để chọn mọi ca hiện có, hoặc ghi nhiều mã ca như `C1|C2`. Đặt `phong_may` bằng `1` khi cần phòng máy. Có thể thêm cột `mon_xung_dot` chứa mã môn cách nhau bằng dấu `|`. Mẫu đăng ký cũ với ba cột `ma_sv,ma_mon,ten_mon` vẫn dùng được.

**DIMACS** (`.col`, `.dimacs`, `.dim`, `.edge`, `.txt`) mô tả các cặp môn phải thi khác ca. Ví dụ này có hai đỉnh và một cạnh.

```text
p edge 2 1
e 1 2
```

Khi ghép với CSV theo môn ở trên, đỉnh 1 là MATH và đỉnh 2 là WEB. Nếu bỏ cột `dinh`, hệ thống đánh số theo thứ tự mã môn xuất hiện lần đầu trong CSV. Số đỉnh phải bằng số môn khác nhau. Có thể dùng `p col` thay cho `p edge`. Mỗi cạnh chỉ ghi một lần, nối hai đỉnh khác nhau từ 1 đến số đỉnh đã khai báo.

Nếu chỉ tải DIMACS, hệ thống tạo các môn tạm M1, M2… để bạn điền thông tin và sĩ số trước khi lưu. Nếu các môn có cùng sĩ số, nhập **Sĩ số chung** và bấm **Áp dụng** cho những môn còn thiếu. Hệ thống không tự tạo mã sinh viên.

#### Khi nào hai môn phải khác ca?

Hai môn phải thi khác ca nếu có ít nhất một điều kiện sau.

- Có ít nhất một mã sinh viên đăng ký cả hai môn.
- Có cùng giảng viên. Tên được so sánh sau khi chuẩn hóa khoảng trắng và chữ hoa, chữ thường. Nếu hai giảng viên trùng tên, thêm mã riêng vào tên mỗi người.
- Có cạnh DIMACS hoặc khai báo xung đột ở một trong hai môn.

Sĩ số dùng để bố trí đủ chỗ. Chỉ có sĩ số thì hệ thống không biết sinh viên nào thi nhiều môn. Cạnh xung đột buộc hai môn thi khác ca, còn điểm phạt thi liền ca hoặc cùng ngày chỉ tính trên danh sách đăng ký thực tế.

### 2. Ca và phòng

Kiểm tra ngày và giờ thi, số giám thị, giới hạn phòng mỗi ca và số giám thị mỗi phòng. Mỗi ngày có 2–6 ca. Đối chiếu sức chứa, loại phòng và ca mở của từng phòng. Thời lượng môn tính bằng phút, từ 1 đến 600 nếu nhập. Bài thi phải kết thúc chậm nhất khi ca tiếp theo cùng ngày bắt đầu hoặc lúc nửa đêm nếu đây là ca cuối trong ngày.

### 3. Thuật toán & RL

Chọn ít nhất một thuật toán, giá trị khởi tạo và giới hạn thời gian. Ví dụ, DSATUR và WP với hai giá trị `17, 31` tạo bốn lượt chạy. **Áp dụng RL** mặc định tắt. Khi bật và mô hình sẵn sàng, học tăng cường (RL) thử cải thiện lịch hợp lệ do thuật toán tạo ra. Chỉ lịch hợp lệ có điểm phạt thấp hơn mới thay lịch gốc. Nếu mô hình lỗi hoặc hết thời gian tối ưu, lịch gốc vẫn được giữ.

Bấm **Bắt đầu xếp lịch**, đợi đợt hoàn tất rồi chọn **Xem lịch** ở một lượt hợp lệ. Trong **Lịch thi**, xem theo danh sách hoặc theo ca và xuất CSV **Theo môn** hay **Theo phòng**. Vào **Lịch sử** để theo dõi, xem lại hoặc hủy đợt. Đóng cửa sổ giao diện vẫn giữ tiến trình chạy nền.

### Kiểm tra nhanh với HK01

Chọn **Dùng danh mục đã lưu** của HK01 khi còn nguyên dữ liệu mẫu. Học kỳ này có hai môn, năm sinh viên, sáu lượt đăng ký, ba phòng và hai ca ngày 21/12/2026. SV02 thi Toán và Lập trình Web nên hai môn phải khác ca. Với mỗi môn dùng một phòng, hai ca liền nhau cùng ngày cho điểm phạt mặc định 3 + 1 = **4**. Tổng số chỗ trong tệp xuất phải bằng sáu.

## Từ thao tác đến kết quả

| Bước | Nơi xử lý chính | Kết quả và nhánh lỗi |
| --- | --- | --- |
| Nhập | [Biểu mẫu môn thi](../../apps/web/src/features/catalog/CourseIntake.tsx) và [trình đọc CSV, DIMACS](../../apps/web/src/features/catalog/dataFiles.ts) | Kiểm tra từng môn và báo dòng lỗi trước khi gửi. Máy chủ đối chiếu sĩ số, đăng ký và các môn xung đột rồi lưu danh mục theo phiên bản. |
| Gửi | [LiveBatch](../../apps/web/src/features/batches/LiveBatch.tsx) → [hợp đồng](../../apps/web/src/shared/contracts.ts) → [HTTP client](../../apps/web/src/shared/http/client.ts) | Kiểm tra thuật toán, phòng, seed và số lượt. Lưu khóa theo nội dung để gửi lại sau lỗi mạng. |
| Nhận | [NestJS](../../apps/api/src/main.ts) → [middleware, guard, interceptor và pipe](../../apps/api/src/common/http.ts) → [controller](../../apps/api/src/controllers.ts) | Gắn mã tra cứu, chặn sửa kỳ đang chạy, giới hạn thời gian và kiểm tra kiểu. Lỗi được trả cùng mã HTTP và traceId. |
| Tạo đợt | [BatchService](../../apps/api/src/modules/batches/batch.service.ts) → [CatalogRepository](../../apps/api/src/modules/catalog/catalog.repository.ts) → [MongoDB](../../apps/api/src/database/mongo.ts) | Đọc dữ liệu cùng phiên bản, gọi Python tiền kiểm, lưu bản chụp, khóa học kỳ và tạo đủ lượt trong một giao dịch. Trả 202, Location và mã đợt sau khi ghi thành công. |
| Chạy nền | [Worker](../../apps/api/src/jobs/batch-worker.ts) → [client nội bộ](../../apps/api/src/integrations/scheduler-ai/client.ts) → [FastAPI](../../apps/scheduler-ai/src/scheduler_ai/application/solve_run.py) → [bộ giải](../../packages/exam-core/src/exam_core/solvers/registry.py) | Mỗi lượt nhận một thuật toán và một seed. Bộ giải chia ca, gán phòng, kiểm tra ràng buộc và thử cải thiện nếu được bật. |
| Chốt | [Kiểm định](../../apps/api/src/modules/runs/verify.ts) → [Worker](../../apps/api/src/jobs/batch-worker.ts) | Máy chủ tính lại điểm, loại kết quả đến muộn, giữ lịch gốc hợp lệ nếu lịch mới không tốt hơn. Đợt hoàn tất khi mọi lượt đã kết thúc và có ít nhất một lượt thành công. |
| Trả về | [OnlineApp](../../apps/web/src/app/OnlineApp.tsx) và [xuất CSV](../../apps/api/src/modules/exports/csv-writer.ts) | Giao diện đọc tiến độ, dừng hỏi khi đợt đóng, lấy chi tiết đúng lượt và hiển thị. CSV được tạo lại từ bản chụp và lịch đã kiểm định. |

Xem [lưu đồ gốc](luong-xep-lich-thi.html), [quyết định triển khai](http-architecture.md), [kiểm thử](../testing/acceptance.md) và [khôi phục](../operations/recovery.md).

## Giới hạn vận hành

- Bản cục bộ dùng cho một nhóm tin cậy trên cùng máy. Chưa có đăng nhập và phân quyền người dùng. Chỉ dùng dữ liệu giả hoặc đã ẩn danh để trình diễn. Các dịch vụ nội bộ dùng khóa sinh ngẫu nhiên khi khởi chạy.
- Hệ thống tính đủ **số lượng** giám thị theo phòng, chưa xếp đích danh từng giám thị. Phân phòng trả số chỗ cho mỗi môn, chưa phát số ghế cá nhân. Một ca được xác định bởi ngày và giờ bắt đầu.
- Tối đa 10.000 môn mỗi học kỳ. Sĩ số mỗi môn từ 1 đến 1.000.000. Dữ liệu sau chuyển đổi còn chịu giới hạn 16 MiB cho nội dung JSON gửi tới API và giới hạn kích thước bản chụp trong MongoDB. Tệp nhỏ hơn 15 MiB vẫn có thể vượt giới hạn sau khi chuyển đổi.
- Mỗi đợt tối đa 240 lượt. EXACT bỏ qua bộ dữ liệu trên 16 môn. Khi phương pháp gần đúng hết giờ hoặc chưa tìm được lịch, cần xem lại ràng buộc hoặc thử cấu hình khác.
- [Mô hình Double DQN](../../ml/README.md) được huấn luyện và đánh giá trên dữ liệu tổng hợp. Mô hình là tùy chọn, chưa đánh giá bằng lịch thực tế của trường.
