# ExamDesk · Báo cáo rà soát và nghiệm thu

**Ngày 14/12/2026** · Windows x64 · Nhánh `feature/native-winforms`

**Kết quả chính** — Cả bốn lượt mặc định đều xếp được 198 môn của 3.565 sinh viên. Đã đọc lại hai tệp CSV, đối chiếu 17.825 lượt đăng ký và mở lại đầy đủ kết quả từ MongoDB thử nghiệm.

[Hướng dẫn mở ứng dụng](../README.md) · [Lưu đồ xử lý](architecture/decisions.md) · [Chạy lại kiểm thử](testing/acceptance.md) · [Kết nối MongoDB](operations/recovery.md)

## 1. Người dùng thao tác thế nào?

| Bước | Thao tác chính | Kết quả cần thấy |
| --- | --- | --- |
| **1 · Nhập dữ liệu** | Từ Tổng quan, chọn ba CSV hoặc nhập thủ công. Có thể thêm DIMACS. | Ba bảng môn, ca và phòng. Sĩ số tính theo đăng ký. Dòng thiếu hoặc sai dữ liệu được chỉ ra để sửa. |
| **2 · Xếp lịch** | Đối chiếu số môn, tài nguyên từng ca và phòng. Chọn **Bắt đầu xếp lịch**. | Thấy số lượt đã chạy. Có thể hủy bằng Esc. Cấu hình mặc định đủ cho bộ dữ liệu đã kiểm tra. |
| **3 · Kết quả** | Xem lịch theo ca, tra mã sinh viên, lọc môn hoặc phòng, chọn **Xuất CSV**. | Chọn xuất theo môn hoặc phòng. Tệp giữ toàn bộ lượt đang chọn ngay cả khi có bộ lọc. |

**Lịch sử** mở riêng và không thay thế bảng nhập dở. Số liệu Tổng quan để `∞` trước khi có kết quả. Mỗi lần chạy có một mã riêng. Người dùng không cần tạo học kỳ hoặc đăng nhập.

![Tổng quan khi chưa có dữ liệu](images/00-welcome.png)

<details>
<summary>Xem giao diện chọn tệp và lịch theo ca ở cửa sổ hẹp</summary>

![Các ô nhập và bốn mẫu CSV có tên](images/04-compact-sources.png)

![Bảng kết quả có bộ lọc và nút xuất CSV](images/07-results-small.png)

Các ảnh dùng dữ liệu kiểm thử nhỏ, tách biệt với bộ 198 môn.

</details>

## 2. Các vấn đề đã xử lý

| Vấn đề | Thay đổi | Cách kiểm tra |
| --- | --- | --- |
| Khó biết phải bắt đầu ở đâu | Tổng quan có lối vào nhập tệp, nhập tay và lịch sử. Thanh bước chỉ ra vị trí hiện tại. | Thử các lối vào, quay lại sửa dữ liệu, kiểm tra nút chính theo từng bước. |
| Nhầm tệp đăng ký với tệp môn | Tách ô môn hoặc đăng ký, ca, phòng và DIMACS. Có mẫu trống, kéo thả và đổi riêng từng tệp. | Nạp ba CSV cùng lúc, thử CSV sai dòng, DIMACS riêng, CSV kèm DIMACS và hủy sửa. |
| Báo có thay đổi chưa lưu khi mới mở bảng trống | Dòng môn hoặc phòng tự tạo lần đầu chỉ dùng để chờ nhập. Thay đổi ô vẫn bật cảnh báo khi đóng. | Mở bảng phòng và bảng môn trống, kiểm tra cờ dữ liệu chưa lưu trước và sau khi sửa mã môn. |
| Khó tìm cột mã sinh viên, dễ nhập sai sĩ số | Nút **Sinh viên (F4)**, đếm từ danh sách và báo mã trùng. | Thử danh sách trùng và danh sách hợp lệ. Tìm đúng lịch bằng mã sinh viên đầy đủ. |
| Phải tạo lại từng ca cho nhiều ngày | **Tạo nhanh ca** có giờ mặc định, tùy chọn bỏ cuối tuần và xem trước. | Tạo 6 ngày thi × 4 ca, thử giờ sai thứ tự, áp dụng 4 ca, hủy thay đổi và thử bỏ ca đang dùng. |
| Cắt mép, mất tên nút khi chuyển DPI | Điều chỉnh kích thước sau khi Windows đổi tỷ lệ, cập nhật chữ trong bảng, giữ nhãn tải mẫu. | Ghi nhận 96 → 120 DPI. Kiểm tra vùng làm việc 1.217 × 748 px và bốn nhãn mẫu. |
| Khó xem lại hoặc so sánh lượt | Thống kê, lịch theo ca, bộ lọc, tổng số chỗ và tóm tắt lịch sử theo số môn và ca. | Đổi lượt, lọc, xuất hai kiểu CSV và mở lại từ lịch sử. |
| Xung đột MongoDB giữa hai thư mục | Kiểm tra thư mục dữ liệu, đọc cổng cấu hình riêng, chặn dùng nhầm kho. Cho kết nối lại để thử lưu. | Thử cổng đã ghim, cổng sai, lỗi giao dịch, lưu lặp và đọc dữ liệu cũ trên kho tạm. |
| Tài liệu còn hướng người dùng sang web | Đặt [lưu đồ WinForms](architecture/decisions.md) làm tài liệu chính. Chuyển lệnh và tài liệu web cũ vào `tools/legacy-web` và `docs/legacy`. | Đối chiếu đường dẫn, biên dịch WinForms và phần cửa sổ cũ. |

