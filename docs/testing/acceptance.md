# Kiểm tra trước khi trình diễn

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
node run.cjs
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
