# ExamDesk · Hệ thống xếp lịch thi và phân phòng tự động

**Báo cáo kiến trúc, thuật toán, học tăng cường và kiểm chứng ứng dụng**

| Thông tin | Phạm vi |
|---|---|
| Ngày rà soát | 16/12/2026 |
| Điểm khởi động | [Khoi-dong.cmd](../Khoi-dong.cmd) trên Windows |
| Phiên bản | React và NestJS viết bằng TypeScript strict, bộ giải Python, lịch sử MongoDB |
| Tài liệu đồng hành | [Lưu đồ 48 bước](legacy/luong-xep-lich-thi.html) · [Cây thư mục](legacy/luong-xep-lich-thi.html#thu-muc) · [Nghiệm thu](testing/acceptance.md) · [Khôi phục](operations/recovery.md) |
| Đã kiểm tra | Mã nguồn hiện tại, dữ liệu mẫu, kiểm thử tự động và một phiên chạy trên kho dữ liệu riêng |
| Giới hạn | Chưa thử trên toàn bộ dữ liệu một kỳ thi thật. Các kế hoạch ở mục 13, 14 và 18 là đề xuất |

**Kết quả chính** — Cả bốn lượt trên bộ mẫu đều tạo được lịch hợp lệ. Với DSATUR và seed 17, lịch dùng 3 ca. Khi bật học tăng cường, điểm phạt giảm từ 81 xuống 5 và số ca vẫn là 3. Trên bộ đánh giá tổng hợp riêng, TABU đạt tổng điểm phạt 12, thấp hơn Double DQN với 19 điểm. Vì vậy báo cáo đánh giá chất lượng lịch và tốc độ bằng hai thước đo riêng.

## Cách đọc

- [Mở lưu đồ 48 bước](legacy/luong-xep-lich-thi.html). Kéo để di chuyển, cuộn chuột để thu phóng và bấm một ô để xem dữ liệu vào, cách xử lý và kết quả. Nhấn phím 0 để xem lại toàn bộ.
- Để trình bày trong năm phút, đọc mục 00, 03.5, 10 và 17.3.
- Để lần theo một cú bấm, mở lưu đồ bên cạnh mục 06, 07 và 08.
- Để giải thích Deep RL, đọc mục 09 và bảng thí nghiệm ở mục 12.
- Để sửa mã, bắt đầu từ mục 04 và phụ lục tra cứu tệp, sau đó chọn ca kiểm thử phù hợp.

### Đọc nhanh đường đi của một đợt

Bắt đầu ở [01](legacy/luong-xep-lich-thi.html#buoc-01) để đi từ lúc mở ứng dụng, hoặc tới [12](legacy/luong-xep-lich-thi.html#buoc-12) nếu chỉ muốn theo dõi nút chạy. Tại bước 19, Python xử lý trong lúc giao diện nhận tiến độ. Mỗi mã trong bảng dẫn thẳng đến ô tương ứng trên lưu đồ.

| Điểm dừng | Câu hỏi cần trả lời | Ví dụ với 6 môn |
|---|---|---|
| [01 · Khởi động](legacy/luong-xep-lich-thi.html#buoc-01) | Ai mở màn hình đầu tiên? Bạn chạy Khoi-dong.cmd. Launcher tìm phiên đang hoạt động hoặc mở máy chủ NestJS. Trình duyệt nhận giao diện React và kiểm tra kho lịch sử, mô hình RL. | React đã mở trang Tổng quan. Bấm “Dùng dữ liệu mẫu” để có 6 môn, 4 ca và 3 phòng. |
| [06 · Nhập liệu](legacy/luong-xep-lich-thi.html#buoc-06) | Vì sao phải bấm hai nút? “Tiếp tục xếp lịch” kiểm tra bản nháp. React chuẩn hóa ca và phòng, gửi bảng môn sang NestJS để kiểm tra đăng ký. Dữ liệu đúng mới được đưa sang màn hình chọn thuật toán. | 164 sinh viên tạo 202 lượt đăng ký. SV028 học cả Toán và Web nên bộ giải phải tách hai môn. |
| [12 · React gửi](legacy/luong-xep-lich-thi.html#buoc-12) | Khi bấm “Bắt đầu xếp lịch”, ai nhận lệnh? Nút nằm trong Layout. Hook useExam đọc dữ liệu đã kiểm tra, ghép với cấu hình và khóa thao tác gửi trùng. Trình duyệt gửi cả hai trong một yêu cầu HTTP. | DSATUR và WP, mỗi thuật toán thử 2 seed. Một lần bấm tạo 1 đợt gồm 4 lượt chạy. |
| [15 · NestJS](legacy/luong-xep-lich-thi.html#buoc-15) | Máy chủ kiểm tra gì trước khi giải? Middleware kiểm tra nguồn. ValidationPipe kiểm tra kiểu dữ liệu và cấu hình. Controller mở luồng phản hồi. SolverService tạo bản chụp rồi mở tiến trình Python. | Nếu bắt cả Toán và Web thi C1, dữ liệu có thể đúng kiểu nhưng Python sẽ phát hiện xung đột khi xét đăng ký. |
| [W2 · Python](legacy/luong-xep-lich-thi.html#buoc-W2) | Làm thế nào để tránh trùng lịch? Mỗi môn là một đỉnh. Hai môn có sinh viên chung được nối bằng một cạnh. Khi thử ca, bộ giải xét cả phòng, số ghế và giám thị. Lịch đạt mọi điều kiện mới được chấm điểm. | Web được xếp C2 nên Toán phải chọn ca khác. Toán có 46 sinh viên, A101 nhận 40 và A102 nhận 6. |
| [W9 · Deep RL](legacy/luong-xep-lich-thi.html#buoc-W9) | Khi nào chương trình đổi lịch gốc? Nếu bật RL, mô hình đã học chọn cách dời môn, đổi ca hoặc xếp lại phòng. Bộ kiểm định chấm lại lịch. Chỉ đề xuất hợp lệ và giảm điểm mới thay được lịch gốc. | AI301 và DB202 chuyển sang ngày thứ hai. Với DSATUR, seed 17, điểm phạt giảm từ 81 xuống 5 và vẫn dùng 3 ca. |
| [W15 · Lưu lịch](legacy/luong-xep-lich-thi.html#buoc-W15) | Ai ghi vào MongoDB? Python trả các lượt đã xếp hạng cho NestJS. HistoryService đối chiếu cấu hình. Repository dùng Mongoose để ghi đợt và các lượt trong một giao dịch. MongoDB xác nhận kết quả ghi. | Đợt mẫu tạo 1 bản ghi đợt và 4 bản ghi lượt. Nếu lưu lỗi, cửa sổ giữ gói chờ lưu để bạn thử lại. |
| [26 · Trả về](legacy/luong-xep-lich-thi.html#buoc-26) | Vì sao thấy tiến độ trước khi có lịch? Ngay khi Python bắt đầu làm việc, NestJS đọc từng dòng từ stdout và truyền tiến độ cho React. Sau khi thử lưu, NestJS gửi kết quả cuối qua cùng kết nối. React cập nhật Zustand và hiện lịch. | 4/4 nghĩa là đã xử lý đủ lượt. Xem status để biết có lịch hợp lệ và saved để biết đã lưu chưa. |

## Mục lục

| Kiến trúc và luồng chạy | Kiểm chứng và vận hành |
|---|---|
| [00. Tóm tắt bài toán và sản phẩm](#muc-00) | [11. Công nghệ và tương thích](#muc-11) |
| [01. Đối chiếu yêu cầu với mã đang chạy](#muc-01) | [12. Kiểm thử và số liệu đo](#muc-12) |
| [02. Các quyết định kiến trúc](#muc-02) | [13. Lộ trình hoàn thiện trong 14 ngày](#muc-13) |
| [03. Mô hình bài toán và các quy tắc bất biến](#muc-03) | [14. Quản lý thay đổi và truy vết](#muc-14) |
| [04. Cấu trúc thư mục và ranh giới mã nguồn](#muc-04) | [15. Cài đặt, vận hành và tích hợp liên tục](#muc-15) |
| [05. Quy tắc phụ thuộc và trách nhiệm](#muc-05) | [16. Danh mục rủi ro](#muc-16) |
| [06. Giao diện và quá trình chuẩn bị dữ liệu](#muc-06) | [17. Điều kiện hoàn thành và kịch bản bảo vệ](#muc-17) |
| [07. Máy chủ NestJS và hợp đồng API](#muc-07) | [18. Phương án khi yêu cầu thay đổi](#muc-18) |
| [08. MongoDB và vòng đời lịch sử](#muc-08) | [19. Quy trình bảo trì và hướng dẫn giải thích mã](#muc-19) |
| [09. Deep Learning và học tăng cường](#muc-09) | [20. Đánh giá cuối cùng](#muc-20) |
| [10. Luồng xử lý từ đầu đến cuối](#muc-10) | [21. Danh sách tự kiểm khi đọc và bàn giao](#muc-21) |

[Phụ lục A. Tra cứu 48 bước theo lưu đồ](#muc-a) · [Phụ lục B. Danh mục tệp và trách nhiệm](#muc-b) · [Phụ lục C. Từ điển thuật ngữ dùng trong dự án](#muc-c)

---

<a id="muc-00"></a>

# 00. Tóm tắt bài toán và sản phẩm

## 00.1. Người dùng cần giải quyết việc gì?

Cán bộ khảo thí có danh sách môn, sinh viên đăng ký, thời gian tổ chức, phòng và số giám thị. Với mỗi môn, họ cần xác định **thi ngày nào, ca nào, dùng những phòng nào và phân bao nhiêu chỗ cho từng phòng**. Nếu hai môn có chung sinh viên, hai môn phải khác ca. Nếu một phòng thiếu ghế, có thể chia môn sang nhiều phòng trong cùng ca.

Ví dụ xuyên suốt báo cáo là môn Toán có 46 sinh viên trong khi phòng lớn nhất có 40 chỗ. Chia 40 chỗ ở A101 và 6 chỗ ở A102 giải quyết sức chứa. Tuy vậy, Toán có 19 sinh viên học cả Lập trình Web. Hai môn vẫn cần khác ca. Nếu cùng ngày, cả 19 sinh viên đều góp vào điểm phạt.

## 00.2. Sản phẩm đầu ra

| Đầu việc | Người dùng quan sát được | Điều kiện đạt |
|---|---|---|
| Chuẩn bị | Nhập bảng, chọn tệp hoặc nạp dữ liệu mẫu | Nhận diện đúng môn, số lượng và ca mở |
| Kiểm tra | Thông báo gắn với dữ liệu có vấn đề | Có hướng sửa trước khi chạy lại |
| Xếp lịch | Bộ đếm tiến độ và nút dừng | Biết số lượt xong, kể cả lượt thất bại |
| So sánh | Thuật toán, seed, số ca và điểm phạt | Chọn được một lịch đã qua kiểm định |
| Bàn giao | CSV theo môn hoặc phòng | Tổng chỗ đã phân khớp sĩ số |
| Tra cứu | Mở một đợt từ Lịch sử | Xem đúng dữ liệu tại thời điểm chạy |

## 00.3. Thứ tự ưu tiên

1. Loại lịch vi phạm ràng buộc cứng.
2. Trong các lượt thành công, xếp lịch dùng ít ca hơn lên trước.
3. Khi bằng số ca, ưu tiên điểm phạt thấp hơn, sau đó xét thời gian chạy, tên thuật toán và seed.
4. Báo riêng tình trạng lưu. Có lịch hợp lệ và lưu thành công là hai kết quả khác nhau.

**Câu trả lời ngắn khi bảo vệ** — Đồ thị cho biết môn nào cần tách ca. Bộ phân phòng kiểm tra ghế, phòng máy và số giám thị. Bộ kiểm định kiểm tra lại toàn lịch. RL chỉ tham gia sau khi có lịch gốc hợp lệ. MongoDB giữ dữ liệu của từng lần chạy để mở lại.

<a id="muc-01"></a>

# 01. Đối chiếu yêu cầu với mã đang chạy

## 01.1. Phạm vi phiên bản

Mở `Khoi-dong.cmd`. [app.mts](../app.mts) kiểm tra các gói và biên dịch nếu cần. [launcher.ts](../src/backend/app/launcher.ts) dùng lại phiên hiện có hoặc mở NestJS trên 127.0.0.1. Trình duyệt tải ứng dụng React từ cùng địa chỉ. Bộ giải chạy trong một tiến trình Python riêng.

Ứng dụng phục vụ giao diện và API trên cùng cổng. Lưu đồ và báo cáo HTML trong `docs` có thể đọc ngoại tuyến.

| Câu hỏi | Đối chiếu mã | Kết luận |
|---|---|---|
| Bấm CMD gọi gì đầu tiên? | `Khoi-dong.cmd` và `launcher.ts → main` | Kiểm tra Python, tìm phiên có sẵn hoặc mở phiên mới |
| Giao diện gọi bộ giải bằng cách nào? | `useExam → run → api.solve → NestJS` | Gửi HTTP cục bộ đến NestJS |
| Tạo đợt trong DB khi nào? | `SolverService.solve` | Tạo mã trong bộ nhớ, giải rồi thử lưu |
| Tiến độ lấy từ đâu? | `emit`, stdout, `TextDecoder` | Truyền sự kiện trên cùng phản hồi HTTP |
| Mô hình có học khi bấm xếp lịch? | `solve_run.py` và `scripts/ml/training` | Ứng dụng đọc trọng số có sẵn. Huấn luyện chạy riêng |
| Lịch cũ được mở thế nào? | `storage.history` và `storage.load` | Liệt kê tóm tắt, nạp chi tiết theo mã đợt |

## 01.2. Những điểm dễ hiểu nhầm

| Mã | Nhầm lẫn | Hậu quả | Cách hiểu đúng |
|---|---|---|---|
| G01 | 202 đăng ký là 202 sinh viên | Báo sai quy mô | Có 164 mã sinh viên phân biệt trong bộ mẫu |
| G02 | Hai môn bằng sĩ số chắc chắn có người học chung | Tạo xung đột giả | Danh sách đăng ký mới xác định số người chung |
| G03 | Tổng ghế đủ thì chắc chắn ghép được | Bỏ qua phòng máy và tính độc quyền | Phải xét tổ hợp phòng của cả ca |
| G04 | Hai seed luôn tạo hai lịch khác nhau | Đếm dư phương án | Một số thuật toán có thứ tự chọn xác định |
| G05 | EXACT luôn trả lịch ít ca nhất | Diễn giải sai kết quả | Hàm dừng ở nghiệm khả thi đầu tiên |
| G06 | RL giảm điểm đồng nghĩa chạy nhanh hơn | Nhầm hai đại lượng | Đo thời gian và chất lượng riêng |
| G07 | HTTP 200 nghĩa là có lịch | Bỏ qua sự kiện lỗi | Phải đọc từng sự kiện đến cuối luồng |
| G08 | Xếp xong là có thể đóng cửa sổ | Mất gói chờ lưu | Kiểm tra `saved` hoặc xuất CSV trước |

## 01.3. Mục tiêu phần mềm và nghiên cứu

Mục tiêu phần mềm là tạo lịch kiểm tra được, chỉ ra lỗi dễ sửa và cho phép xuất, xem lại. Mục tiêu nghiên cứu là đo khi nào một chính sách đã huấn luyện cải thiện kết quả so với lịch gốc và so với phương pháp đơn giản hơn. Bằng chứng về phần mềm đến từ các ca kiểm thử và phiên thử. Bằng chứng nghiên cứu cần nhiều nguồn dữ liệu, cùng điều kiện đo và cách đối chiếu công bằng.

<a id="muc-02"></a>

# 02. Các quyết định kiến trúc

Mỗi dòng giải thích một lựa chọn đang có trong mã và giới hạn cần chấp nhận khi sử dụng lựa chọn đó.

| Mã | Quyết định | Lý do | Đánh đổi |
|---|---|---|---|
| ADR-01 | Một điểm mở bằng CMD | Người dùng chỉ mở một tệp | Máy cần Node.js, npm và Python |
| ADR-02 | React + TypeScript, Vite | Component nhận dữ liệu có kiểu, Zustand quản lý bản nháp, TanStack Query đồng bộ lịch sử | Mã TSX cần được biên dịch trước khi trình duyệt chạy |
| ADR-03 | NestJS trên Express | Controller nhận HTTP, service điều phối, Mongoose quản lý giao dịch | Cần kiểm soát cả tiến trình Node.js và Python |
| ADR-04 | Tách tiến trình giải | Dừng cả đợt khi giao diện vẫn hoạt động | Tốn thời gian khởi tạo và truyền JSON |
| ADR-05 | Pydantic kiểm tra kiểu, lõi kiểm tra nghiệp vụ | Phân biệt lỗi cấu trúc và mâu thuẫn tài nguyên | Cần đồng bộ khi đổi trường |
| ADR-06 | Dựng đồ thị một lần cho một đợt | Các thuật toán dùng cùng đầu vào | Bảng dùng chung phải được coi là chỉ đọc |
| ADR-07 | Mặc định tối đa hai lượt đồng thời | Giới hạn số lượt cạnh tranh tài nguyên | Hai luồng Python không bảo đảm tăng tốc gấp đôi |
| ADR-08 | Truyền NDJSON | Hiện tiến độ ngay khi có lượt xong | Phải ghép lại dữ liệu giữa nhiều lần đọc |
| ADR-09 | Kiểm định độc lập với thuật toán | Dùng cùng chuẩn để kiểm tra chín bộ giải và RL | Tốn thêm thời gian kiểm tra |
| ADR-10 | Học với PyTorch, suy luận bằng NumPy | Người dùng thông thường không phải cài PyTorch | Cần kiểm thử hai cách tính Q tương đương |
| ADR-11 | Lưu đầu vào theo đợt | Có thể giải thích lịch cũ dù đã sửa bảng | Cần quản lý dung lượng và quyền đọc |
| ADR-12 | Tách mỗi lượt thành tài liệu riêng | Giảm kích thước tài liệu tổng | Thao tác ghi và xóa cần giao dịch |
| ADR-13 | Gói chờ lưu nằm trong cửa sổ | Vẫn có kết quả khi MongoDB lỗi | Phải thử lưu trước khi đóng |
| ADR-14 | Lịch sử cũ chỉ đọc | Bảo toàn dữ liệu trước đây | Cần duy trì thêm đường đọc tương thích |

<a id="muc-03"></a>

# 03. Mô hình bài toán và các quy tắc bất biến

## 03.1. Đối tượng nghiệp vụ

| Đối tượng | Định danh | Trường quan trọng | Ví dụ |
|---|---|---|---|
| Môn | `courseId` | `name, enrolled, lecturer, durationMinutes, requireLab` | MATH101, 46 người, 90 phút |
| Đăng ký | `studentId + courseId` | Một cặp duy nhất | SV028 học MATH101 |
| Ca | `slotId` | `date, time, invigilators, maxRooms` | C1, 07 giờ 30, 6 giám thị |
| Phòng | `roomId` | `building, capacity, lab, availableSlotIds` | LAB01, 32 chỗ, phòng máy |
| Đợt | `id` | Danh mục, cấu hình và trạng thái | Một lần nhấn nút chạy |
| Lượt | Thuật toán và seed trong một đợt | Lịch, điểm, thời gian và lý do | DSATUR, 17 |
| Phân phòng | Môn, ca và phòng | `capacity, allocated` | A102 có 35 ghế, dùng 6 |

Một môn có đúng một ca. Trong ca đó môn có thể dùng nhiều phòng. Một phòng trong một ca chỉ phục vụ một môn, kể cả khi còn thừa ghế. Đầu ra ghi **số chỗ đã phân**. Hệ thống chưa gán số báo danh vào từng ghế hoặc phân công giám thị theo tên.

## 03.2. Dữ liệu mẫu và nguồn gốc các cạnh

Hàm [CatalogService.sample()](../src/backend/src/services/catalog.service.ts) lấy ngày hiện tại cộng 7 và 8 ngày. Báo cáo gọi hai ngày này là D1 và D2. Các mã sinh viên được sinh liên tiếp theo khoảng bao gồm cả hai đầu.

| Môn | Giảng viên | Thời lượng | Mã sinh viên | Sĩ số | Phòng máy |
|---|---|---:|---|---:|---|
| MATH101 · Toán cao cấp | Trần Minh | 90 phút | SV001–SV046 | 46 | Không |
| WEB201 · Lập trình Web | Lê Thu | 60 phút | SV028–SV057 | 30 | Có |
| DB202 · Cơ sở dữ liệu | Vũ Hoàng | 90 phút | SV050–SV087 | 38 | Không |
| ENG105 · Tiếng Anh học thuật | Phan Thảo | 60 phút | SV088–SV122 | 35 | Không |
| AI301 · Trí tuệ nhân tạo | Lê Thu | 90 phút | SV118–SV145 | 28 | Có |
| NET204 · Mạng máy tính | Đặng Khoa | 90 phút | SV140–SV164 | 25 | Không |

`46 + 30 + 38 + 35 + 28 + 25 = 202` lượt đăng ký. Mã nhỏ nhất là SV001 và lớn nhất là SV164, không có khoảng trống. Bộ mẫu có 164 sinh viên phân biệt.

| Cạnh | Nguồn gốc | Sinh viên chung | Tác động |
|---|---|---:|---|
| MATH101 ↔ WEB201 | SV028–SV046 | 19 | Cấm trùng ca, tính điểm khi cùng ngày |
| WEB201 ↔ DB202 | SV050–SV057 | 8 | Cấm trùng ca, tính điểm khi cùng ngày |
| ENG105 ↔ AI301 | SV118–SV122 | 5 | Cấm trùng ca, tính điểm khi cùng ngày |
| AI301 ↔ NET204 | SV140–SV145 | 6 | Cấm trùng ca, tính điểm khi cùng ngày |
| WEB201 ↔ AI301 | Cùng giảng viên Lê Thu | 0 | Cấm trùng ca, không cộng điểm sinh viên |

`build_conflicts` gộp sinh viên có cùng danh sách môn. Mỗi nhóm làm tăng trọng số của từng cặp môn trong nhóm theo đúng số người. Tên giảng viên được chuẩn hóa Unicode NFC, thu gọn khoảng trắng và chuyển chữ thường. Cạnh khai báo thủ công hoặc cùng giảng viên dùng `setdefault` để bảo toàn số sinh viên đã đếm.

## 03.3. Ràng buộc cứng

| Mã | Quy tắc | Nơi kiểm tra | Trường hợp từ chối |
|---|---|---|---|
| H01 | Mã môn, ca và phòng không trùng | `problem.indexed` | Hai phòng cùng mã |
| H02 | Đăng ký trỏ đến môn có thật và mỗi cặp chỉ xuất hiện một lần | `Problem` | SV028 đăng ký WEB201 hai lần |
| H03 | Nếu có cả sĩ số và danh sách thì phải khớp | `Problem` | Khai 46 người nhưng chỉ có 45 mã |
| H04 | Mỗi môn xuất hiện đúng một lần | `verify` | Thiếu một môn hoặc lặp môn |
| H05 | Môn xung đột không chung ca | `build_conflicts, verify` | Toán và Web cùng C1 |
| H06 | Ca nằm trong miền cho phép, đủ thời lượng | `Problem.domains` | Môn 90 phút chỉ có 60 phút |
| H07 | Phòng mở đúng ca và đúng loại | `available_resources, verify` | Môn máy dùng phòng lý thuyết |
| H08 | Không tái sử dụng phòng trong cùng ca | `pack, verify` | Hai môn cùng A101 ở C2 |
| H09 | Tổng phân bổ bằng sĩ số, từng phòng không vượt sức chứa | `materialize, verify` | 41 người vào phòng 40 chỗ |
| H10 | Tổng số phòng trong ca không vượt nguồn lực | `room_limit, verify` | 5 giám thị mở 3 phòng với định mức 2 |
| H11 | Không trùng giờ mở ca trong cùng ngày | `Problem` và bảng ca | Hai ca cùng bắt đầu lúc 07 giờ 30 |

Giao diện yêu cầu 2–6 ca mỗi ngày. Lõi tính khoảng sử dụng của ca từ giờ bắt đầu tới ca kế tiếp trong ngày. Ca cuối có giới hạn tới nửa đêm. Nếu còn thiếu thời lượng môn, hệ thống không thể loại ca dựa trên số phút cần thiết. Quy tắc này cần đối chiếu với giờ đóng cửa thực tế.

## 03.4. Tài nguyên và tiền kiểm

`Giới hạn phòng = min(số phòng mở, maxRooms, floor(số giám thị / định mức mỗi phòng))`

Bộ mẫu có 3 phòng mở, tối đa 3 phòng, 6 giám thị và định mức 2. Hệ thống được dùng tối đa 3 phòng. Tổng sức chứa lý thuyết là `40 + 35 + 32 = 107`. Riêng môn máy chỉ có LAB01 với 32 chỗ. Khi giảm xuống 5 giám thị, giới hạn còn 2 phòng, sức chứa lớn nhất còn 75 chỗ cho môn thường.

Các kiểm tra trong `Problem` và `precheck` diễn ra trước khi thử nhiều thuật toán.

1. Tìm sinh viên phải dự nhiều môn hơn số ca.
2. Xét các môn chỉ còn một ca. Hai môn kề nhau cùng bị ép vào ca đó làm đợt dừng sớm.
3. Kiểm tra tổng ghế và lượt mở phòng của kỳ thi rồi kiểm tra riêng từng ca bị ép.
4. Tìm các nhóm môn đôi một xung đột. Nếu hợp các ca cho phép nhỏ hơn số môn trong nhóm thì không thể xếp.

Ví dụ ba môn A, B, C đều xung đột với nhau và chỉ được dùng C1, C2. Ba môn cần ba ca khác nhau nhưng hợp miền chỉ có hai phần tử. Hệ thống có thể trả `CLIQUE_CONFLICT`. Qua bước này vẫn phải thử ghép phòng thực tế.

## 03.5. Điểm phạt và cách đọc kết quả

**Quy ước của bản đang chạy.** [DEFAULT_CONFIG](../src/shared/contracts.ts) đặt bốn trọng số là `[3, 1, 5, 2]`. Ở đây một cặp liền ca được tính vào cả A và D. Khi đối chiếu các phương án, cần giữ cùng trọng số và cùng cách đếm.

Trong [penalty.py](../src/backend/src/services/exam_core/scoring/penalty.py), `breakdown` trả bốn số đếm. `weighted` nhân lần lượt với trọng số. Cấu hình dưới đây là mặc định của ứng dụng CMD.

| Ký hiệu | Trường | Đơn vị đếm | Trọng số |
|---|---|---|---:|
| A | `adjacent` | Sinh viên chung trên từng cặp môn thi hai ca liền nhau cùng ngày | 3 |
| D | `sameDay` | Sinh viên chung trên từng cặp môn thi cùng ngày, gồm cả ca liền nhau | 1 |
| R | `extraRooms` | Tổng số phòng vượt quá phòng đầu của mỗi môn | 5 |
| B | `extraBuildings` | Tổng số tòa vượt quá tòa đầu của mỗi môn | 2 |

**P = 3A + D + 5R + 2B.** Một sinh viên thi hai ca liền nhau cùng ngày đóng góp 4 điểm. Nếu hai ca cùng ngày cách nhau ít nhất một ca, người đó đóng góp 1 điểm. Một sinh viên thi ba môn có thể đóng góp trên ba cặp môn. Mỗi cạnh trong đồ thị được xét một lần.

**Ví dụ tính tay** — Lịch gốc DSATUR có ba cặp môn chung sinh viên thi trong D1. ENG105 và AI301 có 5 người, AI301 và NET204 có 6 người, WEB201 và DB202 có 8 người. Tổng là 19. Cả ba cặp đều liền ca. MATH101 dùng thêm một phòng cùng tòa.

`P gốc = 3 × 19 + 1 × 19 + 5 × 1 + 2 × 0 = 81`

Sau tinh chỉnh, AI301 và DB202 chuyển sang D2. Không còn cặp môn chung sinh viên thi cùng ngày. Toán vẫn dùng hai phòng.

`P sau = 3 × 0 + 1 × 0 + 5 × 1 + 2 × 0 = 5`

Điểm giảm 76, khoảng 93,8% trong ví dụ này. Số ca sử dụng vẫn là 3. Chỉ so sánh trực tiếp điểm phạt khi dùng cùng dữ liệu và cùng trọng số.

## 03.6. Chín thuật toán tạo và cải thiện lịch

| Mã | Cách chọn hoặc thay đổi phương án | Khi đáng thử | Hạn chế |
|---|---|---|---|
| DSATUR | Ưu tiên môn có nhiều màu lân cận khác nhau. Phá hòa theo bậc, miền ca rồi mã môn | Đồ thị nhiều ràng buộc | Thứ tự tham lam có thể dẫn tới quay lui |
| WP | Sắp theo bậc giảm dần, miền nhỏ và mã môn | Cần lịch gốc nhanh | Thứ tự không đổi theo độ bão hòa |
| FF | Xét môn theo thứ tự còn lại, thử ca đầu phù hợp | Mốc so sánh đơn giản | Nhạy với thứ tự đầu vào |
| BF | Ưu tiên ca còn ít chỗ dư rồi thử ghép phòng | Tận dụng ca đã mở | Tổng chỗ dư chưa phản ánh phân mảnh phòng |
| EXACT | Duyệt có quay lui, bỏ giới hạn số lần thử thông thường | Tối đa 16 môn, cần xác định tính khả thi | Vẫn chịu thời hạn, dừng ở nghiệm hợp lệ đầu tiên |
| TABU | Bắt đầu từ DSATUR, thử các bước chuyển và hạn chế lặp gần đây | Tìm kiếm cục bộ | Phụ thuộc vùng lân cận và thời gian |
| SA | Dùng nhiệt độ để đôi khi chấp nhận bước kém hơn | Thoát cực tiểu cục bộ | Kết quả thay đổi theo seed |
| GA | Lai các ánh xạ môn → ca tốt, để bộ dựng hoàn chỉnh lịch | Thử nhiều tổ hợp | Tốn nhiều lần dựng và kiểm tra |
| ACO | Tăng ưu tiên cặp môn–ca tốt và giảm dần dấu vết cũ | Tái sử dụng thông tin giữa nhiều vòng | Mỗi vòng cần nhiều lần thử |

**Từ tô màu đến phòng thi** — Khi thử thêm một môn vào ca, `pack` xét lại cả nhóm trong ca. Môn máy được ưu tiên, tiếp đến là môn có sĩ số lớn. `covers` tìm tập phòng đủ ghế và giữ lại hạn mức cho các môn còn lại. Khi lựa chọn trước làm thiếu phòng, bộ giải quay lui. `materialize` chia số người cụ thể, sau đó sắp theo ngày, thứ tự ca và mã môn.

`NO_SOLUTION_FOUND` nghĩa là phương pháp vừa chạy chưa tìm được lịch. `DEADLINE_EXCEEDED` nghĩa là hết thời gian. `INFEASIBLE` của EXACT chỉ xuất hiện khi duyệt hết miền mà không có nghiệm. Ba thông báo dẫn tới ba cách xử lý khác nhau.

<a id="muc-04"></a>

# 04. Cấu trúc thư mục và ranh giới mã nguồn

[Cây tệp tương tác](legacy/luong-xep-lich-thi.html#thu-muc) cho phép tìm tên file và quay lại đúng bước sử dụng nó. Phụ lục cuối báo cáo giải thích từng tệp. Thư mục dữ liệu chạy được tách khỏi danh mục mã nguồn.

```text
ExamDesk/
├── src/
│   ├── backend/
│   │   ├── app/                 launcher.ts và main.ts
│   │   ├── tests/
│   │   │   ├── e2e/             HTTP, vòng đời cửa sổ và tệp CSV
│   │   │   ├── integration/     tiến trình bộ giải và MongoDB
│   │   │   └── unit/            quy tắc, thuật toán, mô hình
│   │   └── src/
│   │       ├── scheduling.module.ts  nhóm chức năng xếp lịch
│   │       ├── history.module.ts     nhóm chức năng lưu và đọc lịch
│   │       ├── api/             các controller NestJS
│   │       ├── middleware/      kiểm tra Host và Origin
│   │       ├── infra/           MongoDB và tiến trình con
│   │       ├── dto/             cấu trúc yêu cầu HTTP
│   │       ├── schemas/         bản chụp và cấu hình bộ giải
│   │       ├── repositories/    lưu và đọc lịch sử
│   │       └── services/        điều phối, exam_core, rl_policy
│   ├── shared/contracts.ts      dữ liệu chung của React và NestJS
│   └── frontend/
│       ├── src/
│       │   ├── app.tsx          StrictMode và QueryClientProvider
│       │   ├── entities/        trạng thái và dữ liệu dùng chung
│       │   ├── types/           kiểu TypeScript và quy ước tệp
│       │   ├── hooks/           xử lý sự kiện và điều phối
│       │   ├── screens/         10 màn hình
│       │   ├── components/      bảng, thanh công cụ và thông báo
│       │   ├── services/        fetch, kiểm tra ô, giải mã NDJSON
│       │   └── styles/          CSS
│       ├── assets/              logo và ảnh nền
│       ├── tests/               kiểm thử React
│       └── index.html
├── config/                      cấu hình, manifest và trọng số RL
├── docs/                        báo cáo, lưu đồ và hướng dẫn
├── scripts/                     Dung.cmd, convert.py và ml/
├── .github/workflows/ci.yml
├── .env.example
├── .gitattributes
├── .gitignore
├── README.md
├── Khoi-dong.cmd
├── app.mts
├── package.json và package-lock.json
├── eslint.config.mjs
├── config.yaml
├── pyproject.toml
└── requirements.txt
```

### Cách lần theo nút xếp lịch

1. [Layout.tsx](../src/frontend/src/components/Layout.tsx) nhận click trong khi [Review.tsx](../src/frontend/src/screens/Review.tsx) hiển thị cấu hình. [useExam.ts](../src/frontend/src/hooks/useExam.ts) đọc [Zustand](../src/frontend/src/entities/store.ts) rồi gọi [api.solve](../src/frontend/src/services/api.ts).
2. [main.ts](../src/backend/app/main.ts) nhận `POST /api/solve/stream`. [LocalMiddleware](../src/backend/src/middleware/local.ts) kiểm tra nguồn. [ResponsePolicy](../src/backend/src/middleware/response.interceptor.ts) gắn mã yêu cầu. `ValidationPipe` đối chiếu JSON với [SolveDto](../src/backend/src/dto/requests.ts).
3. [SchedulingController](../src/backend/src/api/scheduling.controller.ts) mở NDJSON và duyệt bộ sinh bất đồng bộ của [SolverService](../src/backend/src/services/solver.service.ts). [infra/python.ts](../src/backend/src/infra/python.ts) dùng `spawn` để mở [solve.py](../src/backend/src/services/solve.py), ghi đầu vào qua stdin và đọc từng dòng stdout.
4. [HistoryService](../src/backend/src/services/history.service.ts) kiểm tra kết quả. [HistoryRepository](../src/backend/src/repositories/history.repository.ts) dùng [mô hình Mongoose](../src/backend/src/schemas/history.ts) để lưu cả đợt và các lượt trên [MongoDB](../src/backend/src/infra/mongo.ts).
5. NestJS trả `result` có trạng thái lưu. [readEvents](../src/frontend/src/services/api.ts) tách dòng. Zustand cập nhật kết quả, [Results.tsx](../src/frontend/src/screens/Results.tsx) hiện lịch và TanStack Query làm mới [lịch sử](../src/frontend/src/screens/History.tsx). Nếu kho lỗi, giữ `pendingSave` để thử lại mà không chạy lại thuật toán.

[AppModule](../src/backend/app/app.module.ts) khởi tạo phiên và đăng ký các quy tắc chung của HTTP. [SchedulingModule](../src/backend/src/scheduling.module.ts) nhận lệnh nhập, giải và xuất. [HistoryModule](../src/backend/src/history.module.ts) quản lý lịch sử và cấp HistoryService cho bộ giải. Controller chuyển yêu cầu xuống dịch vụ. Chỉ repository đọc và ghi bản ghi lịch sử.

## 04.1. Tìm đúng nơi khi cần sửa

| Muốn thay đổi | Mở tệp đầu tiên | Sau đó đối chiếu |
|---|---|---|
| Cách mở cửa sổ | `launcher.ts` | `Khoi-dong.cmd`, `scripts/Dung.cmd` |
| Thêm cột dữ liệu môn | `services/intake.py` | `screens/Editor.tsx`, `schemas/solver.py`, `problem.py`, CSV |
| Điều kiện tách ca | `graph/conflicts.py` | `graph/bounds.py`, `validation/validate_schedule.py` |
| Chia phòng | `rooms/allocate.py` | `rooms/capacity.py` và kiểm định |
| Thay trọng số | `scoring/penalty.py` | Mặc định UI, schema, máy chủ, Problem và dữ liệu ML |
| Cách xếp hạng | `services/solve.py` | `history.repository.ts → ordered` cho bản ghi cũ và màn hình so sánh |
| Hợp đồng trả về | `services/solver.service.ts` | `hooks/useExam.ts`, `schemas/history.ts` và kiểm thử HTTP |
| Mô hình | `config/registry/model-manifest.json` | `checkpoint.py`, `environment.py` và kết quả VAL |

<a id="muc-05"></a>

# 05. Quy tắc phụ thuộc và trách nhiệm

## 05.1. Lớp nào biết điều gì?

| Lớp | Nhận từ | Trả cho | Ranh giới |
|---|---|---|---|
| Cửa sổ | Người dùng, tệp và HTTP | API cục bộ, bảng kết quả | Trình bày dữ liệu và kiểm tra sớm |
| Máy chủ | HTTP và stdout | Tiến trình con, kho lưu trữ, cửa sổ | Điều phối, quản lý phiên và tạo CSV |
| Đọc dữ liệu | Dòng nhập, chuỗi tệp | Dòng đã chuẩn hóa hoặc lỗi | Hiểu định dạng đầu vào |
| Điều phối đợt | Snapshot và cấu hình | Lõi giải và luồng sự kiện | Quản lý giới hạn, đồng hồ và xếp hạng |
| Lõi | Problem và thuật toán | Lịch, điểm và trạng thái | Quyết định tính khả thi của lịch |
| RL | Lịch hợp lệ, hàm đánh giá và mô hình | Đề xuất cải thiện | Dùng cùng chuẩn kiểm định với lõi |
| Lưu trữ | Gói máy chủ gửi | Lịch sử, dữ liệu chi tiết hoặc lỗi | Quản lý MongoDB và giao dịch |

## 05.2. Ba dạng dữ liệu cần phân biệt

1. **Dòng nhập** có thể chứa ngày theo cách viết Việt Nam, mã sinh viên ngăn bằng dấu phẩy và số ở dạng chuỗi.
2. **Catalog** là dữ liệu giao diện đã chuẩn hóa để gửi và lưu. Nó gồm môn, đăng ký, ca, phòng và định mức giám thị.
3. **Snapshot** là dữ liệu dùng cho bộ giải. Máy chủ bổ sung mã kỹ thuật, phiên bản và trọng số. `Problem` tạo các cấu trúc tra cứu trong bộ nhớ từ bản này.

### Cách tự kiểm tra dữ liệu khi học mã

Đặt điểm dừng trong tệp TypeScript hoặc Python tương ứng. Dùng cùng một môn trong suốt quá trình để dễ đối chiếu. Với môn Toán, bạn sẽ thấy các thay đổi sau.

| Mốc | Biến cần nhìn | Điều cần thấy |
|---|---|---|
| Bảng nhập | `draft.courses` | `enrolled` có thể là chuỗi `"46"`. Danh sách sinh viên là nội dung của một ô |
| Sau nút Tiếp tục | `prepared.courses` và `prepared.enrollments` | Sĩ số đã là số 46. Mỗi cặp sinh viên và môn là một dòng đăng ký |
| Lúc gửi | `catalog` và `config` | Có MATH101, thông tin phòng và quy tắc chạy. Vẫn chưa có ca do thuật toán chọn |
| Khi tính lịch | `Problem.adj` và `Problem.domains` | Web là môn xung đột với Toán. Miền ca gồm những ca có thể xét, chưa phải kết quả |
| Khi có phương án | `run.schedule` | MATH101 được gán C3, chia 40 người ở A101 và 6 người ở A102 |
| Khi hiển thị | `batch.runs` và `selected` | React lấy lượt hợp lệ đang chọn rồi ghép mã môn với tên, ngày giờ và giảng viên trong `batch.catalog` |

Một môn có thể có nhiều phòng trong cùng một ca. Trường `allocated` cho biết số sinh viên được phân vào từng phòng. Kết quả này chưa chỉ định cụ thể SV028 ngồi ở phòng nào hay ghế số mấy.

## 05.3. Quy tắc khi bổ sung mã

- Đặt luật nghiệp vụ vào lõi và viết ca kiểm thử vi phạm luật đó. Giao diện có thể lặp một kiểm tra đơn giản để báo lỗi sớm.
- Mọi thuật toán mới trả cùng cấu trúc lịch. Chỉ công nhận lịch sau khi vượt qua `verify`.
- Tiến trình con gửi dữ liệu máy đọc được qua stdout. Ghi thông tin chẩn đoán sang stderr để tránh làm hỏng luồng.
- Nếu thay đổi trường lưu, thử mở lại cả bản ghi hiện hành và bản ghi tương thích trước khi phát hành.
- Dùng dữ liệu thử riêng cho kiểm thử ghi, xóa, dừng và khôi phục.

<a id="muc-06"></a>

# 06. Giao diện và quá trình chuẩn bị dữ liệu

**Client là trình duyệt.** React là phần giao diện chạy bên trong trình duyệt. Một Screen cũng là một React Component. Trong mã nguồn, `screens` chứa màn hình nghiệp vụ, còn `components` chứa phần giao diện dùng chung. Tên thư mục giúp tìm mã, còn thứ tự gọi thực tế phụ thuộc vào sự kiện người dùng.

## 06.1. Tổ chức giao diện

[index.html](../src/frontend/index.html) cung cấp phần tử root. [app.tsx](../src/frontend/src/app.tsx) khởi tạo React trong StrictMode và gắn QueryClientProvider. [Layout.tsx](../src/frontend/src/components/Layout.tsx) chọn màn hình. [style.css](../src/frontend/src/styles/style.css) định dạng cửa sổ.

[store.ts](../src/frontend/src/entities/store.ts) giữ bản nháp, phương án và tiến độ trong Zustand. TanStack Query quản lý vòng đời truy vấn khởi tạo và lịch sử. [contracts.ts](../src/shared/contracts.ts) chia sẻ kiểu dữ liệu giữa React và NestJS. DTO tại máy chủ kiểm tra dữ liệu thực nhận.

Ba hook chia việc theo thao tác trên màn hình. [useSources](../src/frontend/src/hooks/useSources.ts) nhận CSV hoặc DIMACS và ngăn hai tệp cùng loại ghi đè nhau. [useExam](../src/frontend/src/hooks/useExam.ts) quản lý phiên, tiến độ, hủy, xuất CSV và thử lưu lại. [useHistory](../src/frontend/src/hooks/useHistory.ts) quản lý danh sách, mở và xóa lịch. Màn hình chỉ gọi hook. Phím tắt và nút bấm dùng chung hàm xử lý.

Mỗi phần giao diện đăng ký những trường cần hiển thị trong Zustand. Khi số lượt hoàn tất thay đổi, màn hình xếp lịch nhận tiến độ mới. Thanh điều hướng chỉ theo dõi đợt có đang chạy hay không. Khi tạo kỳ mới, ứng dụng yêu cầu xác nhận nếu đã sửa dữ liệu hoặc còn tệp chờ nhập.

```text
Thao tác người dùng
  → nút hoặc ô nhập trong màn hình
  → hàm điều phối trong hooks/
  → kiểm tra cục bộ và cập nhật state
  → services/api.ts gửi yêu cầu tới NestJS
  → dữ liệu trả về hoặc thông báo lỗi
  → cập nhật state và hiển thị
```

### Hai nút dễ nhầm trên giao diện

| Nút | Nơi nhận nhấp chuột | Dữ liệu đi ra | Khi nào đổi màn hình? |
|---|---|---|---|
| [Tiếp tục xếp lịch](legacy/luong-xep-lich-thi.html#buoc-06) | `Layout.tsx → review()` | `prepare(draft)` kiểm tra ca và phòng, gửi bảng môn qua `POST /api/intake/validate` | Dữ liệu đạt yêu cầu thì có `prepared` và chuyển đến `review` |
| [Bắt đầu xếp lịch tự động](legacy/luong-xep-lich-thi.html#buoc-12) | `Layout.tsx → run()` | `api.solve(prepared, options)` gửi `POST /api/solve/stream` | Trong khi giải, vẫn ở `review` để theo dõi tiến độ. Có lịch hợp lệ mới sang `results` |

**Vì sao bấm nút ở màn hình Review mà phải mở Layout.tsx?** React ghép giao diện từ nhiều thành phần. `Layout` vẽ thanh công cụ chung, trong đó có nút chạy. `Review` vẽ phần cấu hình và tiến độ phía dưới. Cả hai cùng đọc Zustand. Khi Hook thay đổi `progress`, một bên đổi nút thành “Dừng xếp lịch”, bên kia vẽ lại thanh tiến độ.

**Khi nào có gọi máy chủ?** Sửa một ô, đổi phương án đã tải hoặc lọc theo phòng là thao tác tại cửa sổ. Đọc tệp, xác thực bảng môn, giải, lưu lại, mở lịch sử hoặc xuất CSV cần API. TanStack Query quản lý việc tải trạng thái khởi tạo và lịch sử. Zustand giữ bản nháp, các tùy chọn và phương án đang xem.

## 06.2. Đặc tả 10 màn hình

| Màn hình và khóa | Hàm dựng chính | Người dùng làm gì | Dữ liệu chuyển tiếp |
|---|---|---|---|
| Tổng quan · `home` | `Home` | Xem số môn, ca, phòng và lượt dự thi. Nhập dữ liệu, tạo ca, tải mẫu CSV hoặc mở lịch gần đây. | Bảng nhập, bộ tạo ca hoặc kết quả đã lưu |
| Nguồn dữ liệu · `sources` | `Sources` | Chọn tệp, tải mẫu biểu, sửa phần nhập lỗi | Các dòng đã đọc hoặc vị trí lỗi |
| Môn thi · `courses` | `Editor · courses` | Nhập sĩ số, danh sách, giảng viên, hạn chế ca | `draft.courses` |
| Ca thi · `slots` | `Editor · slots` | Chọn ngày giờ, giám thị, giới hạn phòng | `draft.slots` |
| Phòng thi · `rooms` | `Editor · rooms` | Điền sức chứa, tòa, phòng máy, thời gian mở | `draft.rooms` |
| Rà soát · `review` | `Review` | Xem thống kê, chọn thuật toán, seed, trọng số và RL | `prepared` và `config` |
| Kết quả · `results` | `Results` | Chọn phương án, lọc lịch, tải CSV | `batch.catalog`, `selected` và bộ lọc |
| So sánh · `compare` | `Compare` | Đối chiếu số ca, điểm, thời gian và trạng thái | Phương án người dùng muốn xem |
| Lịch sử · `history` | `History` | Mở lịch đã lưu hoặc xác nhận xóa một đợt | Bản chụp và các lượt đã lưu |
| Hướng dẫn nhanh · `help` | `Help` | Đọc hướng dẫn và thử bộ mẫu | `sample` nạp dữ liệu vào bảng |

Ba màn hình môn, ca và phòng dùng chung `Editor`. Khi thuyết trình, có thể mở hàm này trước rồi lần tới từng hàm dựng bảng.

## 06.3. Bốn nguồn tệp đầu vào

| Nguồn | Trường hoặc cú pháp | Hành vi |
|---|---|---|
| CSV môn hoặc đăng ký | `ma_mon, ten_mon, ma_sv` hoặc `so_sv` | Gộp nhiều dòng đăng ký thành danh sách của môn |
| CSV ca | `ma_ca, ngay_thi, gio_bat_dau, so_giam_thi, so_phong_toi_da` | Kiểm tra ngày, giờ và số lượng theo ca |
| CSV phòng | `ma_phong, toa_nha, so_cho`, tùy chọn `phong_may, ca_mo_phong` | Quy đổi thành phòng và tập ca mở |
| DIMACS | Dòng khai báo đồ thị và các cạnh | Liên hệ đỉnh với môn qua cột `dinh` hoặc tạo bản nháp để bổ sung |

Ví dụ tệp đăng ký tối giản có một sinh viên chung.

```csv
ma_sv,ma_mon,ten_mon
SV01,TOAN,Toán
SV02,TOAN,Toán
SV02,WEB,Lập trình Web
SV03,WEB,Lập trình Web
```

Kết quả mong đợi là 2 môn, 4 lượt đăng ký, 3 sinh viên và một cạnh trọng số 1. Nếu chỉ nhập hai dòng sĩ số bằng 2 mà thiếu danh sách hoặc khai báo xung đột, chương trình thiếu bằng chứng để biết SV02 học cả hai.

Lệnh `python -m scripts.convert --help` mô tả cách chuẩn bị dữ liệu thử từ thư mục gốc. Với cặp STU và CRS, công cụ xuất CSV đăng ký. Với tệp COL, công cụ tạo JSON để kiểm tra đồ thị.

## 06.4. Vòng đời dữ liệu trong cửa sổ

| Trạng thái | Khi nào ghi | Khi nào dùng | Lưu ý |
|---|---|---|---|
| `uploads` | Chọn tệp | Trước khi nhập | Có thể chỉnh dữ liệu lỗi rồi đọc lại |
| `courses, slots, rooms` | Thêm, sửa, nhập tệp hoặc nạp mẫu | Khi chuyển sang rà soát | Bản đang biên tập |
| `prepared` | `review → prepare` hoàn tất | Khi bấm chạy | Tách danh sách thành từng đăng ký |
| `busy` | Ngay trước `fetch` | Khóa nút hoặc chặn chuyển màn hình | Được xóa trong `finally` |
| `progress` | Mỗi sự kiện progress | Cập nhật bộ đếm | 100% lượt xong vẫn cần chờ kết quả lưu |
| `runs, batch.catalog` | Kết quả thành công hoặc mở lịch sử | So sánh, lọc, xuất CSV | Dùng đúng dữ liệu của kết quả |
| `pending` | MongoDB chưa lưu được | Bấm lưu lại | Chỉ tồn tại trong bộ nhớ cửa sổ |

## 06.5. Tối ưu thao tác và xử lý gián đoạn

Mỗi sự kiện progress cập nhật Zustand. React hiển thị thông điệp và số lượt đã xong. Esc hoặc nút Dừng gửi một yêu cầu hủy riêng. Nếu luồng mất kết nối trước khi có kết quả, kiểm tra Lịch sử trước khi chạy lại.

<a id="muc-07"></a>

# 07. Máy chủ NestJS và hợp đồng API

**Cách đọc mã định tuyến.** Trong [SchedulingController](../src/backend/src/api/scheduling.controller.ts), ghép `@Controller("api")` với `@Post("solve/stream")` để có `POST /api/solve/stream`. `@Body()` lấy nội dung yêu cầu. `@Res()` cho phép hàm `stream` ghi từng sự kiện vào phản hồi Express.

## 07.1. Đọc endpoint từ trái sang phải

Lấy ví dụ `POST http://127.0.0.1:13790/api/solve/stream`. Cổng thực tế có thể khác nếu cổng ưu tiên đang bận.

| Thành phần | Ý nghĩa trong ứng dụng |
|---|---|
| `POST` | Gửi dữ liệu để thực hiện thao tác |
| `http` | Giao thức giữa React và NestJS |
| `127.0.0.1` | Máy đang chạy ứng dụng |
| `13790` | Cổng ưu tiên của máy chủ cục bộ |
| `/api` | Nhóm đường dẫn xử lý dữ liệu |
| `/solve` | Chức năng xếp lịch |
| `/stream` | Phản hồi gồm nhiều sự kiện truyền dần |
| `Content-Type` của yêu cầu | `application/json`, thân chứa catalog và config |
| `Content-Type` của phản hồi | `application/x-ndjson`, mỗi dòng là một đối tượng JSON |

Với `GET /api/history/{id}`, phần `{id}` là chỗ thay bằng mã thật của đợt. Với `DELETE` trên cùng đường dẫn, hành động là xóa bản ghi được phép xóa. Phương thức và đường dẫn cùng quyết định chức năng.

Mở `/docs` để xem Swagger UI hoặc `/openapi.json` trên cùng địa chỉ của ứng dụng để xem các tuyến đã đăng ký và cấu trúc yêu cầu. NestJS dùng DTO để kiểm tra JSON trước khi chạy dịch vụ. Ví dụ, hai seed trùng nhau, ba trọng số thay vì bốn hoặc hơn 240 lượt sẽ bị từ chối trước khi mở luồng phản hồi. Xung đột hai môn bị ép vào cùng ca được bộ giải phát hiện sau khi mở luồng và trả thành sự kiện `error`. Nếu thân yêu cầu sai cấu trúc, ứng dụng trả HTTP 400 kèm `type` và `message`.

## 07.2. Từng lớp khi bấm xếp lịch

| Thứ tự | Điểm đi qua | Công việc chính | Dữ liệu đưa tiếp |
|---:|---|---|---|
| 1 | `#cta-solve` | Nhận click | Trạng thái hiện tại |
| 2 | `useExam → run` | Kiểm tra seed, số lượt và khóa gửi | `catalog, config` |
| 3 | `services/api.ts → fetch` | Mã hóa JSON, gửi POST | Byte UTF-8 |
| 4 | `NestJS và Express` | Nhận kết nối chỉ trên 127.0.0.1 | Phương thức, đường dẫn và tiêu đề |
| 5 | `LocalMiddleware → ResponsePolicy` | Kiểm tra nguồn, gắn mã yêu cầu | Dữ liệu JSON cho bước kiểm tra DTO |
| 6 | `SchedulingController.stream` | NestJS chọn controller, ValidationPipe kiểm tra SolveDto | catalog và config đã qua kiểm tra cấu trúc |
| 7 | `SolverService.solve` | Kiểm tra tiến trình, tạo mã và dựng snapshot | JSON đầu vào bộ giải |
| 8 | `child_process.spawn` | Mở `solve.py` bằng Python trong .venv hoặc trên PATH | stdin và stdout |
| 9 | `main → parse → process → validate` | Xác thực cấu hình và dựng đồ thị | Problem đã kiểm tra |
| 10 | `process → run_one → solve_run` | Phân công cặp thuật toán và seed | Trạng thái từng lượt |
| 11 | `registry.solve → verify` | Tạo lịch và kiểm định | Lịch gốc, điểm, số ca |
| 12 | `refine → optimize` | Tùy chọn cải thiện, kiểm định lại | Lịch được giữ lại |
| 13 | `emit → stdout` | Phát tiến độ, xếp hạng và trả lượt | JSON từng dòng |
| 14 | `HistoryService.save → HistoryRepository.save` | Ghi giao dịch khi có kết quả | Trạng thái đã lưu hoặc chờ lưu |
| 15 | `SchedulingController → Express` | Gửi dòng cuối của phản hồi NDJSON | Sự kiện `result` |
| 16 | `readEvents → useExam → Zustand → Results` | Ghép dòng, lọc kết quả, hiện lịch | Bảng, so sánh, CSV |

Các bước 9–13 diễn ra khi máy chủ vẫn đọc stdout. Tiến độ có thể quay lại cửa sổ trước lúc có dữ liệu lịch sử được ghi.

### Vì sao mỗi tầng phải kiểm tra lại?

| Trường hợp thử | Tầng phát hiện | Cách người dùng nhận ra |
|---|---|---|
| Nhập hai ca cùng ngày, cùng giờ | `prepare` ở React | Chuyển về bảng ca để sửa trước khi gửi yêu cầu giải |
| Gửi seed trùng qua một HTTP client | `ValidationPipe` áp dụng `ConfigDto` | HTTP 400 trước khi mở luồng |
| Mở cửa sổ thứ hai và gửi khi bộ giải đang bận | `SolverService.solve` ở NestJS | Đã mở luồng HTTP nhưng nhận sự kiện `error` |
| Ép MATH101 và WEB201 cùng vào C1 | `precheck` ở Python | Lỗi `SHARED_FIXED_SLOT`. Cho phép ít nhất một môn đổi ca |
| Đề xuất RL trùng phòng hoặc có điểm bằng lịch gốc | `score_if_valid` và `refine` | Giữ lịch gốc nếu không có cải thiện hợp lệ |

**Hai cầu nối.** Giữa trình duyệt và NestJS, HTTP mang một yêu cầu JSON và một phản hồi gồm nhiều dòng JSON. Giữa NestJS và Python, Node.js gọi `spawn`, ghi vào `stdin` và đọc `stdout`. `stderr` dùng cho chẩn đoán. Có thể mở [tệp kết nối Python](../src/backend/src/infra/python.ts) để thấy cách tách ba luồng này.

**Mã yêu cầu và mã đợt.** `X-Request-Id` gắn với một lần trao đổi HTTP. `id` trong sự kiện kết quả nhận diện đợt xếp lịch. Khi thử lưu lại, một yêu cầu HTTP mới vẫn dùng mã đợt cũ để tránh ghi hai lần.

## 07.3. Danh mục API nghiệp vụ

| Phương thức | Đường dẫn | Đầu vào | Đầu ra | Lỗi hoặc lưu ý |
|---|---|---|---|---|
| POST | `/api/init` | Không cần thân | `dbReady, dbError, rlReady, rlVersion` | HTTP 200 vẫn có thể chứa cờ chưa sẵn sàng |
| GET | `/api/sample` | Không | Bộ mẫu dạng bảng | Ngày tương đối theo máy |
| POST | `/api/intake/parse` | `csv, dimacs, slotCsv, roomCsv, slots` tùy nguồn | `rows` và tài nguyên có trong tệp | 400 nếu lỗi cột, mã hoặc tham chiếu |
| POST | `/api/intake/validate` | `slots, rows` | Các dòng chuẩn hóa | 400 nếu bảng sai |
| POST | `/api/solve/stream` | `catalog, config` | `progress` rồi `result` hoặc `error` | 400 nếu sai cấu trúc cơ bản, lỗi nghiệp vụ nằm trong luồng |
| POST | `/api/solve/cancel` | Không | `ok` | Xác nhận nhận lệnh. Đọc trạng thái cuối để biết kết quả |
| GET | `/api/history` | Không | `items` đã sắp mới trước | 503 khi không đọc được kho lưu |
| GET | `/api/history/{id}` | Mã đợt | `catalog, config, runs, status` | 404 nếu không tìm thấy, 409 nếu thiếu lượt |
| DELETE | `/api/history/{id}` | Mã đã xác nhận | `ok` | 403 nếu được bảo vệ, 404 nếu thiếu đợt, 409 nếu thiếu lượt |
| POST | `/api/storage/retry-save` | Gói chờ với `action = save` | `saved` | 400 nếu sai dạng, 409 nếu mã trùng khác dữ liệu, 503 nếu kho lỗi |
| POST | `/api/export/csv` | `catalog, run, byRoom` | CSV tải xuống | 400 nếu thiếu lịch hoặc sai dữ liệu |

## 07.4. Đường dẫn quản lý phiên và tài nguyên

| Phương thức | Đường dẫn | Bên gọi và công dụng |
|---|---|---|
| GET | `/` | Mở `dist/frontend/index.html` do Vite tạo |
| GET | `/docs` | Swagger UI cho 14 thao tác HTTP |
| GET | `/assets/{file}` | Nạp JavaScript, CSS, ảnh và biểu tượng |
| GET | `/openapi.json` | Đặc tả OpenAPI đọc được bằng máy |
| POST | `/api/heartbeat` | Launcher đối chiếu PID, cửa sổ duy trì phiên mỗi 5 giây |
| POST | `/api/window-closed` | Cửa sổ báo pagehide, máy chủ ghi mốc đóng |
| POST | `/api/shutdown` | Công cụ dừng yêu cầu máy chủ kết thúc phiên |

Khi khởi động thông thường, bộ theo dõi kiểm tra định kỳ. Sau tín hiệu đóng cửa sổ khoảng 3,5 giây hoặc mất nhịp hơn 25 giây trong lúc rảnh, máy chủ có thể tự dừng. Chế độ thử `--no-browser` tắt cơ chế tự thoát này.

## 07.5. Yêu cầu đã chạy thử

**Ví dụ API tối giản.** Hai môn, một phòng và một lượt DSATUR giúp bạn đọc đủ các trường của yêu cầu. Ví dụ này dùng dữ liệu riêng. Để theo dõi kỳ thi 6 môn từ đầu đến cuối, xem [mục 10](#muc-10).

Hai môn cùng có SV02. Một phòng mở ở hai ca là đủ nếu hai môn thi khác ca. Gửi đối tượng sau tới `POST /api/solve/stream`.

```json
{
  "catalog": {
    "invigilatorsPerRoom": 2,
    "courses": [
      {"courseId": "TOAN", "name": "Toán", "enrolled": 2},
      {"courseId": "WEB", "name": "Lập trình Web", "enrolled": 2}
    ],
    "enrollments": [
      {"studentId": "SV01", "courseId": "TOAN"},
      {"studentId": "SV02", "courseId": "TOAN"},
      {"studentId": "SV02", "courseId": "WEB"},
      {"studentId": "SV03", "courseId": "WEB"}
    ],
    "slots": [
      {"slotId": "C1", "date": "2026-12-21", "time": "07:30", "invigilators": 2, "maxRooms": 1},
      {"slotId": "C2", "date": "2026-12-21", "time": "13:30", "invigilators": 2, "maxRooms": 1}
    ],
    "rooms": [
      {"roomId": "A101", "building": "A", "capacity": 30, "availableSlotIds": ["C1", "C2"]}
    ]
  },
  "config": {
    "algorithms": ["DSATUR"],
    "seeds": [17],
    "limitMs": 20000,
    "enableRl": false,
    "maxRlSteps": 40,
    "weights": [3, 1, 5, 2],
    "roomIds": ["A101"]
  }
}
```

`semesterId` và `catalogVersion` được máy chủ bổ sung khi tạo snapshot cho tiến trình con. Ở đây có một cạnh trọng số 1 và hai ca cùng ngày liền nhau.

| Thay đổi đầu vào | Kết quả đã kiểm tra | Giải thích |
|---|---|---|
| Giữ nguyên ví dụ | Thành công, 2 ca, điểm phạt 4 | SV02 phải thi hai ca liền nhau |
| Thêm `"allowedSlotIds": ["C1"]` cho cả hai môn | `SHARED_FIXED_SLOT` | Cạnh xung đột đòi hai ca khác nhau nhưng cả hai chỉ được phép dùng C1 |

## 07.6. Đọc sự kiện trả về

Các dòng minh họa chỉ giữ những trường cần theo dõi. Kết quả thật còn có mã đợt, chi tiết từng môn, thông báo và gói chờ lưu nếu cần.

```jsonl
{"type":"progress","finished":0,"total":1,"message":"Đang kiểm tra môn, ca và phòng thi…"}
{"type":"progress","finished":0,"total":1,"message":"Đang xếp lịch thi…"}
{"type":"progress","finished":1,"total":1,"message":"DSATUR · Đã xử lý 1/1 lượt."}
{"type":"result","status":"COMPLETED","saved":true,"runs":[{"algorithm":"DSATUR","seed":17,"status":"SUCCEEDED","slotsUsed":2,"finalPenalty":4}]}
```

Một sự kiện có thể bị chia làm nhiều phần truyền. Giao diện giải mã UTF-8 theo luồng, ghép các đoạn, tách theo ký tự xuống dòng, sau đó mới phân tích JSON. Cuối luồng, bộ đọc xử lý cả phần còn lại.

## 07.7. Phân loại lỗi và hướng xử lý

| Tín hiệu | Phát hiện ở đâu | Người dùng nên làm gì |
|---|---|---|
| `DUPLICATE_REGISTRATION` | Kiểm tra đăng ký | Tìm cặp sinh viên và môn lặp |
| `ENROLLMENT_MISMATCH` | So sĩ số với danh sách | Kiểm tra thiếu mã hoặc sửa sĩ số |
| `NO_DURATION_SLOT` | Lọc miền ca | Mở ca có khoảng thời gian đủ dài |
| `SHARED_FIXED_SLOT` | Tiền kiểm | Cho phép ít nhất một môn chuyển ca |
| `NO_CAPACITY` | Tính sức chứa | Kiểm tra phòng máy, ghế, giám thị và thời điểm mở |
| `SLOT_CAPACITY` | Kiểm tra ca bị ép | Giảm số môn buộc vào ca hoặc tăng nguồn lực |
| `EXACT_SIZE_LIMIT` | Chọn thuật toán | Đổi bộ giải khi quá 16 môn |
| `DEADLINE_EXCEEDED` | Đồng hồ của lượt | Tăng thời gian hoặc chọn thuật toán nhanh hơn |
| `MODEL_INVALID` | Nạp trọng số | Kiểm tra manifest và tệp trọng số |
| `saved = false` | Ghi MongoDB | Giữ cửa sổ mở, xuất CSV và thử lưu lại |

<a id="muc-08"></a>

# 08. MongoDB và vòng đời lịch sử

**Phân biệt đợt và lượt.** Một lần bấm chạy tạo một đợt. Mỗi cặp thuật toán và seed tạo một lượt. Nếu đợt mẫu lưu thành công, MongoDB có thêm một bản ghi đợt và bốn bản ghi lượt. Một lượt có thể chứa nhiều môn và mỗi môn có thể dùng nhiều phòng.

## 08.1. Chọn kho lưu

[mongo.ts](../src/backend/src/infra/mongo.ts) ưu tiên `MONGODB_URI` nếu đã đặt. Nếu dùng MongoDB cục bộ, chương trình lấy thư mục từ `EXAM_DATA` hoặc `.runtime`. Cổng đến từ `MONGO_PORT`, tiếp theo là tệp `native-mongo.port`, cuối cùng mới tới mặc định 27183.

Nếu tệp ghim cổng đã tồn tại nhưng trỏ tới thư mục thiếu dữ liệu, khởi tạo dừng. Việc này hạn chế tình huống người dùng tưởng mất lịch sử vì vô tình mở kho mới rỗng.

## 08.2. Các bộ sưu tập

| Tên | Khóa hoặc trường liên kết | Nội dung và cách dùng |
|---|---|---|
| `native_history` | `_id = mã đợt` | Thời điểm UTC, trạng thái, catalog, config, tổng lượt, số lượt đạt và digest |
| `native_runs` | `_id = mã đợt + dấu hai chấm + ordinal` | Thuật toán, seed, lịch, điểm, trạng thái, thời gian, lý do và thông tin RL |
| `native_drafts` | Mã học kỳ | Dữ liệu của ứng dụng trước đây được giữ nguyên. Phiên mới giữ bản nháp trong bộ nhớ React |
| `batches` | Mã đợt cũ | Đọc tóm tắt, thêm tiền tố `legacy:` khi trả cho cửa sổ |
| `dataset_snapshots` | `snapshotId` của đợt cũ | Phục hồi đầu vào của lịch cũ |
| `solver_runs` | `batchId` | Đọc các lượt thuộc đợt cũ |
| `semesters` | `semesterId` | Đọc tên học kỳ khi mở lại lịch cũ |

Đường chạy độc lập ghi hai bộ sưu tập đầu. Mã dùng chỉ mục `_id` để tìm đúng đợt và tập khóa lượt. Danh sách lịch sử hiện đọc các trường tóm tắt rồi sắp xếp tại Node.js. Phân trang và chỉ mục phục vụ truy vấn theo thời gian là hướng cải tiến nếu số đợt tăng lớn.

## 08.3. Ghi, thử lại và chống ghi trùng

1. Máy chủ tạo gói có `action, id, catalog, config, runs, status`.
2. `save` tạo chuỗi JSON ổn định theo thứ tự khóa từ dữ liệu, cấu hình, danh sách lượt và trạng thái. SHA-256 của chuỗi này là `digest`.
3. Nếu mã đã có và digest trùng, thao tác kết thúc thành công mà không nhân đôi dữ liệu. Nếu digest khác, yêu cầu bị từ chối.
4. Trong cùng giao dịch, lưu đợt và từng lượt. Đọc theo snapshot và xác nhận ghi theo majority.
5. Thành công trả `saved = true`. Thất bại trả `saved = false` kèm `saveError` và `pendingSave`.

Ví dụ đợt `abc` có 4 lượt sẽ có 1 bản ghi `native_history` và 4 tài liệu `abc:0` đến `abc:3`. `ordinal` lưu thứ tự sau khi xếp hạng để lần xem lại không phụ thuộc vào thứ tự các luồng hoàn tất.

## 08.4. Đọc, xóa và phục hồi

- **Xem danh sách** chỉ cần thông tin tóm tắt. Mã lấy số môn và số ca từ mảng trong bản chụp để tránh chuyển danh sách sinh viên lên màn hình lịch sử.
- **Mở chi tiết** dùng đúng danh sách khóa của đợt, sắp theo ordinal và kiểm tra số lượt. Thiếu lượt sẽ báo lỗi.
- **Xóa đợt** kiểm tra mã, từ chối tiền tố lịch sử cũ, xóa đúng tập khóa rồi xóa bản ghi đợt trong cùng giao dịch. Nếu số lượt xóa không khớp, giao dịch bị hủy.
- **Thử lưu lại** dùng gói trong bộ nhớ theo thứ tự chờ. Một gói chỉ bị bỏ khỏi hàng khi máy chủ xác nhận lưu.
- **Khôi phục kho** theo [hướng dẫn vận hành](operations/recovery.md). CSV dùng để bàn giao lịch, thiếu cấu hình và các lượt cần cho việc phục hồi đầy đủ.

### Đọc chiều ngược từ MongoDB lên màn hình

Khi vừa giải xong, lịch đang có trong bộ nhớ của NestJS. MongoDB xác nhận giao dịch. NestJS bổ sung `saved` vào sự kiện cuối và truyền lịch về React. Máy chủ không cần truy vấn lại lịch vừa ghi để hiển thị lần đầu.

Khi mở lại lịch cũ, dữ liệu xuất phát từ kho lưu. Lấy danh sách và lấy chi tiết là hai lời gọi riêng.

| Thứ tự | Nơi xử lý | Dữ liệu chuyển tiếp |
|---|---|---|
| 1 | `Home` hoặc `History` gọi `useHistory` | `GET /api/history` lấy các dòng tóm tắt |
| 2 | Người dùng chọn một đợt | `open(id) → api.load(id)` gửi `GET /api/history/{id}` |
| 3 | `HistoryController.load → HistoryService.load` | Kiểm tra truy cập kho và chuyển mã cho Repository |
| 4 | `HistoryRepository.load` qua Mongoose | Đọc dữ liệu đợt, tìm các lượt, xếp đúng thứ tự và kiểm tra đủ số lượng |
| 5 | Repository → Service → Controller → HTTP | Trả về `catalog`, `config`, `status` và `runs` |
| 6 | `useHistory.open → update → Results` | Đặt `batch`, chọn lượt hợp lệ đầu tiên và hiển thị lịch. Bản nháp đang nhập được giữ riêng |

**Tự kiểm tra.** Mở một lịch cũ rồi lọc theo A101. Chương trình đã có danh sách các lượt nên thao tác lọc diễn ra tại React. Có thể xem lại lịch dù mô hình RL hiện không sẵn sàng.

## 08.5. Ba lớp trạng thái

| Lớp | Trạng thái | Cách đọc |
|---|---|---|
| Lượt | `SUCCEEDED, FAILED, TIMEOUT, SKIPPED` | Mỗi cặp thuật toán và seed có một kết quả |
| Đợt | `COMPLETED, FAILED, CANCELLED` | Chỉ cần một lượt hợp lệ để đợt hoàn thành. Hủy chủ động trả mảng lượt rỗng |
| Lưu trữ | `saved` kèm `saveError, pendingSave` | Kết quả đã lưu hay còn cần thử lại |

Nếu đầu vào bị từ chối trước khi có danh sách lượt, máy chủ có thể kết thúc bằng sự kiện `error`. Trường hợp đó không tạo một đợt lịch sử như khi bộ giải đã chạy nhưng mọi lượt đều thất bại.

<a id="muc-09"></a>

# 09. Deep Learning và học tăng cường

**Câu hỏi cần trả lời.** Đã có lịch hợp lệ thì tại sao còn dùng RL? Lịch hợp lệ vẫn có thể làm nhiều sinh viên thi liền ca. Học tăng cường giúp chọn các hành động chỉnh lịch, còn mạng học sâu ước lượng giá trị của từng hành động. Bộ kiểm định quyết định có thể dùng lịch đề xuất hay không.

## 09.1. Mô hình giải quyết quyết định nào?

Một lịch hợp lệ vẫn có thể dồn nhiều bài thi trong một ngày. Một bước cải thiện thử chuyển môn, hoán đổi ca hoặc phân lại phòng. Học tăng cường học cách chọn bước tiếp theo dựa trên lịch hiện tại. Deep Learning xuất hiện ở mạng nơ-ron ước lượng giá trị Q cho mỗi lựa chọn.

Trong ví dụ hai môn ở mục 07.5, chỉ có hai ca cùng ngày. Cả hai môn bắt buộc khác ca. Đổi chỗ hai môn vẫn cho điểm 4. Mô hình không tạo thêm ngày thi, nên lịch gốc có thể là kết quả cuối cùng. Bộ 6 môn có 4 ca trên hai ngày nên có cơ hội cải thiện lớn hơn.

### Khi nào mô hình học và khi nào mô hình chỉ chọn hành động?

**Khi huấn luyện**, môi trường cho điểm từng hành động và quá trình học dùng các trải nghiệm để cập nhật trọng số mạng. Bước này diễn ra riêng. Mô hình được lưu cùng thông tin phiên bản.

**Khi bấm xếp lịch**, Python nạp trọng số đã lưu một lần cho đợt nếu bật RL. Mỗi lượt tạo lịch gốc, đề xuất thay đổi, loại thao tác sai rồi dùng mạng để chọn trong số thao tác còn lại. Kết quả được kiểm định bằng các quy tắc của bài toán. Trọng số mạng giữ nguyên suốt đợt.

**Ba đại lượng có vai trò khác nhau.** Điểm phạt P đánh giá cả lịch, càng nhỏ càng tốt. Phần thưởng cho biết một bước vừa cải thiện lịch đến đâu. Q là giá trị mạng ước lượng cho một hành động trong trạng thái hiện tại. Mạng ưu tiên Q cao, còn chương trình chỉ thay lịch gốc khi P thật sự giảm.

## 09.2. Điều kiện đi vào nhánh RL

| Điều kiện | Khi không thỏa |
|---|---|
| Có lịch gốc đã kiểm định | Lượt giữ nguyên trạng thái thất bại |
| Người dùng bật RL | `RL_DISABLED` |
| Điểm gốc dương và có tối thiểu hai ca | `NO_STRICT_IMPROVEMENT` |
| Manifest được duyệt, đúng phiên bản và SHA-256 | `MODEL_NOT_READY` hoặc `MODEL_INVALID` |
| Còn thời gian trong ngân sách của lượt | `RL_TIMEOUT` |
| Điểm do bộ kiểm định tính lại đúng với đề xuất và giảm thật | Nếu sai, giữ lịch gốc |

`load_policy` đọc phiên bản khi bắt đầu đợt bật RL. Các lượt dùng cùng trọng số đã xác minh. Khi nhánh này gặp lỗi, `solve_run.py` giữ lịch gốc đã kiểm định. Huấn luyện chỉ diễn ra khi chạy chương trình trong `scripts/ml/training`.

## 09.3. Trạng thái, hành động và mặt nạ

[environment.py](../src/backend/src/services/exam_core/rl_env/environment.py) biểu diễn mỗi bước bằng ma trận `25 × 9`. Hàng 0 là dừng. Có tối đa 24 đề xuất ở các hàng còn lại. Mặt nạ gồm 25 giá trị đúng hoặc sai. Các vị trí không có đề xuất hoặc đề xuất làm sai lịch đều bị che trước khi chọn hành động.

| Cột | Đặc trưng | Ý nghĩa |
|---:|---|---|
| 0 | stop | Dừng tinh chỉnh |
| 1 | move | Dời một môn sang ca khác |
| 2 | swap | Hoán đổi hai môn |
| 3 | room | Ghép phòng lại |
| 4 | Điểm tương đối | Điểm hiện tại chia thang chuẩn, giới hạn trên bằng 3 |
| 5 | Mức giảm dự kiến | Chênh lệch điểm hiện tại và ứng viên chia thang chuẩn, chặn dưới ở −2 |
| 6 | Thay đổi số phòng | Chênh lệch phòng của môn đang xét, giới hạn từ −2 tới 2 rồi chia 2 |
| 7 | Đổi ngày | Môn đang xét có chuyển ngày hay không |
| 8 | Tiến độ | Số bước đã dùng chia giới hạn bước |

Thang chuẩn là `max(1, P gốc)`. Chương trình đã chấm ứng viên trước khi đưa đặc trưng cột 5 vào mạng. Vì vậy, so sánh với chiến lược tham lam chọn ngay ứng viên tốt nhất là một phép đối chứng quan trọng. Với 40 bước và 24 đề xuất mỗi bước, riêng việc xét ứng viên có thể cần tới 960 lần đánh giá. Đây là một nguyên nhân làm thời gian tăng.

## 09.4. Phần thưởng và điều kiện dừng

`rₜ = (Pₜ − Pₜ₊₁) / max(1, P₀)`

Nếu điểm ban đầu là 81, một bước đưa điểm từ 81 còn 61 nhận khoảng 0,247. Bước làm tăng điểm nhận phần thưởng âm. Thuật toán theo dõi lịch tốt nhất đã gặp nên trạng thái ở bước cuối chưa chắc là lịch trả về.

`reset(seed)` thiết lập lại lịch và bộ sinh số ngẫu nhiên. `step(action)` trả quan sát, phần thưởng, cờ kết thúc, cờ hết bước và thông tin bổ sung. Chọn dừng hoặc đạt điểm 0 kết thúc tự nhiên. Đạt giới hạn bước thì cắt lượt. Hết thời gian trong suy luận sẽ kích hoạt cơ chế giữ lịch gốc.

## 09.5. Mạng MaskableAttentionDQN

```text
Mỗi hành động có 9 đặc trưng
  → Linear 9 → 12 và tanh
  → Linear 12 → 1 tạo điểm chú ý cho từng hành động
  → che hành động sai, softmax và tổng có trọng số
  → ghép 12 giá trị cục bộ với 12 giá trị ngữ cảnh
  → Linear 24 → 12 và tanh
  → Linear 12 → 1 tạo giá trị Q
  → che hành động không hợp lệ và chọn Q lớn nhất
```

Hai mạng trực tuyến và mạng đích được dùng trong huấn luyện Double DQN. Khi suy luận, ứng dụng chỉ cần trọng số của chính sách đã chọn. `attention_dqn.py` định nghĩa mô hình PyTorch. `checkpoint.py` đọc tensor số và tính phép toán tương ứng bằng NumPy. Ca `test_serving_matches_training_including_mask` đối chiếu hai đường tính này.

## 09.6. Huấn luyện ngoại tuyến và chống rò rỉ

| Tập | Mã nguồn dữ liệu tổng hợp | Mục đích |
|---|---|---|
| TRAIN | 11, 13, 17, 19, 23, 29, 31, 37 | Thu thập chuyển trạng thái và cập nhật trọng số |
| VAL | 41, 43, 47 | Quyết định giữ phiên bản nào |
| TEST | 53, 59, 61 | Đo sau khi đã chốt phiên bản |

Mỗi nguồn tạo biến thể với seed 17, 31 và 43. Mã nguồn dữ liệu và seed biến thể là hai đại lượng khác nhau. `dataset.read_splits` kiểm tra tách nguồn và dấu vết dữ liệu trước khi học.

| Tham số | Giá trị trong training.json | Công dụng |
|---|---:|---|
| seed | 17 | Khởi tạo quá trình học |
| episodes | 96 | Số tập huấn luyện |
| batchSize | 24 | Số chuyển trạng thái mỗi lần cập nhật |
| bufferSize | 1.500 | Dung lượng bộ nhớ lấy mẫu lại |
| learningRate | 0,003 | Tốc độ cập nhật Adam |
| discount | 0,92 | Trọng số giá trị tương lai |
| targetInterval | 40 | Chu kỳ đồng bộ mạng đích theo số lần cập nhật |
| steps | 4 | Giới hạn bước trong cấu hình thí nghiệm |
| valEvery | 24 | Khoảng cách giữa hai lần đánh giá VAL |

Mạng trực tuyến chọn hành động tiếp theo. Mạng đích ước lượng giá trị cho hành động đã chọn. Nếu trạng thái đã kết thúc, mục tiêu chỉ còn phần thưởng nhận được. Mã dùng Smooth L1 loss và giới hạn chuẩn gradient ở 2.

```text
a* = argmax Q_trực_tuyến(trạng thái sau, hành động hợp lệ)
y  = phần thưởng                               nếu đã kết thúc
y  = phần thưởng + 0,92 × Q_đích(trạng thái sau, a*)   nếu còn tiếp
```

Phiên bản `dqn-3c820cb57d49` trong [manifest](../config/registry/model-manifest.json) được ghi nhận ở tập huấn luyện thứ 24. Metadata VAL cho 9 trường hợp ghi tổng điểm gốc 292 và điểm cuối 23. Đây là số liệu trong tệp mô hình. Kết quả đánh giá lại TEST ở mục 12 là phép chạy riêng.

## 09.7. Ma trận thí nghiệm tiếp theo

| Mã | Thay đổi | Giữ cố định | Cần báo cáo |
|---|---|---|---|
| E01 | Tắt và bật RL | Cùng lịch gốc, seed, giới hạn và trọng số | Điểm trước/sau, số ca, thời gian tăng thêm |
| E02 | Greedy và DQN | Cùng cách sinh ứng viên, số bước và dữ liệu | Số trường hợp thắng, hòa, thua |
| E03 | 4, 10, 20, 40 bước | Cùng phiên bản mô hình và nguồn | Điểm theo thời gian, tỷ lệ hết hạn |
| E04 | Tăng số môn, mật độ cạnh và độ khan hiếm phòng | Cùng quy tắc sinh dữ liệu | Tỷ lệ giải được và phân vị thời gian |
| E05 | Dữ liệu thực được phép sử dụng | Chốt mô hình trước khi đánh giá | Độ phù hợp nghiệp vụ và trường hợp cần chỉnh tay |

Không dùng kết quả TEST để chọn lại mô hình trong cùng phép đánh giá. Muốn thay cấu hình hoặc đặc trưng, cần tạo một vòng thử nghiệm mới và ghi rõ bộ đối chứng.

<a id="muc-10"></a>

# 10. Luồng xử lý từ đầu đến cuối

**Bắt đầu bằng một câu hỏi.** Sinh viên SV028 đăng ký cả Toán và Lập trình Web. Làm sao để hai môn khác ca, đủ phòng và người dùng nhận lại lịch trong cùng cửa sổ? Theo dõi lần lượt dữ liệu nhập, yêu cầu HTTP, hai nhánh xử lý đồng thời và kết quả xuống tới từng môn.

## 10.1. Sơ đồ thành phần

```mermaid
flowchart LR
    A[Khoi-dong.cmd] --> B[app.mts và launcher.ts]
    B --> C[Cửa sổ ExamDesk]
    B --> D[NestJS]
    C -->|HTTP JSON| D
    D -->|Kiểm tra dữ liệu| E[intake.py]
    E --> D
    D -->|stdin| F[solve.py]
    F --> G[Đồ thị và phân phòng]
    G --> H[Kiểm định lịch]
    H -->|Nếu bật RL| I[Double DQN]
    I -->|Chấm lại| H
    H --> J[Xếp hạng]
    J -->|stdout| D
    D -->|Lưu và đọc lại| K[(MongoDB)]
    K --> D
    D -->|NDJSON hoặc CSV| C
```

Cửa sổ và máy chủ cùng chạy trên máy người dùng. Máy chủ mở tiến trình con cho một đợt. Mũi tên trở lại bộ kiểm định biểu diễn việc chấm lại đề xuất. Trong mã, mỗi lượt có một lần gọi nhánh tinh chỉnh và số bước hữu hạn.

## 10.2. Trình tự khi có lịch hợp lệ

```mermaid
sequenceDiagram
    actor U as Cán bộ khảo thí
    participant UI as Giao diện
    participant S as Máy chủ NestJS
    participant W as Bộ giải
    participant DB as MongoDB
    U->>UI: Tiếp tục xếp lịch
    UI->>S: POST /api/intake/validate
    S-->>UI: Các dòng đã chuẩn hóa
    U->>UI: Bắt đầu xếp lịch tự động
    UI->>S: POST /api/solve/stream
    S->>W: snapshot và config qua stdin
    W->>W: Dựng đồ thị và tiền kiểm
    loop Từng lượt hoàn tất
        W-->>S: progress
        S-->>UI: Số lượt đã xong
    end
    W-->>S: result với các lượt đã xếp hạng
    S->>DB: Ghi đợt và các lượt
    alt Giao dịch thành công
        DB-->>S: Xác nhận
        S-->>UI: result với saved = true
    else Kho chưa sẵn sàng
        S-->>UI: result kèm pendingSave
    end
    UI-->>U: Xem lịch và trạng thái lưu
```

### Theo dấu một lần bấm “Bắt đầu xếp lịch tự động”

Hãy mở **Tổng quan → Dùng dữ liệu mẫu**. Dữ liệu gồm 6 môn, 164 sinh viên, 202 lượt đăng ký, 4 ca và 3 phòng. Chọn **Tiếp tục xếp lịch**, giữ DSATUR và WP với seed 17 và 31. Trong phần nâng cao, bật RL để tái hiện ví dụ ở mục 10.3. Mặc định ứng dụng tắt RL.

**Đọc sơ đồ theo người đang giữ dữ liệu.** Trước bước 19, mỗi tầng chuẩn bị đầu vào cho tầng tiếp theo. Tại [bước 19](legacy/luong-xep-lich-thi.html#buoc-19), NestJS đã gửi dữ liệu cho Python và bắt đầu đọc các sự kiện. Từ đây hai công việc diễn ra đồng thời.

- **Nhánh A · W1–W16.** Python tính lịch và xếp hạng. NestJS nhận các lượt, thử ghi MongoDB rồi thêm trạng thái lưu vào kết quả cuối.
- **Nhánh B · 20–28.** NestJS chuyển tiến độ cho React ngay khi Python báo tin. Khi nhánh A có kết quả cuối, nhánh B chuyển kết quả ấy qua cùng phản hồi HTTP.
- **Điểm gặp · 29.** React kiểm tra xem có lượt hợp lệ và đã lưu được hay chưa. Đến đây người dùng có thể xem lịch, so sánh hoặc xuất CSV.

### Bảy câu hỏi để lần theo dữ liệu

1. **Ai nhận thao tác?** Nút chạy ở [Layout.tsx](../src/frontend/src/components/Layout.tsx) gắn `onClick={run}`. [Review.tsx](../src/frontend/src/screens/Review.tsx) cho phép chỉnh cấu hình. [useExam.ts](../src/frontend/src/hooks/useExam.ts) xử lý lần bấm bằng cách đọc `prepared` và `config` trong Zustand. Nếu thiếu dữ liệu đã kiểm tra, luồng dừng ngay tại giao diện. [Xem bước 12](legacy/luong-xep-lich-thi.html#buoc-12).
2. **Dữ liệu rời trình duyệt ở đâu?** [api.solve](../src/frontend/src/services/api.ts) gọi `fetch`. Trình duyệt chuyển `{ catalog, config }` thành JSON gửi tới `POST /api/solve/stream`. Dữ liệu có mã môn, đăng ký, ca và phòng. Tên thuật toán cùng giới hạn thời gian nằm trong cấu hình. [Xem bước 13](legacy/luong-xep-lich-thi.html#buoc-13).
3. **Tầng nào cho phép chạy?** [ValidationPipe](../src/backend/app/app.module.ts) kiểm tra các trường theo [SolveDto](../src/backend/src/dto/requests.ts). [Controller](../src/backend/src/api/scheduling.controller.ts) kiểm tra số lượt và mở phản hồi. [SolverService](../src/backend/src/services/solver.service.ts) kiểm tra có đợt khác đang chạy, tạo mã đợt và bản chụp. [Xem bước 15](legacy/luong-xep-lich-thi.html#buoc-15).
4. **Tại sao Web và Toán phải khác ca?** [infra/python.ts](../src/backend/src/infra/python.ts) mở tiến trình bằng `spawn`. [solve.py](../src/backend/src/services/solve.py) đọc `{ snapshot, config }` qua `stdin`. Sinh viên SV028 học cả MATH101 và WEB201. Thực tế hai môn có 19 sinh viên chung, từ SV028 đến SV046. [Đồ thị](../src/backend/src/services/exam_core/graph/conflicts.py) nối hai môn, nên bộ giải loại ca có Web khi xếp Toán. [Xem W2](legacy/luong-xep-lich-thi.html#buoc-W2).
5. **Vì sao cần hai phòng?** MATH101 có 46 người, trong khi phòng lớn nhất có 40 chỗ. [Bộ phân phòng](../src/backend/src/services/exam_core/rooms/allocate.py) bố trí 40 người ở A101 và 6 người ở A102. Hai phòng cần 4 giám thị. Với RL bật, AI301 cùng ca dùng LAB01 và 2 giám thị còn lại. Cả ca dùng đúng 6 giám thị. [Xem W7](legacy/luong-xep-lich-thi.html#buoc-W7).
6. **Điểm được tính lúc nào?** [Bộ kiểm định](../src/backend/src/services/exam_core/validation/validate_schedule.py) kiểm tra lịch trước khi chấm. [solve_run.py](../src/backend/src/services/solve_run.py) chỉ nhận đề xuất RL sau khi kiểm tra lại và xác nhận điểm giảm. Với DSATUR, seed 17, hai môn đổi ngày. Xem cách tính 81 và 5 ở mục 03.5. [Xem W12](legacy/luong-xep-lich-thi.html#buoc-W12).
7. **Khi nào người dùng thấy kết quả?** [HistoryRepository.save](../src/backend/src/repositories/history.repository.ts) ghi đợt và các lượt trong giao dịch. NestJS gửi `result` qua phản hồi đang mở. [readEvents](../src/frontend/src/services/api.ts) tách từng dòng. Hook tạo `batch`, đặt `selected = 0` và mở [Results](../src/frontend/src/screens/Results.tsx) khi có lịch hợp lệ. [Xem bước 29](legacy/luong-xep-lich-thi.html#buoc-29).

### Bốn tín hiệu dễ đọc nhầm

| Tín hiệu | Điều đã biết | Điều cần kiểm tra tiếp |
|---|---|---|
| `HTTP 200` | Máy chủ chấp nhận mở luồng phản hồi | Đọc các dòng tiếp theo. Có thể còn lỗi kiểm tra nghiệp vụ |
| `progress = 4/4` | Bốn lượt đã xử lý xong | Xem lượt nào có lịch hợp lệ, kể cả khi có lượt hết giờ |
| `status = COMPLETED` | Có ít nhất một lượt tìm được lịch | Kiểm tra `saved` riêng và xem chi tiết từng lượt |
| `saved = true` | MongoDB xác nhận đã lưu đợt | Có thể mở lại bằng mã đợt. Một đợt thất bại hay đã hủy cũng có thể được lưu |

**Thử tự dự đoán.** Nếu cùng nhận `COMPLETED` và `saved = false`, bạn sẽ nhìn thấy gì? Cửa sổ vẫn hiển thị lịch và cho xuất CSV. Gói `pendingSave` nằm trong bộ nhớ của cửa sổ. Hãy giữ cửa sổ mở, khôi phục kết nối rồi thử lưu lại. [Xem W16](legacy/luong-xep-lich-thi.html#buoc-W16).

## 10.3. Chạy thử sáu môn và giải thích từng thay đổi

Đọc D1 là ngày thi thứ nhất, D2 là ngày thứ hai. C1 và C2 lần lượt là sáng và chiều D1. C3 và C4 là sáng và chiều D2. Cả bốn lượt thử với hai thuật toán và hai seed đều dùng ba ca, đạt 81 điểm khi tắt RL và 5 điểm khi bật RL trong lần đối chiếu bộ giải trên mẫu này.

Bảng sau ghi kết quả đã chạy với DSATUR, seed 17, trọng số mặc định và tối đa 40 bước RL. Để phép thử lặp lại được, khi chạy trực tiếp lõi, đặt D1 là 21/12/2026 và D2 là 22/12/2026. Giao diện sinh ngày tương đối và giữ cùng cấu trúc hai ngày.

| Môn | Lịch gốc | Sau RL | Phòng và số người | Giải thích |
|---|---|---|---|---|
| AI301 | C1 · D1 sáng | C3 · D2 sáng | LAB01 × 28 | Tách ngày với ENG105 và NET204 |
| DB202 | C1 · D1 sáng | C4 · D2 chiều | A101 × 38 | Tách ngày với WEB201 |
| ENG105 | C2 · D1 chiều | C2 · D1 chiều | A102 × 35 | Dùng đủ 35 ghế |
| NET204 | C2 · D1 chiều | C2 · D1 chiều | A101 × 25 | Không dùng chung phòng với môn khác |
| WEB201 | C2 · D1 chiều | C2 · D1 chiều | LAB01 × 30 | Khác ca AI301, cùng yêu cầu phòng máy |
| MATH101 | C3 · D2 sáng | C3 · D2 sáng | A101 × 40 và A102 × 6 | 46 người cần ít nhất hai phòng |

Kết quả sau RL dùng C2, C3 và C4. Ca C1 trống. Trong C3, Toán dùng hai phòng và AI301 dùng một phòng máy. Ba phòng cần sáu giám thị, vừa bằng nguồn lực ca. Trong C2, ba phòng được giao cho ba môn khác nhau. Trong C4 chỉ có một môn. Tổng cộng 7 lượt phân phòng cho 6 môn và 202 chỗ được phân.

Điểm 5 là cận dưới cho bộ mẫu theo trọng số hiện tại. Môn 46 người lớn hơn mọi phòng nên phải dùng thêm ít nhất một phòng, đóng góp ít nhất 5 điểm. Các thành phần khác đều không âm. Cận dưới này chỉ chứng minh điểm phạt của ví dụ, không kết luận số ca tối thiểu cho mọi bài toán.

### Lịch thay đổi vì quy tắc nào?

Hai môn chung sinh viên thi cùng ca sẽ làm lịch sai. Nếu hai môn ấy thi hai ca khác nhau trong cùng ngày thì lịch vẫn có thể hợp lệ nhưng bị cộng điểm. Vì thế, bộ kiểm định phải làm việc trước khi so sánh điểm.

| Tình huống của một sinh viên học hai môn | Hợp lệ riêng về thời gian | Điểm theo mặc định |
|---|---|---:|
| Cùng ca | Không | Loại phương án |
| Hai ca liên tiếp trong một ngày | Có | 3 điểm liền ca và 1 điểm cùng ngày, tổng 4 |
| Cùng ngày nhưng có ca ở giữa | Có | 1 |
| Khác ngày | Có | 0 |

**Đọc đúng hai con số 19.** Toán và Web có 19 sinh viên chung. Trong lịch mẫu hai môn thi khác ngày nên cặp này không đóng góp điểm. Con số 19 trong phép tính 81 đến từ ba cặp khác, lần lượt có 5, 6 và 8 người. Đây là hai phép đếm khác nhau cho ra cùng một số.

**Vì sao vẫn còn 5 điểm?** Khi AI301 và DB202 đổi ngày, 19 lượt trên ba cặp vừa nêu hết bị phạt. MATH101 vẫn cần chia hai phòng. Một phòng thêm cùng tòa đóng góp 5 điểm. Mức giảm 93,8% đo chất lượng theo hàm phạt trên mẫu này. Muốn kết luận về tốc độ cần so sánh thời gian chạy riêng.

## 10.4. Đọc lại và xuất lịch

1. `useHistory → api.history` gọi `GET /api/history` để lấy danh sách nhẹ.
2. Người dùng chọn một đợt. `open(id) → api.load(id)` mã hóa id và gọi `GET /api/history/{id}`.
3. Máy chủ đọc catalog của đợt và các lượt theo đúng ordinal. Không mở tiến trình xếp lịch.
4. Giao diện gán `batch.catalog` và `runs` rồi mở kết quả. Bảng đang soạn được giữ riêng.
5. `exportCsv(byRoom) → api.export` gửi lịch đã chọn cùng catalog tới `POST /api/export/csv`.
6. `CatalogService.csv` sắp theo ngày, giờ và mã môn. Cờ `byRoom` quyết định mỗi dòng là một môn hay một lượt phân phòng.

| Tệp xuất | Trường chính | Cách đối chiếu |
|---|---|---|
| Theo môn | Mã, tên môn, ngày, ca, giờ, sĩ số, danh sách phòng, tổng chỗ, giảng viên, thời lượng | 6 dòng dữ liệu, mỗi mã xuất hiện một lần |
| Theo phòng | Ngày, ca, giờ, phòng, tòa, mã môn, tên môn, số người phân và sức chứa | 7 dòng dữ liệu, cộng theo mã môn khớp sĩ số |

CSV có BOM UTF-8 để đọc tiếng Việt. Cột `tong_cho` là tổng sức chứa của phòng đã chọn. Với Toán, tổng chỗ là 75 trong khi số người được phân là 46. Hai số khác nhau là đúng.

## 10.5. Bốn đường xử lý ngoại lệ

| Tình huống | Dữ liệu đã đi tới đâu | Hệ thống làm gì | Cách tiếp tục |
|---|---|---|---|
| Lỗi cột CSV | `intake` | Trả 400 kèm vị trí | Sửa dòng, đọc lại |
| Hai môn bị ép trùng | `precheck` | Trả sự kiện error | Mở thêm miền ca |
| Dừng khi đang giải | Tiến trình con | Dừng tiến trình, trạng thái CANCELLED, bỏ kết quả dở | Chỉnh cấu hình và chạy lại |
| Lỗi ghi sau khi có lịch | `storage.save` | Trả lịch và gói chờ | Xuất CSV, khôi phục kết nối, bấm lưu lại |

## 10.6. Luồng huấn luyện và đưa mô hình vào sử dụng

```text
split-manifest.json → dataset.py → lịch gốc và môi trường
    → replay_buffer.py → train_double_dqn.py → đánh giá VAL
    → trọng số JSON và manifest đã chọn → compare.py trên TEST
    → chọn thư mục mô hình → ứng dụng xác minh → suy luận tùy chọn
```

Để thử một mô hình mới, huấn luyện trong bản làm việc tách biệt, lưu kết quả đánh giá, giữ lại cặp manifest và trọng số cũ. Cấu hình `RL_MODEL_DIR` trỏ tới thư mục được chọn trước khi mở ứng dụng. Có thể trở lại thư mục trước nếu kết quả không đạt.

<a id="muc-11"></a>

# 11. Công nghệ và tương thích

| Thành phần | Công nghệ | Vai trò | Căn cứ trong dự án |
|---|---|---|---|
| Khởi động | Windows CMD | Chọn trình thông dịch, kiểm tra thư viện | `Khoi-dong.cmd` |
| Cửa sổ | Edge hoặc Chrome | Hiển thị dạng ứng dụng, tải CSV | `launcher.ts → show` |
| Giao diện | React, TypeScript và Vite | Bản nháp Zustand và truy vấn TanStack Query | `src/frontend/src` |
| HTTP | NestJS và Express | Nhận yêu cầu, trả tệp và luồng NDJSON | `app/main.ts`, `api/` |
| Tiến trình | `node:child_process` | Chạy và hủy một đợt độc lập | `SolverService.solve` |
| Điều phối | `ThreadPoolExecutor` | Mặc định 2 luồng cho mỗi đợt | `solve.process` |
| Kiểu dữ liệu | Pydantic 2.10 đến dưới 3 | Kiểm tra kiểu và miền giá trị | `schemas/solver.py` |
| Tính số | NumPy 1.26 đến dưới 3 | Đặc trưng và tính Q | `environment.py, checkpoint.py` |
| Lưu trữ | Mongoose 8 | Giao dịch và đọc lại MongoDB | `repositories/history.repository.ts` và `infra/mongo.ts` |
| Huấn luyện | PyTorch từ 2.2 | Dựng mạng và cập nhật trọng số | `pyproject.toml` |
| Kiểm thử | Jest, Vitest và unittest | Kiểm tra API, giao diện và bộ giải | `.github/workflows/ci.yml` |

Node.js 22.12 trở lên chạy cả trình mở ứng dụng và máy chủ. Python từ 3.11 chạy nhóm thuật toán. Phiên kiểm tra trên Windows dùng Node.js 24.21.0 và Python 3.15.0.

<a id="muc-12"></a>

# 12. Kiểm thử và số liệu đo

## 12.1. Phạm vi kiểm thử

| Nhóm | Đã qua | Nội dung |
|---|---:|---|
| Python · unittest | 49 | 40 bài quy tắc nhập, thuật toán, RL và 9 bài giao tiếp tiến trình |
| NestJS · Jest | 27 | Cấu hình, CSV, API, hủy, nhập tệp, lưu lại, lịch cũ và giao dịch |
| React · Vitest | 14 | Giải mã NDJSON, phím tắt, chỉnh bảng, báo lỗi và giữ bản nháp |
| **Tổng** | **90** | Đã chạy trên máy phát triển với MongoDB tạm |

Bài thử ngoài bộ tự động đã mở ứng dụng từ CMD trong Chrome ẩn, chạy mẫu với RL, xuất hai tệp CSV và mở lại lịch sử. Lần thử thứ hai nhập ba CSV, xếp hai môn có chung sinh viên và mở bảng so sánh.

```powershell
npm run lint
npm run build
npm test
python -B -X utf8 -m unittest discover -s src/backend/tests -v
```

## 12.2. So sánh chín bộ giải trên cùng bộ mẫu

Mỗi thuật toán chạy cùng đầu vào 6 môn, cùng seed 17, giới hạn 20 giây và tắt RL. Kết quả sau đây mô tả một trường hợp cụ thể. Các bộ giải tìm kiếm ngẫu nhiên có thể cho kết quả khác khi đổi seed hoặc giới hạn.

| Thuật toán | Ca đã dùng | Điểm phạt | Trạng thái |
|---|---:|---:|---|
| WP | 3 | 81 | Hợp lệ |
| DSATUR | 3 | 81 | Hợp lệ |
| FF | 3 | 115 | Hợp lệ |
| BF | 3 | 115 | Hợp lệ |
| EXACT | 3 | 81 | Hợp lệ |
| TABU | 4 | 5 | Hợp lệ |
| SA | 4 | 29 | Hợp lệ |
| GA | 4 | 5 | Hợp lệ |
| ACO | 4 | 5 | Hợp lệ |

Vì xếp hạng xét số ca trước, phương án 3 ca và 81 điểm đứng trước phương án 4 ca và 5 điểm. Trên cùng bộ mẫu, bật RL cho DSATUR hoặc WP với seed 17 thu được 3 ca và 5 điểm. Đây là trường hợp hai tiêu chí cùng có lợi. Ở dữ liệu khác, quy tắc nhận đề xuất RL chỉ yêu cầu điểm giảm và lịch hợp lệ. Nó chưa ràng buộc số ca phải giữ nguyên.

## 12.3. Đánh giá TEST trên dữ liệu tổng hợp

Đã chạy hàm `run` của [compare.py](../scripts/ml/evaluation/compare.py) với mô hình đi kèm. Ba nguồn 53, 59, 61 nhân ba seed 17, 31, 43 thành 9 trường hợp. Mỗi phương pháp có ngân sách 1.000 ms. Nhóm tinh chỉnh tối đa 4 bước, khác mức mặc định 40 bước trên cửa sổ.

| Phương pháp | Lịch hợp lệ | Vi phạm | Tổng điểm | Thời gian TB mỗi ca thử (ms) | Giữ nguyên S₀ |
|---|---:|---:|---:|---:|---:|
| S₀ · Lịch ban đầu | 9/9 | 0 | 236 | 0,002 | 9 |
| Random · Chọn ngẫu nhiên | 9/9 | 0 | 199 | 24,257 | 6 |
| Greedy · Tham lam | 9/9 | 0 | 23 | 24,32 | 0 |
| Double DQN | 9/9 | 0 | 19 | 31,202 | 0 |
| SA | 9/9 | 0 | 44 | 2,288 | 0 |
| GA | 9/9 | 0 | 20 | 9,626 | 0 |
| TABU | 9/9 | 0 | 12 | 5,433 | 0 |

**Cách đọc bảng**

- S₀ là lịch đã có. Thời gian dòng này chỉ đo phần lấy lại lịch gốc.
- Random, Greedy và Double DQN cùng bắt đầu từ S₀. SA, GA, TABU tự tạo lịch trên cùng đầu vào. Mỗi phương pháp có đường xử lý khác nhau.
- Tổng điểm Double DQN giảm từ 236 còn 19, khoảng 91,9% trên chín trường hợp này. Greedy cũng giảm còn 23. Chênh lệch giữa hai cách chọn ứng viên chỉ là 4 điểm tổng.
- TABU có tổng điểm 12. Bảng này chưa đo việc ưu tiên số ca trong từng đợt của giao diện. Không thể dùng riêng tổng điểm để chọn phương pháp mặc định cho trường.
- Bộ mẫu tổng hợp nhỏ và chưa đại diện cho mật độ đăng ký thật. Cần thí nghiệm mục 09.7 trước khi khẳng định lợi ích triển khai rộng.

## 12.4. Đo tối ưu xử lý đồ thị

Tạo 240 môn, mỗi môn 20 người, 40 ca trong 10 ngày và 12 phòng 40 chỗ. Mỗi môn khai báo 13 mã xung đột theo độ lệch vòng `1, 2, 3, 4, 5, 7, 9, 13, 15, 19, 23, 29, 41`. Các cạnh được đối xứng khi dựng đồ thị. Dữ liệu dùng sĩ số và khai báo xung đột, không dùng danh sách sinh viên.

Mỗi phiên bản chạy 6 lần cho từng thuật toán, bỏ lần làm nóng và lấy trung vị 5 lần sau. Đo từ trước khi gọi `solve` tới khi hàm trả về. Dùng seed 17, hạn 20 giây, chấm lại lịch bằng `assess` và so sánh SHA-256 của lịch được tuần tự hóa.

| Thuật toán | Trước | Sau | Thời gian giảm | 16 ký tự đầu của mã băm lịch trước và sau |
|---|---:|---:|---:|---|
| DSATUR | 130,66 ms | 54,54 ms | 58,3% | `f1bf3ea70e46965e` |
| WP | 53,67 ms | 42,87 ms | 20,1% | `59e926228d9b3b1a` |

Danh sách phòng và ca của mỗi thuật toán giữ nguyên trong phép đo. DSATUR duy trì số lần mỗi màu xuất hiện quanh môn chưa xếp. Khi quay lui, giảm bộ đếm đúng màu rồi xóa nếu về 0. WP sắp thứ tự một lần. BF theo dõi số chỗ còn lại. Ở cấp đợt, bộ giải còn dùng chung đồ thị và chính sách RL đã xác minh. Hai hàng thời gian chỉ đo lời gọi lõi, chưa bao gồm khởi động, giao diện, kết nối MongoDB và xuất tệp.

## 12.5. Ca kiểm thử có giá trị giải thích cao

| Mã | Tình huống | Điều kiện đạt | Tên ca trong mã |
|---|---|---|---|
| T01 | Cạnh từ nhiều nguồn | Không đếm thừa sinh viên | `test_overlapping_sources_count_shared_students_once` |
| T02 | Đủ tổng ghế nhưng chia phòng không được | Từ chối lịch | `test_room_packing_seats_are_not_enough` |
| T03 | Miền ca của nhóm xung đột | Kiểm tra hợp miền | `test_clique_uses_union_of_allowed_domains` |
| T04 | Ca cuối ngày | Không vượt nửa đêm | `test_duration_exact_fit_unsorted_slots_and_midnight` |
| T05 | Nhiều cặp thuật toán và seed | Dựng đồ thị và nạp chính sách một lần | `test_graph_and_policy_prepared_once_per_batch` |
| T06 | Đề xuất sai hoặc bằng điểm | Bảo toàn lịch gốc | `test_equal_or_invalid_proposal_never_replaces_baseline` |
| T07 | Luồng HTTP thật | Đọc được nhiều phần phản hồi | [api.spec.ts](../src/backend/tests/e2e/api.spec.ts) |
| T08 | Đợt thiếu một lượt khi xóa | Hoàn tác giao dịch và giữ thông tin đợt | [mongo.spec.ts](../src/backend/tests/integration/mongo.spec.ts) · does not drop a history header if a run is missing |
| T09 | Gửi lại gói đã lưu | Không nhân đôi, không ghi đè dữ liệu mới | [mongo.spec.ts](../src/backend/tests/integration/mongo.spec.ts) · saves an id once and rejects conflicting retries |
| T10 | Xuất theo môn và phòng | Khớp bản đăng ký | [api.spec.ts](../src/backend/tests/e2e/api.spec.ts) · streams 4 results, retries after disconnection and exports both formats |

<a id="muc-13"></a>

# 13. Lộ trình hoàn thiện trong 14 ngày

Đây là kế hoạch đề xuất cho vòng tiếp theo. Các ngày D1–D14 tính từ ngày nhóm bắt đầu, không biểu thị những ngày đã thực hiện. Phần mềm hiện đã có luồng chạy hoàn chỉnh cho dữ liệu mẫu. Trọng tâm của vòng kế tiếp là kiểm chứng với nghiệp vụ thật.

| Ngày | Công việc | Phụ thuộc | Sản phẩm cần có | Tiêu chí hoàn tất |
|---|---|---|---|---|
| D1 | Chốt quy định của trường | Đại diện khảo thí | Bảng luật cứng và ưu tiên | Biết cách xử lý từng ngoại lệ |
| D2 | Chốt mẫu dữ liệu | D1 | Bộ CSV đã loại dữ liệu nhận dạng thừa | Đọc được và khớp tổng đăng ký |
| D3 | Đánh giá chất lượng đầu vào | D2 | Danh sách thiếu mã, lệch sĩ số, tên trùng | Có cách xử lý từng lỗi |
| D4 | Kiểm tra ca và phòng | D1–D3 | Các ca biên về thời lượng, phòng máy | Bắt được ca không đủ thời gian |
| D5 | Xác minh đồ thị | D3 | Bảng đối chiếu cạnh | Khớp mẫu kiểm tra tay |
| D6 | Đánh giá 9 thuật toán | D4–D5 | Dữ liệu gốc về lịch và thời gian | Cùng dữ liệu và hạn cho mỗi lượt |
| D7 | Xác nhận thước đo | D6 | Quyết định ưu tiên số ca hay điểm | Giải thích được ví dụ mâu thuẫn |
| D8 | So sánh RL với tìm kiếm | D6–D7 | Báo cáo E01, E02 | Đếm thắng, hòa, thua và thời gian |
| D9 | Đo chi phí RL | D8 | Đường điểm theo ngân sách bước | Biết khi nào nên dừng sớm |
| D10 | Thử tải và hủy | D6 | Mốc thời gian và nhật ký | Cửa sổ vẫn phản hồi, dừng đúng lượt |
| D11 | Thử lỗi lưu và phục hồi | D2, D10 | Kịch bản gián đoạn kho thử | Không mất lượt sau thử lưu lại |
| D12 | Đối chiếu CSV | D7, D11 | Hai tệp đã kiểm tra | Tổng người, môn và phòng đều khớp |
| D13 | Chạy thử với người sử dụng | D12 | Biên bản thao tác và lỗi | Thực hiện được toàn bộ kịch bản |
| D14 | Chốt bàn giao | D13 | Mã, báo cáo, lưu đồ và kết quả thử | Mở lại từ thư mục sạch và giải thích được từng bước |

## 13.1. Hướng dẫn thực hiện từng ngày

### D1 · Phân loại quy định

Đặt cạnh nhau hai lịch cùng hợp lệ, một lịch ít ca hơn và một lịch giảm số sinh viên thi liền ca. Hỏi người phụ trách ưu tiên lịch nào. Ghi rõ trường hợp phải từ chối và trường hợp có thể chấp nhận với điểm phạt. Quyết định này ảnh hưởng `rank`, cách chấm RL và cách trình bày bảng so sánh.

### D2 · Chuẩn bị dữ liệu

Giữ mã môn, mã sinh viên đã thay thế nhất quán, giờ thi, sĩ số, phòng và ràng buộc cần thiết. Dùng cùng một mã thay thế cho mỗi người ở tất cả các môn để không làm mất cạnh. Chốt tổng dòng, số môn, số sinh viên và số đăng ký trước khi chạy.

### D3 · Kiểm tra chất lượng

Lập ba tập gồm dữ liệu hợp lệ, dữ liệu sai một lỗi và dữ liệu sai nhiều lỗi. Kiểm tra dòng vật lý khi CSV có trường chứa dấu phẩy hoặc xuống dòng. Tách lỗi có thể sửa ở bảng khỏi mâu thuẫn chỉ xuất hiện sau khi ghép nhiều nguồn.

### D4 · Kiểm tra tài nguyên

Thử môn dài bằng đúng khoảng cách tới ca kế, dài hơn một phút và kết thúc sau nửa đêm. Thử ca có đủ ghế nhưng thiếu giám thị, thiếu phòng máy hoặc không còn phòng nguyên vẹn. Ghi nhận trường hợp cần thêm giờ đóng cửa thực tế.

### D5 · Xác minh đồ thị

Chọn một nhóm nhỏ môn, tự tính giao giữa danh sách sinh viên rồi so với từng trọng số. Kiểm tra cạnh xuất phát đồng thời từ đăng ký và giảng viên. Xác minh quan hệ được khai báo một chiều vẫn cấm trùng ca theo cả hai chiều.

### D6 · Thiết lập số liệu gốc

Tắt RL. Chạy các phương pháp trên cùng dữ liệu, giữ cặp seed và ngân sách như nhau. Tách lượt SKIPPED khỏi lượt FAILED. Lưu thời gian từng lượt, số ca, điểm, số phòng và mã băm đầu vào.

### D7 · Chốt cách chọn lịch

Với ví dụ 3 ca 81 điểm và 4 ca 5 điểm, phần mềm đang xếp phương án 3 ca trước. Nếu người phụ trách chọn quy tắc khác, ghi thành quyết định, thêm kiểm thử trước khi thay thứ tự. Giữ khả năng giải thích lại lịch cũ.

### D8 · So sánh có đối chứng

Dùng cùng một lịch gốc cho chính sách ngẫu nhiên hợp lệ, tham lam và Double DQN. Giữ giới hạn đề xuất và thời gian giống nhau. Báo cáo cả tỷ lệ giữ lịch gốc, tránh chỉ chọn những trường hợp giảm điểm cao.

### D9 · Đo chi phí

Thay số bước mà giữ nguyên mô hình và dữ liệu. Theo dõi thời gian tạo đề xuất, chấm ứng viên và tính Q riêng. Nếu chi phí chủ yếu ở kiểm định, ưu tiên tối ưu thao tác kiểm tra trước khi tăng kích thước mạng.

### D10 · Kiểm thử tải

Tăng số môn và mật độ cạnh theo từng đợt. Thử thao tác bấm đúp và hủy khi một lượt đang chạy. Kiểm tra không còn tiến trình con của đợt đã hủy và lần chạy kế tiếp nhận được dữ liệu mới.

### D11 · Khôi phục

Dùng kho thử tách biệt. Mô phỏng mất kết nối giữa lúc có kết quả và lúc ghi. Giữ cửa sổ mở, xuất CSV, cho kho hoạt động lại rồi thử lưu. Đối chiếu số lượng bản ghi khi gửi lại cùng một gói.

### D12 · Đối chiếu đầu ra

Nhóm CSV theo phòng theo từng mã môn, tính tổng số người đã phân. Ghép lại với CSV theo môn. Kiểm tra trùng cặp ca–phòng, sai loại phòng, sai ngày và số chỗ vượt sức chứa. So với đăng ký đã chốt ở D2.

### D13 · Dùng thử

Để người dùng thao tác từ lúc khởi động tới mở lại lịch mà không nhìn mã nguồn. Ghi chỗ họ dừng, nhập sai hoặc hiểu nhầm trạng thái. Chọn lỗi ảnh hưởng đến tính đúng đắn hoặc dữ liệu để sửa trước.

### D14 · Bàn giao

Mở bản bàn giao trong môi trường thử riêng. Đối chiếu phiên bản Python, mô hình, các đường dẫn trong lưu đồ, bài kiểm tra và báo cáo. Bàn giao kèm giới hạn đã biết, kết quả thử và hướng dẫn khôi phục.

## 13.2. Nếu thời gian rút ngắn

Ưu tiên D1–D7, D11–D12 và D14. Có thể giảm số biến thể thử RL hoặc lùi việc tinh chỉnh giao diện. Vẫn cần kiểm định lịch, đối chiếu CSV và xác nhận lịch sử hoạt động trước khi sử dụng kết quả.

<a id="muc-14"></a>

# 14. Quản lý thay đổi và truy vết

## 14.1. Từ yêu cầu đến bằng chứng

| Yêu cầu | Vị trí thực hiện | Bước lưu đồ | Bằng chứng |
|---|---|---|---|
| Mở ứng dụng bằng CMD | `Khoi-dong.cmd, app.mts, launcher.ts` | 01–03 | Chạy CMD với máy chủ thử và dùng lại phiên |
| Nhập dữ liệu và chỉ vị trí lỗi | `intake.py, screens/Sources.tsx` | 04–10 | [test_intake.py](../src/backend/tests/unit/test_intake.py) |
| Tách ca môn chung sinh viên | `conflicts.py, problem.py` | W2–W3 | Ví dụ SV02 ở mục 07.5 |
| Phân đúng phòng máy | `capacity.py, allocate.py` | W6–W8 | `test_lab_and_reassignment` |
| Chỉ dùng đề xuất tốt hơn | `solve_run.py, rl_policy` | W9–W12 | `test_improvement_is_valid_and_strict` |
| Theo dõi tiến độ | `services/solver.service.ts, hooks/useExam.ts` | 20–28 | [api.spec.ts](../src/backend/tests/e2e/api.spec.ts) |
| Lưu đúng đợt và số lượt | `history.repository.ts` | W14–W16 | `mongo.spec.ts` |
| Đọc và xuất lịch | `services/api.ts, services/catalog.service.ts` | 29–32 | Hai CSV và phiên mở lại từ MongoDB thử |

## 14.2. Mẫu ghi nhận một thay đổi

| Mục | Ví dụ cho việc dùng chung đồ thị |
|---|---|
| Vấn đề | Cùng dữ liệu bị dựng lại khi đổi seed |
| Phạm vi | `solve.py` chuẩn bị một lần, `registry.py` cấp đồng hồ riêng |
| Điều cần bảo toàn | Lịch hợp lệ, không lẫn trạng thái giữa lượt |
| Rủi ro | Một thuật toán sửa nhầm cấu trúc dùng chung |
| Kiểm thử | Đếm số lần dựng đồ thị và so sánh kết quả qua nhiều thuật toán |
| Cách quay lại | Tách lại khởi tạo Problem theo từng lượt nếu phát hiện chia sẻ không an toàn |

## 14.3. Quy trình đề xuất

Trước khi sửa, mô tả dữ liệu tái hiện và kết quả mong đợi. Trong khi sửa, kiểm tra lớp vừa đổi và lớp gọi nó. Sau khi sửa, chạy các nhóm kiểm thử liên quan, đối chiếu tài liệu và cập nhật cây tệp nếu đổi đường dẫn. Một thay đổi về trọng số cần nêu cả ý nghĩa đơn vị đếm và tác động đến mô hình đã học.

<a id="muc-15"></a>

# 15. Cài đặt, vận hành và tích hợp liên tục

## 15.1. Mở ứng dụng

Cài Node.js từ 22.12 kèm npm và Python từ 3.11. Cần MongoDB Server hoặc một URI replica set để lưu lịch sử. Nhấp [Khoi-dong.cmd](../Khoi-dong.cmd). Lần đầu cần mạng để tải thư viện. Lần sau, app.mts kiểm tra phiên bản phụ thuộc và thời gian sửa mã để quyết định khi nào cần biên dịch.

```powershell
python -m pip install -r requirements.txt
npm ci
npm run build
.\Khoi-dong.cmd
```

[config.yaml](../config.yaml) đặt cổng ưu tiên, cổng MongoDB dự phòng, số luồng và thời gian chờ. Để đổi riêng trên một máy, sao chép [.env.example](../.env.example) thành `.env` và điền các biến cần đổi. Giá trị đã đặt trong môi trường tiến trình được ưu tiên. Giữ nguyên `EXAM_DATA` và cổng MongoDB nếu muốn mở lại lịch sử hiện có.

## 15.2. Biến môi trường

| Tên | Bên đọc | Khi dùng |
|---|---|---|
| `EXAM_DATA` | launcher và infra/mongo.ts | Chọn thư mục dữ liệu. Mặc định là `.runtime` |
| `EXAMDESK_PORT` | launcher | Chỉ định cổng HTTP. Nếu không đặt, thử 13790 rồi tìm cổng trống |
| `EXAMDESK_AUTO_EXIT` | `session.service.ts` | Launcher đặt theo chế độ mở cửa sổ |
| `EXAMDESK_SOLVER_THREADS` | `config/settings.py` | NestJS truyền `solver_threads` từ config.yaml. Chạy Python riêng dùng mặc định 2, cho phép 1–8 luồng. |
| `MONGOD_PATH` | infra/mongo.ts | Chỉ vị trí chương trình mongod nếu máy cài ở chỗ khác |
| `MONGO_PORT` | infra/mongo.ts | Chọn cổng MongoDB cục bộ. Tác động tới thư mục dữ liệu được mở |
| `MONGODB_URI` | infra/mongo.ts | Dùng kho ngoài khi được cấu hình. Giữ kín thông tin kết nối |
| `RL_MODEL_DIR` | rl_policy | Chọn thư mục có manifest và trọng số đi kèm |

## 15.3. Chu trình dừng và mở lại

`scripts/Dung.cmd` gọi `node dist/backend/app/launcher.js --stop`. Launcher đọc mã tiến trình và cổng của phiên, xác minh qua heartbeat rồi yêu cầu máy chủ dừng. Máy chủ dừng tiến trình con còn chạy và kiểm tra trước khi đóng MongoDB do ứng dụng quản lý. Với kho ngoài, vòng đời cơ sở dữ liệu do người vận hành quản lý.

Trước khi dừng, hãy chờ các lượt cần giữ hoàn tất, kiểm tra trạng thái lưu và giải quyết các gói đang chờ. Đồng hồ tự đóng không bảo vệ dữ liệu chưa ghi khi người dùng buộc dừng tiến trình.

## 15.4. CI và kiểm tra trước phát hành

[ci.yml](../.github/workflows/ci.yml) cài phụ thuộc, chạy ESLint, biên dịch TypeScript, rồi chạy Jest, Vitest và unittest trên Windows. Thử nghiệm Chrome và kiểm tra bản HTML chạy riêng. Nhóm tích hợp MongoDB cần mongod. Bài đối chiếu huấn luyện cần PyTorch.

Các trường hợp phụ thuộc mongod hoặc PyTorch cần được xem riêng trong nhật ký. Một lần chạy có ca bỏ qua không chứng minh các chức năng đó đã được thử. Kịch bản điều khiển Chrome và kiểm tra HTML là các phép kiểm tra bổ sung ngoài workflow.

## 15.5. Theo dõi khi có lỗi

Đọc `desktop-app.log` trong thư mục dữ liệu đang dùng. Đối chiếu giờ phát sinh, thao tác gần nhất, mã đợt khi có, thuật toán và seed. Khi chia sẻ lỗi, chỉ cần dữ liệu tối thiểu tái hiện được. Loại mã sinh viên, nội dung kết nối và danh mục thật khỏi ảnh chụp hoặc nhật ký gửi ra ngoài.

<a id="muc-16"></a>

# 16. Danh mục rủi ro

| Mã | Mức ảnh hưởng | Dấu hiệu và nguyên nhân | Cách giảm rủi ro |
|---|---|---|---|
| R01 | Cao | Chỉ nhập sĩ số, thiếu cạnh sinh viên chung | Nhập danh sách hoặc cung cấp cặp môn cần tách |
| R02 | Cao | Hai giảng viên trùng tên hoặc một người có nhiều cách viết | Rà soát danh mục, cân nhắc mã giảng viên ổn định |
| R03 | Cao | Ca cuối được xem là có thể kéo dài tới nửa đêm | Đối chiếu giờ đóng cửa và bổ sung mốc kết thúc nếu cần |
| R04 | Cao | Trạng thái đã có lịch nhưng chưa lưu | Giữ cửa sổ, xuất CSV và thử lưu lại |
| R05 | Cao | Đổi cổng dẫn tới kho dữ liệu khác | Kiểm tra cấu hình và sao lưu trước khi đổi |
| R06 | Cao | Ghi dữ liệu thử vào kho thật | Dùng thư mục và cổng riêng, kiểm tra URI trước khi thử |
| R07 | Cao | Một tài liệu vượt dung lượng MongoDB cho phép | Theo dõi kích thước catalog và lịch, cân nhắc tách dữ liệu lớn |
| R08 | Vừa | EXACT hết thời gian | Dùng phương pháp khác hoặc giảm phạm vi |
| R09 | Vừa | Các seed cho trùng lịch | Đếm lịch khác nhau riêng với số lượt |
| R10 | Vừa | RL giảm điểm nhưng tăng số ca | Theo dõi cùng lúc hai chỉ số, xác nhận quy tắc nghiệp vụ |
| R11 | Vừa | Kết quả trên dữ liệu tổng hợp không lặp lại ngoài thực tế | Đánh giá độc lập bằng dữ liệu được phép dùng |
| R12 | Vừa | Nhiều đợt khiến tải lịch sử chậm | Đo thời gian và bổ sung phân trang khi cần |
| R13 | Cao | Dùng chung máy và truy cập dữ liệu của người khác | Giới hạn truy cập thư mục, vận hành trong phạm vi cục bộ |
| R14 | Vừa | Đổi cấu trúc dự án nhưng lưu đồ còn đường dẫn cũ | Kiểm tra liên kết, số bước và cây tệp sau mỗi lần đổi |

<a id="muc-17"></a>

# 17. Điều kiện hoàn thành và kịch bản bảo vệ

## 17.1. Nghiệm thu chức năng

| Tiêu chí | Bằng chứng hiện có | Mức xác nhận |
|---|---|---|
| Mở đúng chương trình | CMD mở phiên cục bộ, Chrome ẩn tải giao diện | Đạt trong môi trường thử |
| Tách ca sinh viên chung | Ví dụ SV02 và 2 ca | Đạt |
| Báo mâu thuẫn khi ép C1 | Sự kiện SHARED_FIXED_SLOT | Đạt |
| Phân phòng và kiểm định | 6 môn, 7 phân bổ, 202 lượt đăng ký | Đạt trên bộ mẫu |
| Nhận diện mô hình | `rlReady` và phiên bản đúng | Đạt |
| Lưu và mở lại | Giao dịch MongoDB và mở lịch sử sau khi tải lại | Đạt trên kho thử |
| Xuất dữ liệu | CSV theo môn và phòng | Đạt trên bộ mẫu |
| Nghiệp vụ của một trường cụ thể | Cần xác nhận quy chế và dữ liệu thực | Chưa nghiệm thu |

## 17.2. Nghiệm thu tài liệu

- Có đường dẫn mở ứng dụng, lệnh dừng và cách nhận biết đúng thư mục dữ liệu.
- Lưu đồ liên kết được với các tệp nguồn, có bước lỗi và luồng phản hồi.
- Công thức điểm có ví dụ tính bằng tay và ví dụ lịch trước, sau RL.
- Số liệu ghi rõ cách chạy, tập dữ liệu và giới hạn suy rộng.
- Báo cáo phân biệt phần đã triển khai, kết quả đã đo và đề xuất tiếp theo.

## 17.3. Kịch bản trình bày năm phút

| Thời lượng | Thao tác trên màn hình | Điều cần giải thích |
|---|---|---|
| 0–30 giây | Mở CMD và vào Hướng dẫn nhanh | Một lần mở khởi động cửa sổ và máy chủ cục bộ |
| 30–75 giây | Bấm Chạy thử với dữ liệu mẫu | 6 môn, 164 sinh viên, 202 lượt đăng ký, 3 phòng |
| 75–120 giây | Chỉ Toán và Web | 19 người chung tạo một cạnh. Toán phải chia phòng |
| 120–165 giây | Tiếp tục, xem tùy chọn, chạy mặc định | Hai thuật toán nhân hai seed tạo bốn lượt |
| 165–210 giây | Đối chiếu điểm và thử bật RL | Tính P theo bốn thành phần, chỉ nhận lịch hợp lệ giảm điểm |
| 210–255 giây | Xem kết quả và tải hai CSV | Một dòng môn có thể tương ứng nhiều dòng phòng |
| 255–300 giây | Mở lại Lịch sử và lưu đồ | NestJS đọc bản lưu qua Mongoose mà không giải lại. Chỉ vị trí HTTP, tiến trình và DB |

Nếu điều kiện demo hạn chế, có thể dùng sẵn lịch trong kho thử và bảng ở mục 10.3. Nêu rõ khi nào đang xem bản lưu, khi nào vừa tạo đợt mới.

<a id="muc-18"></a>

# 18. Phương án khi yêu cầu thay đổi

Các lựa chọn dưới đây chỉ áp dụng khi nghiệp vụ thay đổi. Ứng dụng hiện tại vẫn có một đường chạy chính bằng CMD.

| Tình huống | Phần có thể giữ | Thay đổi cần thiết | Phép thử trước khi nhận |
|---|---|---|---|
| Không có GPU | Lõi và suy luận NumPy | Dùng trọng số có sẵn | Thử bật RL trên CPU |
| Không thể dùng RL | Cả chín bộ giải | Tắt tùy chọn RL | Vẫn phải tạo và xuất được lịch |
| Kho lưu tạm thời mất kết nối | Xếp lịch, xem, xuất CSV | Khôi phục kết nối và thử lưu | Một mã đợt chỉ sinh một bản ghi |
| Trường ưu tiên lịch giãn ngày hơn ít ca | Đồ thị và kiểm định | Rà lại `rank`, cách chấm và hiển thị | Hai lịch mẫu cho thứ tự đúng yêu cầu mới |
| Cần xếp giám thị theo tên | Môn, ca, phòng và lịch đề xuất | Thêm dữ liệu người, thời gian rảnh, định mức và bộ kiểm định riêng | Không trùng giờ, đúng số ca mỗi người |
| Cần xếp chỗ từng sinh viên | Quan hệ đăng ký và số ghế phân bổ | Thêm bước lập danh sách phòng, chỗ và quy tắc phân chia | Mỗi sinh viên có đúng một chỗ cho mỗi môn |

<a id="muc-19"></a>

# 19. Quy trình bảo trì và hướng dẫn giải thích mã

## 19.1. Trước khi sửa

Xác định màn hình, thao tác, trạng thái đầu vào và tệp đầu tiên nhận sự kiện. Tái hiện bằng bộ mẫu hoặc dữ liệu tối thiểu. Ghi rõ kết quả đang có và kết quả cần đạt. Nếu thay đổi quy tắc nghiệp vụ, cần chốt ví dụ cụ thể với người sử dụng trước.

## 19.2. Trong khi sửa và sau khi sửa

1. Xác định hàm chịu trách nhiệm quyết định đúng sai. Ví dụ sai điểm thì đọc `breakdown` và `weighted` trước khi sửa màn hình.
2. Tạo ca hồi quy với đầu vào nhỏ nhất tái hiện lỗi.
3. Chỉnh đúng lớp và đối chiếu tác động lên dữ liệu đã lưu, CSV và mô hình.
4. Chạy các kiểm thử liên quan, sau đó chạy cả ba nhóm nếu đổi hợp đồng dùng chung.
5. Cập nhật báo cáo, cây tệp và bước lưu đồ liên quan. Ghi rõ phần nào chưa được kiểm tra lại.

## 19.3. Mẫu giải thích một hàm khi giảng viên hỏi

| Câu hỏi | Câu trả lời cho `solve_run` |
|---|---|
| Ai gọi hàm? | `run_one` trong `services/solve.py` |
| Dữ liệu vào là gì? | Problem đã tiền kiểm, mã thuật toán, seed, cấu hình và chính sách đã nạp |
| Hàm xử lý gì? | Chạy lõi giải, kiểm tra điều kiện RL, đối chiếu điểm và thời gian |
| Trả gì? | Trạng thái, lịch, điểm, số ca, thời gian và lý do |
| Nếu RL lỗi thì sao? | Giữ lịch gốc hợp lệ và ghi lý do |
| Ai nhận kết quả? | `run_one` chọn trường cần thiết, `process` phát tiến độ và xếp hạng |

<a id="muc-20"></a>

# 20. Đánh giá cuối cùng

## 20.1. Phân biệt căn cứ

| Nội dung | Nguồn bằng chứng | Kết luận cho phép |
|---|---|---|
| Các lớp và dữ liệu đi qua | Mã TypeScript, Python và lưu đồ | Có thể lần từ nút chạy đến kết quả |
| Điều kiện lịch hợp lệ | Bộ kiểm định và ca thử | Áp dụng trong phạm vi dữ liệu và luật đã khai báo |
| Lịch sáu môn | Chạy thử CMD, Chrome và MongoDB tách biệt | Luồng chính hoạt động trên bộ mẫu |
| Mô hình được chọn ở tập 24 | Manifest kèm dự án | Thông tin của phiên bản đã lưu, chưa huấn luyện lại trong lần rà soát |
| So sánh 7 phương pháp | Chạy lại TEST với 9 trường hợp | Kết quả giới hạn trong thiết kế phép thử |
| Tốc độ DSATUR và WP | Đo trung vị trên 240 môn tổng hợp | Cải thiện trong phép đo lõi nêu ở mục 12.4 |
| Kết quả 198 môn, 3.565 sinh viên trong báo cáo cũ | Số liệu của phiên bản trước | Chưa dùng làm bằng chứng cho ứng dụng hiện tại |
| Sẵn sàng cho kỳ thi thật | Cần đối chiếu dữ liệu và quy định | Chưa thể kết luận |

## 20.2. Khuyến nghị

Giữ bộ giải truyền thống làm đường cơ sở. Bật RL khi cần đánh giá lợi ích giảm điểm và còn ngân sách tính toán. Đối chiếu thêm TABU cùng Greedy vì kết quả thử cho thấy cả hai là đối chứng có giá trị. Trước khi áp dụng thật, ưu tiên chất lượng đăng ký, giờ kết thúc ca và thứ tự ưu tiên giữa ít ca với điểm phạt thấp.

<a id="muc-21"></a>

# 21. Danh sách tự kiểm khi đọc và bàn giao

| Câu hỏi tự kiểm | Mở mục | Dấu hiệu đã hiểu |
|---|---|---|
| Bấm CMD mở gì, ai chọn cổng? | 01, 07, 15 | Chỉ được launcher, máy chủ và cửa sổ |
| Một sinh viên đăng ký hai môn tạo dữ liệu gì? | 03.2, 06.3 | Vẽ được cạnh trọng số 1 |
| Vì sao tổng ghế đủ vẫn thất bại? | 03.3–03.4 | Nêu được ví dụ phòng máy hoặc giám thị |
| Một ca liền kề tính bao nhiêu điểm? | 03.5 | Tính được 3 + 1 cho mỗi sinh viên chung |
| Vì sao 4 lượt chưa chắc ra 4 lịch khác nhau? | 03.6 | Giải thích tác dụng seed và thuật toán xác định |
| Lịch đi qua những tệp nào? | 07.2, phụ lục A | Lần được từ hooks/useExam.ts đến MongoDB rồi trở lại |
| Vì sao 100% tiến độ vẫn phải chờ? | 07.6, 08 | Phân biệt xong lượt và xong lưu |
| RL có thể làm sai lịch không? | 09 | Nêu được mặt nạ, kiểm định lại và giữ lịch gốc |
| RL có luôn tốt nhất không? | 12.3 | So sánh điểm và thời gian với hai đối chứng |
| Khi mất MongoDB cần làm gì? | 08.4, 15 | Giữ cửa sổ, xuất CSV, thử lưu và mở lại |
| Các số liệu nào là đề xuất? | 13, 18, 20 | Phân biệt phép đo, metadata và kế hoạch |

## Các câu hỏi có thể gặp khi bảo vệ

**Tại sao cần cả đồ thị lẫn thuật toán phân phòng?** Đồ thị bảo đảm các môn liên quan không cùng ca. Hai môn không có cạnh vẫn có thể tranh cùng một phòng máy. Phân phòng giải quyết điều kiện tài nguyên còn thiếu.

**Tại sao một cạnh có trọng số bằng 0 vẫn tồn tại?** Cạnh có thể đến từ giảng viên hoặc quy định buộc tách ca. Hai môn vẫn phải khác ca dù chưa ghi nhận sinh viên nào học chung.

**Tại sao muốn dừng phải có một yêu cầu HTTP riêng?** Kết nối xếp lịch đang trả tiến độ. Yêu cầu hủy đi tới cùng máy chủ qua một kết nối khác để dừng tiến trình con đang chạy.

**Có thể xác nhận đã lưu bằng cách thấy bảng kết quả không?** Bảng có thể hiển thị từ dữ liệu trong bộ nhớ. Cần kiểm tra cờ lưu và mở lại mã đợt từ lịch sử.

**Thành phần nào chịu trách nhiệm cuối cùng về tính hợp lệ?** Hàm `verify` trong `validation/validate_schedule.py` kiểm tra lịch theo Problem. Cả bộ giải gốc và nhánh đề xuất RL đều phải đi qua chuẩn này.

<a id="muc-a"></a>

# Phụ lục A. Tra cứu 48 bước theo lưu đồ

Bấm mã ở cột đầu để đọc ví dụ, cách xử lý lỗi và các tệp liên quan trong [lưu đồ](legacy/luong-xep-lich-thi.html). Cột cuối dẫn tới tệp chịu trách nhiệm chính. Đọc theo trình tự thực hiện, tới bước 19 có thể theo dõi nhánh xử lý W hoặc nhánh truyền tiến độ 20–28.

## 01–06 · Mở ứng dụng

| Bước | Thao tác và dữ liệu vào | Xử lý | Kết quả | Tệp chính |
|---|---|---|---|---|
| [01](legacy/luong-xep-lich-thi.html#buoc-01) | **Mở ExamDesk** · Người dùng nhấp đúp tập lệnh tại thư mục gốc. | CMD kiểm tra Node.js và Python. app.mts cài đúng phụ thuộc npm, biên dịch khi cần và gọi launcher.ts đã biên dịch. | Ứng dụng tìm phiên cục bộ còn hoạt động hoặc mở máy chủ mới. | [Khoi-dong.cmd](../Khoi-dong.cmd) |
| [02](legacy/luong-xep-lich-thi.html#buoc-02) | **Dựng giao diện** · Địa chỉ 127.0.0.1 và cổng mà launcher chọn. | Launcher kiểm tra PID qua heartbeat. NestJS phục vụ dist/frontend. React dựng Layout và kết nối Zustand với TanStack Query. | Cửa sổ ExamDesk mở ở trang Tổng quan. | [app.tsx](../src/frontend/src/app.tsx) |
| [03](legacy/luong-xep-lich-thi.html#buoc-03) | **Kiểm tra kết nối** · Giao diện gọi POST /api/init. | NestJS kiểm tra kho lưu và mô hình. Khi kho sẵn sàng, Tổng quan tải lịch gần đây. Cửa sổ gửi heartbeat mỗi 5 giây để báo còn hoạt động. | dbReady, dbError, rlReady và rlVersion. | [useExam.ts](../src/frontend/src/hooks/useExam.ts) |
| [04](legacy/luong-xep-lich-thi.html#buoc-04) | **Chọn dữ liệu** · Môn thi, ca, phòng và danh sách đăng ký. | Nhập trực tiếp, đọc các tệp CSV và DIMACS hoặc dùng GET /api/sample. Bộ mẫu có 6 môn, 4 ca và 3 phòng. | Các bảng có thể sửa trong cửa sổ hiện tại. | [Home.tsx](../src/frontend/src/screens/Home.tsx) |
| [05](legacy/luong-xep-lich-thi.html#buoc-05) | **Đọc tệp nếu có** · Nội dung tệp đã chọn. Bước này dành cho người dùng nhập tệp. | useSources chuẩn bị tệp, gọi POST /api/intake/parse. Python nhận diện cột, ánh xạ đỉnh đồ thị và kiểm tra tham chiếu. | Các dòng môn, ca và phòng được đưa về biểu mẫu. | [useSources.ts](../src/frontend/src/hooks/useSources.ts) |
| [06](legacy/luong-xep-lich-thi.html#buoc-06) | **Kiểm tra bản nháp** · Người dùng chọn Tiếp tục xếp lịch. | review gọi prepare để kiểm tra môn, ca, phòng. Khi thiếu dữ liệu, giao diện chuyển đến bảng cần sửa. | Bộ dữ liệu tạm sẵn sàng để chuẩn hóa. | [useExam.ts](../src/frontend/src/hooks/useExam.ts) |

## 07–13 · Giao diện gửi

| Bước | Thao tác và dữ liệu vào | Xử lý | Kết quả | Tệp chính |
|---|---|---|---|---|
| [07](legacy/luong-xep-lich-thi.html#buoc-07) | **Chuẩn hóa ca** · Ngày dạng ngày/tháng/năm, giờ bắt đầu và số giám thị. | Đổi ngày sang dạng ISO, phát hiện giờ trùng trong ngày và kiểm tra mỗi ngày có 2–6 ca. | Mảng slots xếp theo thời gian. | [catalog.ts](../src/frontend/src/services/catalog.ts) |
| [08](legacy/luong-xep-lich-thi.html#buoc-08) | **Kiểm tra phòng** · Mã phòng, tòa nhà, số ghế, loại phòng và ca mở. | Kiểm tra từng ô rồi mở rộng ô ca trống thành danh sách tất cả ca. | Mảng rooms có availableSlotIds. | [catalog.ts](../src/frontend/src/services/catalog.ts) |
| [09](legacy/luong-xep-lich-thi.html#buoc-09) | **Đối chiếu đăng ký** · Bảng môn và các ca đã chuẩn hóa. | POST /api/intake/validate gọi read_grid. Python kiểm tra mã, sĩ số, đăng ký và các cặp cần tách ca. | rows chứa dữ liệu đúng kiểu và danh sách studentIds. | [catalog.ts](../src/frontend/src/services/catalog.ts) |
| [10](legacy/luong-xep-lich-thi.html#buoc-10) | **Ghép dữ liệu thi** · Các dòng đã kiểm tra, phòng, ca và định mức giám thị. | Tách mỗi studentId thành một đăng ký gắn với courseId. Sĩ số độc lập vẫn được giữ nếu thiếu danh sách. | state.prepared có courses, enrollments, slots, rooms và invigilatorsPerRoom. | [catalog.ts](../src/frontend/src/services/catalog.ts) |
| [11](legacy/luong-xep-lich-thi.html#buoc-11) | **Chọn cách giải** · Màn hình rà soát và mục tùy chọn thuật toán. | Mặc định thử DSATUR và WP với seed 17 và 31, giới hạn 20 giây mỗi lượt. RL là tùy chọn. | Cấu hình đi cùng bản dữ liệu vừa kiểm tra. | [Review.tsx](../src/frontend/src/screens/Review.tsx) |
| [12](legacy/luong-xep-lich-thi.html#buoc-12) | **Bắt đầu xếp lịch** · Người dùng chọn “Bắt đầu xếp lịch tự động” trên màn hình kiểm tra. | Hàm run trong useExam kiểm tra seed, số lượt và thời gian. Cờ busy chặn gửi lặp khi đợt đang chạy. | Thanh tiến độ bắt đầu từ 0 trên tổng số lượt. | [useExam.ts](../src/frontend/src/hooks/useExam.ts) |
| [13](legacy/luong-xep-lich-thi.html#buoc-13) | **Gửi đến NestJS** · Đối tượng catalog và config. | hooks/useExam.ts gọi api.solve. services/api.ts mã hóa catalog và config thành JSON, đặt Content-Type và gửi POST cùng nguồn. | NestJS nhận yêu cầu và sẽ truyền nhiều sự kiện trong cùng phản hồi. | [api.ts](../src/frontend/src/services/api.ts) |

## 14–19 · NestJS tiếp nhận

| Bước | Thao tác và dữ liệu vào | Xử lý | Kết quả | Tệp chính |
|---|---|---|---|---|
| [14](legacy/luong-xep-lich-thi.html#buoc-14) | **Nhận yêu cầu HTTP** · POST /api/solve/stream. | Express nhận kết nối cục bộ. LocalMiddleware kiểm tra Host và Origin. Bộ đọc JSON chuyển nội dung thành đối tượng. ResponsePolicy gắn mã yêu cầu. | Yêu cầu hợp lệ được chuyển đến API xếp lịch. | [main.ts](../src/backend/app/main.ts) |
| [15](legacy/luong-xep-lich-thi.html#buoc-15) | **Kiểm tra cấu trúc** · Đường dẫn xếp lịch và hai đối tượng dữ liệu. | ValidationPipe kiểm tra cấu trúc của SolveDto. Controller kiểm tra giới hạn 240 lượt, mở phản hồi NDJSON rồi gọi dịch vụ xếp lịch. | SolverService.solve bắt đầu xử lý đợt. | [scheduling.controller.ts](../src/backend/src/api/scheduling.controller.ts) |
| [16](legacy/luong-xep-lich-thi.html#buoc-16) | **Kiểm tra đợt đang chạy** · Trạng thái hiện tại của SolverService. | SolverService kiểm tra tiến trình đang chạy trước khi tạo mã mới. Một yêu cầu thứ hai nhận sự kiện error. | Đợt được chạy nếu chưa có bộ giải đang hoạt động. | [solver.service.ts](../src/backend/src/services/solver.service.ts) |
| [17](legacy/luong-xep-lich-thi.html#buoc-17) | **Tạo mã và bản chụp** · Danh mục đã chuẩn hóa và cấu hình. | Tạo UUID và bản chụp dữ liệu cho một lần chạy. Bổ sung các giá trị mặc định còn thiếu từ DEFAULT_CONFIG. | Dữ liệu cho bộ giải gồm snapshot và config. | [solver.service.ts](../src/backend/src/services/solver.service.ts) |
| [18](legacy/luong-xep-lich-thi.html#buoc-18) | **Mở tiến trình Python** · Trình thông dịch hiện tại và đường dẫn solve.py. | infra/python.ts dùng spawn để chạy mô-đun solve. NestJS truyền số luồng từ config.yaml và giữ tiến trình để xử lý lệnh dừng. | Máy chủ giữ tham chiếu để có thể dừng bộ giải. | [python.ts](../src/backend/src/infra/python.ts) |
| [19](legacy/luong-xep-lich-thi.html#buoc-19) | **Tách hai nhánh** · Chuỗi JSON UTF-8 của một đợt. | NestJS gửi một bản JSON vào stdin rồi đóng đầu ghi. Python bắt đầu giải ở W1. NestJS đọc các dòng đầu ra từ bước 20 ngay khi có dữ liệu. | Tiến độ đi qua 20–28. Khi W16 gửi kết quả cuối, React có thể hiển thị lịch ở 29. | [python.ts](../src/backend/src/infra/python.ts) |

## 20–23 · Truyền sự kiện

| Bước | Thao tác và dữ liệu vào | Xử lý | Kết quả | Tệp chính |
|---|---|---|---|---|
| [20](legacy/luong-xep-lich-thi.html#buoc-20) | **Đọc từng sự kiện** · stdout của solve.py trong khi các lượt chạy. | SolverService phát ngay các sự kiện progress, giữ kết quả để lưu và phân biệt lỗi với lệnh dừng. | Sự kiện tiến độ chuyển tới 21. Các lượt đã xếp hạng đi tới W14 trước khi trả kết quả cuối. | [solver.service.ts](../src/backend/src/services/solver.service.ts) |
| [21](legacy/luong-xep-lich-thi.html#buoc-21) | **Gửi sự kiện về React** · Tiến độ (progress) từ bước 20 hoặc kết quả cuối (result) từ W16. | Controller duyệt từng sự kiện. Express ghi một dòng NDJSON và chờ drain nếu vùng đệm gửi đã đầy. | Bước 23 truyền từng dòng qua cùng kết nối HTTP. React có thể cập nhật tiến độ khi Python còn đang tính. | [scheduling.controller.ts](../src/backend/src/api/scheduling.controller.ts) |
| [22](legacy/luong-xep-lich-thi.html#buoc-22) | **Dừng nếu cần** · Người dùng có thể bấm Dừng xếp lịch hoặc Esc. | POST /api/solve/cancel đặt cờ và dừng tiến trình con nếu còn chạy. Nếu không hủy, hệ thống tiếp tục đọc. | Đợt đã dừng có trạng thái CANCELLED và danh sách lượt trống. | [solver.service.ts](../src/backend/src/services/solver.service.ts) |
| [23](legacy/luong-xep-lich-thi.html#buoc-23) | **Gửi qua HTTP** · Thông báo tiến độ, lỗi hoặc kết quả sau bước W16. | Express trả HTTP/1.1 dạng chunked trên cùng kết nối. Một bản ghi NDJSON có thể bị chia giữa nhiều phần. | Trình duyệt nhận dần các byte UTF-8. | [scheduling.controller.ts](../src/backend/src/api/scheduling.controller.ts) |

## 24–28 · Theo dõi tiến độ

| Bước | Thao tác và dữ liệu vào | Xử lý | Kết quả | Tệp chính |
|---|---|---|---|---|
| [24](legacy/luong-xep-lich-thi.html#buoc-24) | **Nhận phản hồi** · Đối tượng Response từ yêu cầu ở bước 13. | api.ts kiểm tra mã HTTP. useExam chuyển response.body cho readEvents để đọc từng phần. | ReadableStream cung cấp từng phần dữ liệu. | [useExam.ts](../src/frontend/src/hooks/useExam.ts) |
| [25](legacy/luong-xep-lich-thi.html#buoc-25) | **Ghép và đọc dòng** · Các byte nhận qua reader.read(). | readEvents ghép các đoạn byte bằng TextDecoder, tách từng dòng hoàn chỉnh rồi gọi JSON.parse. | Mỗi dòng trở thành một sự kiện có trường type. | [api.ts](../src/frontend/src/services/api.ts) |
| [26](legacy/luong-xep-lich-thi.html#buoc-26) | **Hiện tiến độ** · progress gồm finished, total và message. | useExam cập nhật progress trong Zustand. React dựng thanh tiến độ và số lượt đã hoàn tất. | Ví dụ 3 trong 4 lượt tương ứng 75%. | [useExam.ts](../src/frontend/src/hooks/useExam.ts) |
| [27](legacy/luong-xep-lich-thi.html#buoc-27) | **Phân loại sự kiện** · Các giá trị type từ luồng. | progress tiếp tục chờ. error hiển thị thông báo. result chuyển dữ liệu sang bước xử lý kết quả. | Cửa sổ giữ được dữ liệu nhập và trạng thái chạy. | [useExam.ts](../src/frontend/src/hooks/useExam.ts) |
| [28](legacy/luong-xep-lich-thi.html#buoc-28) | **Đợi xác nhận cuối** · Máy chủ hoàn thành hoặc đã thử lưu lịch sử. | Cửa sổ nhận sự kiện cuối qua chính kết nối ở bước 13. Không cần gọi lặp API để hỏi trạng thái. | Mã đợt, danh sách lượt, trạng thái lưu và gói chờ lưu nếu có. | [useExam.ts](../src/frontend/src/hooks/useExam.ts) |

## W1–W4 · Chuẩn bị đợt

| Bước | Thao tác và dữ liệu vào | Xử lý | Kết quả | Tệp chính |
|---|---|---|---|---|
| [W1](legacy/luong-xep-lich-thi.html#buoc-W1) | **Đọc bản chụp** · JSON từ stdin của tiến trình con. | parse chuẩn hóa giảng viên để trống. Batch kiểm tra kiểu trường, giới hạn cấu hình và cấu trúc Snapshot. | Đối tượng Batch gồm snapshot và config. | [solve.py](../src/backend/src/services/solve.py) |
| [W2](legacy/luong-xep-lich-thi.html#buoc-W2) | **Dựng đồ thị** · Môn, sinh viên, giảng viên và cặp xung đột khai báo. | Mỗi môn là một đỉnh. Hai môn chung sinh viên, cùng giảng viên hoặc bị cấm trùng tạo một cạnh. Trọng số bằng số sinh viên chung. | Danh sách kề dùng chung trong đợt. | [problem.py](../src/backend/src/services/exam_core/problem.py) |
| [W3](legacy/luong-xep-lich-thi.html#buoc-W3) | **Lọc ca khả thi** · Ca cho phép, thời lượng, phòng mở, ghế và giám thị. | Tính miền ca từng môn. Kiểm tra ca bắt buộc, tổng sức chứa và các nhóm môn đôi một xung đột. | Một Problem đã kiểm tra. Qua bước này vẫn cần tìm lịch cụ thể. | [problem.py](../src/backend/src/services/exam_core/problem.py) |
| [W4](legacy/luong-xep-lich-thi.html#buoc-W4) | **Chia lượt thử** · Danh sách thuật toán, seed và cờ bật RL. | Nạp chính sách một lần khi cần. Ghép thuật toán với seed và chạy song song theo solver_threads, mặc định hai lượt. | Mỗi lượt có đồng hồ riêng, dùng chung dữ liệu đồ thị chỉ đọc. | [solve.py](../src/backend/src/services/solve.py) |

## W5–W8 · Tạo lịch gốc

| Bước | Thao tác và dữ liệu vào | Xử lý | Kết quả | Tệp chính |
|---|---|---|---|---|
| [W5](legacy/luong-xep-lich-thi.html#buoc-W5) | **Chọn môn tiếp theo** · Đồ thị, miền ca và thuật toán đã chọn. | DSATUR ưu tiên nhiều ca lân cận khác nhau. WP ưu tiên bậc cao. Bộ điều phối hỗ trợ tổng cộng 9 thuật toán. | Môn cần xếp tiếp hoặc một phương án thử mới. | [registry.py](../src/backend/src/services/exam_core/solvers/registry.py) |
| [W6](legacy/luong-xep-lich-thi.html#buoc-W6) | **Thử ca thi** · Một môn và các ca có thể dùng. | Bỏ ca đã có môn kề hoặc hết hạn mức phòng. Xét ca còn lại theo thứ tự của thuật toán. | Ứng viên gán môn vào một ca. | [greedy.py](../src/backend/src/services/exam_core/solvers/greedy.py) |
| [W7](legacy/luong-xep-lich-thi.html#buoc-W7) | **Xếp phòng cho ca** · Các môn cùng ca và danh sách phòng mở. | pack ưu tiên môn cần phòng máy rồi môn đông. Thử ghép lại cả ca nếu cách chia trước làm thiếu phòng. | Mỗi môn có một hoặc nhiều phòng cùng số chỗ đã phân. | [allocate.py](../src/backend/src/services/exam_core/rooms/allocate.py) |
| [W8](legacy/luong-xep-lich-thi.html#buoc-W8) | **Kiểm định lịch gốc** · Danh sách môn, ca và phòng đã chọn. | verify kiểm tra toàn lịch. weighted cộng điểm liền ca, cùng ngày, phòng thêm và tòa thêm với mặc định 3, 1, 5, 2. | Lịch gốc hợp lệ và baselinePenalty. | [validate_schedule.py](../src/backend/src/services/exam_core/validation/validate_schedule.py) |

## W9–W12 · Tinh chỉnh tùy chọn

| Bước | Thao tác và dữ liệu vào | Xử lý | Kết quả | Tệp chính |
|---|---|---|---|---|
| [W9](legacy/luong-xep-lich-thi.html#buoc-W9) | **Có bật Deep RL?** · Lịch gốc, điểm, phiên bản mô hình và thời gian còn lại. | Chỉ thử khi người dùng bật RL, điểm dương, đủ ca, mô hình đã xác minh và còn giờ. | Bắt đầu tinh chỉnh hoặc giữ nguyên lịch gốc. | [solve_run.py](../src/backend/src/services/solve_run.py) |
| [W10](legacy/luong-xep-lich-thi.html#buoc-W10) | **Lọc hành động** · Trạng thái lịch hiện tại. | Tạo tối đa 24 ứng viên và một hành động dừng. Đánh giá tính hợp lệ, che hành động sai và vị trí trống. | Ma trận 25 × 9 cùng mặt nạ các hành động hợp lệ. | [environment.py](../src/backend/src/services/exam_core/rl_env/environment.py) |
| [W11](legacy/luong-xep-lich-thi.html#buoc-W11) | **Chọn bằng DQN** · Các đặc trưng, mặt nạ và trọng số đã nạp. | Mạng chú ý tính Q cho các ứng viên. Chọn hành động hợp lệ có Q cao nhất, theo dõi lịch tốt nhất trong giới hạn bước. | Phương án đề xuất cùng điểm và số bước RL. | [__init__.py](../src/backend/src/services/rl_policy/__init__.py) |
| [W12](legacy/luong-xep-lich-thi.html#buoc-W12) | **Chấm lại đề xuất** · Đề xuất tốt nhất và lịch gốc. | Chấm lại độc lập, đối chiếu điểm và phiên bản mô hình. Chỉ thay khi lịch hợp lệ và điểm giảm nghiêm ngặt. | RL_APPLIED hoặc BASELINE_KEPT cùng lý do. | [solve_run.py](../src/backend/src/services/solve_run.py) |

## W13–W16 · Lưu và phản hồi

| Bước | Thao tác và dữ liệu vào | Xử lý | Kết quả | Tệp chính |
|---|---|---|---|---|
| [W13](legacy/luong-xep-lich-thi.html#buoc-W13) | **Xếp hạng kết quả** · Các lượt kết thúc theo thứ tự thực tế. | Phát progress sau mỗi lượt. Khi đủ lượt, ưu tiên thành công, ít ca, điểm thấp, thời gian ngắn, rồi tên thuật toán và seed. | Tiến trình con ghi result ra stdout. | [solve.py](../src/backend/src/services/solve.py) |
| [W14](legacy/luong-xep-lich-thi.html#buoc-W14) | **Kiểm tra gói lưu** · Máy chủ nhận kết quả từ tiến trình con. | HistoryService đối chiếu trạng thái, số lượt và từng cặp thuật toán với seed. Repository tính SHA-256 để chống lưu trùng. | Gói lưu cho MongoDB. | [history.service.ts](../src/backend/src/services/history.service.ts) |
| [W15](legacy/luong-xep-lich-thi.html#buoc-W15) | **Ghi vào MongoDB** · Gói dữ liệu cùng danh sách lượt đã sắp. | HistoryRepository dùng giao dịch Mongoose để ghi native_history và từng native_runs. Khi một thao tác lỗi, giao dịch hoàn tác. | Xác nhận giao dịch hoặc thông báo chưa lưu. | [history.repository.ts](../src/backend/src/repositories/history.repository.ts) |
| [W16](legacy/luong-xep-lich-thi.html#buoc-W16) | **Trả kết quả cuối** · Kết quả xếp lịch và kết quả ghi dữ liệu. | services/solver.service.ts bổ sung saved, saveError và pendingSave. NestJS trả sự kiện result trên luồng hiện có để giao diện hiển thị. | Sự kiện result đến bước 21. React đọc kết quả ở bước 28 rồi hiển thị lịch ở bước 29. | [solver.service.ts](../src/backend/src/services/solver.service.ts) |

## 29–32 · Xem và xuất lịch

| Bước | Thao tác và dữ liệu vào | Xử lý | Kết quả | Tệp chính |
|---|---|---|---|---|
| [29](legacy/luong-xep-lich-thi.html#buoc-29) | **Hiển thị lịch hợp lệ** · result chứa runs, status, saved và pendingSave. | Hook giữ gói chờ lưu nếu có, cập nhật batch và chọn lượt hợp lệ đầu tiên. React dựng lại giao diện theo trạng thái mới. | Trang kết quả hoặc thông báo chưa tìm được lịch. | [useExam.ts](../src/frontend/src/hooks/useExam.ts) |
| [30](legacy/luong-xep-lich-thi.html#buoc-30) | **So sánh phương án** · Các lượt đã được sắp thứ tự ở bước W13. | Giao diện cho đổi phương án, lọc theo môn, ca hoặc phòng và so sánh điểm phạt. | Lịch đang chọn và bản dữ liệu đi cùng để xuất tệp. | [Results.tsx](../src/frontend/src/screens/Results.tsx) |
| [31](legacy/luong-xep-lich-thi.html#buoc-31) | **Xuất tệp nếu cần** · Lịch được chọn, catalog và cờ byRoom. | useExam gọi POST /api/export/csv. NestJS gửi tệp CSV UTF-8 có BOM bằng StreamableFile, mỗi dòng là một môn hoặc một lần gán phòng. | Với bộ mẫu có 6 dòng môn và 7 dòng phân phòng. | [useExam.ts](../src/frontend/src/hooks/useExam.ts) |
| [32](legacy/luong-xep-lich-thi.html#buoc-32) | **Mở lại lịch đã lưu** · Người dùng mở Lịch sử hoặc chọn một lịch gần đây ở Tổng quan. | useHistory gọi GET /api/history/{id} để đọc dữ liệu, cấu hình và các lượt đã lưu. React mở lịch và giữ bản nháp riêng. | Lịch cũ mở được mà không phải chạy lại bộ giải. | [useHistory.ts](../src/frontend/src/hooks/useHistory.ts) |

<a id="muc-b"></a>

# Phụ lục B. Danh mục tệp và trách nhiệm

Danh mục gồm 127 tệp mã nguồn, cấu hình, tài nguyên, kiểm thử và tài liệu. Ghép tiêu đề nhóm với đường dẫn trong bảng để tìm tệp từ thư mục gốc. Cột cuối cho biết các bước sử dụng tệp trên [lưu đồ](legacy/luong-xep-lich-thi.html#thu-muc).

## Gốc

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`.env.example`](../.env.example) | Danh sách biến môi trường có thể ghi vào .env để đổi cổng, vị trí dữ liệu hoặc mô hình. | 01 |
| [`.gitattributes`](../.gitattributes) | Quy định xuống dòng cho tập lệnh Windows và mã nguồn. | — |
| [`.gitignore`](../.gitignore) | Loại môi trường, dữ liệu máy và tệp sinh tự động khỏi Git. | — |
| [`app.mts`](../app.mts) | Kiểm tra thư viện npm, biên dịch khi nguồn thay đổi và gọi trình mở phiên Node.js. | 01 |
| [`config.yaml`](../config.yaml) | Giá trị mặc định cho hai cổng, số luồng giải và thời gian chờ cửa sổ. | 01 |
| [`eslint.config.mjs`](../eslint.config.mjs) | Kiểm tra TypeScript, quy tắc React Hooks và ngăn giao diện hoặc controller gọi thẳng tầng dữ liệu. | — |
| [`Khoi-dong.cmd`](../Khoi-dong.cmd) | Kiểm tra Node.js, Python và chạy app.mts từ thư mục gốc. | 01 |
| [`package-lock.json`](../package-lock.json) | Ghim phiên bản phụ thuộc để npm ci tái tạo cùng môi trường. | — |
| [`package.json`](../package.json) | Phụ thuộc của React, NestJS và các lệnh build, test, lint, format. | 01 |
| [`pyproject.toml`](../pyproject.toml) | Phiên bản Python, phụ thuộc tùy chọn cho huấn luyện và cách tìm bộ kiểm thử. | — |
| [`README.md`](../README.md) | Hướng dẫn cài đặt và chạy thử nhanh. | — |
| [`requirements.txt`](../requirements.txt) | NumPy và Pydantic cho bộ giải Python. | 01 |
| [`src/backend/tsconfig.json`](../src/backend/tsconfig.json) | Bật TypeScript strict và metadata của decorator cho NestJS. | — |

## src/shared

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`contracts.ts`](../src/shared/contracts.ts) | Kiểu dữ liệu đầu vào, mặc định xếp lịch và sự kiện phản hồi dùng chung cho React và NestJS. | 10, 11, 13, 15 |

## .github

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`workflows/ci.yml`](../.github/workflows/ci.yml) | Chạy ESLint, biên dịch, Jest, Vitest và unittest trên Windows. | — |

## config

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`manifests/split-manifest.json`](../config/manifests/split-manifest.json) | Tách nguồn dữ liệu TRAIN, VAL và TEST trước khi tạo biến thể. | — |
| [`registry/dqn-3c820cb57d49.json`](../config/registry/dqn-3c820cb57d49.json) | Tensor số của mô hình đã duyệt. Đọc kèm model-manifest.json. | — |
| [`registry/model-manifest.json`](../config/registry/model-manifest.json) | Mã băm, phiên bản, kiến trúc và kết quả thẩm định mô hình mẫu. | W9 |
| [`settings.py`](../config/settings.py) | Xác định thư mục gốc và kiểm tra giới hạn luồng do NestJS truyền vào. | W4 |
| [`training.json`](../config/training.json) | Seed, số lần huấn luyện, dung lượng bộ nhớ và tham số học. | — |

## docs

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`legacy/luong-xep-lich-thi.html`](../docs/legacy/luong-xep-lich-thi.html) | Lưu đồ tương tác và cây tệp của ứng dụng CMD. | — |
| [`operations/recovery.md`](../docs/operations/recovery.md) | Xử lý sự cố, xác định đúng kho dữ liệu và khôi phục bản sao. | — |
| [`REPORT.html`](../docs/REPORT.html) | Bản đọc tương tác với tìm kiếm, mục lục, sơ đồ và bảng so sánh. | — |
| [`REPORT.md`](../docs/REPORT.md) | Giải thích kiến trúc, thuật toán, dữ liệu và cách kiểm chứng kết quả. | — |
| [`testing/acceptance.md`](../docs/testing/acceptance.md) | Kịch bản nghiệm thu và lệnh chạy kiểm thử. | — |

## scripts

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`convert.py`](../scripts/convert.py) | Đổi STU và CRS thành CSV, hoặc chuyển đồ thị DIMACS thành JSON để kiểm tra. | — |
| [`Dung.cmd`](../scripts/Dung.cmd) | Gọi launcher đã biên dịch với --stop để tắt phiên đúng PID. | — |
| [`ml/dataset.py`](../scripts/ml/dataset.py) | Tạo bộ dữ liệu tổng hợp và kiểm tra các tập dữ liệu không chồng lấn. | — |
| [`ml/evaluation/compare.py`](../scripts/ml/evaluation/compare.py) | So sánh bảy cách tạo hoặc cải thiện lịch trên tập TEST. | — |
| [`ml/README.md`](../scripts/ml/README.md) | Hướng dẫn huấn luyện và so sánh các chính sách. | — |
| [`ml/training/replay_buffer.py`](../scripts/ml/training/replay_buffer.py) | Lưu và lấy mẫu lại các chuyển trạng thái để huấn luyện. | — |
| [`ml/training/train_double_dqn.py`](../scripts/ml/training/train_double_dqn.py) | Huấn luyện Double DQN ngoại tuyến và chọn phiên bản trên VAL. | W11 |

## src/backend/app

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`app.module.ts`](../src/backend/app/app.module.ts) | Ghép SchedulingModule, HistoryModule và phiên ứng dụng. Đăng ký pipe kiểm tra, bộ lọc lỗi và interceptor. | 14 |
| [`launcher.ts`](../src/backend/app/launcher.ts) | Chọn cổng, xác minh phiên bằng heartbeat, mở cửa sổ hoặc yêu cầu dừng. | 01 |
| [`main.ts`](../src/backend/app/main.ts) | Khởi tạo NestJS, đăng ký kiểm tra nguồn, DTO, OpenAPI, tệp tĩnh và đóng phiên. | 02, 14 |

## src/backend/tests

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`__init__.py`](../src/backend/tests/__init__.py) | Đánh dấu gói Python để khám phá kiểm thử và dùng import tương đối. | — |
| [`e2e/__init__.py`](../src/backend/tests/e2e/__init__.py) | Đánh dấu gói Python để khám phá kiểm thử và dùng import tương đối. | — |
| [`e2e/api.spec.ts`](../src/backend/tests/e2e/api.spec.ts) | Jest kiểm tra HTTP thật, DTO, nguồn truy cập, nhập tệp, giải, hủy và CSV. | — |
| [`e2e/check_exports.py`](../src/backend/tests/e2e/check_exports.py) | Đối chiếu tệp xuất theo môn và theo phòng với dữ liệu đăng ký. | 31 |
| [`integration/__init__.py`](../src/backend/tests/integration/__init__.py) | Đánh dấu gói Python để khám phá kiểm thử và dùng import tương đối. | — |
| [`integration/mongo.spec.ts`](../src/backend/tests/integration/mongo.spec.ts) | Đọc lịch cũ, thử lưu trùng và kiểm tra giao dịch trên MongoDB tạm. | — |
| [`integration/test_solver.py`](../src/backend/tests/integration/test_solver.py) | Chạy tiến trình thật, kiểm tra sự kiện và điều kiện giữ lịch gốc. | — |
| [`unit/__init__.py`](../src/backend/tests/unit/__init__.py) | Đánh dấu gói Python để khám phá kiểm thử và dùng import tương đối. | — |
| [`unit/backend.spec.ts`](../src/backend/tests/unit/backend.spec.ts) | Kiểm tra cổng, dữ liệu mẫu, mã băm và định dạng CSV. | — |
| [`unit/test_course_input.py`](../src/backend/tests/unit/test_course_input.py) | Kiểm tra thời lượng, xung đột và sĩ số từ nhiều nguồn. | — |
| [`unit/test_intake.py`](../src/backend/tests/unit/test_intake.py) | Kiểm tra tệp và bảng nhập, bao gồm vị trí lỗi. | — |
| [`unit/test_parsers.py`](../src/backend/tests/unit/test_parsers.py) | Kiểm tra các bộ đọc định dạng dữ liệu. | — |
| [`unit/test_policy.py`](../src/backend/tests/unit/test_policy.py) | Kiểm tra mặt nạ, suy luận, bảo toàn lịch gốc và tách dữ liệu. | — |
| [`unit/test_schedule.py`](../src/backend/tests/unit/test_schedule.py) | Kiểm tra bộ giải, chấm điểm, giới hạn thời gian và tính hợp lệ. | — |

## src/backend/src/services/exam_core

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`__init__.py`](../src/backend/src/services/exam_core/__init__.py) | Định nghĩa gói Python exam_core và các tên có thể nhập từ gói. | — |
| [`graph/__init__.py`](../src/backend/src/services/exam_core/graph/__init__.py) | Định nghĩa gói Python graph và các tên có thể nhập từ gói. | — |
| [`graph/bounds.py`](../src/backend/src/services/exam_core/graph/bounds.py) | Phát hiện sớm mâu thuẫn ở ca cố định, nhóm môn và tổng tài nguyên. | W3 |
| [`graph/conflicts.py`](../src/backend/src/services/exam_core/graph/conflicts.py) | Gộp xung đột theo sinh viên, giảng viên và cặp môn được khai báo. | W2, W6 |
| [`parsers/__init__.py`](../src/backend/src/services/exam_core/parsers/__init__.py) | Định nghĩa gói Python parsers và các tên có thể nhập từ gói. | — |
| [`parsers/dimacs.py`](../src/backend/src/services/exam_core/parsers/dimacs.py) | Đọc tệp đồ thị .col cho công cụ chuyển đổi. | — |
| [`parsers/registrations.py`](../src/backend/src/services/exam_core/parsers/registrations.py) | Kiểm tra và chuẩn hóa đăng ký theo cặp sinh viên và môn. | — |
| [`parsers/stu_crs.py`](../src/backend/src/services/exam_core/parsers/stu_crs.py) | Ghép tệp sinh viên và môn thi để tạo dữ liệu đăng ký. | — |
| [`problem.py`](../src/backend/src/services/exam_core/problem.py) | Lập chỉ mục, tính sĩ số, thời lượng, đồ thị và tập ca hợp lệ. | W2, W3 |
| [`rl_env/__init__.py`](../src/backend/src/services/exam_core/rl_env/__init__.py) | Định nghĩa gói Python rl_env và các tên có thể nhập từ gói. | — |
| [`rl_env/actions.py`](../src/backend/src/services/exam_core/rl_env/actions.py) | Sinh đề xuất chuyển ca, đổi ca và thay cách ghép phòng. | W10 |
| [`rl_env/environment.py`](../src/backend/src/services/exam_core/rl_env/environment.py) | Biểu diễn trạng thái, che hành động sai và tính phần thưởng. | W10 |
| [`rooms/__init__.py`](../src/backend/src/services/exam_core/rooms/__init__.py) | Định nghĩa gói Python rooms và các tên có thể nhập từ gói. | — |
| [`rooms/allocate.py`](../src/backend/src/services/exam_core/rooms/allocate.py) | Tìm tổ hợp phòng, quay lui nếu cần và lập danh sách chỗ cho từng môn. | W7 |
| [`rooms/capacity.py`](../src/backend/src/services/exam_core/rooms/capacity.py) | Tính giới hạn phòng theo ca, giám thị và số ghế khả dụng. | W3, W7 |
| [`scoring/__init__.py`](../src/backend/src/services/exam_core/scoring/__init__.py) | Định nghĩa gói Python scoring và các tên có thể nhập từ gói. | — |
| [`scoring/penalty.py`](../src/backend/src/services/exam_core/scoring/penalty.py) | Đếm bốn thành phần và tính tổng điểm phạt có trọng số. | W8, W12 |
| [`solvers/__init__.py`](../src/backend/src/services/exam_core/solvers/__init__.py) | Định nghĩa gói Python solvers và các tên có thể nhập từ gói. | — |
| [`solvers/exact.py`](../src/backend/src/services/exam_core/solvers/exact.py) | Duyệt để tìm lịch khả thi cho tối đa 16 môn. | W5 |
| [`solvers/greedy.py`](../src/backend/src/services/exam_core/solvers/greedy.py) | Chọn môn, thử ca và quay lui cho DSATUR, WP, FF, BF và các bộ giải dùng chung. | W5, W6 |
| [`solvers/local_search.py`](../src/backend/src/services/exam_core/solvers/local_search.py) | Cải thiện lịch bằng ủ mô phỏng hoặc tìm kiếm tabu. | W5 |
| [`solvers/population.py`](../src/backend/src/services/exam_core/solvers/population.py) | Thử nhiều phương án bằng giải thuật di truyền hoặc đàn kiến. | W5 |
| [`solvers/registry.py`](../src/backend/src/services/exam_core/solvers/registry.py) | Điều phối chín thuật toán và trả trạng thái từng lượt. | W4, W5, W8 |
| [`validation/__init__.py`](../src/backend/src/services/exam_core/validation/__init__.py) | Định nghĩa gói Python validation và các tên có thể nhập từ gói. | — |
| [`validation/validate_schedule.py`](../src/backend/src/services/exam_core/validation/validate_schedule.py) | Kiểm tra lại toàn lịch và từ chối phương án vi phạm. | W8, W10, W12 |

## src/backend/src/services/rl_policy

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`__init__.py`](../src/backend/src/services/rl_policy/__init__.py) | Nạp chính sách, xác minh tệp và giữ lịch gốc khi suy luận thất bại. | W4, W9, W11 |
| [`attention_dqn.py`](../src/backend/src/services/rl_policy/attention_dqn.py) | Mạng PyTorch dùng cơ chế chú ý để chấm các hành động hợp lệ. | W11 |
| [`checkpoint.py`](../src/backend/src/services/rl_policy/checkpoint.py) | Kiểm tra hình dạng tensor, xuất trọng số và tính Q bằng NumPy. | W11 |

## src/backend/src

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`api/history.controller.ts`](../src/backend/src/api/history.controller.ts) | Liệt kê, đọc, xóa lịch và nhận yêu cầu thử lưu lại. | 32 |
| [`api/scheduling.controller.ts`](../src/backend/src/api/scheduling.controller.ts) | Cấp mẫu, nhận bảng, điều phối luồng NDJSON và trả hai định dạng CSV. | 05, 09, 15, W16, 21, 22, 23, 31 |
| [`api/session.controller.ts`](../src/backend/src/api/session.controller.ts) | Nhận heartbeat, khởi tạo, đóng cửa sổ và dừng máy chủ. | 03 |
| [`dto/requests.ts`](../src/backend/src/dto/requests.ts) | Kiểm tra cấu trúc danh mục và cấu hình lồng nhau trước khi mở luồng phản hồi. | 05, 09, 15, W14, 31 |
| [`history.module.ts`](../src/backend/src/history.module.ts) | Tập hợp controller, dịch vụ, repository và kết nối MongoDB cho lịch sử. | 14, W14, 32 |
| [`infra/mongo.ts`](../src/backend/src/infra/mongo.ts) | Mở hoặc dùng lại MongoDB, kiểm tra thư mục và chỉ dừng tiến trình do ứng dụng mở. | 03, W15 |
| [`infra/python.ts`](../src/backend/src/infra/python.ts) | Mở tiến trình Python, ghi JSON qua stdin và đọc từng dòng stdout. Giới hạn thời gian kiểm tra đầu vào và mô hình. | 03, 05, 09, 18, 19, 20 |
| [`infra/settings.ts`](../src/backend/src/infra/settings.ts) | Node.js đọc .env và config.yaml, chọn Python và truyền giới hạn luồng cho tiến trình con. | 01, 18, W4 |
| [`middleware/local.ts`](../src/backend/src/middleware/local.ts) | Kiểm tra Host và Origin, chặn xóa lịch cũ và chuẩn hóa lỗi HTTP. | 14 |
| [`middleware/response.interceptor.ts`](../src/backend/src/middleware/response.interceptor.ts) | Gắn mã từng yêu cầu vào phản hồi trước khi controller gửi dữ liệu. | 15 |
| [`repositories/history.repository.ts`](../src/backend/src/repositories/history.repository.ts) | Lưu mã băm, đọc dữ liệu cũ, kiểm tra đủ lượt và hoàn tác nếu xóa thiếu. | W14, W15, 32 |
| [`scheduling.module.ts`](../src/backend/src/scheduling.module.ts) | Cung cấp dịch vụ xếp lịch, nhập và xuất dữ liệu. Dùng HistoryModule để lưu kết quả. | 14, 15 |
| [`schemas/history.ts`](../src/backend/src/schemas/history.ts) | Định nghĩa hai mô hình Mongoose cho native_history và native_runs. | W15 |
| [`schemas/solver.py`](../src/backend/src/schemas/solver.py) | Kiểm tra bản chụp môn, ca, phòng, đăng ký và cấu hình bằng Batch. | 17, W1 |
| [`services/catalog.service.ts`](../src/backend/src/services/catalog.service.ts) | Cấp mẫu 6 môn và xuất CSV có BOM theo môn hoặc theo phòng. | 04, 31 |
| [`services/history.service.ts`](../src/backend/src/services/history.service.ts) | Kiểm tra tính nhất quán của trạng thái đợt trước khi lưu và xử lý lỗi kho dữ liệu. | W14, 32 |
| [`services/intake.py`](../src/backend/src/services/intake.py) | Đọc CSV, DIMACS hoặc bảng nhập tay. Báo lỗi theo nguồn, dòng và trường. | 05, 09 |
| [`services/model_status.py`](../src/backend/src/services/model_status.py) | Kiểm tra phiên bản và khả năng sử dụng mô hình trước khi bật RL. | 03 |
| [`services/session.service.ts`](../src/backend/src/services/session.service.ts) | Theo dõi cửa sổ, nhịp hoạt động, trạng thái MongoDB và mô hình. | 03 |
| [`services/solve.py`](../src/backend/src/services/solve.py) | Đọc một đợt từ stdin, kiểm tra đồ thị một lần, phân lượt và phát sự kiện. | 18, 19, W1, W2, W4, W13, 20 |
| [`services/solve_run.py`](../src/backend/src/services/solve_run.py) | Chạy một cặp thuật toán và seed. So sánh lịch gốc với đề xuất của RL. | W4, W9, W12 |
| [`services/solver.service.ts`](../src/backend/src/services/solver.service.ts) | Kiểm tra số lượt, điều phối một đợt, phát tiến độ, xử lý hủy và gửi gói lưu. | 03, 05, 09, 15, 16, 17, 18, 19, W13, W14, W16, 20, 21, 22, 28 |

## src/frontend/src

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`app.tsx`](../src/frontend/src/app.tsx) | Khởi tạo React, QueryClientProvider và bố cục ứng dụng. | 02 |
| [`components/Layout.tsx`](../src/frontend/src/components/Layout.tsx) | Thanh điều hướng, nút chạy, tải CSV, cảnh báo và trạng thái kết nối. | 02, 06, 12, 13, 22, 31 |
| [`components/Planner.tsx`](../src/frontend/src/components/Planner.tsx) | Tạo các ca từ khoảng ngày, giờ bắt đầu và giới hạn tài nguyên. | 06 |
| [`entities/format.ts`](../src/frontend/src/entities/format.ts) | Chuẩn hóa ngày, seed, mã, nhận diện loại tệp và tải dữ liệu. | 05, 07, 11 |
| [`entities/store.ts`](../src/frontend/src/entities/store.ts) | Kho Zustand giữ bản nháp, bước hiện tại, cấu hình, tiến độ và kết quả đang chọn. | 06, 12, 26, 27, 29 |
| [`hooks/useExam.ts`](../src/frontend/src/hooks/useExam.ts) | React hook theo dõi phiên bằng TanStack Query, gửi lệnh giải, cập nhật tiến độ và thử lưu lại. | 03, 04, 06, 12, 13, W16, 22, 24, 26, 27, 28, 29, 31 |
| [`hooks/useHistory.ts`](../src/frontend/src/hooks/useHistory.ts) | Tải danh sách bằng TanStack Query, mở một lịch và làm mới danh sách sau khi xóa. | 32 |
| [`hooks/useSources.ts`](../src/frontend/src/hooks/useSources.ts) | Phân loại tệp, kiểm tra dung lượng, gọi API nhập và chuyển kết quả vào bản nháp. | 04, 05 |
| [`screens/Editor.tsx`](../src/frontend/src/screens/Editor.tsx) | Ba bảng nhập môn, ca, phòng với phân trang, tìm kiếm và sửa danh sách sinh viên. | 06, 08 |
| [`screens/History.tsx`](../src/frontend/src/screens/History.tsx) | Hiển thị các đợt đã lưu, nút mở và hộp xác nhận xóa. | 32 |
| [`screens/Home.tsx`](../src/frontend/src/screens/Home.tsx) | Thống kê kỳ thi, thao tác nhanh, lịch gần đây, hướng dẫn và phím tắt. | 04 |
| [`screens/Results.tsx`](../src/frontend/src/screens/Results.tsx) | Lọc lịch, đối chiếu các lượt và chọn phương án để xuất. | 29, 30 |
| [`screens/Review.tsx`](../src/frontend/src/screens/Review.tsx) | Chọn thuật toán, seed, thời gian, trọng số, RL và xem tiến độ. | 11, 26 |
| [`screens/Sources.tsx`](../src/frontend/src/screens/Sources.tsx) | Kéo thả CSV hoặc DIMACS, sửa trực tiếp nội dung và tải mẫu. | 04, 05 |
| [`services/api.ts`](../src/frontend/src/services/api.ts) | Gọi fetch, ghép dòng UTF-8, đọc lỗi và tải CSV. | 03, 04, 05, 09, 13, 22, 23, 24, 25, 31, 32 |
| [`services/catalog.ts`](../src/frontend/src/services/catalog.ts) | Kiểm tra ca, phòng, chuẩn hóa kết quả nhập và tạo Catalog. | 06, 07, 08, 09, 10 |
| [`styles/style.css`](../src/frontend/src/styles/style.css) | Màu sắc, bố cục, bảng nhập liệu và trạng thái tương tác. | 02 |
| [`types/catalog.ts`](../src/frontend/src/types/catalog.ts) | Danh sách màn hình, nhãn thuật toán và tiêu đề mẫu CSV. | 11 |

## src/frontend

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`assets/calendar.svg`](../src/frontend/assets/calendar.svg) | Hình minh họa lịch thi, đồng hồ và sách trên trang Tổng quan. | — |
| [`assets/campus.png`](../src/frontend/assets/campus.png) | Ảnh nền trong Hướng dẫn nhanh. | — |
| [`assets/ExamDesk.ico`](../src/frontend/assets/ExamDesk.ico) | Biểu tượng cửa sổ và favicon. | — |
| [`assets/Lucide-LICENSE.txt`](../src/frontend/assets/Lucide-LICENSE.txt) | Điều khoản sử dụng các biểu tượng Lucide. | — |
| [`assets/mark.png`](../src/frontend/assets/mark.png) | Biểu trưng nền trong suốt dùng trong kiểm tra tài nguyên. | — |
| [`index.html`](../src/frontend/index.html) | Khung HTML gắn cây React vào phần tử root. | 02 |
| [`tests/core.test.ts`](../src/frontend/tests/core.test.ts) | Thử ngày, seed, nhận dạng tệp, trạng thái, API và giải mã NDJSON. | — |
| [`tests/workspace.test.tsx`](../src/frontend/tests/workspace.test.tsx) | Dựng giao diện React, chỉnh ô và kiểm tra thông báo khi thiếu môn. | — |
| [`tsconfig.json`](../src/frontend/tsconfig.json) | Kiểm tra kiểu strict của JSX, hooks, dịch vụ và bài kiểm thử. | — |
| [`vite.config.ts`](../src/frontend/vite.config.ts) | Cấu hình Vite và plugin React để xuất tệp vào dist/frontend. | 02 |

<a id="muc-c"></a>

# Phụ lục C. Từ điển thuật ngữ dùng trong dự án

| Thuật ngữ | Ý nghĩa khi đọc mã |
|---|---|
| **FE / giao diện** | React viết bằng TypeScript, được biên dịch thành JavaScript để chạy trong trình duyệt. Giao diện nhận thao tác, chuẩn bị dữ liệu và hiển thị lịch. |
| **BE / máy chủ** | NestJS chạy trên Node.js, nhận HTTP qua Express, gọi tiến trình Python, điều phối ghi MongoDB và trả kết quả về React. |
| **Client** | Trình duyệt trên máy người dùng. Nó tải giao diện và gửi yêu cầu HTTP đến máy chủ cục bộ. |
| **Screen / Component** | Component là một phần giao diện React. Screen là component đảm nhiệm một màn hình, chẳng hạn Review. |
| **Hook** | Hàm React gom logic có thể dùng lại. Ví dụ useExam điều phối chạy, dừng và xuất lịch. |
| **Zustand / Store** | Kho trạng thái trong bộ nhớ cửa sổ. Sửa dữ liệu trong kho có thể làm React vẽ lại phần giao diện liên quan. |
| **TanStack Query** | Thư viện tải và quản lý dữ liệu từ API. Sau khi lưu, giao diện đánh dấu danh sách lịch sử cần cập nhật. |
| **Request / Response** | Thông điệp trình duyệt gửi đi và phản hồi máy chủ gửi về. Một phản hồi có thể mang nhiều sự kiện. |
| **Middleware** | Hàm xử lý yêu cầu trước khi đến bộ điều khiển. LocalMiddleware kiểm tra nguồn gửi. |
| **Interceptor** | Thành phần thực hiện công việc chung quanh lời gọi xử lý. ResponsePolicy gắn mã yêu cầu vào tiêu đề phản hồi. |
| **DTO / ValidationPipe** | DTO mô tả những trường được nhận. ValidationPipe dùng các quy tắc đó để kiểm tra dữ liệu thực tế. |
| **Controller** | Điểm nhận một tuyến API. SchedulingController.stream lấy nội dung JSON và ghi từng sự kiện vào phản hồi. |
| **Service** | Lớp xử lý nghiệp vụ. SolverService điều phối bộ giải. HistoryService kiểm tra một gói trước khi lưu. |
| **Repository** | Lớp thực hiện việc đọc, ghi và xóa dữ liệu. HistoryRepository thao tác với MongoDB qua Mongoose. |
| **Worker** | Tiến trình con được Node.js mở để chạy mã Python. Bộ giải nhận dữ liệu trên stdin và trả sự kiện trên stdout. |
| **Pydantic** | Thư viện kiểm tra cấu trúc và kiểu dữ liệu khi đầu vào tới Python. |
| **Mongoose** | Thư viện giúp mã TypeScript làm việc với các tập tài liệu trong MongoDB. |
| **Polling / streaming** | Polling là hỏi máy chủ nhiều lần. Streaming cho phép đọc dần một phản hồi. Tiến độ giải dùng streaming, còn heartbeat 5 giây báo cửa sổ vẫn mở. |
| **Endpoint** | Cặp phương thức HTTP và đường dẫn mà máy chủ hiểu, chẳng hạn POST /api/solve/stream. |
| **Catalog** | Danh mục đã chuẩn hóa gồm môn, ca, phòng, đăng ký và định mức giám thị. |
| **Snapshot** | Bản đầu vào của bộ giải có thêm nhận diện đợt, phiên bản và trọng số. |
| **Batch / đợt** | Một lần gửi yêu cầu xếp lịch. Có thể chứa nhiều lượt. |
| **Run / lượt** | Một lần chạy một thuật toán trên bản đầu vào với một seed. |
| **Seed** | Số khởi tạo cho bộ sinh ngẫu nhiên. Đổi seed có thể tạo lịch khác nếu thuật toán sử dụng ngẫu nhiên. |
| **NDJSON** | Dạng truyền nhiều đối tượng JSON, mỗi dòng là một sự kiện hoàn chỉnh. |
| **stdin / stdout** | Kênh nhập và xuất chuẩn để máy chủ trao đổi với tiến trình giải. |
| **Đồ thị xung đột** | Mỗi đỉnh là một môn. Mỗi cạnh cấm hai môn thi chung ca. |
| **Bậc** | Số môn kề với một môn, khác với tổng số sinh viên chung. |
| **Độ bão hòa** | Số ca khác nhau đã được gán cho các môn kề tại thời điểm đang xét. |
| **Miền ca** | Các ca một môn còn có thể sử dụng sau khi lọc quy tắc và tài nguyên. |
| **Baseline / S₀** | Lịch gốc đã kiểm định trước bước tinh chỉnh tùy chọn. |
| **Penalty / P** | Tổng điểm phạt mềm. Điểm thấp hơn tốt hơn khi cùng quy tắc và đầu vào. |
| **Action mask** | Dãy cờ để bỏ những hành động sai hoặc không có đề xuất. |
| **Q-value** | Giá trị mạng dự đoán cho một hành động xét cả ảnh hưởng về sau. |
| **Inference / suy luận** | Dùng trọng số đã có để chọn hành động trong lúc xếp lịch. |
| **Checkpoint** | Bản trọng số mô hình đã lưu ở một thời điểm huấn luyện. |
| **Digest** | Mã băm để so nội dung lúc thử lưu lại cùng mã đợt. |
| **Transaction / giao dịch** | Nhóm thao tác ghi hoặc xóa được xác nhận cùng nhau hoặc hủy cùng nhau. |
| **Replica set** | Cấu hình MongoDB hỗ trợ giao dịch trong dự án. Phiên cục bộ dùng một thành viên nên vẫn cần sao lưu. |
