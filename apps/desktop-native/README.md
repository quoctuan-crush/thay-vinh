# ExamDesk cho Windows

## Xếp lịch lần đầu

Mở [Khoi-dong.cmd](../../Khoi-dong.cmd) ở thư mục gốc. Nếu chưa cài môi trường trên máy này, xem [Chuẩn bị máy](#chuẩn-bị-máy). Mọi thao tác sau khi mở ứng dụng đều diễn ra trong cửa sổ WinForms.

| Bước | Thao tác | Cách nhận biết đã làm đúng |
| --- | --- | --- |
| **1. Nhập dữ liệu** | Bấm **Thiết lập**, chọn **Dùng dữ liệu mẫu**, sau đó **Tiếp tục**. | Bảng kiểm tra hiện 6 môn, 4 ca và 3 phòng. |
| **2. Xếp lịch** | Kiểm tra ba con số trên rồi bấm **Bắt đầu xếp lịch**. Giữ **Nâng cao** đóng. | Thanh tiến độ báo số lượt đã chạy trong tổng số 4 lượt. |
| **3. Xem kết quả** | Xem lịch theo ca rồi bấm **Xuất CSV**. Chọn thư mục và tên tệp. | Mở tệp vừa lưu, đối chiếu mã môn, ca và phòng với lịch trên màn hình. |

## Tổng quan

Khi khởi động, logo ExamDesk xòe ra cùng dòng **Đang tải**. Sau đó, **Tổng quan** giới thiệu cách xếp lịch và giải thích ba bước thực hiện. Ở đây, dấu **∞** nghĩa là chưa có kết quả đang xem. Khi xếp được lịch hoặc mở lịch đã lưu, ba thẻ hiện số môn, số ca và số phòng thực sự dùng trong phương án đã chọn. Ví dụ, bộ mẫu có 4 ca đầu vào, còn lịch có thể chỉ dùng 3 ca.

## Thiết lập từng lần chạy

Mỗi lần mở ứng dụng bắt đầu với dữ liệu trống. Chọn **Thiết lập** để tải tệp, nhập thủ công hoặc dùng mẫu. **Danh mục** gom ba bảng nhập vào cùng một màn hình. Chọn thẻ để chuyển bảng. Dữ liệu đang nhập vẫn còn khi bạn quay lại từ bước kiểm tra, về **Tổng quan** hoặc mở **Lịch sử**.

Khi nhập tay hoặc tải tệp lần đầu, chương trình gợi ý hai ca có thể chỉnh sửa. Thêm phòng phù hợp trước khi xếp lịch. Dùng **Thêm dòng** và **Xóa dòng** trong từng bảng. Muốn thay danh sách môn, chọn **Nhập tệp** ở thẻ **Môn thi**. Ca và phòng đang nhập vẫn được giữ. Khi chỉnh dữ liệu, các chỉ số kết quả cũ trở về **∞**.

Bấm **Lần chạy mới** để bỏ dữ liệu trên bảng và chọn lại từ đầu với cấu hình mặc định. ExamDesk hỏi trước khi bỏ các thay đổi chưa lưu. Lịch đã lưu không bị xóa. Bạn cũng có thể dùng lại dữ liệu đang có, chỉnh **Nâng cao** và chạy lại. Mỗi lần bấm **Bắt đầu xếp lịch** tạo một lần chạy độc lập.

| Thẻ | Thông tin cần kiểm tra |
| --- | --- |
| **Môn thi** | Mã môn, tên môn, sĩ số. Có thể thêm giảng viên, số phút thi, ca cho phép, các môn phải thi khác ca và mã sinh viên. Đánh dấu **Máy tính** nếu cần phòng máy. |
| **Ca thi** | Mã ca, ngày dạng `21/12/2026`, giờ dạng `07:30`, số giám thị có mặt và số phòng tối đa. Mỗi ngày có 2–6 ca. Đặt **Giám thị mỗi phòng** theo quy định của trường. |
| **Phòng thi** | Mã phòng, tòa nhà, số chỗ, phòng máy và ca mở phòng. Cần ít nhất một phòng để xếp lịch. |

Trên bảng, nhập danh sách mã cách nhau bằng dấu phẩy, ví dụ `C1, C2`. Để trống **Ca cho phép** hoặc **Ca mở phòng** nếu được dùng mọi ca. Mã bắt đầu bằng chữ cái không dấu hoặc số, dài tối đa 64 ký tự, có thể chứa dấu chấm, gạch ngang và gạch dưới.

Khi có lỗi ở ô nhập, sửa ô được đánh dấu rồi bấm **Tiếp tục**. Khi tệp có lỗi, ExamDesk chọn dòng cần sửa trong một bản tạm. Sửa nội dung rồi bấm **Kiểm tra lại**. Bấm **Hủy** để giữ nguyên bảng hiện tại. Tệp gốc trên đĩa luôn được giữ nguyên. Dòng tiêu đề và dòng trống đều được tính. Với một ô CSV nhiều dòng, số dòng chỉ vị trí bắt đầu của bản ghi.

### Chọn tệp phù hợp

Bấm **Tải tệp mẫu**, chọn **Danh sách môn**, **Đăng ký sinh viên** hoặc **Xung đột DIMACS** trong hộp thoại lưu. Lưu CSV dưới dạng UTF-8, dùng dấu phẩy hoặc chấm phẩy giữa các cột. Dùng dấu `|` để ngăn các mã trong cùng một ô, ví dụ `C1|C2`. Chọn một CSV, một DIMACS hoặc giữ **Ctrl** để chọn một tệp mỗi loại. Mỗi tệp tối đa 15 MiB. Tệp DIMACS có thể dùng đuôi `.col`, `.dimacs`, `.dim`, `.edge` hoặc `.txt`. Hai ví dụ CSV dưới đây là hai cách nhập thay thế nhau.

**CSV môn thi** phù hợp khi chỉ có sĩ số. Mỗi dòng là một môn. Ví dụ có hai môn cần lần lượt 25 và 32 chỗ.

```csv
ma_mon,ten_mon,so_sv,giang_vien,thoi_luong,ca_cho_phep,phong_may,dinh
MATH,Toán,25,Nguyễn Minh,90,,0,1
WEB,Lập trình Web,32,Trần Huy,60,,0,2
```

Trong tệp trên, `thoi_luong` tính bằng phút, `phong_may` nhận `1` khi cần máy tính và `0` khi không yêu cầu. Có thể dùng riêng ba cột đầu. Nếu chỉ có sĩ số, ứng dụng tính được số ghế cần bố trí. Muốn tránh trùng sinh viên, khai báo cặp môn trong cột `mon_xung_dot`, ô **Môn khác ca** hoặc tệp DIMACS.

**CSV đăng ký** phù hợp khi có danh sách sinh viên. Mỗi dòng ghép một sinh viên với một môn. Ví dụ sau tự tạo ràng buộc khác ca vì SV02 thi cả hai môn.

```csv
ma_sv,ma_mon,ten_mon
SV01,MATH,Toán
SV02,MATH,Toán
SV02,WEB,Lập trình Web
SV03,WEB,Lập trình Web
```

Các dòng cùng mã môn phải thống nhất tên và các thông tin khác của môn. Nếu có cả sĩ số và mã sinh viên, số mã trong từng môn phải bằng sĩ số và không được lặp.

**DIMACS** mô tả các môn phải thi khác ca. Mỗi đỉnh là một môn, mỗi cạnh là một cặp xung đột. Ví dụ này khai báo hai môn và một cạnh.

```text
c Hai môn phải thi khác ca
p edge 2 1
e 1 2
```

- Ghép với CSV môn thi trên, đỉnh 1 ứng với MATH và đỉnh 2 ứng với WEB theo cột `dinh`. Nếu không có cột này, ứng dụng đánh số theo thứ tự xuất hiện lần đầu của từng môn. Số đỉnh phải bằng số môn khác nhau trong CSV.
- Khi chỉ dùng DIMACS, ứng dụng tạo M1, M2… với tên tạm. Bổ sung sĩ số từng dòng hoặc bấm **Điền sĩ số chung** để điền các dòng còn thiếu. Đổi tên môn theo nhu cầu. Nếu đổi mã môn, cập nhật các mã tham chiếu trong **Môn khác ca**.
- Để thử cặp tệp trên cho lần chạy mới, giữ hai ca có sẵn, thêm phòng A101 có 40 chỗ và để trống **Ca mở phòng**. Kiểm tra MATH và WEB được xếp vào hai ca khác nhau.

## Xếp lịch và xử lý lỗi

Cấu hình mặc định dùng DSATUR và WP với hai giá trị khởi tạo (seed) `17` và `31`, tạo bốn lượt. Mỗi lượt có tối đa 20 giây. Bộ giải xử lý tối đa hai lượt cùng lúc. Có thể hủy bằng **Esc** khi đang xếp.

Mở **Nâng cao** khi cần đổi thuật toán, seed, thời gian hoặc bật học tăng cường (RL). Các thuật toán hiện có gồm DSATUR, WP, FF, BF, EXACT, SA, TABU, GA và ACO. EXACT hỗ trợ tối đa 16 môn. Một đợt có tối đa 240 cặp thuật toán và seed.

RL mặc định tắt. Khi bật, mô hình thử giảm điểm phạt của lịch gốc trong thời gian còn lại. Ứng dụng chỉ nhận lịch mới khi thỏa các ràng buộc và có điểm phạt thấp hơn. Nếu mô hình chưa sẵn sàng, hết giờ hoặc không cải thiện được, lịch gốc vẫn được giữ.

| Tình huống | Cách kiểm tra |
| --- | --- |
| Hai môn cùng phải thi một ca | Môn có chung sinh viên, chung giảng viên hoặc có cạnh xung đột phải thi khác ca. Mở thêm ca cho một trong hai môn. Nếu hai giảng viên trùng tên, thêm mã riêng sau tên mỗi người. |
| Thiếu phòng hoặc giám thị | Xem số chỗ, phòng máy, ca mở, trần phòng và số giám thị. Với 4 giám thị và định mức 2 người mỗi phòng, ca chỉ dùng được tối đa 2 phòng. Một môn có thể chia nhiều phòng. |
| Không đủ thời gian làm bài | Thời lượng nếu nhập phải từ 1 đến 600 phút. Bài thi kết thúc chậm nhất khi ca kế tiếp cùng ngày bắt đầu hoặc nửa đêm đối với ca cuối ngày. |
| Hết giờ tìm kiếm | Thử tăng giới hạn trong **Nâng cao** hoặc đổi thuật toán. Hết giờ tìm kiếm chưa đủ để kết luận kỳ thi vô nghiệm. |

## Kết quả và lịch sử

Lịch ban đầu được nhóm theo ca. Chọn lượt xếp muốn xem. Gõ tên môn, mã môn, tên giảng viên hoặc phòng vào ô tìm kiếm. Dùng bộ lọc môn và phòng để kiểm tra riêng một nhóm.

Bấm **Xuất CSV** ngay trên màn hình kết quả, chọn xuất theo môn hoặc theo phòng. Tệp chứa **toàn bộ lịch của lượt đã chọn**, kể cả những dòng đang ẩn do tìm kiếm hoặc lọc.

Chọn **Lịch thi** để xem lại kết quả vừa chạy nếu dữ liệu vẫn giữ nguyên. **Lịch sử** nằm riêng ở cuối thanh bên trái. Mở lại một đợt đã lưu để xem lịch theo dữ liệu tại thời điểm chạy. Nếu ứng dụng hiện **Thử lưu lại**, hãy kiểm tra MongoDB rồi thử lại trước khi đóng cửa sổ.

## Phím tắt

| Phím | Thao tác |
| --- | --- |
| **Ctrl + Enter** | Kích hoạt nút chính trên màn hình hiện tại. |
| **F1** | Mở hướng dẫn nhanh. |
| **Ctrl + O** | Chọn tệp CSV hoặc DIMACS ở bước 1. |
| **Insert** / **Ctrl + Delete** | Thêm dòng hoặc yêu cầu xóa dòng trong bảng đang mở. |
| **F2** | Sửa ô đang chọn. |
| **F4** | Chỉnh danh sách mã sinh viên của môn đang chọn trong cửa sổ lớn. |
| **Ctrl + S** | Xuất CSV ở bước 3. |
| **Esc** | Hủy khi bộ giải đang chạy. |
| **Ctrl + F** | Đưa con trỏ vào ô tìm kiếm ở bước 3. |
| **Ctrl + H** | Mở lịch sử khi dữ liệu sẵn sàng. |

## Chuẩn bị máy

Cần Windows có .NET Framework 4.8, Python 3.11 trở lên và MongoDB để lưu dữ liệu. Mở PowerShell tại thư mục gốc dự án rồi cài các thư viện vào môi trường Python của ứng dụng.

```powershell
python -m pip install -r apps/desktop-native/requirements.txt
.\Khoi-dong.cmd
```

Ứng dụng tìm Python theo thứ tự biến môi trường `PYTHON`, tệp `.venv\Scripts\python.exe` trong dự án rồi `python.exe` trên PATH. Nếu đã có `.venv`, dùng `.\.venv\Scripts\python.exe -m pip install -r apps/desktop-native/requirements.txt` để cài vào đúng môi trường.

Đóng cửa sổ hoặc dùng [Dung.cmd](../../Dung.cmd) để yêu cầu ExamDesk thoát. Dữ liệu nhập dở chỉ có trong phiên hiện tại. Đóng ứng dụng sẽ bỏ các chỉnh sửa chưa chạy.

### Dữ liệu MongoDB

Cấu hình mặc định dùng lại thư mục `.runtime/mongo-27183`, cơ sở dữ liệu `exam_timetabling` và replica set `examrs`. ExamDesk tự mở `mongod` khi cần và chỉ yêu cầu dừng tiến trình MongoDB do chính ứng dụng mở. Cổng 27183 phục vụ kết nối MongoDB bằng PyMongo.

Bản WinForms giữ nguyên dữ liệu MongoDB cũ và đọc lại các lịch đã lưu. Khi khởi động, chương trình không tự nạp dữ liệu từ danh mục hoặc bản nháp trước đây. Không cần chuyển dữ liệu.

| Bộ sưu tập | Dữ liệu |
| --- | --- |
| `native_history` | Thời điểm, trạng thái, dữ liệu đầu vào và cấu hình riêng của từng lần chạy. |
| `native_runs` | Kết quả của từng tổ hợp thuật toán và seed thuộc lần chạy. |
| `native_drafts` | Bản nháp của phiên bản trước, được giữ nguyên. |

Mỗi lần chạy mới sử dụng một mã duy nhất. Chỉ khi gửi dữ liệu cho bộ giải dùng chung, ứng dụng gán mã lần chạy vào trường tương thích `semesterId` theo hợp đồng cũ. Người dùng không cần chọn hay nhập mã này.

Nếu máy dùng cấu hình riêng, giữ đúng `EXAM_DATA` và `MONGO_PORT` để tìm lại thư mục cũ. Dùng `MONGOD_PATH` để chỉ đường dẫn đến `mongod.exe` nếu ứng dụng không tìm thấy. Khi đặt `MONGODB_URI`, ứng dụng dùng MongoDB bên ngoài có replica set, không khởi động hay dừng máy chủ đó. Khi mất kết nối, vẫn có thể nhập, xếp và xuất CSV. Hãy khôi phục kết nối để lưu và mở lịch sử.

### Cách ứng dụng chạy

Cửa sổ C# WinForms gọi trực tiếp [bộ nhập liệu](python/intake.py), [bộ giải](python/solve.py) và [bộ lưu trữ](python/storage.py) bằng tiến trình Python nền. Dữ liệu JSON UTF-8 được gửi qua stdin. Tiến độ và kết quả trả về qua stdout, mỗi sự kiện một dòng. Bộ giải dùng lại [lõi xếp lịch](../../packages/exam-core) và [mô hình RL](../../packages/rl-policy). Quy trình này không cần Chrome, WebView2, React, Node.js, FastAPI hoặc máy chủ HTTP của dự án.

### Tài nguyên giao diện

Các hình minh họa và logo trong [Assets](Assets) được đóng gói vào tệp chạy Windows. Chúng dùng lại thiết kế [CampusArt](../web/src/features/rooms/CampusArt.tsx) và [Mark](../web/src/app/App.tsx) của ExamDesk. Hình tòa nhà chỉ dùng để minh họa. Biểu tượng dùng [Lucide](Assets/Lucide-LICENSE.txt). Cửa sổ dùng phông Segoe UI của Windows.

### Kiểm tra trên Windows

Từ thư mục gốc dự án, đóng ExamDesk và dừng các máy chủ HTTP cũ của dự án trước khi kiểm tra.

```powershell
python -X utf8 -B -m unittest discover -s tests/desktop-native
powershell -NoProfile -ExecutionPolicy Bypass -File tests/desktop-native/verify.ps1
```

Lệnh đầu kiểm tra bộ nhập liệu, bộ giải và lưu trữ. Đọc cả phần `skipped` vì kiểm thử MongoDB cần tìm thấy `mongod`.

[verify.ps1](../../tests/desktop-native/verify.ps1) biên dịch chương trình kiểm tra WinForms và khởi chạy MongoDB thử nghiệm ở một cổng riêng. Chương trình lấy mẫu tiến trình con cùng các cổng 3000, 8000, 13070 và 18070 trước, trong và sau khi chạy. Nếu một cổng đã có dịch vụ lắng nghe, hãy kiểm tra tên dịch vụ trước khi thử lại. Tìm nhật ký `verification.log`, `stdout.log` và `stderr.log` trong thư mục con mới của `.runtime/native-tests`.

Khi đối chiếu thủ công, làm lại ba bước đầu tài liệu trên dữ liệu mẫu và kiểm tra tệp CSV trong lúc các máy chủ HTTP của dự án vẫn dừng.

### Kết quả kiểm tra ngày 14/12/2026

- Trên Windows x64, bản chạy thật đã mở dữ liệu mẫu, xếp lịch theo mặc định và lưu tệp qua hộp thoại **Xuất CSV**. Cả 4 lượt đều có lịch hợp lệ. Tệp theo môn có 6 dòng dữ liệu, tổng cộng 202 lượt dự thi, dùng 3 trong 4 ca. Suốt quy trình, mục **Nâng cao** vẫn đóng.
- Bộ kiểm thử WinForms kiểm tra thao tác quay lại, sửa dòng CSV bị lỗi, nhập DIMACS, phím tắt, hủy khi đang chạy, thông báo thiếu chỗ, tìm và lọc, hai kiểu CSV và mở lịch sử. Khi lấy mẫu tiến trình và cổng mạng, không thấy trình duyệt con hoặc máy chủ HTTP của dự án.
- Cả 25 kiểm thử Python đều đạt, gồm bộ nhập liệu, 9 thuật toán, RL và lưu trữ trên MongoDB thử nghiệm. Đã kiểm tra hai lần chạy độc lập trên MongoDB tạm. Dữ liệu gốc được đối chiếu bằng mã băm và giữ nguyên.
- Bản sao chưa có lịch sử cũ. Việc đọc các lượt xếp lịch của phiên bản trước được thử với dữ liệu mô phỏng trong MongoDB. Đã kiểm tra cửa sổ thu nhỏ, chưa kiểm tra chuyển cửa sổ giữa hai màn hình có tỷ lệ thu phóng khác nhau. Chưa chạy từng tổ hợp thuật toán và RL qua giao diện.
