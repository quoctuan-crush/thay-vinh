# ExamDesk · Xếp lịch thi và phân phòng

Mở **[Khoi-dong.cmd](Khoi-dong.cmd)** trên Windows để nhập môn, chọn ca, khai báo phòng, so sánh lịch và xuất CSV.

[Đọc báo cáo HTML](docs/REPORT.html) · [Bản Markdown](docs/REPORT.md) · [Mở lưu đồ](docs/legacy/luong-xep-lich-thi.html) · [Tra cấu trúc tệp](docs/legacy/luong-xep-lich-thi.html#thu-muc) · [Kiểm thử](docs/testing/acceptance.md) · [Khôi phục dữ liệu](docs/operations/recovery.md)

## Chạy lần đầu

- Khuyến nghị Python từ 3.12 để phù hợp các gói trong dự án. CMD ưu tiên `.venv\Scripts\python.exe` rồi đến `python` trên PATH. Nếu thiếu thư viện, lần mở đầu cần kết nối để cài [các phụ thuộc](apps/desktop-app/requirements.txt).
- Ứng dụng dùng Edge hoặc Chrome để hiển thị cửa sổ. Nếu không tìm thấy, trình duyệt mặc định sẽ mở địa chỉ cục bộ.
- Muốn lưu và mở lịch sử, cài MongoDB Server có `mongod` hoặc cấu hình `MONGODB_URI` trỏ đến kho hỗ trợ giao dịch. Khi kho chưa sẵn sàng, vẫn có thể xếp lịch và xuất CSV.
- Mô hình RL mẫu đã đi kèm. PyTorch chỉ cần cho việc huấn luyện và kiểm tra tương đương với mạng khi học.

## Chạy thử trong vài phút

1. Mở `Khoi-dong.cmd`. Chọn **Trợ giúp → Chạy thử với dữ liệu mẫu**.
2. Kiểm tra 6 môn, 4 ca và 3 phòng. Có 202 lượt đăng ký của 164 sinh viên.
3. Bấm **Tiếp tục xếp lịch**. Mặc định DSATUR và WP thử với seed 17 và 31, tổng cộng 4 lượt.
4. Bấm **Bắt đầu xếp lịch tự động**. Chọn phương án để xem số ca, điểm phạt và phân phòng.
5. Xuất CSV theo môn và theo phòng. Bộ mẫu có 6 dòng môn và 7 dòng phân phòng, không tính tiêu đề.
6. Xác nhận đã lưu và mở lại trong **Lịch sử**. Nếu còn gói chờ, giữ cửa sổ mở và bấm **Lưu lại vào Lịch sử** sau khi khôi phục kết nối.

## Dùng dữ liệu riêng

Nhập trực tiếp hoặc dùng mẫu CSV cho môn, ca và phòng. Có thể bổ sung đồ thị xung đột DIMACS. Muốn phát hiện sinh viên trùng lịch, cung cấp danh sách đăng ký. Nếu chỉ có sĩ số, hãy khai báo những cặp môn cần tách ca.

Giao diện chạy trong `apps/desktop-app/ui`. Máy chủ Python mở trên `127.0.0.1`, chuyển từng đợt cho `python/solve.py` và truyền tiến độ về cửa sổ. MongoDB lưu bản dữ liệu và các lượt sau khi giải. Cửa sổ có thể tự đóng phiên khi thoát. Dùng [tools/Dung.cmd](tools/Dung.cmd) nếu cần dừng thủ công sau khi lưu xong.

## Đọc mã

- [Luồng từ nút chạy đến kết quả](docs/REPORT.md#muc-07)
- [Chín thuật toán và cách tính điểm](docs/REPORT.md#muc-03)
- [Học tăng cường và kiểm định lịch](docs/REPORT.md#muc-09)
- [Hướng dẫn thí nghiệm ngoại tuyến](ml/README.md)
- [Danh mục tệp và tác dụng](docs/REPORT.md#muc-b)

Dữ liệu cá nhân, tệp trạng thái, hồ sơ cửa sổ và các kho cục bộ nằm ngoài mã nguồn. Giữ nguyên `.runtime` khi cập nhật ứng dụng.

