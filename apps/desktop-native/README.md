# ExamDesk cho Windows

## Xếp lịch lần đầu

Mở [Khoi-dong.cmd](../../Khoi-dong.cmd) ở thư mục gốc. Nếu chưa cài môi trường trên máy này, xem [Chuẩn bị máy](#chuẩn-bị-máy). Mọi thao tác sau khi mở ứng dụng đều diễn ra trong cửa sổ WinForms.

| Bước | Thao tác | Cách nhận biết đã làm đúng |
| --- | --- | --- |
| **1. Nhập dữ liệu** | Bấm **Dùng dữ liệu mẫu**, sau đó **Tiếp tục**. | Một học kỳ mẫu riêng hiện ra với 6 môn, 4 ca và 3 phòng. |
| **2. Xếp lịch** | Kiểm tra ba con số trên rồi bấm **Bắt đầu xếp lịch**. Giữ **Nâng cao** đóng. | Thanh tiến độ báo số lượt đã chạy trong tổng số 4 lượt. |
| **3. Xem kết quả** | Xem lịch theo ca rồi bấm **Xuất CSV**. Chọn thư mục và tên tệp. | Mở tệp vừa lưu, đối chiếu mã môn, ca và phòng với lịch trên màn hình. |

Để thử với bộ mẫu mà vẫn giữ các dòng đang nhập, bấm **Dùng dữ liệu mẫu** rồi chọn lại học kỳ cũ trong ô **Học kỳ**. Bấm **Quay lại** từ bước 2 cũng giữ các dòng đã nhập. Muốn giữ dữ liệu hợp lệ sau khi đóng ứng dụng, bấm **Lưu dữ liệu** ở bước 1.

## Tổng quan kỳ thi

Ba thẻ **Môn thi**, **Ca thi** và **Phòng thi** mở bảng tương ứng của học kỳ đang chọn. Bấm vào tên môn, hình phòng hoặc dòng ca thi để đến đúng dòng cần sửa. Tổng số lượt thi được tính bằng tổng sĩ số các môn. Tổng số ghế là sức chứa của tất cả phòng. Ở bước 2, cột **Sức chứa** cho biết số chỗ thực tế có thể dùng trong từng ca sau khi xét phòng mở, giới hạn số phòng và số giám thị.

Thanh bên trái giúp chuyển giữa tổng quan, các bảng dữ liệu, xếp lịch và lịch thi. Bấm **Thu gọn** để dành thêm chỗ cho bảng. Trên cửa sổ hẹp, thanh này tự thu thành biểu tượng. Dừng con trỏ trên biểu tượng để xem tên mục.

## Nhập kỳ thi của trường

Chọn **Học kỳ** có sẵn hoặc bấm **Học kỳ mới**, điền mã và tên. Chọn **Nhập từng môn** khi bắt đầu. Trong mỗi bảng, dùng **Thêm dòng** để nhập tay và nhấp đúp một ô để sửa. **Xóa dòng** tác động lên dòng đang chọn trong bảng hiện tại. Khi dùng tệp, bấm **Tải CSV / DIMACS**. Sau khi xác nhận, các môn nhập thành công thay danh sách môn trên bảng. Ca thi, phòng và lịch sử được giữ lại. Khi một bảng còn trống, nút đen phía trên bên phải gợi ý thêm môn, ca hoặc phòng còn thiếu. Khi đã có cả ba, bấm **Tiếp tục** để kiểm tra dữ liệu.

| Thẻ | Thông tin cần kiểm tra |
| --- | --- |
| **Môn thi** | Mã môn, tên môn, sĩ số. Có thể thêm giảng viên, số phút thi, ca cho phép, các môn phải thi khác ca và mã sinh viên. Đánh dấu **Máy tính** nếu cần phòng máy. |
| **Ca thi** | Mã ca, ngày dạng `21/12/2026`, giờ dạng `07:30`, số giám thị có mặt và số phòng tối đa. Mỗi ngày có 2–6 ca. Đặt **Giám thị mỗi phòng** theo quy định của trường. |
| **Phòng thi** | Mã phòng, tòa nhà, số chỗ, phòng máy và ca mở phòng. Học kỳ mới cần ít nhất một phòng để xếp lịch. |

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
- Để thử cặp tệp trên trong học kỳ mới, giữ hai ca có sẵn, thêm phòng A101 có 40 chỗ và để trống **Ca mở phòng**. Kiểm tra MATH và WEB được xếp vào hai ca khác nhau.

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
| **Ctrl + Enter** | Kích hoạt nút đen ở góc trên bên phải. |
| **F1** | Mở hướng dẫn nhanh. |
| **Ctrl + O** | Chọn tệp CSV hoặc DIMACS ở bước 1. |
| **Insert** / **Ctrl + Delete** | Thêm dòng hoặc yêu cầu xóa dòng trong bảng đang mở. |
| **F2** | Sửa ô đang chọn. |
| **F4** | Chỉnh danh sách mã sinh viên của môn đang chọn trong cửa sổ lớn. |
| **Ctrl + S** | Lưu dữ liệu ở bước 1 hoặc xuất CSV ở bước 3. |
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

Đóng cửa sổ hoặc dùng [Dung.cmd](../../Dung.cmd) để yêu cầu ExamDesk thoát. Lưu dữ liệu trước khi xác nhận đóng.

### Dữ liệu MongoDB

Cấu hình mặc định dùng lại thư mục `.runtime/mongo-27183`, cơ sở dữ liệu `exam_timetabling` và replica set `examrs`. ExamDesk tự mở `mongod` khi cần và chỉ yêu cầu dừng tiến trình MongoDB do chính ứng dụng mở. Cổng 27183 phục vụ kết nối MongoDB bằng PyMongo.

Bản WinForms đọc học kỳ và lịch sử cũ, giữ nguyên các bộ sưu tập gốc. Không cần chuyển dữ liệu. Có thể sao lưu MongoDB bằng công cụ quản trị của bạn trước lần sử dụng đầu tiên. Dữ liệu mới được ghi riêng.

| Bộ sưu tập | Dữ liệu |
| --- | --- |
| `native_drafts` | Bản nhập đã lưu gần nhất của từng học kỳ. |
| `native_history` | Cấu hình, trạng thái và bản chụp dữ liệu của từng đợt. |
| `native_runs` | Kết quả từng lượt xếp lịch. |

Nếu có cả bản nhập WinForms và danh mục cũ cùng mã học kỳ, bấm **Bản gốc** để đọc lại dữ liệu cũ. Thao tác này thay nội dung đang sửa trên bảng sau khi xác nhận. Lần lưu tiếp theo vẫn ghi vào bản WinForms.

Nếu máy dùng cấu hình riêng, giữ đúng `EXAM_DATA` và `MONGO_PORT` để tìm lại thư mục cũ. Dùng `MONGOD_PATH` để chỉ đường dẫn đến `mongod.exe` nếu ứng dụng không tìm thấy. Khi đặt `MONGODB_URI`, ứng dụng dùng MongoDB bên ngoài có replica set, không khởi động hay dừng máy chủ đó. Khi mất kết nối, vẫn có thể nhập, xếp và xuất CSV. Hãy khôi phục kết nối để lưu và mở lịch sử.

### Cách ứng dụng chạy

Cửa sổ C# WinForms gọi trực tiếp [bộ nhập liệu](python/intake.py), [bộ giải](python/solve.py) và [bộ lưu trữ](python/storage.py) bằng tiến trình Python nền. Dữ liệu JSON UTF-8 được gửi qua stdin. Tiến độ và kết quả trả về qua stdout, mỗi sự kiện một dòng. Bộ giải dùng lại [lõi xếp lịch](../../packages/exam-core) và [mô hình RL](../../packages/rl-policy). Quy trình này không cần Chrome, WebView2, React, Node.js, FastAPI hoặc máy chủ HTTP của dự án.

### Tài nguyên giao diện

Các hình minh họa và logo trong [Assets](Assets) được đóng gói vào tệp chạy Windows. Chúng dùng lại thiết kế [CampusArt](../web/src/features/rooms/CampusArt.tsx) và [Mark](../web/src/app/App.tsx) của ExamDesk. Hình phòng thi là minh họa theo tòa nhà, còn mã phòng và số chỗ lấy từ dữ liệu nhập. Biểu tượng dùng [Lucide](Assets/Lucide-LICENSE.txt). Cửa sổ dùng phông Segoe UI của Windows.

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
- Cả 24 kiểm thử Python đều đạt, gồm bộ nhập liệu, 9 thuật toán, RL và lưu trữ trên MongoDB thử nghiệm. Đã mở được học kỳ cũ từ bản sao MongoDB. Dữ liệu gốc được đối chiếu bằng mã băm và giữ nguyên.
- Bản sao chưa có lịch sử cũ. Việc đọc các lượt xếp lịch của phiên bản trước được thử với dữ liệu mô phỏng trong MongoDB. Đã kiểm tra cửa sổ thu nhỏ, chưa kiểm tra chuyển cửa sổ giữa hai màn hình có tỷ lệ thu phóng khác nhau. Chưa chạy từng tổ hợp thuật toán và RL qua giao diện.
