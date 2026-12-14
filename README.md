# ExamDesk · Xếp lịch thi và gán phòng

Ứng dụng chạy cục bộ cho người phụ trách kỳ thi. Bạn có thể nhập từng môn hoặc tải dữ liệu từ CSV và DIMACS, cấu hình ca và phòng, chạy nhiều thuật toán, so sánh kết quả rồi xuất CSV theo môn hoặc phòng.

**[Lưu đồ và mã nguồn](docs/architecture/decisions.md)** · **[Báo cáo kiểm thử](docs/REPORT.md)** · **[Xử lý sự cố](docs/operations/recovery.md)**

## Mở trên Windows

1. Mở **[Khoi-dong.cmd](Khoi-dong.cmd)**. Chọn **Nhập dữ liệu → Chọn nhiều tệp** để nạp 3 CSV gồm môn hoặc đăng ký, ca thi, phòng thi. Bấm **Nhập 3 tệp**. Ô DIMACS dùng khi có thêm cặp môn phải khác ca. Nếu nhập thủ công, dùng **Sinh viên (F4)** để tự tính sĩ số từ mã sinh viên và **Tạo nhanh ca** để thiết lập nhiều ngày thi. Kiểm tra các bảng rồi bấm **Tiếp tục**.
2. Kiểm tra số môn, ca, phòng rồi bấm **Bắt đầu xếp lịch**. Các tùy chọn riêng nằm trong **Nâng cao**. Dùng **Esc** để hủy.
3. Xem lịch theo ca, tìm theo tên hoặc mã sinh viên đầy đủ, lọc ca, môn hoặc phòng. Mở **Thống kê** để so sánh và chọn lượt xếp. **Xuất CSV** lưu toàn bộ lượt được chọn. **Lịch sử** mở riêng và giữ nguyên dữ liệu đang soạn.

Mỗi lần mở, **Tổng quan** hiển thị **∞** cho đến khi bạn xếp được lịch hoặc mở một kết quả trong **Lịch sử**. Nút **Lần chạy mới** đưa bạn về bước chọn dữ liệu và giữ nguyên lịch sử.

Cần Windows x64, .NET Framework 4.8, Python 3.11 trở lên và MongoDB. Cài thư viện Python một lần trong thư mục dự án nếu chưa có.

```powershell
python -m pip install -r apps/desktop-native/requirements.txt
.\Khoi-dong.cmd
```

[Hướng dẫn sử dụng](apps/desktop-native/README.md) có hướng dẫn điền CSV trống, phím tắt, cách cài môi trường riêng và xử lý lỗi. Đóng cửa sổ để thoát hoặc dùng [tools/Dung.cmd](tools/Dung.cmd).

Để sửa mã C# trong Visual Studio, mở [ExamDesk.sln](ExamDesk.sln) và chọn nền tảng **x64**. Visual Studio cần .NET Framework 4.7.2 Targeting Pack để biên dịch dự án. Nếu chỉ chạy ứng dụng bằng **Khoi-dong.cmd**, bạn không cần cài Visual Studio.

## Cấu trúc bản desktop

| Thành phần | Vai trò |
| --- | --- |
| [WinForms](apps/desktop-native/ExamDesk.csproj) | Nhập và sửa dữ liệu, xem tiến độ, kết quả, lịch sử và xuất CSV bằng điều khiển Windows. |
| [Cầu nối tiến trình](apps/desktop-native/Python.cs) | Chạy Python nền, gửi một yêu cầu JSON UTF-8 qua stdin và đọc các sự kiện JSON từ stdout. |
| [Đọc tệp](apps/desktop-native/python/intake.py) | Kiểm tra từng dòng CSV, DIMACS và dữ liệu nhập tay. |
| [Bộ giải](apps/desktop-native/python/solve.py) | Gọi trực tiếp chín thuật toán và RL có sẵn. Tối đa hai lượt chạy đồng thời trong cùng tiến trình. |
| [Lưu trữ](apps/desktop-native/python/storage.py) | Dùng PyMongo đọc lịch cũ và lưu độc lập từng lần chạy vào `native_history` và `native_runs`. |

Giữ nguyên thư mục dữ liệu và tệp `.runtime/native-mongo.port` nếu có. Bản WinForms đọc cổng riêng của thư mục này, mặc định là 27183 khi chưa cấu hình. Xem [cách mở dữ liệu trong MongoDB Compass](apps/desktop-native/README.md#xem-dữ-liệu-trong-mongodb-compass). Khi đóng cửa sổ, ứng dụng chỉ dừng MongoDB do nó khởi động.

## Kiểm thử

```powershell
python -X utf8 -B -m unittest discover -s tests/desktop-native
powershell -NoProfile -ExecutionPolicy Bypass -File tests/desktop-native/verify.ps1
```

Xem [kiểm thử trên Windows](apps/desktop-native/README.md#kiểm-tra-trên-windows). [Bản web, API và WebView2 cũ](docs/legacy/WEB-LEGACY.md) vẫn ở nhánh này để đối chiếu, cùng [lưu đồ HTTP cũ](docs/legacy/luong-xep-lich-thi.html). Các lệnh chạy và dừng bản web nằm trong [tools/legacy-web](tools/legacy-web).
