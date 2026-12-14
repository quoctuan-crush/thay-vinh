# Kiểm tra trước khi trình diễn

## ExamDesk WinForms

Chạy trong PowerShell từ thư mục gốc sau khi [cài môi trường](../../apps/desktop-native/README.md). Mặc định bộ kiểm thử yêu cầu các cổng HTTP của dự án trống.

```powershell
python -X utf8 -B -m unittest discover -s tests/desktop-native
powershell -NoProfile -ExecutionPolicy Bypass -File tests/desktop-native/verify.ps1
```

Để kiểm tra thêm dữ liệu của bạn, điền đường dẫn theo thứ tự **môn hoặc đăng ký → ca → phòng → DIMACS nếu có**. Tên tệp có thể tùy chọn. Đoạn sau chỉ đặt biến cho phiên PowerShell đang dùng.

```powershell
$env:EXAM_SMOKE_INPUT = 'D:\DuLieu\dang-ky.csv;D:\DuLieu\ca.csv;D:\DuLieu\phong.csv'
try {
    powershell -NoProfile -ExecutionPolicy Bypass -File tests/desktop-native/verify.ps1 -TimeoutSeconds 270
} finally {
    Remove-Item Env:EXAM_SMOKE_INPUT -ErrorAction SilentlyContinue
}
```

Nếu phải giữ một phiên web độc lập đang mở, có thể thêm `-AllowExistingHttp`. Các cổng đã bận tại thời điểm bắt đầu sẽ được ghi rõ và loại khỏi phép thử cổng trống. Vẫn kiểm tra các tiến trình con và các cổng còn lại. Bộ thử chọn thư mục MongoDB riêng và thay thế cấu hình kết nối trong tiến trình thử.

| Thao tác | Điều kiện đạt |
| --- | --- |
| Mở cửa sổ, chọn nhập, thay đổi kích thước | Hiện logo, số liệu ban đầu là ∞. Bốn ô tệp và bốn tên mẫu CSV đọc được. |
| Nạp tệp lỗi hoặc nhập tay | Chỉ đúng dòng cần sửa. Hủy sửa giữ dữ liệu cũ. Mã sinh viên trùng bị chặn, sĩ số được tính từ danh sách. |
| Tạo nhiều ca, chuyển bảng rồi quay lại | Giữ dữ liệu. Từ chối giờ trùng và ca bị xóa khi vẫn còn tham chiếu. |
| Chạy mặc định, thử hủy rồi chạy lại | Có tiến độ, hủy đưa về trạng thái có thể sửa. Lần hợp lệ trả về lịch theo ca. |
| Chọn lượt, lọc, mở lịch sử | Không trộn lịch đã lưu với dữ liệu đang sửa. Số lượt, số môn và số ca khớp sau khi mở lại. |
| Xuất hai CSV với dữ liệu riêng | [Bộ đối chiếu](../../tests/desktop-native/check_exports.py) đọc lại tệp, kiểm tra từng môn, đủ chỗ, phòng máy, thời gian, giám thị và xung đột. |

Kết quả nằm ở `.runtime/native-tests/<mã-lần-thử>/`. Xem `verification.log`, `stdout.log`, `stderr.log` và ảnh theo từng bước. Thư mục có thể chứa dữ liệu đăng ký, ảnh và cơ sở dữ liệu tạm nên chỉ lưu cục bộ. Xem [báo cáo](../REPORT.md) để biết các lần kiểm tra đã thực hiện.

---

## Kiểm thử tích hợp bản web cũ

Các mục tiếp theo chỉ dành cho bản web và API cũ.

Dùng thư mục dữ liệu riêng để những lần chạy thử không làm thay đổi học kỳ đang sử dụng. Các lệnh dưới đây chạy trong PowerShell từ thư mục gốc, với Python đã cài các gói của bộ giải. Nếu dùng môi trường ảo, kích hoạt trước khi chạy lệnh Python.

## Kiểm tra mã và mô hình

```powershell
npm.cmd --prefix apps/api ci
npm.cmd --prefix apps/web ci
npm.cmd --prefix apps/api run contracts
npm.cmd --prefix apps/api test
npm.cmd --prefix apps/web run build
python -B apps/scheduler-ai/openapi.py --check
python -B -m unittest discover -s packages/exam-core/tests
python -B -m unittest discover -s apps/scheduler-ai/tests
python -B -m unittest discover -s packages/rl-policy/tests
```

Dùng môi trường có PyTorch nếu cần so sánh trực tiếp mạng đã huấn luyện với bản suy luận NumPy. Khi đổi phiên bản FastAPI, kiểm tra thay đổi trong hợp đồng sinh lại trước khi cập nhật bản lưu.

## Chạy tích hợp

Mở một cửa sổ mới, giữ tiến trình chạy trong lúc thử.

```powershell
$env:EXAM_DATA='.runtime\integration'
$env:MONGO_PORT='27192'
$env:SOLVER_PORT='18070'
$env:API_PORT='13070'
node tools/legacy-web/run.cjs
```

Ở cửa sổ thứ hai, dùng cùng thư mục dự án. Mỗi lần thử HTTP và trình duyệt sẽ tạo học kỳ có mã ngẫu nhiên. Bài kiểm tra quyền ghi tự tạo và dọn một cơ sở dữ liệu riêng trên cùng replica set.

```powershell
$env:MONGO_PORT='27192'
$env:WEB_URL='http://127.0.0.1:13070'
$env:API_BASE_URL="$env:WEB_URL/api/v1"
node tests/integration/http.mjs
node tests/integration/lease.cjs
npm.cmd install --prefix .runtime/ui --no-audit --no-fund playwright
.\.runtime\ui\node_modules\.bin\playwright.cmd install chromium
$env:PLAYWRIGHT_PATH=(Resolve-Path '.runtime/ui/node_modules/playwright').Path
npm.cmd --prefix apps/web run test:e2e
```

Để đo 40 lần đọc tiến độ của đợt gần nhất, chạy `node tests/performance/polling.mjs MA_HOC_KY` với mã được in sau PASS của bài HTTP. Kết quả p50 và p95 chỉ phản ánh máy và dữ liệu đang thử. Nhấn Ctrl+C ở cửa sổ thứ nhất sau khi thử xong.

## Kết quả cần đối chiếu

| Tình huống | Điều kiện đạt |
| --- | --- |
| Nhập trùng một đăng ký | Chỉ rõ dòng lỗi. Gọi trực tiếp API nhận 422 và phiên bản không tăng. |
| Một sinh viên bị buộc thi hai môn cùng ca | Tiền kiểm trả 422, không có đợt và kỳ còn mở. |
| Hai lệnh giống nhau chạy đồng thời | Cùng mã đợt. Cùng khóa với cấu hình khác trả 409. |
| Hai môn có người học chung | 9 thuật toán cho hai ca tách biệt. Mỗi CSV có đủ sáu chỗ. |
| Hủy khi đang chạy | Lượt chưa xong bị hủy, khóa được nhả và đợt không còn xuất được. |
| Tranh chấp quyền ghi | Một tiến trình nhận lượt. Ghi lặp không tăng hai lần. Kết quả hết hạn hoặc sai mã bị loại. |
| Thay đổi phòng sau khi đã xếp | Lịch sử vẫn giữ đúng sức chứa cũ, kể cả khi xóa một đợt dùng chung bản chụp. |
| Giao diện | Nhập, chọn lịch, tải CSV, xem môn trùng, hủy, mở lại trang và điều hướng tại 375 px và 1280 px. |
