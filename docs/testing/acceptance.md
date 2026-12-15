# Kiểm thử và nghiệm thu ExamDesk

[Đọc báo cáo và kết quả đo](../REPORT.md#muc-12) · [Mở lưu đồ](../legacy/luong-xep-lich-thi.html) · [Xử lý lỗi lưu](../operations/recovery.md)

## Kiểm thử tự động

Từ thư mục gốc, dùng cùng trình thông dịch Python như lúc khởi động. Nếu dùng môi trường ảo, thay `python` bằng `.\.venv\Scripts\python.exe`.

```powershell
python -B -X utf8 -m unittest discover -s packages/exam-core/tests -v
python -B -X utf8 -m unittest discover -s packages/rl-policy/tests -v
python -B -X utf8 -m unittest discover -s tests/desktop-app -v
node --check apps/desktop-app/ui/app.js
```

Mốc đối chiếu ngày 15/12/2026 gồm 19 ca lõi, 7 ca chính sách và 38 ca ứng dụng. Kiểm tra số ca bỏ qua ở mỗi lần chạy. Một số ca cần PyTorch hoặc mongod. Node dùng cho bước kiểm tra cú pháp. Bộ thử lưu trữ tự tạo thư mục và cổng riêng.

Để đánh giá lại chính sách đi kèm, chạy `python -B -X utf8 ml/evaluation/compare.py`. Kết quả ghi vào `ml/artifacts/test-report.json`. Không chạy lệnh huấn luyện nếu chỉ cần đo mô hình hiện hành.

## Phiên thử độc lập trên Windows

Chạy từ một cửa sổ PowerShell riêng để biến môi trường chỉ tác động đến phiên thử. Dùng cổng MongoDB còn trống, ví dụ 33857. Nếu cổng này đang dùng, chọn cổng trống khác cho kho thử mới. Không gán cổng thử cho dữ liệu đang sử dụng.

```powershell
$env:EXAM_DATA = Join-Path $env:TEMP ("examdesk-qa-" + [guid]::NewGuid().ToString('N'))
$env:MONGODB_URI = ''
$env:MONGO_PORT = '33857'
$env:EXAMDESK_PORT = ''
$env:RL_MODEL_DIR = ''
.\Khoi-dong.cmd
```

Muốn kiểm tra HTTP bằng công cụ tự động, thay lệnh cuối bằng `.\Khoi-dong.cmd --no-browser`. Dùng địa chỉ được in ra. Chế độ này vẫn phục vụ giao diện, không tự mở cửa sổ. Kết thúc bằng `.\tools\Dung.cmd` trong cùng phiên PowerShell.

## Ma trận nghiệm thu thủ công

| Mã | Thao tác | Điều kiện đạt |
|---|---|---|
| A01 | Mở CMD và chọn Trợ giúp → Chạy thử với dữ liệu mẫu | 6 môn, 4 ca, 3 phòng |
| A02 | Tiếp tục với cấu hình mặc định | DSATUR, WP, seed 17 và 31, tổng cộng 4 lượt |
| A03 | Bấm chạy, quan sát bộ đếm | Không tạo hai đợt do bấm đúp, bộ đếm đạt 4/4 |
| A04 | Kiểm tra lịch | Toán và Web khác ca, hai môn máy dùng phòng máy đúng thời điểm |
| A05 | Bật RL và chạy lại | Chỉ nhận đề xuất khi hợp lệ và giảm điểm. Mô hình hiện hành cho 5 điểm ở bộ mẫu với DSATUR seed 17 |
| A06 | Xuất hai CSV | 6 dòng môn, 7 dòng phân phòng, tổng 202 người được phân theo lượt đăng ký |
| A07 | Mở lại cửa sổ hoặc tải lại rồi vào Lịch sử | Mở được đợt đã lưu và xuất lại lịch |
| A08 | Dùng hai môn và dữ liệu mục 07.5, ép cả hai vào C1 | Báo SHARED_FIXED_SLOT |
| A09 | Dừng một đợt đủ lâu để có thể bấm dừng | CANCELLED nếu yêu cầu tới khi đang giải, không giữ lịch dở |
| A10 | Mở phiên thử với thư mục mô hình trống | Có thể chạy bộ giải gốc, lựa chọn RL không sẵn sàng |
| A11 | Mô phỏng lỗi lưu trên kho thử | Còn kết quả để xuất, có nút lưu lại và không nhân đôi cùng mã |
| A12 | Xóa riêng đợt thử đã chọn | Các đợt khác vẫn mở được, lịch cũ được bảo vệ |
| A13 | Mở lưu đồ, kéo, thu phóng, tìm `solve.py` ở trang cấu trúc | Có thể đi từ bước W1 tới tệp và quay lại |

Chỉ thực hiện các thử nghiệm xóa, cố tình làm gián đoạn và thay cấu hình trên dữ liệu thử.

## Nhật ký nghiệm thu đề xuất

| Mục ghi nhận | Giá trị cần lưu |
|---|---|
| Môi trường | Phiên bản mã, hệ điều hành, Python, MongoDB và phiên bản mô hình |
| Đầu vào | Số môn, số người, số đăng ký, số ca, phòng, cặp xung đột |
| Cấu hình | Thuật toán, seed, giới hạn, trọng số, số bước RL |
| Kết quả | Số lượt đạt, số ca, điểm trước và sau, thời gian, trạng thái lưu |
| Bằng chứng | Kết quả kiểm thử, bảng đối chiếu hai CSV, kết quả mở lại từ lịch sử |
| Nếu sai | Ca tái hiện nhỏ nhất, kết quả mong đợi, thực tế và vị trí xử lý |

