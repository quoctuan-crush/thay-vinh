# <img src="../src/frontend/assets/ExamDesk.svg" width="34" height="34" alt=""> ExamDesk · Xếp lịch thi và phân phòng tự động

Theo dõi một đợt thi từ lúc nhập dữ liệu trên React đến khi NestJS trả lịch và xác nhận lưu vào MongoDB.

**[Bản Word](REPORT.docx) · [Chạy thử](../README.md) · [Lưu đồ tương tác](architecture/luong-xep-lich-thi.html) · [Đọc API](#muc-07) · [Tra cứu MongoDB](#muc-08) · [Tìm hiểu Deep RL](#muc-09) · [Xem kết quả đo](#muc-12)**

**Báo cáo kiến trúc, thuật toán, học tăng cường và kiểm chứng ứng dụng**

| Thông tin | Phạm vi |
|---|---|
| Ngày rà soát | 19/12/2026 |
| Điểm khởi động | [Khoi-dong.cmd](../Khoi-dong.cmd) trên Windows |
| Phiên bản | React và NestJS viết bằng TypeScript strict, bộ giải TypeScript, lịch sử MongoDB |
| Tài liệu đồng hành | [Lưu đồ 48 bước](architecture/luong-xep-lich-thi.html) · [Cây thư mục](architecture/luong-xep-lich-thi.html#thu-muc) · [Nghiệm thu](testing/acceptance.md) · [Khôi phục](operations/recovery.md) |
| Đã kiểm tra | Mã nguồn hiện tại, dữ liệu mẫu, kiểm thử tự động và một phiên chạy trên kho dữ liệu riêng |
| Giới hạn | Chưa thử trên toàn bộ dữ liệu một kỳ thi thật. Các kế hoạch ở mục 13, 14 và 18 là đề xuất |

**Kết quả chính** — Trên bộ mẫu 6 môn, cả 4 lượt đều có lịch hợp lệ. Với DSATUR và seed 17, Deep RL giảm điểm phạt từ 81 xuống 5 và vẫn dùng 3 ca. Trên bộ đánh giá tổng hợp riêng, TABU đạt 12 điểm phạt, Double DQN đạt 19. Điểm thấp hơn cho biết lịch tốt hơn theo các trọng số đã chọn. Muốn so tốc độ cần đo thời gian chạy.

## Cách đọc

- [Mở lưu đồ 48 bước](architecture/luong-xep-lich-thi.html). Kéo để di chuyển, cuộn chuột để thu phóng và bấm một ô để xem dữ liệu vào, cách xử lý và kết quả. Nhấn phím 0 để xem lại toàn bộ.
- Để trình bày trong năm phút, đọc mục 00, 03.5, 10 và 17.3.
- Để lần theo một cú bấm, mở lưu đồ bên cạnh mục 06, 07 và 08.
- Để giải thích Deep RL, đọc mục 09 và bảng thí nghiệm ở mục 12.
- Để sửa mã, bắt đầu từ mục 04 và phụ lục tra cứu tệp, sau đó chọn ca kiểm thử phù hợp.

### Theo dõi một đợt qua 9 chặng

Bắt đầu ở [01](architecture/luong-xep-lich-thi.html#buoc-01) để đi từ lúc mở ứng dụng, hoặc tới [12](architecture/luong-xep-lich-thi.html#buoc-12) nếu chỉ muốn theo dõi nút chạy. Tại bước 19, bộ giải TypeScript xử lý trong lúc giao diện nhận tiến độ. Mỗi mã trong bảng dẫn thẳng đến ô tương ứng trên lưu đồ.

| Điểm dừng | Câu hỏi cần trả lời | Ví dụ với 6 môn |
|---|---|---|
| [01 · Khởi động](architecture/luong-xep-lich-thi.html#buoc-01) | **Ai mở màn hình đầu tiên?** Khoi-dong.cmd gọi app.mts. Launcher dùng lại phiên đang mở hoặc khởi động NestJS. Trình duyệt tải React từ máy chủ này, sau đó gọi /api/init để kiểm tra MongoDB và mô hình. | Ở Tổng quan, chọn Dùng dữ liệu mẫu. Bạn có 6 môn, 4 ca và 3 phòng để thử toàn bộ quy trình. |
| [06 · Nhập liệu](architecture/luong-xep-lich-thi.html#buoc-06) | **Vì sao phải bấm hai nút?** “Tiếp tục xếp lịch” kiểm tra bản nháp. React chuẩn hóa ca và phòng, gửi bảng môn sang NestJS để kiểm tra đăng ký. Dữ liệu đúng mới được đưa sang màn hình chọn thuật toán. | 164 sinh viên tạo 202 lượt đăng ký. SV028 học cả Toán và Web nên bộ giải phải tách hai môn. |
| [12 · React gửi](architecture/luong-xep-lich-thi.html#buoc-12) | **Ai nhận lệnh “Bắt đầu xếp lịch tự động”?** Header gọi run() trong useScheduling. Hook kiểm tra cấu hình và khóa thao tác gửi trùng. api.solve() chuyển catalog và config thành JSON rồi gửi một yêu cầu HTTP. | DSATUR và WP, mỗi thuật toán thử 2 seed. Một lần bấm tạo 1 đợt gồm 4 lượt chạy. |
| [15 · NestJS](architecture/luong-xep-lich-thi.html#buoc-15) | **Máy chủ kiểm tra gì trước khi giải?** LocalMiddleware kiểm tra nguồn yêu cầu. ValidationPipe kiểm tra SolveDto. Controller giới hạn số lượt và mở luồng phản hồi. SchedulingService tạo mã đợt rồi gọi tiến trình Node.js. | Nếu bắt cả Toán và Web thi C1, dữ liệu có thể đúng kiểu nhưng bộ giải sẽ phát hiện xung đột khi xét đăng ký. |
| [W2 · Bộ giải](architecture/luong-xep-lich-thi.html#buoc-W2) | **Làm thế nào để tránh trùng lịch?** Hai môn có sinh viên chung được nối bằng một cạnh. Worker xếp chúng vào các ca khác nhau, ghép phòng và kiểm tra sức chứa, giám thị. Lịch gốc hợp lệ được gửi về solve-batch.ts. | Web được xếp C2 nên Toán phải chọn ca khác. Toán có 46 sinh viên, A101 nhận 40 và A102 nhận 6. |
| [W9 · Deep RL](architecture/luong-xep-lich-thi.html#buoc-W9) | **Khi nào chương trình đổi lịch gốc?** Mặc định Deep RL tắt. Khi bật, solve-batch.ts dùng mô hình đã huấn luyện để thử dời môn, đổi ca hoặc xếp lại phòng. Chỉ giữ đề xuất hợp lệ có điểm phạt thấp hơn. | AI301 và DB202 chuyển sang ngày thứ hai. Với DSATUR, seed 17, điểm phạt giảm từ 81 xuống 5 và vẫn dùng 3 ca. |
| [W15 · Lưu lịch](architecture/luong-xep-lich-thi.html#buoc-W15) | **Ai ghi vào MongoDB?** NestJS nhận các lượt đã xếp hạng. HistoryService kiểm tra gói dữ liệu. HistoryRepository dùng Mongoose ghi đợt và các lượt trong một giao dịch, sau đó trả trạng thái lưu cho NestJS. | Một đợt mẫu có 1 bản ghi native_history và 4 bản ghi native_runs. Nếu lưu lỗi, giữ cửa sổ mở để thử lưu lại. |
| [26 · Trả về](architecture/luong-xep-lich-thi.html#buoc-26) | **Vì sao thấy tiến độ trước khi có lịch?** NestJS chuyển từng dòng progress ngay khi bộ giải gửi tới. Sau khi thử lưu, máy chủ gửi result trên cùng phản hồi HTTP. React đọc loại sự kiện rồi cập nhật Zustand. | 4/4 nghĩa là đã xử lý đủ lượt. Xem status để biết có lịch hợp lệ và saved để biết đã lưu chưa. |
| [32 · Tra cứu](architecture/luong-xep-lich-thi.html#buoc-32) | **Làm sao mở lại đúng đợt vừa chạy?** Chọn Lịch sử đã lưu rồi bấm Dữ liệu để xem đầu vào và từng lượt. Xem lịch mở phương án hợp lệ. NestJS đọc lại đợt từ MongoDB và kiểm tra số lượt, mã đợt và thứ tự. | Sao chép mã đợt. Trong Compass, tìm native_history theo _id và native_runs theo batchId bằng cùng mã đó. Bốn lượt được đánh số 0 đến 3. |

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
| Tra cứu | Mở một đợt từ Lịch sử đã lưu | Xem đúng dữ liệu tại thời điểm chạy |

## 00.3. Thứ tự ưu tiên

1. Loại lịch vi phạm ràng buộc cứng.
2. Trong các lượt thành công, xếp lịch dùng ít ca hơn lên trước.
3. Khi bằng số ca, ưu tiên điểm phạt thấp hơn, sau đó xét thời gian chạy, tên thuật toán và seed.
4. Báo riêng tình trạng lưu. Có lịch hợp lệ và lưu thành công là hai kết quả khác nhau.

**Tóm tắt nguyên tắc xếp lịch** — Đồ thị cho biết môn nào cần tách ca. Bộ phân phòng kiểm tra ghế, phòng máy và số giám thị. Bộ kiểm định kiểm tra lại toàn lịch. RL chỉ tham gia sau khi có lịch gốc hợp lệ. MongoDB giữ dữ liệu của từng lần chạy để mở lại.

<a id="muc-01"></a>

# 01. Đối chiếu yêu cầu với mã đang chạy

## 01.1. Phạm vi phiên bản

Mở `Khoi-dong.cmd`. [app.mts](../app.mts) kiểm tra các gói và biên dịch nếu cần. [launcher.ts](../src/backend/src/desktop/launcher.ts) dùng lại phiên hiện có hoặc mở NestJS trên 127.0.0.1. Trình duyệt tải ứng dụng React từ cùng địa chỉ. Bộ giải chạy trong một tiến trình Node.js riêng.

Ứng dụng phục vụ giao diện và API trên cùng cổng. Lưu đồ và báo cáo HTML trong `docs` có thể đọc ngoại tuyến.

| Câu hỏi | Đối chiếu mã | Kết luận |
|---|---|---|
| Bấm CMD gọi gì đầu tiên? | `Khoi-dong.cmd` và `launcher.ts → main.ts → window.ts` | Kiểm tra Node.js, tìm phiên có sẵn hoặc mở phiên mới |
| Giao diện gọi bộ giải bằng cách nào? | `useScheduling → run → api.solve → NestJS` | Gửi HTTP cục bộ đến NestJS |
| Tạo đợt trong DB khi nào? | `SchedulingService.solve` | Tạo mã trong bộ nhớ, giải rồi thử lưu |
| Tiến độ lấy từ đâu? | `emit`, stdout, `TextDecoder` | Truyền sự kiện trên cùng phản hồi HTTP |
| Mô hình có học khi bấm xếp lịch? | `optimize.ts` và `src/engine/src/rl/training` | Ứng dụng đọc trọng số có sẵn. Huấn luyện chạy riêng |
| Lịch cũ được mở thế nào? | `api.history` và `api.load` | Liệt kê tóm tắt, nạp chi tiết theo mã đợt |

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
| ADR-01 | Một điểm mở bằng CMD | Người dùng chỉ mở một tệp | Máy cần Node.js và npm |
| ADR-02 | React + TypeScript, Vite | Component nhận dữ liệu có kiểu, Zustand quản lý bản nháp, TanStack Query đồng bộ lịch sử | Mã TSX cần được biên dịch trước khi trình duyệt chạy |
| ADR-03 | NestJS trên Express | Controller nhận HTTP, service điều phối, Mongoose quản lý giao dịch | Quản lý vòng đời các tiến trình nhập liệu và xếp lịch |
| ADR-04 | Tách tiến trình giải | Dừng cả đợt khi giao diện vẫn hoạt động | Tốn thời gian khởi tạo và truyền JSON |
| ADR-05 | parseBatch kiểm tra kiểu, lõi kiểm tra nghiệp vụ | Phân biệt lỗi cấu trúc và mâu thuẫn tài nguyên | Cần đồng bộ khi đổi trường |
| ADR-06 | Dựng đồ thị một lần cho một đợt | Các thuật toán dùng cùng đầu vào | Bảng dùng chung phải được coi là chỉ đọc |
| ADR-07 | Mặc định tối đa hai lượt đồng thời | Giới hạn số lượt cạnh tranh tài nguyên | Hai luồng Node.js không bảo đảm tăng tốc gấp đôi |
| ADR-08 | Truyền NDJSON | Hiện tiến độ ngay khi có lượt xong | Phải ghép lại dữ liệu giữa nhiều lần đọc |
| ADR-09 | Kiểm định độc lập với thuật toán | Dùng cùng chuẩn để kiểm tra chín bộ giải và RL | Tốn thêm thời gian kiểm tra |
| ADR-10 | Double DQN dùng TensorFlow.js | Huấn luyện và suy luận dùng chung mạng TypeScript | Đối chiếu Q, hành động và mặt nạ trên dữ liệu chuẩn |
| ADR-11 | Lưu đầu vào theo đợt | Có thể giải thích lịch cũ dù đã sửa bảng | Cần quản lý dung lượng và quyền đọc |
| ADR-12 | Tách mỗi lượt thành tài liệu riêng | Giảm kích thước tài liệu tổng | Thao tác ghi và xóa cần giao dịch |
| ADR-13 | Gói chờ lưu nằm trong cửa sổ | Vẫn có kết quả khi MongoDB lỗi | Phải thử lưu trước khi đóng |
| ADR-14 | Lưu theo mã đợt | Mở lại đúng dữ liệu của từng đợt | Kiểm tra mã, số lượt và thứ tự khi đọc hoặc xóa |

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

Hàm [CatalogService.sample()](../src/backend/src/modules/catalog/catalog.service.ts) lấy ngày hiện tại cộng 7 và 8 ngày. Báo cáo gọi hai ngày này là D1 và D2. Các mã sinh viên được sinh liên tiếp theo khoảng bao gồm cả hai đầu.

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

Trong [conflicts.ts](../src/engine/src/scheduling/graph/conflicts.ts), `conflicts` gom các sinh viên có cùng danh sách môn. Hàm `link` cộng số người của mỗi nhóm vào trọng số cạnh theo cả hai chiều. Khi hai môn cùng giảng viên hoặc được khai báo xung đột thủ công, `link` cộng 0. Nhờ vậy hai môn vẫn phải khác ca và số sinh viên chung đã đếm được giữ nguyên. Hàm `lecturerKey` chuẩn hóa Unicode NFC, khoảng trắng và chữ hoa, chữ thường.

## 03.3. Ràng buộc cứng

| Mã | Quy tắc | Nơi kiểm tra | Trường hợp từ chối |
|---|---|---|---|
| H01 | Mã môn, ca và phòng không trùng | `index` trong `problem.ts` | Hai phòng cùng mã |
| H02 | Đăng ký trỏ đến môn có thật và mỗi cặp chỉ xuất hiện một lần | `prepare` | SV028 đăng ký WEB201 hai lần |
| H03 | Nếu có cả sĩ số và danh sách thì phải khớp | `prepare` | Khai 46 người nhưng chỉ có 45 mã |
| H04 | Mỗi môn xuất hiện đúng một lần | `verify` | Thiếu một môn hoặc lặp môn |
| H05 | Môn xung đột không chung ca | `conflicts`, `verify` | Toán và Web cùng C1 |
| H06 | Ca nằm trong miền cho phép, đủ thời lượng | `prepare` tạo `domains` | Môn 90 phút chỉ có 60 phút |
| H07 | Phòng mở đúng ca và đúng loại | `capacity`, `verify` | Môn máy dùng phòng lý thuyết |
| H08 | Không tái sử dụng phòng trong cùng ca | `pack, verify` | Hai môn cùng A101 ở C2 |
| H09 | Tổng phân bổ bằng sĩ số, từng phòng không vượt sức chứa | `materialize, verify` | 41 người vào phòng 40 chỗ |
| H10 | Tổng số phòng trong ca không vượt nguồn lực | `capacity`, `verify` | 5 giám thị mở 3 phòng với định mức 2 |
| H11 | Không trùng giờ mở ca trong cùng ngày | `calendar` và bảng ca | Hai ca cùng bắt đầu lúc 07 giờ 30 |

Giao diện yêu cầu 2–6 ca mỗi ngày. Lõi tính khoảng sử dụng của ca từ giờ bắt đầu tới ca kế tiếp trong ngày. Ca cuối có giới hạn tới nửa đêm. Nếu còn thiếu thời lượng môn, hệ thống không thể loại ca dựa trên số phút cần thiết. Quy tắc này cần đối chiếu với giờ đóng cửa thực tế.

## 03.4. Tài nguyên và tiền kiểm

`Giới hạn phòng = min(số phòng mở, maxRooms, floor(số giám thị / định mức mỗi phòng))`

Bộ mẫu có 3 phòng mở, tối đa 3 phòng, 6 giám thị và định mức 2. Hệ thống được dùng tối đa 3 phòng. Tổng sức chứa lý thuyết là `40 + 35 + 32 = 107`. Riêng môn máy chỉ có LAB01 với 32 chỗ. Khi giảm xuống 5 giám thị, giới hạn còn 2 phòng, sức chứa lớn nhất còn 75 chỗ cho môn thường.

Các kiểm tra trong `prepare` và `precheck` diễn ra trước khi thử nhiều thuật toán.

1. Tìm sinh viên phải dự nhiều môn hơn số ca.
2. Xét các môn chỉ còn một ca. Hai môn kề nhau cùng bị ép vào ca đó làm đợt dừng sớm.
3. Kiểm tra tổng ghế và lượt mở phòng của kỳ thi rồi kiểm tra riêng từng ca bị ép.
4. Tìm các nhóm môn đôi một xung đột. Nếu hợp các ca cho phép nhỏ hơn số môn trong nhóm thì không thể xếp.

Ví dụ ba môn A, B, C đều xung đột với nhau và chỉ được dùng C1, C2. Ba môn cần ba ca khác nhau nhưng hợp miền chỉ có hai phần tử. Hệ thống có thể trả `CLIQUE_CONFLICT`. Qua bước này vẫn phải thử ghép phòng thực tế.

## 03.5. Điểm phạt và cách đọc kết quả

**Quy ước của bản đang chạy.** [DEFAULT_CONFIG](../src/shared/contracts/index.ts) đặt bốn trọng số là `[3, 1, 5, 2]`. Ở đây một cặp liền ca được tính vào cả A và D. Khi đối chiếu các phương án, cần giữ cùng trọng số và cùng cách đếm.

Trong [penalty.ts](../src/engine/src/scheduling/scoring/penalty.ts), `breakdown` trả bốn số đếm. `weighted` nhân lần lượt với trọng số. Cấu hình dưới đây là mặc định của ứng dụng CMD.

| Ký hiệu | Trường | Đơn vị đếm | Trọng số |
|---|---|---|---:|
| A | `adjacent` | Sinh viên chung trên từng cặp môn thi hai ca liền nhau cùng ngày | 3 |
| D | `sameDay` | Sinh viên chung trên từng cặp môn thi cùng ngày, gồm cả ca liền nhau | 1 |
| R | `extraRooms` | Tổng số phòng vượt quá phòng đầu của mỗi môn | 5 |
| B | `extraBuildings` | Tổng số tòa vượt quá tòa đầu của mỗi môn | 2 |

**P = 3A + D + 5R + 2B.** Một sinh viên thi hai ca liền nhau cùng ngày đóng góp 4 điểm. Nếu hai ca cùng ngày cách nhau ít nhất một ca, người đó đóng góp 1 điểm. Một sinh viên thi ba môn có thể đóng góp trên ba cặp môn. Mỗi cạnh trong đồ thị được xét một lần.

**Ví dụ tính tay.** Lịch gốc DSATUR có ba cặp môn chung sinh viên thi trong D1. ENG105 và AI301 có 5 người, AI301 và NET204 có 6 người, WEB201 và DB202 có 8 người. Tổng là 19. Cả ba cặp đều liền ca. MATH101 dùng thêm một phòng cùng tòa.

`P gốc = 3 × 19 + 1 × 19 + 5 × 1 + 2 × 0 = 81`

Sau tinh chỉnh, AI301 và DB202 chuyển sang D2. Không còn cặp môn chung sinh viên thi cùng ngày. Toán vẫn dùng hai phòng.

`P sau = 3 × 0 + 1 × 0 + 5 × 1 + 2 × 0 = 5`

Điểm giảm 76, khoảng 93,8% trong ví dụ này. Số ca sử dụng vẫn là 3. Chỉ so sánh trực tiếp điểm phạt khi dùng cùng dữ liệu và cùng trọng số.

Các lịch mới lưu bốn số đếm trong Run.penaltyBreakdown. Giao diện dùng cùng hàm penaltyScores với bộ giải. Khi mở lịch cũ thiếu các số đếm, giao diện chỉ trình bày tổng điểm đã lưu. Khi xuất tệp hoặc thử lưu lại, Engine kiểm tra lịch và đối chiếu các số đếm nếu có.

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

[Cây tệp tương tác](architecture/luong-xep-lich-thi.html#thu-muc) cho phép tìm tên file và quay lại đúng bước sử dụng nó. Phụ lục cuối báo cáo giải thích từng tệp. Thư mục dữ liệu chạy được tách khỏi danh mục mã nguồn.

```text
ExamDesk/
├── Khoi-dong.cmd → app.mts          Khởi động trên Windows
├── src/
│   ├── frontend/                    React, TypeScript, Vite
│   │   ├── index.html, assets/, tests/
│   │   └── src/
│   │       ├── main.tsx, app/       Khung và điều hướng
│   │       ├── features/            Bảy nhóm nghiệp vụ
│   │       ├── components/, styles/ Giao diện chung
│   │       └── services/, store/, utils/
│   ├── backend/                     API NestJS và kiểm thử
│   │   ├── tests/                   Unit, tích hợp, E2E
│   │   └── src/
│   │       ├── main.ts, app.module.ts
│   │       ├── desktop/, config/, common/
│   │       ├── modules/             Năm nhóm API
│   │       └── infrastructure/      MongoDB và EngineClient
│   ├── engine/                      Node.js và TensorFlow.js
│   │   ├── tests/                   Nhập liệu, xếp lịch, RL
│   │   └── src/
│   │       ├── runtime/             Tiến trình và worker
│   │       ├── intake/              Tệp và bảng nhập
│   │       ├── scheduling/          Xếp ca, phòng, kiểm định
│   │       └── rl/                  Mô hình, môi trường, huấn luyện
│   └── shared/                      Kiểu dữ liệu và quy tắc chung
│       ├── contracts/, constants/, validation/
│       └── penalty.ts               Bốn thành phần điểm phạt
├── config/                          Mô hình, dữ liệu huấn luyện
├── scripts/                         Dừng phiên, chuyển và so CSV
├── docs/                            Báo cáo và lưu đồ 48 bước
└── .github/workflows/               Kiểm tra trên Windows
```

### Cách lần theo nút xếp lịch

1. [Header.tsx](../src/frontend/src/app/Header.tsx) nhận click trong khi [SchedulingPage.tsx](../src/frontend/src/features/scheduling/SchedulingPage.tsx) hiển thị cấu hình. [useScheduling.ts](../src/frontend/src/features/scheduling/useScheduling.ts) đọc [Zustand](../src/frontend/src/store/exam.store.ts) rồi gọi [api.solve](../src/frontend/src/features/scheduling/scheduling.api.ts).
2. [main.ts](../src/backend/src/main.ts) nhận `POST /api/solve/stream`. [LocalMiddleware](../src/backend/src/common/local.middleware.ts) kiểm tra nguồn. [ResponsePolicy](../src/backend/src/common/response.interceptor.ts) gắn mã yêu cầu. `ValidationPipe` đối chiếu JSON với [SolveDto](../src/backend/src/common/request.dto.ts).
3. [SchedulingController](../src/backend/src/modules/scheduling/scheduling.controller.ts) mở NDJSON và duyệt bộ sinh bất đồng bộ của [SchedulingService](../src/backend/src/modules/scheduling/scheduling.service.ts). [infrastructure/engine/engine-client.service.ts](../src/backend/src/infrastructure/engine/engine-client.service.ts) dùng `spawn` để mở [solve-batch.ts](../src/engine/src/runtime/solve-batch.ts), ghi đầu vào qua stdin và đọc từng dòng stdout.
4. [HistoryService](../src/backend/src/modules/history/history.service.ts) kiểm tra kết quả. [HistoryRepository](../src/backend/src/modules/history/history.repository.ts) dùng [mô hình Mongoose](../src/backend/src/modules/history/history.schema.ts) để lưu cả đợt và các lượt trên [MongoDB](../src/backend/src/infrastructure/database/mongo.service.ts).
5. NestJS trả `result` có trạng thái lưu. [readEvents](../src/frontend/src/services/stream.ts) tách dòng. Zustand cập nhật kết quả, [ResultsPage.tsx](../src/frontend/src/features/results/ResultsPage.tsx) hiện lịch và TanStack Query làm mới [lịch sử](../src/frontend/src/features/history/HistoryPage.tsx). Nếu kho lỗi, giữ `pendingSave` để thử lại mà không chạy lại thuật toán.

[AppModule](../src/backend/src/app.module.ts) ghép năm mô-đun và đăng ký các quy tắc chung của HTTP. [SchedulingModule](../src/backend/src/modules/scheduling/scheduling.module.ts) điều phối việc giải và hủy đợt. CatalogModule phụ trách nhập liệu, ExportModule tạo CSV và SessionModule quản lý phiên. [HistoryModule](../src/backend/src/modules/history/history.module.ts) quản lý lịch sử và cấp HistoryService cho bộ giải. Controller chuyển yêu cầu xuống dịch vụ. Chỉ repository đọc và ghi bản ghi lịch sử.

NestJS nhận yêu cầu HTTP ở controllers và kiểm tra dữ liệu bằng DTO. SchedulingService gọi infrastructure/engine/engine-client.service.ts để chạy node dist/src/engine/src/runtime/solve-batch.js. Bộ giải nhận một gói JSON qua stdin và ghi từng sự kiện lên stdout. NestJS chuyển tiếp tiến độ cho React, sau đó thử lưu kết quả vào MongoDB trước khi trả lịch.

Đi theo một lần bấm Xếp lịch từ Header đến useScheduling. React gửi JSON cho NestJS. SchedulingService chuyển bản chụp qua EngineClient. Engine trả tiến độ theo từng dòng và gửi lịch đã kiểm định. NestJS thử lưu vào MongoDB trước khi trả kết quả cuối. Shared cung cấp kiểu dữ liệu và quy tắc chung cho cả ba phần.

## 04.1. Tìm đúng nơi khi cần sửa

| Muốn thay đổi | Mở tệp đầu tiên | Sau đó đối chiếu |
|---|---|---|
| Cách mở cửa sổ | `window.ts` | `Khoi-dong.cmd`, `scripts/Dung.cmd` |
| Thêm cột dữ liệu môn | `src/engine/src/intake/intake.ts` | `features/catalog/Editor.tsx`, `validation/solver-schema.ts`, `problem.ts`, CSV |
| Điều kiện tách ca | `graph/conflicts.ts` | `graph/bounds.ts`, `validation/verify.ts` |
| Chia phòng | `rooms/allocate.ts` | `rooms/capacity.ts` và kiểm định |
| Thay trọng số | `scoring/penalty.ts` | Mặc định UI, schema, máy chủ, Problem và dữ liệu ML |
| Cách xếp hạng | `src/engine/src/runtime/solve-batch.ts` | `history.repository.ts → ordered` cho bản ghi cũ và màn hình so sánh |
| Hợp đồng trả về | `modules/scheduling/scheduling.service.ts` | `features/scheduling/useScheduling.ts`, `modules/history/history.schema.ts` và kiểm thử HTTP |
| Mô hình | `config/registry/model-manifest.json` | `registry.ts`, `training-environment.ts` và kết quả VAL |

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
3. **Snapshot** là dữ liệu dùng cho bộ giải. Máy chủ bổ sung mã kỹ thuật, phiên bản và trọng số. Hàm `prepare` trong `problem.ts` chuyển bản chụp này thành `Problem` với các bảng tra cứu trong bộ nhớ.

### Cách tự kiểm tra dữ liệu khi học mã

Đặt điểm dừng trong tệp TypeScript tương ứng. Dùng cùng một môn trong suốt quá trình để dễ đối chiếu. Với môn Toán, bạn sẽ thấy các thay đổi sau.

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

**Client là trình duyệt.** React là phần giao diện chạy bên trong trình duyệt. Một Screen cũng là một React Component. Trong mã nguồn, `features` chứa màn hình nghiệp vụ, còn `components` chứa phần giao diện dùng chung. Tên thư mục giúp tìm mã, còn thứ tự gọi thực tế phụ thuộc vào sự kiện người dùng.

## 06.1. Tổ chức giao diện

[index.html](../src/frontend/index.html) cung cấp phần tử root. [main.tsx](../src/frontend/src/main.tsx) gắn React trong StrictMode. App và Providers tạo ngữ cảnh TanStack Query. [Layout.tsx](../src/frontend/src/app/Layout.tsx) chọn màn hình. [style.css](../src/frontend/src/styles/style.css) định dạng cửa sổ.

[exam.store.ts](../src/frontend/src/store/exam.store.ts) giữ bản nháp, phương án và tiến độ trong Zustand. TanStack Query quản lý vòng đời truy vấn khởi tạo và lịch sử. [index.ts](../src/shared/contracts/index.ts) chia sẻ kiểu dữ liệu giữa React và NestJS. DTO tại máy chủ kiểm tra dữ liệu thực nhận.

Mỗi nhóm tính năng giữ hook gần màn hình sử dụng nó. [useImport](../src/frontend/src/features/import/useImport.ts) nhận CSV hoặc DIMACS và ngăn hai tệp cùng loại ghi đè nhau. [useScheduling](../src/frontend/src/features/scheduling/useScheduling.ts) gửi lệnh chạy, hủy và đọc tiến độ. useSession giữ trạng thái phiên, exportCsv tải tệp và useRetrySave gửi lại đợt chưa lưu. [useHistory](../src/frontend/src/features/history/useHistory.ts) quản lý danh sách, mở và xóa lịch. Màn hình chỉ gọi hook. Phím tắt và nút bấm dùng chung hàm xử lý.

Mỗi phần giao diện đăng ký những trường cần hiển thị trong Zustand. Khi số lượt hoàn tất thay đổi, màn hình xếp lịch nhận tiến độ mới. Thanh điều hướng chỉ theo dõi đợt có đang chạy hay không. Khi tạo kỳ mới, ứng dụng yêu cầu xác nhận nếu đã sửa dữ liệu hoặc còn tệp chờ nhập.

```text
Thao tác người dùng
  → nút hoặc ô nhập trong màn hình
  → hàm điều phối trong features/
  → kiểm tra cục bộ và cập nhật state
  → services/http-client.ts gửi yêu cầu tới NestJS
  → dữ liệu trả về hoặc thông báo lỗi
  → cập nhật state và hiển thị
```

### Hai nút dễ nhầm trên giao diện

| Nút | Nơi nhận nhấp chuột | Dữ liệu đi ra | Khi nào đổi màn hình? |
|---|---|---|---|
| [Tiếp tục xếp lịch](architecture/luong-xep-lich-thi.html#buoc-06) | `Header.tsx → review()` | `prepare(draft)` kiểm tra ca và phòng, gửi bảng môn qua `POST /api/intake/validate` | Dữ liệu đạt yêu cầu thì có `prepared` và chuyển đến `review` |
| [Bắt đầu xếp lịch tự động](architecture/luong-xep-lich-thi.html#buoc-12) | `Header.tsx → run()` | `api.solve(prepared, options)` gửi `POST /api/solve/stream` | Trong khi giải, vẫn ở `review` để theo dõi tiến độ. Có lịch hợp lệ mới sang `results` |

**Vì sao bấm nút ở màn hình Review mà phải mở Header.tsx?** React ghép giao diện từ nhiều thành phần. `Header` vẽ thanh công cụ chung, trong đó có nút chạy. `Review` vẽ phần cấu hình và tiến độ phía dưới. Cả hai cùng đọc Zustand. Khi Hook thay đổi `progress`, một bên đổi nút thành “Dừng xếp lịch”, bên kia vẽ lại thanh tiến độ.

**Khi nào có gọi máy chủ?** Sửa một ô, đổi phương án đã tải hoặc lọc theo phòng là thao tác tại cửa sổ. Đọc tệp, xác thực bảng môn, giải, lưu lại, mở lịch sử hoặc xuất CSV cần API. TanStack Query quản lý việc tải trạng thái khởi tạo và lịch sử. Zustand giữ bản nháp, các tùy chọn và phương án đang xem.

## 06.2. Đặc tả 11 màn hình

| Màn hình và khóa | Hàm dựng chính | Người dùng làm gì | Dữ liệu chuyển tiếp |
|---|---|---|---|
| Tổng quan · `home` | `Home` | Xem số môn, ca, phòng và lượt dự thi. Nhập dữ liệu, tạo ca, tải mẫu CSV hoặc mở lịch gần đây. | Bảng nhập, bộ tạo ca hoặc kết quả đã lưu |
| Nhập từ tệp · `sources` | `Sources` | Chọn tệp, tải mẫu biểu, sửa phần nhập lỗi | Các dòng đã đọc hoặc vị trí lỗi |
| Môn thi · `courses` | `Editor · courses` | Nhập sĩ số, danh sách, giảng viên, hạn chế ca | `draft.courses` |
| Ca thi · `slots` | `Editor · slots` | Chọn ngày giờ, giám thị, giới hạn phòng | `draft.slots` |
| Phòng thi · `rooms` | `Editor · rooms` | Điền sức chứa, tòa, phòng máy, thời gian mở | `draft.rooms` |
| Kiểm tra dữ liệu · `audit` | `Audit` | Rà lỗi trong bảng hoặc tệp và chuyển tới dòng cần sửa | Danh sách lỗi, bản nháp đã sửa hoặc báo cáo CSV |
| Xếp lịch thi · `review` | `Review` | Xem thống kê, chọn thuật toán, seed, trọng số và RL | `prepared` và `config` |
| Kết quả lịch thi · `results` | `Results` | Chọn phương án, lọc lịch, tải CSV | `batch.catalog`, `selected` và bộ lọc |
| So sánh phương án · `compare` | `Compare` | Đối chiếu số ca, điểm, thời gian và trạng thái | Phương án người dùng muốn xem |
| Lịch sử đã lưu · `history` | `History` | Xem dữ liệu, mở lịch hợp lệ hoặc xác nhận xóa một đợt | Bản chụp và các lượt đã lưu |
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

Lệnh `npm run convert -- --help` mô tả cách chuẩn bị dữ liệu thử từ thư mục gốc. Với cặp STU và CRS, công cụ xuất CSV đăng ký. Với tệp COL, công cụ tạo JSON để kiểm tra đồ thị.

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

Mỗi sự kiện progress cập nhật Zustand. React hiển thị thông điệp và số lượt đã xong. Esc hoặc nút Dừng gửi một yêu cầu hủy riêng. Nếu luồng mất kết nối trước khi có kết quả, kiểm tra Lịch sử đã lưu trước khi chạy lại.

<a id="muc-07"></a>

# 07. Máy chủ NestJS và hợp đồng API

**Cách đọc mã định tuyến.** Trong [SchedulingController](../src/backend/src/modules/scheduling/scheduling.controller.ts), ghép `@Controller("api")` với `@Post("solve/stream")` để có `POST /api/solve/stream`. `@Body()` lấy nội dung yêu cầu. `@Res()` cho phép hàm `stream` ghi từng sự kiện vào phản hồi Express.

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

Với `GET /api/history/{id}`, phần `{id}` là chỗ thay bằng mã thật của đợt. Với `DELETE` trên cùng đường dẫn, hành động là xóa đợt cùng các lượt của đợt đó. Phương thức và đường dẫn cùng quyết định chức năng.

Mở `/docs` để xem Swagger UI hoặc `/openapi.json` trên cùng địa chỉ của ứng dụng để xem các tuyến đã đăng ký và cấu trúc yêu cầu. NestJS dùng DTO để kiểm tra JSON trước khi chạy dịch vụ. Ví dụ, hai seed trùng nhau, ba trọng số thay vì bốn hoặc hơn 240 lượt sẽ bị từ chối trước khi mở luồng phản hồi. Xung đột hai môn bị ép vào cùng ca được bộ giải phát hiện sau khi mở luồng và trả thành sự kiện `error`. Nếu thân yêu cầu sai cấu trúc, ứng dụng trả HTTP 400 kèm `type` và `message`.

## 07.2. Từng lớp khi bấm xếp lịch

| Thứ tự | Điểm đi qua | Công việc chính | Dữ liệu đưa tiếp |
|---:|---|---|---|
| 1 | `#cta-solve` | Nhận click | Trạng thái hiện tại |
| 2 | `useScheduling → run` | Kiểm tra seed, số lượt và khóa gửi | `catalog, config` |
| 3 | `services/http-client.ts → fetch` | Mã hóa JSON, gửi POST | Byte UTF-8 |
| 4 | `NestJS và Express` | Nhận kết nối chỉ trên 127.0.0.1 | Phương thức, đường dẫn và tiêu đề |
| 5 | `LocalMiddleware → ResponsePolicy` | Kiểm tra nguồn, gắn mã yêu cầu | Dữ liệu JSON cho bước kiểm tra DTO |
| 6 | `ValidationPipe → SchedulingController.stream` | Kiểm tra SolveDto, giới hạn lượt và mở luồng NDJSON | catalog và config đã qua kiểm tra cấu trúc |
| 7 | `SchedulingService.solve` | Kiểm tra tiến trình, tạo mã và dựng snapshot | JSON đầu vào bộ giải |
| 8 | `child_process.spawn` | Mở `dist/src/engine/src/runtime/solve-batch.js` bằng Node.js | stdin và stdout |
| 9 | `main → runBatch → parseBatch → prepare → precheck` | Xác thực cấu hình và dựng đồ thị | Problem đã kiểm tra |
| 10 | `runBatch → Worker → solve` | Phân công cặp thuật toán và seed | Trạng thái từng lượt |
| 11 | `solve → verify → weighted` | Tạo lịch và kiểm định | Lịch gốc, điểm, số ca |
| 12 | `optimize → verify → weighted` | Tùy chọn cải thiện, kiểm định lại | Lịch được giữ lại |
| 13 | `emit → stdout` | Phát tiến độ, xếp hạng và trả lượt | JSON từng dòng |
| 14 | `HistoryService.save → HistoryRepository.save` | Ghi giao dịch khi có kết quả | Trạng thái đã lưu hoặc chờ lưu |
| 15 | `SchedulingController → Express` | Gửi dòng cuối của phản hồi NDJSON | Sự kiện `result` |
| 16 | `readEvents → useScheduling → Zustand → Results` | Ghép dòng, lọc kết quả, hiện lịch | Bảng, so sánh, CSV |

Các bước 9–13 diễn ra khi máy chủ vẫn đọc stdout. Tiến độ có thể quay lại cửa sổ trước lúc có dữ liệu lịch sử được ghi.

### Vì sao mỗi tầng phải kiểm tra lại?

| Trường hợp thử | Tầng phát hiện | Cách người dùng nhận ra |
|---|---|---|
| Nhập hai ca cùng ngày, cùng giờ | `prepare` ở React | Chuyển về bảng ca để sửa trước khi gửi yêu cầu giải |
| Gửi seed trùng qua một HTTP client | `ValidationPipe` áp dụng `ConfigDto` | HTTP 400 trước khi mở luồng |
| Mở cửa sổ thứ hai và gửi khi bộ giải đang bận | `SchedulingService.solve` ở NestJS | Đã mở luồng HTTP nhưng nhận sự kiện `error` |
| Ép MATH101 và WEB201 cùng vào C1 | `precheck` trong bộ giải | Lỗi `SHARED_FIXED_SLOT`. Cho phép ít nhất một môn đổi ca |
| Đề xuất RL trùng phòng hoặc có điểm bằng lịch gốc | `assess` và `optimize` | Giữ lịch gốc nếu không có cải thiện hợp lệ |

**Hai cầu nối.** Giữa trình duyệt và NestJS, HTTP mang một yêu cầu JSON và một phản hồi gồm nhiều dòng JSON. Giữa NestJS và bộ giải, Node.js gọi `spawn`, ghi vào `stdin` và đọc `stdout`. `stderr` dùng cho chẩn đoán. Có thể mở [tệp kết nối tiến trình](../src/backend/src/infrastructure/engine/engine-client.service.ts) để thấy cách tách ba luồng này.

**Mã yêu cầu và mã đợt.** `X-Request-Id` gắn với một lần trao đổi HTTP. `id` trong sự kiện kết quả nhận diện đợt xếp lịch. Khi thử lưu lại, một yêu cầu HTTP mới vẫn dùng mã đợt cũ để tránh ghi hai lần.

## 07.3. Danh mục API nghiệp vụ

| Phương thức | Đường dẫn | Đầu vào | Đầu ra | Lỗi hoặc lưu ý |
|---|---|---|---|---|
| POST | `/api/init` | Không cần thân | `dbReady, dbName, dbError, rlReady, rlVersion` | HTTP 200 vẫn có thể chứa cờ chưa sẵn sàng. Trường phiên bản và lỗi chỉ xuất hiện khi có giá trị. |
| GET | `/api/sample` | Không | Bộ mẫu dạng bảng | Ngày tương đối theo máy |
| POST | `/api/intake/parse` | `csv, dimacs, slotCsv, roomCsv, slots` tùy nguồn | `rows` và tài nguyên có trong tệp | 400 nếu lỗi cột, mã hoặc tham chiếu |
| POST | `/api/intake/validate` | `slots, rows` | Các dòng chuẩn hóa | 400 nếu bảng sai |
| POST | `/api/solve/stream` | `catalog, config` | `progress` rồi `result` hoặc `error` | 400 nếu sai cấu trúc cơ bản, lỗi nghiệp vụ nằm trong luồng |
| POST | `/api/solve/cancel` | Không | `ok` | Xác nhận đã nhận lệnh. Đọc sự kiện cuối để biết đợt có dừng hay không. |
| GET | `/api/history` | Không | `items` đã sắp mới trước | 503 khi không đọc được kho lưu |
| GET | `/api/history/{id}` | Mã đợt | `catalog, config, runs, status` | 400 nếu mã sai, 404 nếu thiếu đợt, 409 nếu dữ liệu lượt không khớp |
| DELETE | `/api/history/{id}` | Mã đã xác nhận | `ok` | 400 nếu mã sai, 404 nếu thiếu đợt, 409 nếu dữ liệu lượt không khớp |
| POST | `/api/storage/retry-save` | Gói chờ với `action = save` | `saved` | 400 nếu sai dạng, 409 nếu mã trùng khác dữ liệu, 503 nếu kho lỗi |
| POST | `/api/export/csv` | `catalog, run, byRoom, config?` | CSV tải xuống | 400 nếu sai lịch, số ca hoặc điểm theo trọng số đã gửi |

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

[mongo.service.ts](../src/backend/src/infrastructure/database/mongo.service.ts) ưu tiên `MONGODB_URI` nếu đã đặt. Nếu dùng MongoDB cục bộ, chương trình lấy thư mục từ `EXAM_DATA` hoặc `.runtime`. Cổng đến từ `MONGO_PORT`, tiếp theo là tệp `native-mongo.port`, cuối cùng mới tới mặc định 27183.

Nếu tệp ghim cổng trỏ tới thư mục thiếu dữ liệu, ứng dụng báo MongoDB chưa sẵn sàng. Bạn vẫn có thể xếp lịch và xuất CSV. Ví dụ, khi `native-mongo.port` ghi 27184 và không có biến ghi đè, hãy kết nối Compass tới `mongodb://127.0.0.1:27184/?directConnection=true` rồi mở `exam_timetabling`. Máy khác có thể dùng cổng khác.

## 08.2. Các bộ sưu tập

| Tên | Khóa hoặc trường liên kết | Nội dung và cách dùng |
|---|---|---|
| `native_history` | `_id = mã đợt` | Thời điểm UTC, trạng thái, catalog, config, tổng lượt, số lượt đạt và digest |
| `native_runs` | `batchId = native_history._id` | Thuật toán, seed, lịch, điểm, trạng thái, thời gian, lý do và thông tin RL |

Khi kết nối, NestJS tạo hai bộ sưu tập nếu thiếu trong kho đã chọn. Kho cục bộ tên là exam_timetabling. MongoDB sắp danh sách theo thời gian mới nhất trước. Chỉ mục batch_run_order ngăn hai lượt mới cùng batchId có chung ordinal. Bản nháp đang nhập nằm trong bộ nhớ React.

Để đối chiếu trong Compass, mở Lịch sử đã lưu → Dữ liệu và chép mã đợt. Ví dụ với mã abc, lọc native_history theo _id bằng abc để xem catalog và config. Lọc native_runs theo batchId bằng abc và sắp ordinal tăng dần để xem kết quả từ lượt 0. Đợt hủy kịp chỉ có bản ghi đợt, không giữ lượt dở dang.

## 08.3. Ghi, thử lại và chống ghi trùng

1. Máy chủ tạo gói có `action, id, catalog, config, runs, status`.
2. `save` tạo chuỗi JSON ổn định theo thứ tự khóa từ dữ liệu, cấu hình, danh sách lượt và trạng thái. SHA-256 của chuỗi này là `digest`.
3. Nếu mã đã có và digest trùng, máy chủ kiểm tra số lượt, mã đợt và thứ tự rồi xác nhận mà không ghi trùng. Nếu digest khác, yêu cầu bị từ chối.
4. Trong cùng giao dịch, lưu đợt và từng lượt. Đọc theo snapshot và xác nhận ghi theo majority.
5. Thành công trả `saved = true`. Thất bại trả `saved = false` kèm `saveError` và `pendingSave`.

Ví dụ đợt `abc` có 4 lượt sẽ có 1 bản ghi `native_history` và 4 tài liệu `abc:0` đến `abc:3`. `ordinal` lưu thứ tự sau khi xếp hạng để lần xem lại không phụ thuộc vào thứ tự các luồng hoàn tất.

## 08.4. Đọc, xóa và phục hồi

- **Xem danh sách** chỉ cần thông tin tóm tắt. Mã lấy số môn và số ca từ mảng trong bản chụp để tránh chuyển danh sách sinh viên lên màn hình lịch sử.
- **Mở chi tiết** tìm các lượt theo batchId và khóa ghép, sắp theo ordinal rồi kiểm tra mã và số lượt. Nếu dữ liệu không khớp, máy chủ báo lỗi 409.
- **Xóa đợt** kiểm tra mã đợt, số lượt và thứ tự, sau đó xóa các lượt cùng bản ghi đợt trong một giao dịch. Nếu số lượt xóa không khớp, giao dịch bị hủy.
- **Thử lưu lại** dùng gói trong bộ nhớ theo thứ tự chờ. Máy chủ đối chiếu lại lịch và điểm với cấu hình rồi mới ghi. React chỉ bỏ gói khỏi hàng chờ khi máy chủ xác nhận lưu.
- **Khôi phục kho** theo [hướng dẫn vận hành](operations/recovery.md). CSV dùng để bàn giao lịch, thiếu cấu hình và các lượt cần cho việc phục hồi đầy đủ.

### Đọc chiều ngược từ MongoDB lên màn hình

Khi vừa giải xong, NestJS giữ kết quả trong bộ nhớ và chờ MongoDB xác nhận giao dịch. NestJS bổ sung `saved` vào sự kiện cuối và truyền lịch về React. Máy chủ không cần truy vấn lại lịch vừa ghi để hiển thị lần đầu.

Trong Lịch sử đã lưu, chọn Dữ liệu để xem mã đợt, môn, ca, phòng, cấu hình và kết quả từng lượt. Đợt đã dừng vẫn có thể xem dữ liệu. Chọn Xem lịch khi có ít nhất một lượt hợp lệ. Cả hai thao tác dùng cùng API chi tiết.

| Thứ tự | Nơi xử lý | Dữ liệu chuyển tiếp |
|---|---|---|
| 1 | `Home` hoặc `History` gọi `useHistory` | `GET /api/history` lấy các dòng tóm tắt |
| 2 | Người dùng chọn một đợt | `inspect(id) hoặc open(id) → api.load(id)` gửi `GET /api/history/{id}` |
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

**Khi bấm xếp lịch**, bộ giải nạp một mô hình TensorFlow.js dùng chung cho cả đợt nếu bật RL. Mỗi worker tạo lịch gốc. Khi nhận lịch hợp lệ, `solve-batch.ts` mới gọi `optimize` để thử các thay đổi. Mặt nạ loại thao tác sai trước khi mạng chọn hành động. Kết quả được kiểm định bằng các quy tắc của bài toán. Trọng số mạng giữ nguyên suốt đợt.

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

`rlReady` trong `/api/init` cho biết `loadRegistry` đã kiểm tra được tệp mô hình. Khi đợt bật RL bắt đầu, `loadPolicy` mới nạp TensorFlow.js và tạo mạng. Lỗi khi nạp hoặc suy luận có thể trả `RL_INFERENCE_FAILED`. Các lượt dùng cùng trọng số đã xác minh. Khi nhánh này gặp lỗi, `optimize.ts` giữ lịch gốc đã kiểm định. Chạy `npm run rl:train` để huấn luyện ngoại tuyến trong `src/engine/src/rl/training`. Mặc định phiên bản thử nằm ở `scripts/ml/artifacts/registry`.

## 09.3. Trạng thái, hành động và mặt nạ

[environment.ts](../src/engine/src/rl/environment/environment.ts) biểu diễn mỗi bước bằng ma trận `25 × 9`. Hàng 0 là dừng. Có tối đa 24 đề xuất ở các hàng còn lại. Mặt nạ gồm 25 giá trị đúng hoặc sai. Các vị trí không có đề xuất hoặc đề xuất làm sai lịch đều bị che trước khi chọn hành động.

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

Mỗi lượt bắt đầu bằng `new ScheduleEnv(...)` với lịch gốc, điểm gốc, giới hạn bước và seed. `step(action)` trả về `state`, `reward`, `done` và `penalty`. Cờ `done` bật khi chọn dừng, điểm về 0 hoặc đã dùng hết số bước. Nếu quá thời hạn, `optimize` giữ lịch gốc và ghi `RL_TIMEOUT`.

## 09.5. Mạng AttentionDqn và mặt nạ hành động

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

Trong tiến trình giải, `optimize` gọi `AttentionDqn.action` trên CPU bằng TensorFlow.js khi còn lựa chọn ngoài dừng. `ScheduleEnv.step` có thể đi qua một lịch có điểm cao hơn. `optimize` theo dõi lịch tốt nhất đã gặp và chỉ thay lịch gốc nếu `assess` xác nhận điểm giảm thật. Bộ kiểm thử [dqn.spec.ts](../src/engine/tests/rl/dqn.spec.ts) dùng trọng số tham chiếu `dqn-3c820cb57d49` để kiểm tra giá trị Q, mặt nạ và hành động. Phiên bản chạy trong ứng dụng được xác định riêng tại mục 09.6.

## 09.6. Huấn luyện ngoại tuyến và chống rò rỉ

| Tập | Mã nguồn dữ liệu tổng hợp | Mục đích |
|---|---|---|
| TRAIN | 11, 13, 17, 19, 23, 29, 31, 37 | Thu thập chuyển trạng thái và cập nhật trọng số |
| VAL | 41, 43, 47 | Quyết định giữ phiên bản nào |
| TEST | 53, 59, 61 | Đo sau khi đã chốt phiên bản |

Hàm `splits` trong [dataset.ts](../src/engine/src/rl/training/dataset.ts) từ chối mã nguồn hoặc dữ liệu sinh ra bị trùng. Khi học, `withEnvironment` chọn ngẫu nhiên một nguồn TRAIN và một biến thể từ 0 đến 9.999. Khi đánh giá VAL và TEST, mỗi nguồn dùng ba biến thể cố định 17, 31 và 43. Mỗi tập đánh giá có 3 × 3 = 9 trường hợp.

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

Mạng trực tuyến chọn hành động tiếp theo. Mạng đích ước lượng giá trị cho hành động đã chọn. Nếu trạng thái đã kết thúc, mục tiêu chỉ còn phần thưởng nhận được. Mã dùng hàm mất mát Huber và giới hạn chuẩn gradient ở 2. Cứ 24 tập, chương trình đánh giá trên VAL. Khi tổng điểm giảm so với lịch gốc và tốt hơn các lần trước, chương trình giữ bộ trọng số mới.

```text
a* = argmax Q_trực_tuyến(trạng thái sau, hành động hợp lệ)
y  = phần thưởng                               nếu đã kết thúc
y  = phần thưởng + 0,92 × Q_đích(trạng thái sau, a*)   nếu còn tiếp
```

Phiên bản `dqn-2a2d3b3c4805` trong [manifest](../config/registry/model-manifest.json) được ghi nhận ở tập huấn luyện thứ 72. Metadata VAL cho 9 trường hợp ghi tổng điểm gốc 292 và điểm cuối 23. Đây là số liệu trong tệp mô hình. Kết quả đánh giá lại TEST ở mục 12 là phép chạy riêng.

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
    B -->|Phiên mới| D[NestJS]
    D -->|window.ts| C[Cửa sổ ExamDesk]
    B -->|Dùng lại phiên| C
    C -->|HTTP JSON| D
    D -->|Kiểm tra dữ liệu| E[intake.ts]
    E --> D
    D -->|stdin| F[solve-batch.ts]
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

Khi mở phiên mới, `launcher.ts` khởi động NestJS. Sau khi máy chủ lắng nghe, `main.ts` gọi `window.ts` mở cửa sổ. Nếu phiên còn hoạt động, launcher dùng lại cổng đã xác minh. Chế độ `--no-browser` chỉ in địa chỉ truy cập. Mỗi đợt xếp lịch chạy trong một tiến trình con. Mũi tên trở lại bộ kiểm định biểu diễn việc chấm lại đề xuất. Trong mã, mỗi lượt có một lần gọi nhánh tinh chỉnh và số bước hữu hạn.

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
    W->>W: Dựng đồ thị và kiểm tra điều kiện
    loop Mỗi lượt thuật toán và seed
        W->>W: Worker tạo lịch, phân phòng và kiểm định
        opt Bật RL và đủ điều kiện
            W->>W: Thử thay đổi và giữ lịch hợp lệ tốt hơn
        end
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

Hãy mở **Tổng quan → Dùng dữ liệu mẫu**. Dữ liệu gồm 6 môn, 164 sinh viên, 202 lượt đăng ký, 4 ca và 3 phòng. Chọn **Tiếp tục xếp lịch**, giữ DSATUR và WP với seed 17 và 31. Trong Nâng cao, chọn Tối ưu bằng Deep RL để tái hiện ví dụ ở mục 10.3. Mặc định ứng dụng tắt RL.

**Đọc sơ đồ theo người đang giữ dữ liệu.** Trước bước 19, mỗi tầng chuẩn bị đầu vào cho tầng tiếp theo. Tại [bước 19](architecture/luong-xep-lich-thi.html#buoc-19), NestJS đã gửi dữ liệu cho bộ giải và bắt đầu đọc các sự kiện. Từ đây hai công việc diễn ra đồng thời.

- **Nhánh A · W1–W16.** Bộ giải TypeScript tính lịch và xếp hạng. NestJS nhận các lượt, thử ghi MongoDB rồi thêm trạng thái lưu vào kết quả cuối.
- **Nhánh B · 20–28.** NestJS chuyển tiến độ cho React ngay khi bộ giải báo tin. Khi nhánh A có kết quả cuối, nhánh B chuyển kết quả ấy qua cùng phản hồi HTTP.
- **Điểm gặp · 29.** React kiểm tra xem có lượt hợp lệ và đã lưu được hay chưa. Đến đây người dùng có thể xem lịch, so sánh hoặc xuất CSV.

### Bảy câu hỏi để lần theo dữ liệu

1. **Ai nhận thao tác?** Nút chạy ở [Header.tsx](../src/frontend/src/app/Header.tsx) gắn `onClick={run}`. [SchedulingPage.tsx](../src/frontend/src/features/scheduling/SchedulingPage.tsx) cho phép chỉnh cấu hình. [useScheduling.ts](../src/frontend/src/features/scheduling/useScheduling.ts) xử lý lần bấm bằng cách đọc `prepared` và `config` trong Zustand. Nếu thiếu dữ liệu đã kiểm tra, luồng dừng ngay tại giao diện. [Xem bước 12](architecture/luong-xep-lich-thi.html#buoc-12).
2. **Dữ liệu rời trình duyệt ở đâu?** [api.solve](../src/frontend/src/features/scheduling/scheduling.api.ts) gọi `fetch`. Trình duyệt chuyển `{ catalog, config }` thành JSON gửi tới `POST /api/solve/stream`. Dữ liệu có mã môn, đăng ký, ca và phòng. Tên thuật toán cùng giới hạn thời gian nằm trong cấu hình. [Xem bước 13](architecture/luong-xep-lich-thi.html#buoc-13).
3. **Tầng nào cho phép chạy?** [ValidationPipe](../src/backend/src/app.module.ts) kiểm tra các trường theo [SolveDto](../src/backend/src/common/request.dto.ts). [Controller](../src/backend/src/modules/scheduling/scheduling.controller.ts) kiểm tra số lượt và mở phản hồi. [SchedulingService](../src/backend/src/modules/scheduling/scheduling.service.ts) kiểm tra có đợt khác đang chạy, tạo mã đợt và bản chụp. [Xem bước 15](architecture/luong-xep-lich-thi.html#buoc-15).
4. **Tại sao Web và Toán phải khác ca?** [infrastructure/engine/engine-client.service.ts](../src/backend/src/infrastructure/engine/engine-client.service.ts) mở tiến trình bằng `spawn`. [solve-batch.ts](../src/engine/src/runtime/solve-batch.ts) đọc `{ snapshot, config }` qua `stdin`. Sinh viên SV028 học cả MATH101 và WEB201. Thực tế hai môn có 19 sinh viên chung, từ SV028 đến SV046. [Đồ thị](../src/engine/src/scheduling/graph/conflicts.ts) nối hai môn, nên bộ giải loại ca có Web khi xếp Toán. [Xem W2](architecture/luong-xep-lich-thi.html#buoc-W2).
5. **Vì sao cần hai phòng?** MATH101 có 46 người, trong khi phòng lớn nhất có 40 chỗ. [Bộ phân phòng](../src/engine/src/scheduling/rooms/allocate.ts) bố trí 40 người ở A101 và 6 người ở A102. Hai phòng cần 4 giám thị. Với RL bật, AI301 cùng ca dùng LAB01 và 2 giám thị còn lại. Cả ca dùng đúng 6 giám thị. [Xem W7](architecture/luong-xep-lich-thi.html#buoc-W7).
6. **Điểm được tính lúc nào?** [Bộ kiểm định](../src/engine/src/scheduling/validation/verify.ts) kiểm tra lịch trước khi chấm. [optimize.ts](../src/engine/src/rl/inference/optimize.ts) chỉ nhận đề xuất RL sau khi kiểm tra lại và xác nhận điểm giảm. Với DSATUR, seed 17, hai môn đổi ngày. Xem cách tính 81 và 5 ở mục 03.5. [Xem W12](architecture/luong-xep-lich-thi.html#buoc-W12).
7. **Khi nào người dùng thấy kết quả?** [HistoryRepository.save](../src/backend/src/modules/history/history.repository.ts) ghi đợt và các lượt trong giao dịch. NestJS gửi `result` qua phản hồi đang mở. [readEvents](../src/frontend/src/services/stream.ts) tách từng dòng. Hook tạo `batch`, đặt `selected = 0` và mở [Results](../src/frontend/src/features/results/ResultsPage.tsx) khi có lịch hợp lệ. [Xem bước 29](architecture/luong-xep-lich-thi.html#buoc-29).

### Bốn tín hiệu dễ đọc nhầm

| Tín hiệu | Điều đã biết | Điều cần kiểm tra tiếp |
|---|---|---|
| `HTTP 200` | Máy chủ chấp nhận mở luồng phản hồi | Đọc các dòng tiếp theo. Có thể còn lỗi kiểm tra nghiệp vụ |
| `progress = 4/4` | Bốn lượt đã xử lý xong | Xem lượt nào có lịch hợp lệ, kể cả khi có lượt hết giờ |
| `status = COMPLETED` | Có ít nhất một lượt tìm được lịch | Kiểm tra `saved` riêng và xem chi tiết từng lượt |
| `saved = true` | MongoDB xác nhận đã lưu đợt | Có thể mở lại bằng mã đợt. Một đợt thất bại hay đã hủy cũng có thể được lưu |

**Thử tự dự đoán.** Nếu cùng nhận `COMPLETED` và `saved = false`, bạn sẽ nhìn thấy gì? Cửa sổ vẫn hiển thị lịch và cho xuất CSV. Gói `pendingSave` nằm trong bộ nhớ của cửa sổ. Hãy giữ cửa sổ mở, khôi phục kết nối rồi thử lưu lại. [Xem W16](architecture/luong-xep-lich-thi.html#buoc-W16).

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
2. Người dùng chọn một đợt. `inspect(id) hoặc open(id) → api.load(id)` mã hóa id và gọi `GET /api/history/{id}`.
3. Máy chủ đọc catalog của đợt và các lượt theo đúng ordinal. Không mở tiến trình xếp lịch.
4. Dữ liệu mở bảng chi tiết của đợt. Xem lịch mở màn hình kết quả để chọn lịch xuất CSV. Bản nháp đang soạn được giữ riêng.
5. `exportCsv(byRoom) → api.export` gửi lịch đã chọn cùng catalog tới `POST /api/export/csv`.
6. `ExportService.csv` sắp theo ngày, giờ và mã môn. Cờ `byRoom` quyết định mỗi dòng là một môn hay một lượt phân phòng.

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
| Lỗi ghi sau khi có lịch | `HistoryService.save` | Trả lịch và gói chờ | Xuất CSV, khôi phục kết nối, bấm lưu lại |

## 10.6. Luồng huấn luyện và đưa mô hình vào sử dụng

```text
split-manifest.json → dataset.ts → lịch gốc và môi trường
    → agent.ts → train.ts → đánh giá VAL
    → trọng số JSON và manifest đã chọn → evaluate.ts trên TEST
    → chọn thư mục mô hình → ứng dụng xác minh → suy luận tùy chọn
```

`npm run rl:train` lưu mô hình thử ở `scripts/ml/artifacts/registry`. Khi muốn đánh giá chính mô hình đó trong PowerShell, đặt `$env:RL_MODEL_DIR = 'scripts/ml/artifacts/registry'` rồi chạy `npm run rl:evaluate` trong cùng cửa sổ. Nếu không đặt biến này, bộ đánh giá đọc `config/registry` theo mặc định. Hãy ghi lại giá trị `version` để biết mình vừa đo mô hình nào.

<a id="muc-11"></a>

# 11. Công nghệ và tương thích

| Thành phần | Công nghệ | Vai trò | Căn cứ trong dự án |
|---|---|---|---|
| Khởi động | Windows CMD | Chọn trình thông dịch, kiểm tra thư viện | `Khoi-dong.cmd` |
| Cửa sổ | Edge hoặc Chrome | Hiển thị dạng ứng dụng, tải CSV | `window.ts → openWindow` |
| Giao diện | React, TypeScript và Vite | Bản nháp Zustand và truy vấn TanStack Query | `src/frontend/src` |
| HTTP | NestJS và Express | Nhận yêu cầu, trả tệp và luồng NDJSON | `src/backend/src/main.ts`, `src/backend/src/modules/` |
| Tiến trình | `node:child_process` | Chạy và hủy một đợt độc lập | `SchedulingService.solve` |
| Điều phối | `node:worker_threads` | Mặc định 2 luồng cho mỗi đợt | `runBatch` |
| Kiểu dữ liệu | parseBatch và các hàm kiểm tra kiểu | Kiểm tra kiểu và miền giá trị | `validation/solver-schema.ts` |
| Tính số | TensorFlow.js 4.22 trên CPU | Đặc trưng và tính Q | `environment.ts, network.ts` |
| Lưu trữ | Mongoose 8 | Giao dịch và đọc lại MongoDB | `modules/history/history.repository.ts` và `infrastructure/database/mongo.service.ts` |
| Huấn luyện | Double DQN với TensorFlow.js | Cập nhật trọng số bằng Adam, chọn phiên bản trên VAL | `agent.ts, train.ts` |
| Kiểm thử | Jest và Vitest | Kiểm tra API, giao diện và bộ giải | `.github/workflows/ci.yml` |

Trên Windows, Node.js từ 22.12 chạy trình mở ứng dụng, máy chủ NestJS, nhập liệu, chín thuật toán và TensorFlow.js. Phiên kiểm tra dùng Node.js 24.21.0.

<a id="muc-12"></a>

# 12. Kiểm thử và số liệu đo

## 12.1. Phạm vi kiểm thử

| Nhóm | Đã qua | Nội dung |
|---|---:|---|
| Nhập liệu · Jest | 24 | Kiểm tra biểu mẫu, CSV, DIMACS, STU/CRS và hai công cụ dòng lệnh |
| NestJS, bộ giải và Deep RL · Jest | 101 | NestJS, MongoDB, 9 thuật toán, đối chiếu 378 lượt và mô hình TensorFlow.js |
| React · Vitest | 26 | Đọc NDJSON, chỉnh bảng, phím tắt, giữ bản nháp, kiểm tra dữ liệu và biểu đồ |
| **Tổng** | **151** | Đã chạy trên máy phát triển với MongoDB tạm |

Với NestJS và MongoDB tạm, cả 18 lượt (9 thuật toán × 2 seed) đều có lịch hợp lệ. Đọc lại đợt qua API lịch sử cho đúng các lượt đã trả về. Với DSATUR và seed 17, tệp CSV theo môn có 6 dòng dữ liệu, tệp theo phòng có 7 dòng vì môn Toán cần 2 phòng.

Trong lần kiểm tra qua API, bộ mẫu 6 môn được chạy với cả 9 thuật toán khi tắt RL. Để so sánh, lấy 4 lượt DSATUR và WP với seed 17, 31 rồi chạy lại đúng 4 lượt này khi bật RL. Khi tắt Deep RL, cả 4 lượt đều dùng 3 ca và có 81 điểm phạt. Khi bật Deep RL, cả 4 lượt vẫn dùng 3 ca và còn 5 điểm. Đây là phép đo trên dữ liệu mẫu, chưa đủ để kết luận về tốc độ hoặc hiệu quả trên một kỳ thi thực tế.

Đã đối chiếu đủ 14 thao tác trong đặc tả OpenAPI với mục 07.3 và 07.4. Khi mở lại đợt từ Lịch sử đã lưu, mục Dữ liệu hiển thị mã đợt, 6 môn, 4 ca, 3 phòng và 202 lượt đăng ký.

```powershell
npm run lint
npm run build
npm test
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

Vì xếp hạng xét số ca trước, phương án 3 ca và 81 điểm đứng trước phương án 4 ca và 5 điểm. Trên cùng bộ mẫu, bật RL cho DSATUR hoặc WP với seed 17 thu được 3 ca và 5 điểm. Trong ví dụ này, điểm giảm và số ca giữ nguyên. Ở dữ liệu khác, quy tắc nhận đề xuất RL chỉ yêu cầu điểm giảm và lịch hợp lệ. Nó chưa ràng buộc số ca phải giữ nguyên.

## 12.3. Đánh giá TEST trên dữ liệu tổng hợp

Chạy [evaluate.ts](../src/engine/src/rl/training/evaluate.ts) với mô hình `dqn-2a2d3b3c4805` trên CPU. Ba nguồn 53, 59, 61 kết hợp với ba seed 17, 31, 43 tạo thành 9 trường hợp. Mỗi phương pháp có tối đa 1.000 ms cho từng trường hợp. Random, Greedy và Double DQN được thử tối đa 4 bước. Giao diện mặc định cho phép 40 bước khi bật RL.

| Phương pháp | Lịch hợp lệ | Vi phạm | Tổng điểm | Thời gian TB mỗi trường hợp (ms) | Giữ nguyên S₀ |
|---|---:|---:|---:|---:|---:|
| S₀ · Lịch ban đầu | 9/9 | 0 | 236 | 0,006 | 9 |
| Random · Chọn ngẫu nhiên | 9/9 | 0 | 199 | 6,624 | 6 |
| Greedy · Tham lam | 9/9 | 0 | 23 | 2,518 | 0 |
| Double DQN | 9/9 | 0 | 19 | 11,662 | 0 |
| SA | 9/9 | 0 | 44 | 2,816 | 0 |
| GA | 9/9 | 0 | 20 | 7,456 | 0 |
| TABU | 9/9 | 0 | 12 | 2,226 | 0 |

**Cách đọc bảng**

- Thời gian S₀ chỉ đo việc lấy lại lịch có sẵn. Thời gian Double DQN gồm tạo ứng viên, tính Q và kiểm định trong `optimize`. Bộ đếm dừng trước lần `verify` và `assess` cuối của hàm `trial`. Phép đo không gồm nạp mô hình, giao diện hay MongoDB.
- Random, Greedy và Double DQN cùng bắt đầu từ S₀. SA, GA, TABU tự tạo lịch trên cùng đầu vào. Mỗi phương pháp có đường xử lý khác nhau.
- Tổng điểm Double DQN giảm từ 236 còn 19, khoảng 91,9% trên chín trường hợp này. Greedy cũng giảm còn 23. Chênh lệch giữa hai cách chọn ứng viên chỉ là 4 điểm tổng.
- TABU có tổng điểm 12. Bảng này chưa đo việc ưu tiên số ca trong từng đợt của giao diện. Không thể dùng riêng tổng điểm để chọn phương pháp mặc định cho trường.
- Chạy `npm run rl:evaluate` tại thư mục gốc để đối chiếu. Tệp `scripts/ml/artifacts/test-report.json` ghi `version`, `cases` và `methods`. Thời gian trong bảng là trung bình của 9 trường hợp trong một lần chạy, có thể thay đổi theo máy và tải CPU. Tập tổng hợp này còn nhỏ, cần thêm dữ liệu kỳ thi thực.

## 12.4. Đo tối ưu xử lý đồ thị

Đây là số đo lưu từ lần tối ưu trước. Lần rà soát này chưa chạy lại hai phiên bản mã để xác nhận mức tăng tốc. Bộ thử gồm 240 môn, mỗi môn 20 người, 40 ca trong 10 ngày và 12 phòng 40 chỗ. Mỗi môn khai báo 13 mã xung đột theo độ lệch vòng `1, 2, 3, 4, 5, 7, 9, 13, 15, 19, 23, 29, 41`. Các cạnh được đối xứng khi dựng đồ thị. Dữ liệu dùng sĩ số và khai báo xung đột, không dùng danh sách sinh viên.

Mỗi phiên bản chạy 6 lần cho từng thuật toán, bỏ lần làm nóng và lấy trung vị 5 lần sau. Đo từ trước khi gọi `solve` tới khi hàm trả về. Dùng seed 17, hạn 20 giây, chấm lại lịch bằng `assess` và so sánh SHA-256 của lịch được tuần tự hóa.

| Thuật toán | Trước | Sau | Thời gian giảm | 16 ký tự đầu của mã băm lịch trước và sau |
|---|---:|---:|---:|---|
| DSATUR | 130,66 ms | 54,54 ms | 58,3% | `f1bf3ea70e46965e` |
| WP | 53,67 ms | 42,87 ms | 20,1% | `59e926228d9b3b1a` |

Danh sách phòng và ca của mỗi thuật toán giữ nguyên trong phép đo. DSATUR duy trì số lần mỗi màu xuất hiện quanh môn chưa xếp. Khi quay lui, giảm bộ đếm đúng màu rồi xóa nếu về 0. WP sắp thứ tự một lần. BF theo dõi số chỗ còn lại. Ở cấp đợt, bộ giải còn dùng chung đồ thị và chính sách RL đã xác minh. Hai hàng thời gian chỉ đo lời gọi lõi, chưa bao gồm khởi động, giao diện, kết nối MongoDB và xuất tệp.

## 12.5. Ca kiểm thử có giá trị giải thích cao

| Mã | Tình huống | Điều kiện đạt | Tên ca trong mã |
|---|---|---|---|
| T01 | Cạnh từ nhiều nguồn | Không đếm thừa sinh viên | `schedule.spec.ts · overlapping sources` |
| T02 | Đủ tổng ghế nhưng chia phòng không được | Từ chối lịch | `schedule.spec.ts · packing can fail` |
| T03 | Miền ca của nhóm xung đột | Kiểm tra hợp miền | `schedule.spec.ts · clique needs distinct slots` |
| T04 | Ca cuối ngày | Không vượt nửa đêm | `schedule.spec.ts · duration, unsorted slots and midnight` |
| T05 | Nhiều cặp thuật toán và seed | Dựng đồ thị và nạp chính sách một lần | `worker.spec.ts · loads the graph and policy only once` |
| T06 | Đề xuất sai hoặc bằng điểm | Bảo toàn lịch gốc | `policy.spec.ts · invalid or equal actions` |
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

Mở bản bàn giao trong môi trường thử riêng. Đối chiếu phiên bản Node.js, mô hình, các đường dẫn trong lưu đồ, bài kiểm tra và báo cáo. Bàn giao kèm giới hạn đã biết, kết quả thử và hướng dẫn khôi phục.

## 13.2. Nếu thời gian rút ngắn

Ưu tiên D1–D7, D11–D12 và D14. Có thể giảm số biến thể thử RL hoặc lùi việc tinh chỉnh giao diện. Vẫn cần kiểm định lịch, đối chiếu CSV và xác nhận lịch sử hoạt động trước khi sử dụng kết quả.

<a id="muc-14"></a>

# 14. Quản lý thay đổi và truy vết

## 14.1. Từ yêu cầu đến bằng chứng

| Yêu cầu | Vị trí thực hiện | Bước lưu đồ | Bằng chứng |
|---|---|---|---|
| Mở ứng dụng bằng CMD | `Khoi-dong.cmd, app.mts, launcher.ts, main.ts, window.ts` | 01–03 | Chạy CMD với máy chủ thử và dùng lại phiên |
| Nhập dữ liệu và chỉ vị trí lỗi | `intake.ts, features/import/ImportPage.tsx` | 04–10 | [intake.spec.ts](../src/engine/tests/intake/intake.spec.ts) |
| Tách ca môn chung sinh viên | `conflicts.ts, problem.ts` | W2–W3 | Ví dụ SV02 ở mục 07.5 |
| Phân đúng phòng máy | `capacity.ts, allocate.ts` | W6–W8 | `schedule.spec.ts` |
| Chỉ dùng đề xuất tốt hơn | `optimize.ts, rl_policy` | W9–W12 | `policy.spec.ts` |
| Theo dõi tiến độ | `modules/scheduling/scheduling.service.ts, features/scheduling/useScheduling.ts` | 20–28 | [api.spec.ts](../src/backend/tests/e2e/api.spec.ts) |
| Lưu đúng đợt và số lượt | `history.repository.ts` | W14–W16 | `mongo.spec.ts` |
| Đọc và xuất lịch | `results.api.ts, modules/export/export.service.ts` | 29–32 | Hai CSV và phiên mở lại từ MongoDB thử |

## 14.2. Mẫu ghi nhận một thay đổi

| Mục | Ví dụ cho việc dùng chung đồ thị |
|---|---|
| Vấn đề | Cùng dữ liệu bị dựng lại khi đổi seed |
| Phạm vi | `solve-batch.ts` chuẩn bị một lần, `registry.ts` cấp đồng hồ riêng |
| Điều cần bảo toàn | Lịch hợp lệ, không lẫn trạng thái giữa lượt |
| Rủi ro | Một thuật toán sửa nhầm cấu trúc dùng chung |
| Kiểm thử | Đếm số lần dựng đồ thị và so sánh kết quả qua nhiều thuật toán |
| Cách quay lại | Tách lại khởi tạo Problem theo từng lượt nếu phát hiện chia sẻ không an toàn |

## 14.3. Quy trình đề xuất

Trước khi sửa, mô tả dữ liệu tái hiện và kết quả mong đợi. Trong khi sửa, kiểm tra lớp vừa đổi và lớp gọi nó. Sau khi sửa, chạy các nhóm kiểm thử liên quan, đối chiếu tài liệu và cập nhật cây tệp nếu đổi đường dẫn. Một thay đổi về trọng số cần nêu cả ý nghĩa đơn vị đếm và tác động đến mô hình đã học.

<a id="muc-15"></a>

# 15. Cài đặt, vận hành và tích hợp liên tục

## 15.1. Mở ứng dụng

Cài Node.js từ 22.12 kèm npm. Cần MongoDB Server hoặc một URI replica set để lưu lịch sử. Nhấp [Khoi-dong.cmd](../Khoi-dong.cmd). Lần đầu cần mạng để tải thư viện. Lần sau, app.mts kiểm tra phiên bản phụ thuộc và thời gian sửa mã để quyết định khi nào cần biên dịch.

```powershell
npm ci
npm run build
.\Khoi-dong.cmd
```

[config.yaml](../config.yaml) đặt cổng ưu tiên, cổng MongoDB dự phòng, số luồng và thời gian chờ. Để đổi riêng trên một máy, sao chép [.env.example](../.env.example) thành `.env` và điền các biến cần đổi. Giá trị đã đặt trong môi trường tiến trình được ưu tiên. Giữ nguyên `EXAM_DATA` và cổng MongoDB nếu muốn mở lại lịch sử hiện có.

## 15.2. Biến môi trường

| Tên | Bên đọc | Khi dùng |
|---|---|---|
| `EXAM_DATA` | launcher và infrastructure/database/mongo.service.ts | Chọn thư mục dữ liệu. Mặc định là `.runtime` |
| `EXAMDESK_PORT` | launcher | Chỉ định cổng HTTP. Nếu không đặt, thử 13790 rồi tìm cổng trống |
| `EXAMDESK_AUTO_EXIT` | `main.ts`, `session.service.ts` | Launcher đặt 1 khi mở cửa sổ và 0 với `--no-browser`. Giá trị này cũng điều khiển tự thoát. |
| `EXAMDESK_SOLVER_THREADS` | `infrastructure/engine/engine-client.service.ts` → `solve-batch.ts` | `engine-client.service.ts` đặt biến này từ `solver_threads` trong `config.yaml`. `runBatch` đọc giá trị 1–8. Mặc định là 2. |
| `MONGOD_PATH` | infrastructure/database/mongo.service.ts | Chỉ vị trí chương trình mongod nếu máy cài ở chỗ khác |
| `MONGO_PORT` | infrastructure/database/mongo.service.ts | Chọn cổng MongoDB cục bộ. Tác động tới thư mục dữ liệu được mở |
| `MONGODB_URI` | infrastructure/database/mongo.service.ts | Dùng kho ngoài khi được cấu hình. Giữ kín thông tin kết nối |
| `RL_MODEL_DIR` | `src/engine/src/rl/model/registry.ts` | `loadRegistry` đọc manifest và trọng số tại đây. Mặc định dùng `config/registry`. |

## 15.3. Chu trình dừng và mở lại

`scripts/Dung.cmd` gọi `node dist/src/backend/src/desktop/launcher.js --stop`. Launcher đọc mã tiến trình và cổng của phiên, xác minh qua heartbeat rồi yêu cầu máy chủ dừng. Máy chủ dừng tiến trình con còn chạy và kiểm tra trước khi đóng MongoDB do ứng dụng quản lý. Với kho ngoài, vòng đời cơ sở dữ liệu do người vận hành quản lý.

Trước khi dừng, hãy chờ các lượt cần giữ hoàn tất, kiểm tra trạng thái lưu và giải quyết các gói đang chờ. Đồng hồ tự đóng không bảo vệ dữ liệu chưa ghi khi người dùng buộc dừng tiến trình.

## 15.4. CI và kiểm tra trước phát hành

[ci.yml](../.github/workflows/ci.yml) cài phụ thuộc rồi chạy npm run check trên Windows. Quy trình kiểm tra ESLint và kiểu TypeScript, dựng React rồi chạy Jest và Vitest. Nhóm tích hợp MongoDB cần mongod. Kiểm thử mô hình dùng TensorFlow.js trong gói npm.

Các trường hợp phụ thuộc mongod cần được xem riêng trong nhật ký. Một lần chạy có ca bỏ qua không chứng minh các chức năng đó đã được thử. Kịch bản điều khiển Chrome và kiểm tra HTML là các phép kiểm tra bổ sung ngoài workflow.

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
| 255–300 giây | Mở lại Lịch sử đã lưu và lưu đồ | NestJS đọc bản lưu qua Mongoose mà không giải lại. Chỉ vị trí HTTP, tiến trình và DB |

Nếu điều kiện demo hạn chế, có thể dùng sẵn lịch trong kho thử và bảng ở mục 10.3. Nêu rõ khi nào đang xem bản lưu, khi nào vừa tạo đợt mới.

<a id="muc-18"></a>

# 18. Phương án khi yêu cầu thay đổi

Các lựa chọn dưới đây chỉ áp dụng khi nghiệp vụ thay đổi. Ứng dụng hiện tại vẫn có một đường chạy chính bằng CMD.

| Tình huống | Phần có thể giữ | Thay đổi cần thiết | Phép thử trước khi nhận |
|---|---|---|---|
| Không có GPU | Suy luận TensorFlow.js | Dùng trọng số có sẵn | Thử bật RL trên CPU |
| Không thể dùng RL | Cả chín bộ giải | Tắt tùy chọn RL | Vẫn phải tạo và xuất được lịch |
| Kho lưu tạm thời mất kết nối | Xếp lịch, xem, xuất CSV | Khôi phục kết nối và thử lưu | Một mã đợt chỉ có một bản ghi `native_history` và đủ số lượt trong `native_runs` |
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

| Câu hỏi | Câu trả lời cho `optimize` |
|---|---|
| Ai gọi hàm? | `runBatch` trong `src/engine/src/runtime/solve-batch.ts` |
| Dữ liệu vào là gì? | Bài toán đã kiểm tra, lịch gốc, mô hình, số bước và thời hạn |
| Hàm xử lý gì? | Kiểm tra điều kiện RL, chọn hành động, đối chiếu điểm và thời gian |
| Trả gì? | Trạng thái, lịch, điểm, số ca, thời gian và lý do |
| Nếu RL lỗi thì sao? | Giữ lịch gốc hợp lệ và ghi lý do |
| Ai nhận kết quả? | `runBatch` nhận kết quả, phát tiến độ và xếp hạng |

<a id="muc-20"></a>

# 20. Đánh giá cuối cùng

## 20.1. Phân biệt căn cứ

| Nội dung | Nguồn bằng chứng | Kết luận cho phép |
|---|---|---|
| Các lớp và dữ liệu đi qua | Mã TypeScript và lưu đồ | Có thể lần từ nút chạy đến kết quả |
| Điều kiện lịch hợp lệ | Bộ kiểm định và ca thử | Áp dụng trong phạm vi dữ liệu và luật đã khai báo |
| Lịch sáu môn | Chạy thử CMD, Chrome và MongoDB tách biệt | Luồng chính hoạt động trên bộ mẫu |
| Mô hình được duyệt tại tập huấn luyện 72 | Manifest kèm dự án | Xác nhận phiên bản được duyệt trên VAL. Chu kỳ đánh giá là 24 tập. Lần rà soát này dùng trọng số đã lưu. |
| So sánh 7 phương pháp | Chạy lại TEST với 9 trường hợp | Kết quả giới hạn trong thiết kế phép thử |
| Tốc độ DSATUR và WP | Đo trung vị trên 240 môn tổng hợp | Số liệu lịch sử của mục 12.4, chưa được đo lại giữa hai phiên bản |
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
| Lịch đi qua những tệp nào? | 07.2, phụ lục A | Lần được từ features/scheduling/useScheduling.ts đến MongoDB rồi trở lại |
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

**Thành phần nào chịu trách nhiệm cuối cùng về tính hợp lệ?** Hàm `verify` trong `validation/verify.ts` kiểm tra lịch theo Problem. Cả bộ giải gốc và nhánh đề xuất RL đều phải đi qua chuẩn này.

<a id="muc-a"></a>

# Phụ lục A. Tra cứu 48 bước theo lưu đồ

Bấm mã ở cột đầu để đọc ví dụ, cách xử lý lỗi và các tệp liên quan trong [lưu đồ](architecture/luong-xep-lich-thi.html). Cột cuối dẫn tới tệp chịu trách nhiệm chính. Đọc theo trình tự thực hiện, tới bước 19 có thể theo dõi nhánh xử lý W hoặc nhánh truyền tiến độ 20–28.

## 01–06 · Mở ứng dụng

| Bước | Thao tác và dữ liệu vào | Xử lý | Kết quả | Tệp chính |
|---|---|---|---|---|
| [01](architecture/luong-xep-lich-thi.html#buoc-01) | **Mở ExamDesk** · Người dùng nhấp đúp tập lệnh tại thư mục gốc. | CMD kiểm tra phiên bản Node.js. app.mts cài đúng phụ thuộc npm, biên dịch khi cần và gọi launcher.ts đã biên dịch. | Ứng dụng tìm phiên cục bộ còn hoạt động hoặc mở máy chủ mới. | [Khoi-dong.cmd](../Khoi-dong.cmd) |
| [02](architecture/luong-xep-lich-thi.html#buoc-02) | **Dựng giao diện** · Địa chỉ 127.0.0.1 và cổng mà launcher chọn. | NestJS phục vụ dist/frontend. main.tsx gắn App vào trang. Providers tạo ngữ cảnh TanStack Query, Layout chọn màn hình và Zustand giữ bản nháp. | Cửa sổ ExamDesk mở ở trang Tổng quan. | [main.tsx](../src/frontend/src/main.tsx) |
| [03](architecture/luong-xep-lich-thi.html#buoc-03) | **Kiểm tra kết nối** · Giao diện gọi POST /api/init. | useSession gọi POST /api/init. SessionService kiểm tra MongoDB và hỏi SchedulingService về phiên bản mô hình qua EngineClient. | dbReady, dbName, dbError, rlReady và rlVersion. | [useSession.ts](../src/frontend/src/app/useSession.ts) |
| [04](architecture/luong-xep-lich-thi.html#buoc-04) | **Chọn dữ liệu** · Môn thi, ca, phòng và danh sách đăng ký. | Nhập trực tiếp, đọc các tệp CSV và DIMACS hoặc dùng GET /api/sample. Bộ mẫu có 6 môn, 4 ca và 3 phòng. | Các bảng có thể sửa trong cửa sổ hiện tại. | [navigate.ts](../src/frontend/src/app/navigate.ts) |
| [05](architecture/luong-xep-lich-thi.html#buoc-05) | **Đọc tệp nếu có** · Nội dung tệp đã chọn. Bước này dành cho người dùng nhập tệp. | useImport đọc tệp. React kiểm tra từng dòng trước khi CatalogController chuyển yêu cầu qua CatalogService và EngineClient đến tiến trình đọc tệp. | Các dòng môn, ca và phòng được đưa về biểu mẫu. | [useImport.ts](../src/frontend/src/features/import/useImport.ts) |
| [06](architecture/luong-xep-lich-thi.html#buoc-06) | **Kiểm tra bản nháp** · Người dùng chọn Tiếp tục xếp lịch. | Các hàm kiểm tra bản nháp tổng hợp lỗi theo ô. Khi bấm tiếp tục, review gọi prepare để chuẩn hóa dữ liệu và gửi đăng ký cho máy chủ. | Bộ dữ liệu tạm sẵn sàng để chuẩn hóa. | [navigate.ts](../src/frontend/src/app/navigate.ts) |

## 07–13 · Giao diện gửi

| Bước | Thao tác và dữ liệu vào | Xử lý | Kết quả | Tệp chính |
|---|---|---|---|---|
| [07](architecture/luong-xep-lich-thi.html#buoc-07) | **Chuẩn hóa ca** · Ngày dạng ngày/tháng/năm, giờ bắt đầu và số giám thị. | Đổi ngày sang dạng ISO, phát hiện giờ trùng trong ngày và kiểm tra mỗi ngày có 2–6 ca. | Mảng slots xếp theo thời gian. | [catalog.service.ts](../src/frontend/src/features/catalog/catalog.service.ts) |
| [08](architecture/luong-xep-lich-thi.html#buoc-08) | **Kiểm tra phòng** · Mã phòng, tòa nhà, số ghế, loại phòng và ca mở. | Kiểm tra từng ô rồi mở rộng ô ca trống thành danh sách tất cả ca. | Mảng rooms có availableSlotIds. | [catalog.service.ts](../src/frontend/src/features/catalog/catalog.service.ts) |
| [09](architecture/luong-xep-lich-thi.html#buoc-09) | **Đối chiếu đăng ký** · Bảng môn và các ca đã chuẩn hóa. | POST /api/intake/validate gọi readGrid trong tiến trình Node.js để kiểm tra mã, sĩ số, đăng ký và các cặp cần tách ca. | rows chứa dữ liệu đúng kiểu và danh sách studentIds. | [catalog.service.ts](../src/frontend/src/features/catalog/catalog.service.ts) |
| [10](architecture/luong-xep-lich-thi.html#buoc-10) | **Ghép dữ liệu thi** · Các dòng đã kiểm tra, phòng, ca và định mức giám thị. | Tách mỗi studentId thành một đăng ký gắn với courseId. Sĩ số độc lập vẫn được giữ nếu thiếu danh sách. | state.prepared có courses, enrollments, slots, rooms và invigilatorsPerRoom. | [catalog.service.ts](../src/frontend/src/features/catalog/catalog.service.ts) |
| [11](architecture/luong-xep-lich-thi.html#buoc-11) | **Chọn cách giải** · Màn hình rà soát và mục tùy chọn thuật toán. | Mặc định thử DSATUR và WP với seed 17 và 31, giới hạn 20 giây mỗi lượt. RL là tùy chọn. | Cấu hình đi cùng bản dữ liệu vừa kiểm tra. | [SchedulingPage.tsx](../src/frontend/src/features/scheduling/SchedulingPage.tsx) |
| [12](architecture/luong-xep-lich-thi.html#buoc-12) | **Bắt đầu xếp lịch tự động** · Người dùng chọn “Bắt đầu xếp lịch tự động” trên màn hình kiểm tra. | Header gọi run của useScheduling qua useExam. Hook kiểm tra seed, giới hạn 240 lượt, thời gian và trọng số. Cờ busy chặn bấm lặp. | Thanh tiến độ bắt đầu từ 0 trên tổng số lượt. | [Header.tsx](../src/frontend/src/app/Header.tsx) |
| [13](architecture/luong-xep-lich-thi.html#buoc-13) | **Gửi đến NestJS** · Đối tượng catalog và config. | useScheduling gọi api.solve trong scheduling.api.ts. http-client.ts mã hóa catalog và config thành JSON rồi gửi POST cùng nguồn. | NestJS nhận yêu cầu và sẽ truyền nhiều sự kiện trong cùng phản hồi. | [scheduling.api.ts](../src/frontend/src/features/scheduling/scheduling.api.ts) |

## 14–19 · NestJS tiếp nhận

| Bước | Thao tác và dữ liệu vào | Xử lý | Kết quả | Tệp chính |
|---|---|---|---|---|
| [14](architecture/luong-xep-lich-thi.html#buoc-14) | **Nhận yêu cầu HTTP** · POST /api/solve/stream. | NestJS chạy LocalMiddleware để kiểm tra Host và Origin. Express đọc JSON, sau đó ResponsePolicy gắn mã yêu cầu. Mã đợt được tạo riêng ở 17. | Yêu cầu hợp lệ được chuyển đến API xếp lịch. | [main.ts](../src/backend/src/main.ts) |
| [15](architecture/luong-xep-lich-thi.html#buoc-15) | **Kiểm tra cấu trúc** · Đường dẫn xếp lịch và hai đối tượng dữ liệu. | ValidationPipe kiểm tra SolveDto. SchedulingController.stream kiểm tra giới hạn số lượt trước khi mở phản hồi HTTP 200 dạng NDJSON. | SchedulingService.solve bắt đầu xử lý đợt. | [scheduling.controller.ts](../src/backend/src/modules/scheduling/scheduling.controller.ts) |
| [16](architecture/luong-xep-lich-thi.html#buoc-16) | **Kiểm tra đợt đang chạy** · Trạng thái hiện tại của SchedulingService. | SchedulingService kiểm tra tiến trình đang chạy trước khi tạo mã mới. Một yêu cầu thứ hai nhận sự kiện error. | Đợt được chạy nếu chưa có bộ giải đang hoạt động. | [scheduling.service.ts](../src/backend/src/modules/scheduling/scheduling.service.ts) |
| [17](architecture/luong-xep-lich-thi.html#buoc-17) | **Tạo mã và bản chụp** · Danh mục đã chuẩn hóa và cấu hình. | Tạo mã đợt từ UUID bỏ dấu gạch ngang. Gộp cấu hình với DEFAULT_CONFIG và tạo snapshot chứa semesterId bằng mã đợt, catalogVersion bằng 1 và bộ trọng số. | Dữ liệu cho bộ giải gồm snapshot và config. | [scheduling.service.ts](../src/backend/src/modules/scheduling/scheduling.service.ts) |
| [18](architecture/luong-xep-lich-thi.html#buoc-18) | **Mở bộ giải Node.js** · Đường dẫn Node.js và bản đã biên dịch dist/src/engine/src/runtime/solve-batch.js. | infrastructure/engine/engine-client.service.ts gọi spawn với process.execPath. NestJS truyền số luồng từ config.yaml và giữ tiến trình để xử lý lệnh dừng. | Máy chủ giữ tham chiếu để có thể dừng bộ giải. | [engine-client.service.ts](../src/backend/src/infrastructure/engine/engine-client.service.ts) |
| [19](architecture/luong-xep-lich-thi.html#buoc-19) | **Giải và nhận tiến độ** · Chuỗi JSON UTF-8 của một đợt. | NestJS ghi snapshot và config vào stdin của tiến trình con rồi đóng đầu ghi. solve-batch.ts xử lý ở nhánh A. Nhánh B đọc stdout ngay khi có dòng mới. | Tiến độ được chuyển ngay về React. Khi có kết quả, NestJS thử lưu ở W14–W16 rồi mới gửi sự kiện cuối. | [engine-client.service.ts](../src/backend/src/infrastructure/engine/engine-client.service.ts) |

## 20–23 · Truyền sự kiện

| Bước | Thao tác và dữ liệu vào | Xử lý | Kết quả | Tệp chính |
|---|---|---|---|---|
| [20](architecture/luong-xep-lich-thi.html#buoc-20) | **Đọc từng sự kiện** · stdout của solve-batch.ts trong khi các lượt chạy. | SchedulingService đọc từng dòng stdout. progress đi thẳng tới 21. Với result, NestJS chờ tiến trình kết thúc và chuyển các lượt sang W14. Lỗi giải được báo riêng. | Các dòng tiến độ đến React trong khi bộ giải còn chạy. Kết quả cuối được gửi sau khi thử lưu. | [scheduling.service.ts](../src/backend/src/modules/scheduling/scheduling.service.ts) |
| [21](architecture/luong-xep-lich-thi.html#buoc-21) | **Gửi sự kiện về React** · Sự kiện progress, error hoặc result đã kèm trạng thái lưu. | SchedulingController.stream ghi từng sự kiện thành một dòng JSON, chờ drain nếu bộ đệm đầy. Bước 22 chỉ xảy ra nếu người dùng gửi lệnh dừng. | Bước 23 truyền từng dòng qua cùng kết nối HTTP. React có thể cập nhật tiến độ khi bộ giải TypeScript còn đang tính. | [scheduling.controller.ts](../src/backend/src/modules/scheduling/scheduling.controller.ts) |
| [22](architecture/luong-xep-lich-thi.html#buoc-22) | **Dừng nếu cần** · Người dùng có thể bấm Dừng xếp lịch hoặc Esc. | Đây là yêu cầu POST /api/solve/cancel riêng. SchedulingService đặt cờ và dừng tiến trình con nếu nó còn chạy. Cửa sổ tiếp tục nhận kết quả qua luồng ở 13. | Khi hủy kịp, NestJS thử lưu trạng thái CANCELLED với danh sách lượt rỗng. Nếu đã xong, giữ kết quả thực tế. | [scheduling.service.ts](../src/backend/src/modules/scheduling/scheduling.service.ts) |
| [23](architecture/luong-xep-lich-thi.html#buoc-23) | **Gửi qua HTTP** · Thông báo tiến độ, lỗi hoặc kết quả sau bước W16. | Express trả HTTP/1.1 dạng chunked trên cùng kết nối. Một bản ghi NDJSON có thể bị chia giữa nhiều phần. | Trình duyệt nhận dần các byte UTF-8. | [scheduling.controller.ts](../src/backend/src/modules/scheduling/scheduling.controller.ts) |

## 24–28 · Theo dõi tiến độ

| Bước | Thao tác và dữ liệu vào | Xử lý | Kết quả | Tệp chính |
|---|---|---|---|---|
| [24](architecture/luong-xep-lich-thi.html#buoc-24) | **Nhận phản hồi** · Đối tượng Response từ yêu cầu ở bước 13. | http-client.ts kiểm tra mã HTTP. useScheduling chuyển response.body cho readEvents để đọc từng phần. | ReadableStream cung cấp từng phần dữ liệu. | [http-client.ts](../src/frontend/src/services/http-client.ts) |
| [25](architecture/luong-xep-lich-thi.html#buoc-25) | **Ghép và đọc dòng** · Các byte nhận qua reader.read(). | readEvents ghép các đoạn byte bằng TextDecoder, tách từng dòng hoàn chỉnh rồi gọi JSON.parse. | Mỗi dòng trở thành một sự kiện có trường type. | [stream.ts](../src/frontend/src/services/stream.ts) |
| [26](architecture/luong-xep-lich-thi.html#buoc-26) | **Phân loại sự kiện** · Một dòng JSON hoàn chỉnh đã được đọc. | useScheduling.run xét event.type. progress cập nhật tiến độ ở 27, result chuyển tới 28, còn error được chuyển thành ApiError để hiển thị nguyên nhân. | React chọn cách xử lý theo loại sự kiện. | [useScheduling.ts](../src/frontend/src/features/scheduling/useScheduling.ts) |
| [27](architecture/luong-xep-lich-thi.html#buoc-27) | **Hiện tiến độ** · progress gồm finished, total và message. | useScheduling cập nhật progress trong Zustand. Review hiển thị bộ đếm rồi tiếp tục chờ sự kiện mới. Khi đủ lượt vẫn phải đợi result. | 3/4 nghĩa là đã xử lý 75% số lượt. Bộ đếm bao gồm cả lượt thất bại hoặc hết giờ. | [useScheduling.ts](../src/frontend/src/features/scheduling/useScheduling.ts) |
| [28](architecture/luong-xep-lich-thi.html#buoc-28) | **Đọc kết quả cuối** · Máy chủ hoàn thành hoặc đã thử lưu lịch sử. | React nhận result qua kết nối ở 13. status mô tả đợt, saved cho biết đã lưu hay chưa. Nếu có pendingSave, giữ gói đó trong bộ nhớ để thử lại. | Dữ liệu đợt và kết quả từng lượt đã sẵn sàng để hiển thị. Khi saved bằng true, React làm mới lịch sử. | [useScheduling.ts](../src/frontend/src/features/scheduling/useScheduling.ts) |

## W1–W4 · Chuẩn bị đợt

| Bước | Thao tác và dữ liệu vào | Xử lý | Kết quả | Tệp chính |
|---|---|---|---|---|
| [W1](architecture/luong-xep-lich-thi.html#buoc-W1) | **Đọc bản chụp** · JSON từ stdin của tiến trình con. | parseBatch kiểm tra kiểu và giới hạn của cấu hình, môn, ca, phòng và đăng ký trước khi dựng bài toán. | Đối tượng Batch gồm snapshot và config. | [solve-batch.ts](../src/engine/src/runtime/solve-batch.ts) |
| [W2](architecture/luong-xep-lich-thi.html#buoc-W2) | **Dựng đồ thị** · Môn, sinh viên, giảng viên và cặp xung đột khai báo. | Mỗi môn là một đỉnh. Hai môn chung sinh viên, cùng giảng viên hoặc bị cấm trùng tạo một cạnh. Trọng số bằng số sinh viên chung. | Danh sách kề dùng chung trong đợt. | [problem.ts](../src/engine/src/scheduling/problem.ts) |
| [W3](architecture/luong-xep-lich-thi.html#buoc-W3) | **Lọc ca khả thi** · Ca cho phép, thời lượng, phòng mở, ghế và giám thị. | Tính miền ca từng môn. Kiểm tra ca bắt buộc, tổng sức chứa và các nhóm môn đôi một xung đột. | Một Problem đã kiểm tra. Qua bước này vẫn cần tìm lịch cụ thể. | [problem.ts](../src/engine/src/scheduling/problem.ts) |
| [W4](architecture/luong-xep-lich-thi.html#buoc-W4) | **Chia lượt thử** · Danh sách thuật toán, seed và cờ bật RL. | runBatch ghép thuật toán với seed. Nếu bật RL, nạp mô hình một lần cho cả đợt. Mỗi Worker nhận một lượt, mặc định tối đa hai lượt chạy đồng thời. | Mỗi lượt có đồng hồ riêng, dùng chung dữ liệu đồ thị chỉ đọc. | [solve-batch.ts](../src/engine/src/runtime/solve-batch.ts) |

## W5–W8 · Tạo lịch gốc

| Bước | Thao tác và dữ liệu vào | Xử lý | Kết quả | Tệp chính |
|---|---|---|---|---|
| [W5](architecture/luong-xep-lich-thi.html#buoc-W5) | **Chọn môn tiếp theo** · Đồ thị, miền ca và thuật toán đã chọn. | DSATUR ưu tiên nhiều ca lân cận khác nhau. WP ưu tiên bậc cao. Bộ điều phối hỗ trợ tổng cộng 9 thuật toán. | Môn cần xếp tiếp hoặc một phương án thử mới. | [registry.ts](../src/engine/src/scheduling/algorithms/registry.ts) |
| [W6](architecture/luong-xep-lich-thi.html#buoc-W6) | **Thử ca thi** · Một môn và các ca có thể dùng. | Bỏ ca đã có môn kề hoặc hết hạn mức phòng. Xét ca còn lại theo thứ tự của thuật toán. | Ứng viên gán môn vào một ca. | [greedy.ts](../src/engine/src/scheduling/algorithms/greedy.ts) |
| [W7](architecture/luong-xep-lich-thi.html#buoc-W7) | **Xếp phòng cho ca** · Các môn cùng ca và danh sách phòng mở. | pack ưu tiên môn cần phòng máy rồi môn đông. Thử ghép lại cả ca nếu cách chia trước làm thiếu phòng. | Mỗi môn có một hoặc nhiều phòng cùng số chỗ đã phân. | [allocate.ts](../src/engine/src/scheduling/rooms/allocate.ts) |
| [W8](architecture/luong-xep-lich-thi.html#buoc-W8) | **Kiểm định lịch gốc** · Danh sách môn, ca và phòng đã chọn. | verify kiểm tra độc lập môn, ca, tài nguyên và sĩ số. Nếu hợp lệ, Engine ghi bốn số đếm trong penaltyBreakdown và áp dụng trọng số để tính tổng. | Lịch gốc hợp lệ và baselinePenalty. | [verify.ts](../src/engine/src/scheduling/validation/verify.ts) |

## W9–W12 · Tinh chỉnh tùy chọn

| Bước | Thao tác và dữ liệu vào | Xử lý | Kết quả | Tệp chính |
|---|---|---|---|---|
| [W9](architecture/luong-xep-lich-thi.html#buoc-W9) | **Có bật Deep RL?** · Lịch gốc, điểm, phiên bản mô hình và thời gian còn lại. | solve-batch.ts gọi optimize sau khi worker gửi lịch gốc. Nếu RL tắt, mô hình chưa sẵn sàng, hết giờ hoặc không thể giảm điểm, giữ kết quả gốc và đi tới W13. | Đủ điều kiện thì tạo ScheduleEnv ở W10. Khi xếp lịch chỉ dùng trọng số đã học. | [optimize.ts](../src/engine/src/rl/inference/optimize.ts) |
| [W10](architecture/luong-xep-lich-thi.html#buoc-W10) | **Lọc hành động** · Trạng thái lịch hiện tại. | Tạo tối đa 24 ứng viên và một hành động dừng. Đánh giá tính hợp lệ, che hành động sai và vị trí trống. | Ma trận 25 × 9 cùng mặt nạ các hành động hợp lệ. | [environment.ts](../src/engine/src/rl/environment/environment.ts) |
| [W11](architecture/luong-xep-lich-thi.html#buoc-W11) | **Chọn bằng DQN** · Các đặc trưng, mặt nạ và trọng số đã nạp. | Mạng AttentionDqn nhận 25 hàng, mỗi hàng 9 đặc trưng, cùng mặt nạ. Mô hình chọn hành động hợp lệ có Q cao nhất. Nếu chỉ còn hành động dừng, kết thúc ngay. | Phương án đề xuất cùng điểm và số bước RL. | [optimize.ts](../src/engine/src/rl/inference/optimize.ts) |
| [W12](architecture/luong-xep-lich-thi.html#buoc-W12) | **Chấm lại đề xuất** · Đề xuất tốt nhất và lịch gốc. | Engine kiểm định lại lịch đề xuất và tính điểm với cùng trọng số. Chỉ thay lịch gốc khi lịch mới hợp lệ, giảm điểm và không tăng số ca. Các số đếm được cập nhật theo lịch đã chọn. | RL_APPLIED hoặc BASELINE_KEPT cùng lý do. | [optimize.ts](../src/engine/src/rl/inference/optimize.ts) |

## W13–W16 · Lưu và phản hồi

| Bước | Thao tác và dữ liệu vào | Xử lý | Kết quả | Tệp chính |
|---|---|---|---|---|
| [W13](architecture/luong-xep-lich-thi.html#buoc-W13) | **Xếp hạng kết quả** · Các lượt kết thúc theo thứ tự thực tế. | Bộ giải báo tiến độ sau từng lượt. Khi đủ lượt, rank ưu tiên lịch hợp lệ, ít ca, điểm thấp, thời gian ngắn, sau đó đến mã thuật toán và seed. | solve-batch.ts ghi result ra stdout. Bước 20 đọc các lượt đã xếp hạng để NestJS lập gói lưu ở W14. | [solve-batch.ts](../src/engine/src/runtime/solve-batch.ts) |
| [W14](architecture/luong-xep-lich-thi.html#buoc-W14) | **Kiểm tra gói lưu** · Máy chủ nhận kết quả từ tiến trình con. | SchedulingService chờ tiến trình con kết thúc, đặt trạng thái đợt và lập gói lưu. HistoryService đối chiếu số lượt, thuật toán và seed. Repository tính SHA-256 để chống lưu trùng. | Gói lưu cho MongoDB. | [history.service.ts](../src/backend/src/modules/history/history.service.ts) |
| [W15](architecture/luong-xep-lich-thi.html#buoc-W15) | **Ghi vào MongoDB** · Gói dữ liệu cùng danh sách lượt đã sắp. | HistoryRepository ghi đợt vào native_history và các lượt vào native_runs trong cùng giao dịch. Mỗi lượt có batchId bằng mã đợt và ordinal bắt đầu từ 0. | Xác nhận giao dịch hoặc thông báo chưa lưu. | [history.repository.ts](../src/backend/src/modules/history/history.repository.ts) |
| [W16](architecture/luong-xep-lich-thi.html#buoc-W16) | **Trả kết quả cuối** · Kết quả xếp lịch và kết quả ghi dữ liệu. | NestJS phát result kèm saved. Nếu lưu lỗi, React giữ pendingSave để gửi lại qua POST /api/storage/retry-save. Lần thử lại kiểm tra lịch, số ca và điểm. | Bước 21 gửi kết quả cuối trên cùng phản hồi HTTP. React kiểm tra trạng thái lưu ở 28 và chọn màn hình ở 29. | [scheduling.service.ts](../src/backend/src/modules/scheduling/scheduling.service.ts) |

## 29–32 · Xem và xuất lịch

| Bước | Thao tác và dữ liệu vào | Xử lý | Kết quả | Tệp chính |
|---|---|---|---|---|
| [29](architecture/luong-xep-lich-thi.html#buoc-29) | **Hiển thị lịch hợp lệ** · result chứa runs, status, saved và pendingSave. | Results hiển thị lịch hợp lệ theo bảng hoặc ngày. Biểu đồ nhận bốn số đếm từ Engine. Với lịch cũ chưa lưu các số đếm, giao diện chỉ hiện tổng điểm đã ghi. | Trang kết quả hoặc thông báo chưa tìm được lịch. | [useScheduling.ts](../src/frontend/src/features/scheduling/useScheduling.ts) |
| [30](architecture/luong-xep-lich-thi.html#buoc-30) | **So sánh phương án** · Các lượt đã được sắp thứ tự ở bước W13. | Giao diện cho đổi phương án, lọc theo môn, ca hoặc phòng và so sánh điểm phạt. | Lịch đang chọn và bản dữ liệu đi cùng để xuất tệp. | [ComparePage.tsx](../src/frontend/src/features/results/ComparePage.tsx) |
| [31](architecture/luong-xep-lich-thi.html#buoc-31) | **Xuất tệp nếu cần** · Lịch được chọn, catalog, trọng số, phòng đã chọn và cờ byRoom. | exportCsv gửi POST /api/export/csv. ExportController gọi ExportService kiểm tra lịch qua EngineClient. Máy chủ đối chiếu các số đếm nếu có rồi trả CSV UTF-8 có BOM. | Với bộ mẫu có 6 dòng môn và 7 dòng phân phòng. | [exportCsv.ts](../src/frontend/src/features/results/exportCsv.ts) |
| [32](architecture/luong-xep-lich-thi.html#buoc-32) | **Tra cứu từng đợt** · Người dùng mở Lịch sử đã lưu hoặc chọn một lịch gần đây ở Tổng quan. | GET /api/history liệt kê các đợt. Khi chọn Dữ liệu hoặc Xem lịch, useHistory gọi GET /api/history/{id}. NestJS đọc đợt và xác minh các lượt theo batchId và ordinal. | Dữ liệu mở cả đợt đã dừng. Xem lịch cần ít nhất một lượt hợp lệ. Bản nháp đang soạn vẫn được giữ. | [useHistory.ts](../src/frontend/src/features/history/useHistory.ts) |

<a id="muc-b"></a>

# Phụ lục B. Danh mục tệp và trách nhiệm

Danh mục gồm 297 tệp mã nguồn, cấu hình, tài nguyên, kiểm thử và tài liệu. Ghép tiêu đề nhóm với đường dẫn trong bảng để tìm tệp từ thư mục gốc. Cột cuối cho biết các bước sử dụng tệp trên [lưu đồ](architecture/luong-xep-lich-thi.html#thu-muc).

## Gốc

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`.env.example`](../.env.example) | Mẫu biến môi trường cho kết nối cơ sở dữ liệu và đường dẫn dữ liệu. | 01 |
| [`.gitattributes`](../.gitattributes) | Quy định cách Git xử lý định dạng và ký tự xuống dòng. | — |
| [`.gitignore`](../.gitignore) | Loại trừ thư viện đã cài, dữ liệu cục bộ và bản dựng khỏi Git. | — |
| [`Khoi-dong.cmd`](../Khoi-dong.cmd) | Kiểm tra môi trường và khởi động ExamDesk trên Windows. | 01 |
| [`README.md`](../README.md) | Chức năng và cấu trúc của dự án. | — |
| [`app.mts`](../app.mts) | Kiểm tra các gói npm và bản dựng trước khi khởi chạy máy chủ. | 01 |
| [`config.yaml`](../config.yaml) | Đặt cổng máy chủ, cổng MongoDB, số luồng giải và thời gian chờ của phiên. | 01 |
| [`eslint.config.mjs`](../eslint.config.mjs) | Quy định cách kiểm tra mã TypeScript và React. | — |
| [`package-lock.json`](../package-lock.json) | Cố định phiên bản các gói npm và phụ thuộc đi kèm. | — |
| [`package.json`](../package.json) | Khai báo gói npm và lệnh dựng, kiểm thử, huấn luyện, đánh giá. | 01 |
| [`src/README.MD`](../src/README.MD) | Vai trò và cấu trúc thư mục src. | — |
| [`src/backend/README.MD`](../src/backend/README.MD) | Vai trò và cấu trúc thư mục src/backend. | — |
| [`src/backend/tsconfig.json`](../src/backend/tsconfig.json) | Dùng NodeNext để biên dịch NestJS, bộ giải, nhập liệu, phần dùng chung và Deep RL vào dist/. TypeScript tự chọn cách tìm mô-đun theo NodeNext. | — |
| [`src/backend/tsconfig.test.json`](../src/backend/tsconfig.test.json) | Kế thừa kiểm tra kiểu nghiêm ngặt của backend. Jest dùng CommonJS để chạy các bài thử TypeScript. Lệnh tsc kiểm tra cấu hình này không ghi tệp vào dist/. | — |

## src/shared

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`README.MD`](../src/shared/README.MD) | Vai trò và cấu trúc thư mục src/shared. | — |
| [`constants/README.MD`](../src/shared/constants/README.MD) | Vai trò và cấu trúc thư mục src/shared/constants. | — |
| [`constants/algorithms.ts`](../src/shared/constants/algorithms.ts) | Khai báo mã chín thuật toán dùng trong biểu mẫu và bộ giải. | 11 |
| [`constants/defaults.ts`](../src/shared/constants/defaults.ts) | Đặt thuật toán, seed, thời hạn, trọng số và chế độ RL ban đầu. | 11 |
| [`constants/limits.ts`](../src/shared/constants/limits.ts) | Giới hạn số môn, số lượt và độ dài tên. | 12 |
| [`contracts/README.MD`](../src/shared/contracts/README.MD) | Vai trò và cấu trúc thư mục src/shared/contracts. | — |
| [`contracts/api.types.ts`](../src/shared/contracts/api.types.ts) | Mô tả trạng thái kết nối, lỗi và ba kiểu sự kiện trên luồng NDJSON. | 03, 26 |
| [`contracts/catalog.types.ts`](../src/shared/contracts/catalog.types.ts) | Phân biệt dữ liệu nhập từ giao diện, danh mục chuẩn và kết quả đọc tệp. | 10 |
| [`contracts/history.types.ts`](../src/shared/contracts/history.types.ts) | Dữ liệu gửi khi lưu lại và thông tin tóm tắt lịch sử. | W14, 32 |
| [`contracts/index.ts`](../src/shared/contracts/index.ts) | Tập hợp các kiểu và hằng số công khai cho ba phần của ứng dụng. | 03, 10, 11, 13, 15, 32 |
| [`contracts/scheduling.types.ts`](../src/shared/contracts/scheduling.types.ts) | Cấu hình, lịch thi, số lần vi phạm từng tiêu chí và kết quả mỗi lượt. | 13 |
| [`penalty.ts`](../src/shared/penalty.ts) | Áp dụng bốn trọng số cho các số đếm đã kiểm định để bộ giải và biểu đồ dùng cùng công thức. | W8, W12, 29 |
| [`validation/README.MD`](../src/shared/validation/README.MD) | Vai trò và cấu trúc thư mục src/shared/validation. | — |
| [`validation/csv-fields.ts`](../src/shared/validation/csv-fields.ts) | Chuẩn hóa tiêu đề tiếng Việt và ánh xạ về tên trường của môn học. | 05 |
| [`validation/date.ts`](../src/shared/validation/date.ts) | Đổi ngày nhập dạng ngày/tháng/năm sang ISO và kiểm tra ngày có thật. | 07 |
| [`validation/identifiers.ts`](../src/shared/validation/identifiers.ts) | Kiểm tra mã định danh và đếm độ dài tên theo điểm mã Unicode. | 05, 08, 09 |
| [`validation/lecturer.ts`](../src/shared/validation/lecturer.ts) | Chuẩn hóa Unicode, hoa thường và khoảng trắng, giữ dấu tiếng Việt. | 11, W2 |

## .github

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`README.MD`](../.github/README.MD) | Vai trò và cấu trúc thư mục .github. | — |
| [`workflows/README.MD`](../.github/workflows/README.MD) | Vai trò và cấu trúc thư mục .github/workflows. | — |
| [`workflows/ci.yml`](../.github/workflows/ci.yml) | Tự động dựng ứng dụng và chạy các bài kiểm thử trên Windows. | — |

## config

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`README.MD`](../config/README.MD) | Vai trò và cấu trúc thư mục config. | — |
| [`manifests/README.MD`](../config/manifests/README.MD) | Vai trò và cấu trúc thư mục config/manifests. | — |
| [`manifests/split-manifest.json`](../config/manifests/split-manifest.json) | Ghi tên bộ sinh dữ liệu cùng danh sách mã nguồn cho TRAIN, VAL và TEST. | — |
| [`registry/README.MD`](../config/registry/README.MD) | Vai trò và cấu trúc thư mục config/registry. | — |
| [`registry/dqn-2a2d3b3c4805.json`](../config/registry/dqn-2a2d3b3c4805.json) | Trọng số học bằng TensorFlow.js được chọn ở tập 72 trong lần huấn luyện đi kèm dự án. | W11 |
| [`registry/dqn-3c820cb57d49.json`](../config/registry/dqn-3c820cb57d49.json) | Trọng số tham chiếu dùng trong bài kiểm tra tương đương điểm Q. | — |
| [`registry/model-manifest.json`](../config/registry/model-manifest.json) | Chỉ ra phiên bản được duyệt, kiến trúc, mã băm SHA-256, tập học được chọn và kết quả VAL. | W9 |
| [`training.json`](../config/training.json) | Đặt seed, số tập học, cỡ nhóm mẫu, tốc độ học, hệ số chiết khấu và lịch đánh giá. | — |

## docs

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`README.MD`](../docs/README.MD) | Vai trò và cấu trúc thư mục docs. | — |
| [`REPORT.docx`](../docs/REPORT.docx) | Báo cáo Word khổ A4, chữ đen trên nền trắng, có mục lục và phụ lục tra cứu. | — |
| [`REPORT.html`](../docs/REPORT.html) | Trình bày báo cáo kỹ thuật dưới dạng trang HTML. | — |
| [`REPORT.md`](../docs/REPORT.md) | Chứa nội dung báo cáo kỹ thuật dạng Markdown. | — |
| [`architecture/README.MD`](../docs/architecture/README.MD) | Vai trò và cấu trúc thư mục docs/architecture. | — |
| [`architecture/luong-xep-lich-thi.html`](../docs/architecture/luong-xep-lich-thi.html) | Hiển thị luồng xử lý và vị trí các tệp liên quan. | — |
| [`operations/README.MD`](../docs/operations/README.MD) | Vai trò và cấu trúc thư mục docs/operations. | — |
| [`operations/recovery.md`](../docs/operations/recovery.md) | Mô tả quy trình xử lý sự cố và bảo vệ dữ liệu đã lưu. | — |
| [`testing/README.MD`](../docs/testing/README.MD) | Vai trò và cấu trúc thư mục docs/testing. | — |
| [`testing/acceptance.md`](../docs/testing/acceptance.md) | Liệt kê tình huống kiểm tra chức năng và kết quả mong đợi. | — |

## scripts

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`Dung.cmd`](../scripts/Dung.cmd) | Yêu cầu máy chủ dừng phiên đang chạy trên Windows. | — |
| [`README.MD`](../scripts/README.MD) | Vai trò và cấu trúc thư mục scripts. | — |
| [`ml/README.md`](../scripts/ml/README.md) | Chức năng và cấu trúc của scripts/ml. | — |
| [`tools/README.MD`](../scripts/tools/README.MD) | Vai trò và cấu trúc thư mục scripts/tools. | — |
| [`tools/check-exports.ts`](../scripts/tools/check-exports.ts) | Đối chiếu lịch theo môn và lịch theo phòng với danh sách đăng ký, ca thi và sức chứa. | 31 |
| [`tools/convert.ts`](../scripts/tools/convert.ts) | Chuyển cặp STU/CRS thành CSV đăng ký hoặc chuyển đồ thị COL thành JSON. | — |

## src/backend/src/desktop

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`README.MD`](../src/backend/src/desktop/README.MD) | Vai trò và cấu trúc thư mục src/backend/src/desktop. | — |
| [`launcher.ts`](../src/backend/src/desktop/launcher.ts) | Kiểm tra phiên bằng PID và heartbeat. Mở lại cửa sổ của phiên cũ hoặc chọn cổng và khởi động máy chủ. In URL khi chạy với --no-browser. | 01 |
| [`window.ts`](../src/backend/src/desktop/window.ts) | Mở cửa sổ ExamDesk. Trên Windows, Koffi chọn biểu tượng theo DPI cho đúng tiến trình Edge hoặc Chrome. Nếu thiếu Koffi, trình duyệt dùng logo SVG. | 02 |

## src/backend/tests

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`README.MD`](../src/backend/tests/README.MD) | Vai trò và cấu trúc thư mục src/backend/tests. | — |
| [`e2e/README.MD`](../src/backend/tests/e2e/README.MD) | Vai trò và cấu trúc thư mục src/backend/tests/e2e. | — |
| [`e2e/api.spec.ts`](../src/backend/tests/e2e/api.spec.ts) | Kiểm tra tài liệu API, giới hạn đầu vào, truyền tiến độ, hủy đợt, phiên bản TensorFlow.js, lưu lại và xuất CSV. | — |
| [`integration/README.MD`](../src/backend/tests/integration/README.MD) | Vai trò và cấu trúc thư mục src/backend/tests/integration. | — |
| [`integration/mongo.spec.ts`](../src/backend/tests/integration/mongo.spec.ts) | Kiểm tra khởi tạo hai bộ sưu tập, lưu lại, đọc đúng đợt và hủy giao dịch khi thiếu lượt hoặc sai liên kết. | — |
| [`unit/README.MD`](../src/backend/tests/unit/README.MD) | Vai trò và cấu trúc thư mục src/backend/tests/unit. | — |
| [`unit/backend.spec.ts`](../src/backend/tests/unit/backend.spec.ts) | Thử cổng không hợp lệ, đường dẫn dữ liệu đã ghim, mã băm gói lưu, số liệu mẫu và cách xử lý ô CSV. | — |

## src/engine/src/intake

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`README.MD`](../src/engine/src/intake/README.MD) | Vai trò và cấu trúc thư mục src/engine/src/intake. | — |
| [`intake.ts`](../src/engine/src/intake/intake.ts) | Nhận yêu cầu nhập tệp hoặc kiểm tra bảng, ghép dữ liệu và trả kết quả theo cấu trúc dùng chung. | 05, 09 |
| [`parsers/README.MD`](../src/engine/src/intake/parsers/README.MD) | Vai trò và cấu trúc thư mục src/engine/src/intake/parsers. | — |
| [`parsers/csv.ts`](../src/engine/src/intake/parsers/csv.ts) | Tách cột theo dấu phẩy hoặc chấm phẩy, xử lý dấu ngoặc kép và giữ số dòng bắt đầu của từng bản ghi. | 05 |
| [`parsers/dimacs.ts`](../src/engine/src/intake/parsers/dimacs.ts) | Đọc khai báo đỉnh và cạnh trong tệp COL. Ghép cạnh xung đột vào môn hoặc tạo bản nháp khi chỉ có đồ thị. | 05 |
| [`parsers/registrations.ts`](../src/engine/src/intake/parsers/registrations.ts) | Gộp đăng ký theo môn, đối chiếu sĩ số, xử lý số đỉnh và kiểm tra dữ liệu nhập tay. | 05, 09 |
| [`parsers/resources.ts`](../src/engine/src/intake/parsers/resources.ts) | Kiểm tra ngày giờ, số giám thị, số phòng, sức chứa, phòng máy và các ca mở phòng. | 05 |
| [`parsers/stu-crs.ts`](../src/engine/src/intake/parsers/stu-crs.ts) | Đọc danh sách môn theo sinh viên từ STU rồi đối chiếu mã môn và sĩ số trong CRS. | — |
| [`validation.ts`](../src/engine/src/intake/validation.ts) | Kiểm tra mã, số nguyên và danh sách mã. Gắn nguồn, số dòng, tên trường và mã lỗi cho dữ liệu sai. | 05, 09 |

## src/engine/src/rl

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`README.MD`](../src/engine/src/rl/README.MD) | Vai trò và cấu trúc thư mục src/engine/src/rl. | — |
| [`environment/README.MD`](../src/engine/src/rl/environment/README.MD) | Vai trò và cấu trúc thư mục src/engine/src/rl/environment. | — |
| [`environment/actions.ts`](../src/engine/src/rl/environment/actions.ts) | Đề xuất các cách đổi ca, chuyển môn hoặc phân bổ lại phòng. | W10 |
| [`environment/environment.ts`](../src/engine/src/rl/environment/environment.ts) | Mã hóa 25 lựa chọn với 9 đặc trưng, che hành động sai và tính thưởng sau mỗi bước. | W10 |
| [`inference/README.MD`](../src/engine/src/rl/inference/README.MD) | Vai trò và cấu trúc thư mục src/engine/src/rl/inference. | — |
| [`inference/optimize.ts`](../src/engine/src/rl/inference/optimize.ts) | Nạp một mô hình cho mỗi đợt bật RL, chọn hành động và kiểm định lại lịch tốt nhất trước khi thay lịch gốc. | W4, W9, W11, W12 |
| [`model/README.MD`](../src/engine/src/rl/model/README.MD) | Vai trò và cấu trúc thư mục src/engine/src/rl/model. | — |
| [`model/network.ts`](../src/engine/src/rl/model/network.ts) | AttentionDqn tạo điểm Q cho từng đề xuất. observation() kiểm tra kích thước, kiểu dữ liệu và hành động dừng. | W11 |
| [`model/registry.ts`](../src/engine/src/rl/model/registry.ts) | Đọc manifest, xác minh SHA-256 và kích thước trọng số. Ghi phiên bản khi huấn luyện đạt yêu cầu. | 03, W4, W11 |
| [`training/README.MD`](../src/engine/src/rl/training/README.MD) | Vai trò và cấu trúc thư mục src/engine/src/rl/training. | — |
| [`training/agent.ts`](../src/engine/src/rl/training/agent.ts) | Chọn hành động, lưu và lấy mẫu trải nghiệm, tính mục tiêu Double DQN, cập nhật mạng bằng Adam. | — |
| [`training/dataset.ts`](../src/engine/src/rl/training/dataset.ts) | Sinh tình huống theo seed, tách nguồn TRAIN, VAL, TEST và phát hiện dữ liệu trùng. | — |
| [`training/evaluate.ts`](../src/engine/src/rl/training/evaluate.ts) | So sánh lịch gốc, chọn ngẫu nhiên, chọn tham lam, RL, SA, GA và TABU trên cùng tập TEST. | — |
| [`training/train.ts`](../src/engine/src/rl/training/train.ts) | Điều khiển các tập học, giảm dần mức khám phá, chạy VAL và giữ phiên bản tốt nhất đạt tiêu chí. | — |
| [`training/training-environment.ts`](../src/engine/src/rl/training/training-environment.ts) | Cấp tình huống TRAIN và VAL cho tác nhân, trả quan sát, điểm phạt và phần thưởng. | — |

## src/engine/src/scheduling

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`README.MD`](../src/engine/src/scheduling/README.MD) | Vai trò và cấu trúc thư mục src/engine/src/scheduling. | — |
| [`algorithms/README.MD`](../src/engine/src/scheduling/algorithms/README.MD) | Vai trò và cấu trúc thư mục src/engine/src/scheduling/algorithms. | — |
| [`algorithms/greedy.ts`](../src/engine/src/scheduling/algorithms/greedy.ts) | WP ưu tiên môn nhiều xung đột. DSATUR ưu tiên môn có nhiều ca đã bị các môn kề chiếm. FF lấy ca đầu tiên phù hợp. BF ưu tiên ca còn ít ghế. EXACT quay lui đến khi có nghiệm, cạn lựa chọn hoặc hết giờ. | W5, W6 |
| [`algorithms/local-search.ts`](../src/engine/src/scheduling/algorithms/local-search.ts) | SA có thể nhận lịch tạm thời kém hơn theo nhiệt độ. TABU hạn chế quay lại các cách gán ca vừa bỏ. | W5 |
| [`algorithms/population.ts`](../src/engine/src/scheduling/algorithms/population.ts) | GA lai và biến đổi các lịch tốt. ACO tăng mức ưu tiên cho cặp môn và ca xuất hiện trong lịch có điểm thấp. | W5 |
| [`algorithms/random.ts`](../src/engine/src/scheduling/algorithms/random.ts) | Sinh dãy số giả ngẫu nhiên theo seed để tái lập kết quả các lượt trước khi chuyển sang TypeScript. | W5, W10 |
| [`algorithms/registry.ts`](../src/engine/src/scheduling/algorithms/registry.ts) | Chọn thuật toán, giới hạn EXACT ở 16 môn và kiểm tra lịch trước khi trả kết quả. | W4, W5, W8 |
| [`graph/README.MD`](../src/engine/src/scheduling/graph/README.MD) | Vai trò và cấu trúc thư mục src/engine/src/scheduling/graph. | — |
| [`graph/bounds.ts`](../src/engine/src/scheduling/graph/bounds.ts) | Phát hiện xung đột ca bắt buộc, thiếu tài nguyên và nhóm môn có quá ít ca cho phép. | W3 |
| [`graph/conflicts.ts`](../src/engine/src/scheduling/graph/conflicts.ts) | Tạo cạnh giữa các môn có sinh viên chung, cùng giảng viên hoặc xung đột khai báo. Chỉ sinh viên chung tạo trọng số. | W2, W6 |
| [`problem.ts`](../src/engine/src/scheduling/problem.ts) | Chuẩn hóa ca theo thời gian, tính sĩ số, lập đồ thị và xác định các ca phù hợp cho từng môn. | W2, W3 |
| [`rooms/README.MD`](../src/engine/src/scheduling/rooms/README.MD) | Vai trò và cấu trúc thư mục src/engine/src/scheduling/rooms. | — |
| [`rooms/allocate.ts`](../src/engine/src/scheduling/rooms/allocate.ts) | Thử các tổ hợp phòng, ưu tiên môn cần máy và phân bổ số ghế cho từng phòng. | W7 |
| [`rooms/capacity.ts`](../src/engine/src/scheduling/rooms/capacity.ts) | Tính số phòng được mở, tổng ghế và ghế phòng máy sau khi áp dụng định mức giám thị. | W3, W7 |
| [`scoring/README.MD`](../src/engine/src/scheduling/scoring/README.MD) | Vai trò và cấu trúc thư mục src/engine/src/scheduling/scoring. | — |
| [`scoring/penalty.ts`](../src/engine/src/scheduling/scoring/penalty.ts) | Tính phạt cho cặp môn thi liên tiếp, thi cùng ngày, số phòng và số tòa nhà dùng thêm. | W8, W12 |
| [`validation/README.MD`](../src/engine/src/scheduling/validation/README.MD) | Vai trò và cấu trúc thư mục src/engine/src/scheduling/validation. | — |
| [`validation/solver-schema.ts`](../src/engine/src/scheduling/validation/solver-schema.ts) | Định nghĩa kiểu đầu vào và kiểm tra giới hạn cấu hình, mã, thời lượng, ca, phòng và đăng ký. | 17, W1 |
| [`validation/verify.ts`](../src/engine/src/scheduling/validation/verify.ts) | Kiểm tra đủ môn, đúng ca, không trùng phòng, đủ giám thị, đúng sĩ số và loại phòng. | W8, W10, W12, W16, 31 |

## src/engine/tests

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`README.MD`](../src/engine/tests/README.MD) | Vai trò và cấu trúc thư mục src/engine/tests. | — |
| [`intake/README.MD`](../src/engine/tests/intake/README.MD) | Vai trò và cấu trúc thư mục src/engine/tests/intake. | — |
| [`intake/intake.spec.ts`](../src/engine/tests/intake/intake.spec.ts) | Kiểm tra giao tiếp JSON, nhập nhiều tệp, bảng nhập tay, thông báo lỗi theo ô và danh sách 20.000 lượt đăng ký. | — |
| [`intake/parsers.spec.ts`](../src/engine/tests/intake/parsers.spec.ts) | Kiểm tra STU/CRS, DIMACS, CSV, chuyển đổi an toàn và đối chiếu kết quả xuất theo môn và phòng. | — |
| [`intake/shared.spec.ts`](../src/engine/tests/intake/shared.spec.ts) | Kiểm thử ngày nhuận, dấu tiếng Việt, mã và tên cột dùng chung. | — |
| [`rl/README.MD`](../src/engine/tests/rl/README.MD) | Vai trò và cấu trúc thư mục src/engine/tests/rl. | — |
| [`rl/dqn.spec.ts`](../src/engine/tests/rl/dqn.spec.ts) | So sánh điểm Q tham chiếu, kiểm tra mặt nạ và trạng thái sai, mục tiêu Double DQN, chu kỳ đồng bộ và giải phóng tensor. | — |
| [`scheduling/README.MD`](../src/engine/tests/scheduling/README.MD) | Vai trò và cấu trúc thư mục src/engine/tests/scheduling. | — |
| [`scheduling/integration/README.MD`](../src/engine/tests/scheduling/integration/README.MD) | Vai trò và cấu trúc thư mục src/engine/tests/scheduling/integration. | — |
| [`scheduling/integration/worker.spec.ts`](../src/engine/tests/scheduling/integration/worker.spec.ts) | Kiểm tra giao tiếp UTF-8, số lượt, thứ tự tiến độ và phản hồi khi cấu hình hoặc dữ liệu sai. | — |
| [`scheduling/unit/README.MD`](../src/engine/tests/scheduling/unit/README.MD) | Vai trò và cấu trúc thư mục src/engine/tests/scheduling/unit. | — |
| [`scheduling/unit/parity.spec.ts`](../src/engine/tests/scheduling/unit/parity.spec.ts) | So sánh mã băm của lịch, phân phòng và điểm phạt với 42 kết quả tham chiếu cho mỗi thuật toán. | W8 |
| [`scheduling/unit/policy.spec.ts`](../src/engine/tests/scheduling/unit/policy.spec.ts) | Kiểm tra hành động dừng, mô hình hỏng, thời hạn và điều kiện chấp nhận lịch mới. | — |
| [`scheduling/unit/schedule.spec.ts`](../src/engine/tests/scheduling/unit/schedule.spec.ts) | Kiểm tra xung đột, thời lượng, giới hạn thời gian, ghép phòng và đối chiếu EXACT với vét cạn. | — |

## src/backend/src

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`README.MD`](../src/backend/src/README.MD) | Vai trò và cấu trúc thư mục src/backend/src. | — |
| [`app.module.ts`](../src/backend/src/app.module.ts) | Ghép năm mô-đun nghiệp vụ, bộ kiểm tra DTO, bộ lọc lỗi và interceptor. | 14 |
| [`common/README.MD`](../src/backend/src/common/README.MD) | Vai trò và cấu trúc thư mục src/backend/src/common. | — |
| [`common/api-exception.filter.ts`](../src/backend/src/common/api-exception.filter.ts) | Chuyển ngoại lệ NestJS thành phản hồi lỗi thống nhất. | 14 |
| [`common/local.middleware.ts`](../src/backend/src/common/local.middleware.ts) | Kiểm tra Host và Origin, tắt bộ nhớ đệm cho yêu cầu cục bộ. | 14 |
| [`common/request.dto.ts`](../src/backend/src/common/request.dto.ts) | Kiểm tra cấu trúc danh mục và cấu hình dùng chung cho xếp lịch, lưu lại và xuất tệp. | 15, W14 |
| [`common/response.interceptor.ts`](../src/backend/src/common/response.interceptor.ts) | ResponsePolicy gắn mã yêu cầu và tiêu đề X-Content-Type-Options cho phản hồi. | 14, 15 |
| [`config/README.MD`](../src/backend/src/config/README.MD) | Vai trò và cấu trúc thư mục src/backend/src/config. | — |
| [`config/settings.ts`](../src/backend/src/config/settings.ts) | Đọc config.yaml, biến môi trường, đường dẫn bản build và thư mục dữ liệu. | 01, 18, W4 |
| [`infrastructure/README.MD`](../src/backend/src/infrastructure/README.MD) | Vai trò và cấu trúc thư mục src/backend/src/infrastructure. | — |
| [`infrastructure/database/README.MD`](../src/backend/src/infrastructure/database/README.MD) | Vai trò và cấu trúc thư mục src/backend/src/infrastructure/database. | — |
| [`infrastructure/database/database.module.ts`](../src/backend/src/infrastructure/database/database.module.ts) | Cung cấp một MongoStore cho các mô-đun cần dùng dữ liệu. | 03, W15 |
| [`infrastructure/database/mongo.service.ts`](../src/backend/src/infrastructure/database/mongo.service.ts) | Chọn kho ngoài hoặc MongoDB cục bộ, kiểm tra replica set, khởi tạo hai bộ sưu tập và đóng tiến trình do ứng dụng quản lý. | 03, W15 |
| [`infrastructure/engine/README.MD`](../src/backend/src/infrastructure/engine/README.MD) | Vai trò và cấu trúc thư mục src/backend/src/infrastructure/engine. | — |
| [`infrastructure/engine/engine-client.service.ts`](../src/backend/src/infrastructure/engine/engine-client.service.ts) | Mở tiến trình con cho nhập liệu, giải và kiểm định. Đọc trạng thái phiên bản RL. | 05, 09, 18, 19, W16, 20, 31 |
| [`infrastructure/engine/engine.module.ts`](../src/backend/src/infrastructure/engine/engine.module.ts) | Đăng ký EngineClient để NestJS có thể tiêm phụ thuộc. | 05, 14 |
| [`main.ts`](../src/backend/src/main.ts) | Tạo NestJS trên Express, cấu hình middleware, JSON, Swagger và tệp tĩnh. Mở cửa sổ sau khi máy chủ lắng nghe nếu chạy ở chế độ ứng dụng. Theo dõi điều kiện dừng phiên. | 02, 14 |
| [`modules/README.MD`](../src/backend/src/modules/README.MD) | Vai trò và cấu trúc thư mục src/backend/src/modules. | — |
| [`modules/catalog/README.MD`](../src/backend/src/modules/catalog/README.MD) | Vai trò và cấu trúc thư mục src/backend/src/modules/catalog. | — |
| [`modules/catalog/catalog.controller.ts`](../src/backend/src/modules/catalog/catalog.controller.ts) | Xử lý GET /api/sample và POST /api/intake/parse, /api/intake/validate. | 04, 05, 09 |
| [`modules/catalog/catalog.dto.ts`](../src/backend/src/modules/catalog/catalog.dto.ts) | Mô tả tệp cần đọc và các dòng cần kiểm tra. | 05, 09 |
| [`modules/catalog/catalog.module.ts`](../src/backend/src/modules/catalog/catalog.module.ts) | Đăng ký controller, service và các phụ thuộc của nhóm catalog. | 04, 05 |
| [`modules/catalog/catalog.service.ts`](../src/backend/src/modules/catalog/catalog.service.ts) | Tạo dữ liệu mẫu và gọi EngineClient để đọc, kiểm tra dữ liệu nhập. | 04, 05, 09 |
| [`modules/export/README.MD`](../src/backend/src/modules/export/README.MD) | Vai trò và cấu trúc thư mục src/backend/src/modules/export. | — |
| [`modules/export/export.controller.ts`](../src/backend/src/modules/export/export.controller.ts) | Nhận POST /api/export/csv và đặt tên tệp tải xuống. | 31 |
| [`modules/export/export.dto.ts`](../src/backend/src/modules/export/export.dto.ts) | Nhận một lịch và tùy chọn xuất theo phòng hoặc môn. | 31 |
| [`modules/export/export.module.ts`](../src/backend/src/modules/export/export.module.ts) | Đăng ký controller, service và các phụ thuộc của nhóm export. | 31 |
| [`modules/export/export.service.ts`](../src/backend/src/modules/export/export.service.ts) | Kiểm định lịch, bảo vệ ô CSV và tách dữ liệu theo môn hoặc phòng. | 31 |
| [`modules/history/README.MD`](../src/backend/src/modules/history/README.MD) | Vai trò và cấu trúc thư mục src/backend/src/modules/history. | — |
| [`modules/history/history.controller.ts`](../src/backend/src/modules/history/history.controller.ts) | Danh sách lịch sử, mở đợt, xóa đợt và thử lưu lại. | W16, 32 |
| [`modules/history/history.dto.ts`](../src/backend/src/modules/history/history.dto.ts) | Kiểm tra mã đợt, cấu hình, danh sách lượt và trạng thái khi lưu lại. | W16 |
| [`modules/history/history.module.ts`](../src/backend/src/modules/history/history.module.ts) | Đăng ký controller, service và các phụ thuộc của nhóm history. | 14, W14, 32 |
| [`modules/history/history.repository.ts`](../src/backend/src/modules/history/history.repository.ts) | Lưu mỗi đợt cùng các lượt trong một giao dịch. Sắp lịch sử mới nhất trước, kiểm tra số lượt, mã đợt và thứ tự khi mở, lưu lại hoặc xóa. | W14, W15, 32 |
| [`modules/history/history.schema.ts`](../src/backend/src/modules/history/history.schema.ts) | Khai báo native_history và native_runs, gồm chi tiết điểm phạt tùy chọn cho lịch mới. | 03, W15, 32 |
| [`modules/history/history.service.ts`](../src/backend/src/modules/history/history.service.ts) | Đối chiếu cấu hình, lượt và trạng thái. Khi nhận gói lưu lại từ React, kiểm tra lịch và điểm trước khi ghi. | W14, W16, 32 |
| [`modules/scheduling/README.MD`](../src/backend/src/modules/scheduling/README.MD) | Vai trò và cấu trúc thư mục src/backend/src/modules/scheduling. | — |
| [`modules/scheduling/scheduling.controller.ts`](../src/backend/src/modules/scheduling/scheduling.controller.ts) | Nhận yêu cầu chạy hoặc hủy, trả từng sự kiện theo định dạng NDJSON. | 15, W16, 21, 22, 23 |
| [`modules/scheduling/scheduling.dto.ts`](../src/backend/src/modules/scheduling/scheduling.dto.ts) | Nhận danh mục kèm cấu hình giải tùy chọn. | 15 |
| [`modules/scheduling/scheduling.module.ts`](../src/backend/src/modules/scheduling/scheduling.module.ts) | Đăng ký controller, service và các phụ thuộc của nhóm scheduling. | 14, 15 |
| [`modules/scheduling/scheduling.service.ts`](../src/backend/src/modules/scheduling/scheduling.service.ts) | Kiểm tra giới hạn lượt, mở bộ giải, phát tiến độ, xử lý hủy và chuyển kết quả tới HistoryService. | 03, 15, 16, 17, 18, 19, W13, W14, W16, 20, 21, 22, 28 |
| [`modules/session/README.MD`](../src/backend/src/modules/session/README.MD) | Vai trò và cấu trúc thư mục src/backend/src/modules/session. | — |
| [`modules/session/session.controller.ts`](../src/backend/src/modules/session/session.controller.ts) | Khởi tạo phiên, nhận nhịp hoạt động, ghi nhận đóng cửa sổ và yêu cầu dừng. | 03 |
| [`modules/session/session.module.ts`](../src/backend/src/modules/session/session.module.ts) | Đăng ký controller, service và các phụ thuộc của nhóm session. | 03 |
| [`modules/session/session.service.ts`](../src/backend/src/modules/session/session.service.ts) | Trả tên kho, trạng thái MongoDB và RL. Theo dõi heartbeat, đóng cửa sổ và xử lý yêu cầu dừng. | 03 |

## src/frontend/src

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`README.MD`](../src/frontend/src/README.MD) | Vai trò và cấu trúc thư mục src/frontend/src. | — |
| [`app/App.tsx`](../src/frontend/src/app/App.tsx) | Ghép bộ cung cấp dữ liệu với khung chính của ứng dụng. | 02 |
| [`app/Header.tsx`](../src/frontend/src/app/Header.tsx) | Hiển thị bước hiện tại, đổi giao diện và chuyển thao tác đến hook phù hợp. | 02, 12, 22, 31 |
| [`app/Layout.tsx`](../src/frontend/src/app/Layout.tsx) | Chọn màn hình theo trạng thái hiện tại và quản lý hộp thoại, thông báo. | 02, 06, 12, 13, 22, 31 |
| [`app/Providers.tsx`](../src/frontend/src/app/Providers.tsx) | Tạo QueryClient cho TanStack Query và bọc ứng dụng trong QueryClientProvider. | 02 |
| [`app/README.MD`](../src/frontend/src/app/README.MD) | Vai trò và cấu trúc thư mục src/frontend/src/app. | — |
| [`app/Sidebar.tsx`](../src/frontend/src/app/Sidebar.tsx) | Điều hướng, hiển thị số dòng lỗi và trạng thái MongoDB, Deep RL. | 02 |
| [`app/navigate.ts`](../src/frontend/src/app/navigate.ts) | Mở dữ liệu mẫu, chuẩn bị danh mục và điều hướng sang màn hình xếp lịch. | 04, 06 |
| [`app/navigation.ts`](../src/frontend/src/app/navigation.ts) | Khai báo View, EditorView, Upload, nhãn màn hình, nhãn thuật toán và các mẫu tệp. Xuất lại kiểu dòng nhập từ phần dùng chung. | 02, 11 |
| [`app/session.api.ts`](../src/frontend/src/app/session.api.ts) | Gửi lệnh khởi tạo, duy trì phiên và thông báo khi đóng cửa sổ. | 03 |
| [`app/useExam.ts`](../src/frontend/src/app/useExam.ts) | Ghép các hook phiên, điều khiển xếp lịch, thử lưu và xuất CSV cho Layout. | 12 |
| [`app/useSession.ts`](../src/frontend/src/app/useSession.ts) | Đọc trạng thái phiên từ POST /api/init. | 03 |
| [`app/useWindowEvents.ts`](../src/frontend/src/app/useWindowEvents.ts) | Đăng ký phím tắt, nhịp duy trì cửa sổ và dọn sự kiện khi đóng. | 03, 22 |
| [`components/README.MD`](../src/frontend/src/components/README.MD) | Vai trò và cấu trúc thư mục src/frontend/src/components. | — |
| [`components/ui/README.MD`](../src/frontend/src/components/ui/README.MD) | Vai trò và cấu trúc thư mục src/frontend/src/components/ui. | — |
| [`components/ui/badge.tsx`](../src/frontend/src/components/ui/badge.tsx) | Nhãn trạng thái và phím tắt hiển thị trên giao diện. | 02 |
| [`components/ui/button.tsx`](../src/frontend/src/components/ui/button.tsx) | Nút bấm với các kiểu hiển thị, kích thước và thuộc tính HTML. | 02 |
| [`components/ui/card.tsx`](../src/frontend/src/components/ui/card.tsx) | Thẻ nội dung, tiêu đề, vùng phụ và ô biểu tượng. | 02 |
| [`components/ui/cn.ts`](../src/frontend/src/components/ui/cn.ts) | Ghép các tên lớp CSS, hỗ trợ danh sách lồng nhau và giá trị có điều kiện. | 02 |
| [`components/ui/dialog.tsx`](../src/frontend/src/components/ui/dialog.tsx) | Hộp thoại, thông báo và trạng thái chưa có dữ liệu. | 02 |
| [`components/ui/index.ts`](../src/frontend/src/components/ui/index.ts) | Tập hợp các thành phần xuất ra từ thư mục. | 02 |
| [`components/ui/input.tsx`](../src/frontend/src/components/ui/input.tsx) | Ô nhập, tìm kiếm, danh sách chọn, vùng văn bản, nhãn và hộp kiểm. | 06 |
| [`features/README.MD`](../src/frontend/src/features/README.MD) | Vai trò và cấu trúc thư mục src/frontend/src/features. | — |
| [`features/catalog/Editor.config.ts`](../src/frontend/src/features/catalog/Editor.config.ts) | Định nghĩa cột và trường mã của ba bảng nhập liệu. | 06 |
| [`features/catalog/Editor.tsx`](../src/frontend/src/features/catalog/Editor.tsx) | Chỉnh bảng môn, ca hoặc phòng theo chế độ đang chọn. | 06, 08 |
| [`features/catalog/EditorIssues.tsx`](../src/frontend/src/features/catalog/EditorIssues.tsx) | Lọc lỗi theo bảng và chuyển con trỏ tới dòng cần sửa. | 06 |
| [`features/catalog/EditorTable.tsx`](../src/frontend/src/features/catalog/EditorTable.tsx) | Hiển thị các dòng trong trang hiện tại và tô ô sai. | 06 |
| [`features/catalog/EditorToolbar.tsx`](../src/frontend/src/features/catalog/EditorToolbar.tsx) | Chọn công cụ cho từng bảng, thêm dòng hoặc xem cảnh báo. | 06 |
| [`features/catalog/Planner.tsx`](../src/frontend/src/features/catalog/Planner.tsx) | Sinh nhiều ca từ ngày đầu, số ngày, các mốc giờ, số phòng và giám thị. | 06 |
| [`features/catalog/README.MD`](../src/frontend/src/features/catalog/README.MD) | Vai trò và cấu trúc thư mục src/frontend/src/features/catalog. | — |
| [`features/catalog/catalog.api.ts`](../src/frontend/src/features/catalog/catalog.api.ts) | Lấy mẫu và gửi tệp hoặc bảng đăng ký cho NestJS kiểm tra. | 04, 05, 09 |
| [`features/catalog/catalog.service.ts`](../src/frontend/src/features/catalog/catalog.service.ts) | prepare() kiểm tra bản nháp, chuẩn hóa ca và phòng rồi yêu cầu kiểm tra môn. imported() ghép dữ liệu từ tệp vào bản nháp. | 06, 07, 08, 09, 10 |
| [`features/catalog/useEditor.ts`](../src/frontend/src/features/catalog/useEditor.ts) | Quản lý dòng đang chọn, tìm kiếm, phân trang và cập nhật bản nháp. | 06 |
| [`features/dashboard/DashboardPage.tsx`](../src/frontend/src/features/dashboard/DashboardPage.tsx) | Tổng quan, chạy mẫu, hướng dẫn và danh sách đăng ký. | 04 |
| [`features/dashboard/Enrollments.tsx`](../src/frontend/src/features/dashboard/Enrollments.tsx) | Xem tổng đăng ký và sĩ số của từng môn. | 04 |
| [`features/dashboard/Help.tsx`](../src/frontend/src/features/dashboard/Help.tsx) | Hướng dẫn thao tác và cách dùng bộ dữ liệu mẫu. | 04 |
| [`features/dashboard/README.MD`](../src/frontend/src/features/dashboard/README.MD) | Vai trò và cấu trúc thư mục src/frontend/src/features/dashboard. | — |
| [`features/dashboard/Recent.tsx`](../src/frontend/src/features/dashboard/Recent.tsx) | Hiển thị các lần chạy gần đây trên trang tổng quan. | 04 |
| [`features/dashboard/counts.ts`](../src/frontend/src/features/dashboard/counts.ts) | Đếm sĩ số dựa trên số đã khai báo hoặc mã sinh viên duy nhất. | 04 |
| [`features/history/HistoryPage.tsx`](../src/frontend/src/features/history/HistoryPage.tsx) | Hiển thị tên kho, dữ liệu đầu vào, cấu hình và kết quả theo mã đợt. Cho phép xem lịch hợp lệ hoặc xác nhận xóa đợt. | 32 |
| [`features/history/README.MD`](../src/frontend/src/features/history/README.MD) | Vai trò và cấu trúc thư mục src/frontend/src/features/history. | — |
| [`features/history/history.api.ts`](../src/frontend/src/features/history/history.api.ts) | Gửi yêu cầu liệt kê, đọc, xóa và thử lưu lại đợt thi. | W16, 32 |
| [`features/history/useHistory.ts`](../src/frontend/src/features/history/useHistory.ts) | Tải danh sách đợt, mở dữ liệu hoặc lịch đã lưu, xóa đợt và làm mới danh sách. | 32 |
| [`features/history/useRetrySave.ts`](../src/frontend/src/features/history/useRetrySave.ts) | Thử lưu từng đợt còn chờ rồi làm mới lịch sử và trạng thái kết nối. | W16 |
| [`features/import/FileEditor.tsx`](../src/frontend/src/features/import/FileEditor.tsx) | Hiển thị từng dòng tệp gốc và bản xem trước, cho phép sửa nội dung. | 05 |
| [`features/import/ImportPage.config.ts`](../src/frontend/src/features/import/ImportPage.config.ts) | Nhãn, định dạng và màu nhận diện của bốn vùng nhập tệp. | 05 |
| [`features/import/ImportPage.tsx`](../src/frontend/src/features/import/ImportPage.tsx) | Chọn tệp nguồn và xem mẫu để nhập môn, ca, phòng, xung đột. | 04, 05 |
| [`features/import/IssueList.tsx`](../src/frontend/src/features/import/IssueList.tsx) | Lọc lỗi của các tệp đã chọn theo mức độ và chuyển tới dòng liên quan. | 05 |
| [`features/import/README.MD`](../src/frontend/src/features/import/README.MD) | Vai trò và cấu trúc thư mục src/frontend/src/features/import. | — |
| [`features/import/Templates.tsx`](../src/frontend/src/features/import/Templates.tsx) | Tải mẫu môn, đăng ký, ca và phòng dưới dạng CSV. | 05 |
| [`features/import/useFileReview.ts`](../src/frontend/src/features/import/useFileReview.ts) | Điều phối xem trước, chọn dòng và sửa tệp trước khi nhập. | 05 |
| [`features/import/useImport.ts`](../src/frontend/src/features/import/useImport.ts) | Đọc và phân loại tệp, giữ bản chờ, gọi API nhập dữ liệu rồi đưa kết quả vào bảng. | 04, 05 |
| [`features/results/ComparePage.tsx`](../src/frontend/src/features/results/ComparePage.tsx) | So sánh các lượt theo số ca, điểm phạt và thời gian thực hiện. | 30 |
| [`features/results/README.MD`](../src/frontend/src/features/results/README.MD) | Vai trò và cấu trúc thư mục src/frontend/src/features/results. | — |
| [`features/results/ResultsPage.tsx`](../src/frontend/src/features/results/ResultsPage.tsx) | Xem lịch, phân phòng và biểu đồ. Thành phần Compare so sánh các lượt. | 29, 30 |
| [`features/results/ScheduleBoard.tsx`](../src/frontend/src/features/results/ScheduleBoard.tsx) | Nhóm các môn theo ngày và ca trên bảng lịch. | 29 |
| [`features/results/ScheduleTable.tsx`](../src/frontend/src/features/results/ScheduleTable.tsx) | Trình bày lịch theo từng dòng môn, ca và phân bổ phòng. | 29 |
| [`features/results/charts/BenchmarkComparisonCharts.tsx`](../src/frontend/src/features/results/charts/BenchmarkComparisonCharts.tsx) | So sánh thời gian, điểm trước và sau tinh chỉnh của các lượt. | 30 |
| [`features/results/charts/README.MD`](../src/frontend/src/features/results/charts/README.MD) | Vai trò và cấu trúc thư mục src/frontend/src/features/results/charts. | — |
| [`features/results/charts/RoomAndPenaltyVisual.tsx`](../src/frontend/src/features/results/charts/RoomAndPenaltyVisual.tsx) | Hiện mức dùng ghế và bốn khoản phạt từ số đếm của Engine. Lịch cũ vẫn xem được tổng điểm. | 29 |
| [`features/results/charts/SlotLoadChart.tsx`](../src/frontend/src/features/results/charts/SlotLoadChart.tsx) | Tổng hợp sĩ số và sức chứa đã mở theo từng ca. | 29, 30 |
| [`features/results/exportCsv.ts`](../src/frontend/src/features/results/exportCsv.ts) | Chọn đúng lượt thành công rồi yêu cầu máy chủ tạo CSV. | 31 |
| [`features/results/results.api.ts`](../src/frontend/src/features/results/results.api.ts) | Gửi lịch kèm cấu hình và tải dữ liệu nhị phân theo tên tệp từ máy chủ. | 31 |
| [`features/results/useResults.tsx`](../src/frontend/src/features/results/useResults.tsx) | Lọc môn, ca, phòng và tính dữ liệu để trình bày lịch. | 29 |
| [`features/scheduling/README.MD`](../src/frontend/src/features/scheduling/README.MD) | Vai trò và cấu trúc thư mục src/frontend/src/features/scheduling. | — |
| [`features/scheduling/SchedulingPage.tsx`](../src/frontend/src/features/scheduling/SchedulingPage.tsx) | Chọn thuật toán, seed, giới hạn thời gian và Deep RL. Hiển thị tiến độ trong khi chạy. | 11, 27 |
| [`features/scheduling/scheduling.api.ts`](../src/frontend/src/features/scheduling/scheduling.api.ts) | Mở luồng xếp lịch hoặc gửi yêu cầu hủy đợt hiện tại. | 13, 22 |
| [`features/scheduling/summarize.ts`](../src/frontend/src/features/scheduling/summarize.ts) | Đếm cạnh xung đột, số chỗ và nhu cầu phòng máy trước khi chạy. | 11 |
| [`features/scheduling/useScheduling.ts`](../src/frontend/src/features/scheduling/useScheduling.ts) | Kiểm tra cấu hình và xử lý từng sự kiện tiến độ, lỗi và kết quả. | 12, 13, W16, 22, 24, 26, 27, 28, 29 |
| [`features/validation/DraftIssues.tsx`](../src/frontend/src/features/validation/DraftIssues.tsx) | Hiện lỗi của bảng và dẫn tới ô cần sửa. | 06 |
| [`features/validation/FileIssues.tsx`](../src/frontend/src/features/validation/FileIssues.tsx) | Xem lỗi theo từng tệp, bản xem trước và nội dung nguồn. | 05 |
| [`features/validation/HealthOverview.tsx`](../src/frontend/src/features/validation/HealthOverview.tsx) | Tóm tắt mức sẵn sàng, số lỗi và cảnh báo của bộ dữ liệu. | 05 |
| [`features/validation/README.MD`](../src/frontend/src/features/validation/README.MD) | Vai trò và cấu trúc thư mục src/frontend/src/features/validation. | — |
| [`features/validation/ValidationPage.config.ts`](../src/frontend/src/features/validation/ValidationPage.config.ts) | Nhãn của bốn loại tệp tại màn hình kiểm tra. | 05 |
| [`features/validation/ValidationPage.tsx`](../src/frontend/src/features/validation/ValidationPage.tsx) | Hiển thị lỗi, cảnh báo và vị trí dữ liệu cần sửa. | 05, 06 |
| [`features/validation/auto-fix.ts`](../src/frontend/src/features/validation/auto-fix.ts) | Chuẩn hóa một số trường có thể sửa an toàn trên tệp hoặc bản nháp. | 05 |
| [`features/validation/csv.ts`](../src/frontend/src/features/validation/csv.ts) | Đọc CSV theo dòng vật lý, kiểm tra danh sách mã và thoát ký tự đặc biệt. | — |
| [`features/validation/diagnostics.ts`](../src/frontend/src/features/validation/diagnostics.ts) | Tập hợp các hàm kiểm tra, xem trước, sửa và xuất lỗi. | 05, 06 |
| [`features/validation/draft/README.MD`](../src/frontend/src/features/validation/draft/README.MD) | Vai trò và cấu trúc thư mục src/frontend/src/features/validation/draft. | — |
| [`features/validation/draft/conflicts.ts`](../src/frontend/src/features/validation/draft/conflicts.ts) | Phát hiện xung đột đăng ký, giảng viên, ca cố định và thiếu chỗ. | 06 |
| [`features/validation/draft/courses.ts`](../src/frontend/src/features/validation/draft/courses.ts) | Kiểm tra mã, tên, sĩ số, đăng ký và miền ca của mỗi môn. | 06 |
| [`features/validation/draft/index.ts`](../src/frontend/src/features/validation/draft/index.ts) | Tổng hợp lỗi theo bảng, hàng, ô và thống kê khả năng xếp lịch. | 06 |
| [`features/validation/draft/rooms.ts`](../src/frontend/src/features/validation/draft/rooms.ts) | Tính giới hạn ghế theo phòng, số giám thị và từng ca. | 06 |
| [`features/validation/draft/slots.ts`](../src/frontend/src/features/validation/draft/slots.ts) | Kiểm tra ngày, giờ, mã ca và số lượng ca từng ngày. | 06 |
| [`features/validation/export.ts`](../src/frontend/src/features/validation/export.ts) | Tạo CSV báo cáo lỗi đầu vào và cảnh báo. | 05 |
| [`features/validation/preview.ts`](../src/frontend/src/features/validation/preview.ts) | Tạo bảng xem trước, giữ số dòng của tệp gốc. | 05 |
| [`features/validation/selectors.ts`](../src/frontend/src/features/validation/selectors.ts) | Chia sẻ báo cáo cho cùng bản nháp và tệp, tính lại khi dữ liệu thay đổi. | 05, 06 |
| [`features/validation/staged/README.MD`](../src/frontend/src/features/validation/staged/README.MD) | Vai trò và cấu trúc thư mục src/frontend/src/features/validation/staged. | — |
| [`features/validation/staged/courses.ts`](../src/frontend/src/features/validation/staged/courses.ts) | Kiểm tra tiêu đề CSV và đối chiếu môn với đăng ký sinh viên. | 05 |
| [`features/validation/staged/graph.ts`](../src/frontend/src/features/validation/staged/graph.ts) | Kiểm tra dạng DIMACS và số đỉnh đối chiếu với số môn. | 05 |
| [`features/validation/staged/index.ts`](../src/frontend/src/features/validation/staged/index.ts) | Thu thập lỗi theo tệp và cảnh báo khi không có phòng máy phù hợp. | 05 |
| [`features/validation/staged/rooms.ts`](../src/frontend/src/features/validation/staged/rooms.ts) | Kiểm tra phòng, tòa nhà, sức chứa và danh sách ca mở. | 05 |
| [`features/validation/staged/slots.ts`](../src/frontend/src/features/validation/staged/slots.ts) | Lập danh sách mã ca hợp lệ trước khi kiểm tra các tệp khác. | 05 |
| [`features/validation/useValidation.ts`](../src/frontend/src/features/validation/useValidation.ts) | Điều phối lọc lỗi, xem trước, tự sửa và xuất báo cáo kiểm tra. | 05 |
| [`features/validation/validation.types.ts`](../src/frontend/src/features/validation/validation.types.ts) | Khai báo kiểu lỗi, báo cáo và ngữ cảnh cho từng phép kiểm tra. | 05 |
| [`main.tsx`](../src/frontend/src/main.tsx) | Gắn React vào phần tử root và nạp phông chữ, CSS. | 02 |
| [`services/README.MD`](../src/frontend/src/services/README.MD) | Vai trò và cấu trúc thư mục src/frontend/src/services. | — |
| [`services/api.ts`](../src/frontend/src/services/api.ts) | Tập hợp các phương thức API của từng tính năng thành một đối tượng. | 03, 04, 05, 09, 13, 22, 23, 24, 25, 31, 32 |
| [`services/http-client.ts`](../src/frontend/src/services/http-client.ts) | Gọi fetch, mã hóa JSON và chuyển phản hồi HTTP lỗi thành ApiError. | 13, 23, 24 |
| [`services/stream.ts`](../src/frontend/src/services/stream.ts) | Giải mã từng đoạn UTF-8 và ghép các dòng NDJSON thành sự kiện. | 24, 25, 26 |
| [`store/README.MD`](../src/frontend/src/store/README.MD) | Vai trò và cấu trúc thư mục src/frontend/src/store. | — |
| [`store/actions.ts`](../src/frontend/src/store/actions.ts) | Chặn thao tác trùng và chuyển lỗi thành thông báo của giao diện. | 12 |
| [`store/exam.store.ts`](../src/frontend/src/store/exam.store.ts) | useDesk giữ bản nháp, cấu hình, tệp chờ, tiến độ, kết quả và các đợt chưa lưu được. | 06, 12, 26, 27, 29 |
| [`styles/README.MD`](../src/frontend/src/styles/README.MD) | Vai trò và cấu trúc thư mục src/frontend/src/styles. | — |
| [`styles/style.css`](../src/frontend/src/styles/style.css) | Khai báo nguồn quét lớp Tailwind, font chữ, chế độ sáng tối, màu thanh cuộn và hiệu ứng chuyển động. | 02 |
| [`utils/README.MD`](../src/frontend/src/utils/README.MD) | Vai trò và cấu trúc thư mục src/frontend/src/utils. | — |
| [`utils/format.ts`](../src/frontend/src/utils/format.ts) | Tách mã và seed, đổi định dạng ngày, nhận dạng tệp và tải dữ liệu xuống. | 05, 07, 11 |

## src/frontend

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`README.MD`](../src/frontend/README.MD) | Vai trò và cấu trúc thư mục src/frontend. | — |
| [`assets/ExamDesk.ico`](../src/frontend/assets/ExamDesk.ico) | Biểu tượng thanh tiêu đề và thanh tác vụ Windows, gồm 16 kích thước từ 16 đến 256 px. | 02 |
| [`assets/ExamDesk.svg`](../src/frontend/assets/ExamDesk.svg) | Logo dùng chung cho thanh bên React, tab trình duyệt, README, báo cáo và lưu đồ. | 02 |
| [`assets/Lucide-LICENSE.txt`](../src/frontend/assets/Lucide-LICENSE.txt) | Thông tin giấy phép của bộ biểu tượng Lucide. | — |
| [`assets/README.MD`](../src/frontend/assets/README.MD) | Vai trò và cấu trúc thư mục src/frontend/assets. | — |
| [`assets/calendar.svg`](../src/frontend/assets/calendar.svg) | Hình lịch được màn hình tổng quan nhập trực tiếp. | — |
| [`index.html`](../src/frontend/index.html) | Tạo phần tử root, chọn giao diện sáng hoặc tối và nạp src/main.tsx. | 02 |
| [`tests/README.MD`](../src/frontend/tests/README.MD) | Vai trò và cấu trúc thư mục src/frontend/tests. | — |
| [`tests/charts.test.tsx`](../src/frontend/tests/charts.test.tsx) | Đối chiếu thống kê theo ca, bốn thành phần điểm phạt và biểu đồ kết quả. | — |
| [`tests/core.test.ts`](../src/frontend/tests/core.test.ts) | Kiểm tra ngày, seed, nhận dạng tệp, đọc NDJSON tiếng Việt và gửi yêu cầu xóa đúng mã. | — |
| [`tests/diagnostics.test.tsx`](../src/frontend/tests/diagnostics.test.tsx) | Kiểm tra tệp nhiều dòng, lỗi giữa các tệp, cảnh báo thiếu tài nguyên và chuyển tới vị trí lỗi. | — |
| [`tests/workspace.test.tsx`](../src/frontend/tests/workspace.test.tsx) | Thử điều hướng, nhập bảng, phím tắt, giữ bản nháp và mở dữ liệu của đợt đã dừng. | — |
| [`tsconfig.json`](../src/frontend/tsconfig.json) | Kiểm tra TypeScript, JSX và mã thử với strict cùng noImplicitAny. | — |
| [`vite.config.ts`](../src/frontend/vite.config.ts) | Chọn thư mục gốc, tích hợp React và Tailwind CSS, xuất bản build vào dist/frontend. | 02 |

## src/engine

| Tệp | Tác dụng | Bước liên quan |
|---|---|---|
| [`README.MD`](../src/engine/README.MD) | Vai trò và cấu trúc thư mục src/engine. | — |
| [`src/README.MD`](../src/engine/src/README.MD) | Vai trò và cấu trúc thư mục src/engine/src. | — |
| [`src/runtime/README.MD`](../src/engine/src/runtime/README.MD) | Vai trò và cấu trúc thư mục src/engine/src/runtime. | — |
| [`src/runtime/intake.worker.ts`](../src/engine/src/runtime/intake.worker.ts) | Nhận JSON từ NestJS qua đầu vào chuẩn và trả một dòng JSON chứa dữ liệu hoặc lỗi. | 05, 09 |
| [`src/runtime/solve-batch.ts`](../src/engine/src/runtime/solve-batch.ts) | Nhận một đợt thi, phân lượt theo thuật toán và seed, phát tiến độ rồi xếp hạng các lịch. | 18, 19, W1, W2, W4, W9, W12, W13, 20 |
| [`src/runtime/solver.worker.ts`](../src/engine/src/runtime/solver.worker.ts) | Chạy từng lượt trên luồng Node.js riêng và trả lịch gốc về tiến trình điều phối. | W4, W5, W8 |
| [`src/runtime/verification.worker.ts`](../src/engine/src/runtime/verification.worker.ts) | Dựng lại dữ liệu xếp lịch một lần, kiểm tra từng lịch và tính lại điểm khi có trọng số trước khi lưu lại hoặc xuất CSV. | W16, 31 |

<a id="muc-c"></a>

# Phụ lục C. Từ điển thuật ngữ dùng trong dự án

| Thuật ngữ | Ý nghĩa khi đọc mã |
|---|---|
| **FE / giao diện** | React viết bằng TypeScript, được biên dịch thành JavaScript để chạy trong trình duyệt. Giao diện nhận thao tác, chuẩn bị dữ liệu và hiển thị lịch. |
| **BE / máy chủ** | NestJS chạy trên Node.js, nhận HTTP qua Express, gọi bộ giải Node.js, điều phối ghi MongoDB và trả kết quả về React. |
| **Client** | Trình duyệt trên máy người dùng. Nó tải giao diện và gửi yêu cầu HTTP đến máy chủ cục bộ. |
| **Screen / Component** | Component là một phần giao diện React. Screen là component đảm nhiệm một màn hình, chẳng hạn Review. |
| **Hook** | Hàm React gom logic có thể dùng lại. Ví dụ useScheduling điều phối chạy, dừng và xuất lịch. |
| **Zustand / Store** | Kho trạng thái trong bộ nhớ cửa sổ. Sửa dữ liệu trong kho có thể làm React vẽ lại phần giao diện liên quan. |
| **TanStack Query** | Thư viện tải và quản lý dữ liệu từ API. Sau khi lưu, giao diện đánh dấu danh sách lịch sử cần cập nhật. |
| **Request / Response** | Thông điệp trình duyệt gửi đi và phản hồi máy chủ gửi về. Một phản hồi có thể mang nhiều sự kiện. |
| **Middleware** | Hàm xử lý yêu cầu trước khi đến bộ điều khiển. LocalMiddleware kiểm tra nguồn gửi. |
| **Interceptor** | Thành phần thực hiện công việc chung quanh lời gọi xử lý. ResponsePolicy gắn mã yêu cầu vào tiêu đề phản hồi. |
| **DTO / ValidationPipe** | DTO mô tả những trường được nhận. ValidationPipe dùng các quy tắc đó để kiểm tra dữ liệu thực tế. |
| **Controller** | Điểm nhận một tuyến API. SchedulingController.stream lấy nội dung JSON và ghi từng sự kiện vào phản hồi. |
| **Service** | Lớp xử lý nghiệp vụ. SchedulingService điều phối bộ giải. HistoryService kiểm tra một gói trước khi lưu. |
| **Repository** | Lớp thực hiện việc đọc, ghi và xóa dữ liệu. HistoryRepository thao tác với MongoDB qua Mongoose. |
| **Worker** | Trong solve-batch.ts, mỗi Worker là một luồng Node.js chạy từng lượt và trả lịch gốc qua postMessage. Tiến trình solve-batch.ts trao đổi với NestJS qua stdin và stdout. |
| **parseBatch** | Hàm TypeScript kiểm tra cấu hình và bản chụp JSON khi bộ giải nhận yêu cầu. |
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