## 3. Chạy từ đầu đến cuối trên Windows

[Chương trình kiểm tra](../tests/desktop-native/Smoke.cs) khởi tạo chính lớp cửa sổ WinForms, dùng các nút và sự kiện của ứng dụng. Mỗi phiên kiểm tra dùng một thư mục và một cổng MongoDB tạm. Bộ dữ liệu lớn được nạp từ ba CSV bên ngoài kho mã.

| Hạng mục | Kết quả |
| --- | --- |
| Đầu vào | 198 môn, 3.565 sinh viên, 17.825 lượt đăng ký, 9 phòng, 24 ca trong 6 ngày |
| Cấu hình | DSATUR và WP, seed 17 và 31, tối đa 20 giây mỗi lượt, RL tắt, không mở Nâng cao |
| Bộ giải | 4/4 lượt hợp lệ. Lượt được chọn dùng 24 ca và có 0 điểm phạt theo trọng số mặc định. Kết quả này chưa chứng minh số ca tối ưu toàn cục. |
| Xuất theo môn | 198 dòng dữ liệu, đủ mỗi mã môn đúng một lần. Tên môn, giảng viên, thời lượng, ca, thời gian và sĩ số khớp đầu vào. |
| Xuất theo phòng | 198 phân bổ, tổng 17.825 chỗ đã phân. Khớp lịch theo môn và sức chứa. Đủ phòng máy, giám thị và ca mở. |
| Xung đột | Không phát hiện sinh viên, giảng viên hay phòng bị xếp hai lần trong cùng ca theo dữ liệu đã nhập. |
| Lịch sử | Lưu và đọc lại đủ 198 môn cùng bốn lượt từ MongoDB tạm. Dừng được đúng tiến trình MongoDB tạm khi thoát. |

[Bộ đối chiếu CSV](../tests/desktop-native/check_exports.py) dùng lại bộ đọc dữ liệu đầu vào và tự kiểm tra hai tệp đầu ra, độc lập với phép chấm điểm của bộ giải. Bài kiểm tra còn dùng bộ nhỏ để kiểm tra một môn chia nhiều phòng, tìm kiếm tiếng Việt, ký tự đặc biệt và phòng tránh công thức trong ô CSV.

## 4. Kết quả kiểm thử theo thành phần

| Thành phần | Số phép thử đạt | Phạm vi |
| --- | ---: | --- |
| Python của WinForms | 30 | Nhập liệu, 9 thuật toán qua tiến trình, RL tùy chọn và MongoDB riêng |
| exam-core | 19 | Kiểm tra đầu vào, xếp ca, phòng và ràng buộc |
| rl-policy | 7 | Chính sách tối ưu và điều kiện áp dụng |
| scheduler-ai cũ | 9 | Hợp đồng và xử lý bộ giải |
| API NestJS cũ | 21 | Kiểm thử dịch vụ và dữ liệu |
| Bộ đọc tệp web cũ | 8 | Đọc và kiểm tra tệp |
| **Tổng** | **94** | **65 Python và 29 Node.js** |

Ngoài bảng trên, **118 điều kiện kiểm tra WinForms** đạt trong lần chạy có dữ liệu ngoài. [verify.ps1](../tests/desktop-native/verify.ps1) lấy 133 mẫu tiến trình trong 89,8 giây cho toàn bộ kịch bản. Không phát hiện tiến trình con trình duyệt hoặc máy chủ HTTP do ứng dụng mở. Công cụ phân biệt tiến trình bằng cả PID và thời điểm tạo để tránh nhận nhầm PID đã dùng lại.

Đã biên dịch WinForms, bản WebView2 lưu trữ và bản web. Sinh lại hợp đồng API không làm thay đổi các tệp hợp đồng đã theo dõi.

## 5. Dữ liệu và giới hạn kiểm chứng

- **Dữ liệu gốc** được đối chiếu trước và sau khi đóng và mở lại bản WinForms từ lệnh khởi động. Đường dẫn, số bộ sưu tập, số bản ghi và số chỉ mục khớp nhau. Dữ liệu nhập, nhật ký có thông tin cá nhân, tệp CSV kết quả và tệp MongoDB không được đưa vào kho Git. Lịch sử thử chỉ có ở kho tạm.
- **Môi trường mạng** đã có phiên web độc lập trên 3000 và 8000. Đã giữ nguyên phiên đó, chạy với `-AllowExistingHttp` và kiểm tra tiến trình con. Chưa lặp lại lần nghiệm thu này trong môi trường trống hoàn toàn hai cổng trên.
- **Giao diện** đã được kiểm tra tự động trên Windows, gồm thay đổi kích thước và chuyển 100% sang 125%. Chưa thử mọi tỷ lệ, mọi tổ hợp màn hình hoặc thực hiện nghiên cứu với người dùng lần đầu.
- **Bộ giải** đã thử chín thuật toán và nhánh RL qua Python. Bộ 198 môn dùng mặc định. Chưa chạy mọi tổ hợp seed, RL và thuật toán qua giao diện.
- **Bản web cũ** được giữ để đối chiếu. Chưa chạy tích hợp Docker và trình duyệt trên máy này. Không dùng các dịch vụ đó trong luồng WinForms.
