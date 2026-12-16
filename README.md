# ExamDesk · Xếp lịch thi và phân phòng

Mở **[Khoi-dong.cmd](Khoi-dong.cmd)** trên Windows để nhập môn, chọn ca, khai báo phòng, so sánh lịch và xuất CSV.

[Đọc báo cáo HTML](docs/REPORT.html) · [Bản Markdown](docs/REPORT.md) · [Mở lưu đồ](docs/legacy/luong-xep-lich-thi.html) · [Tra cấu trúc tệp](docs/legacy/luong-xep-lich-thi.html#thu-muc) · [Kiểm thử](docs/testing/acceptance.md) · [Khôi phục dữ liệu](docs/operations/recovery.md)

## Chạy lần đầu

- Dùng Python 3.11 trở lên. CMD ưu tiên `.venv\Scripts\python.exe` rồi đến `python` trên PATH. Nếu thiếu thư viện, lần mở đầu cần kết nối để cài [các phụ thuộc](requirements.txt).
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

Giao diện chạy trong `src/frontend`. Máy chủ FastAPI qua Uvicorn mở trên `127.0.0.1`, chuyển từng đợt cho `src/backend/src/services/solve.py` và truyền tiến độ về cửa sổ. MongoDB lưu bản dữ liệu và các lượt sau khi giải. Cửa sổ có thể tự đóng phiên khi thoát. Dùng [scripts/Dung.cmd](scripts/Dung.cmd) nếu cần dừng thủ công sau khi lưu xong.

## Đường đi của một yêu cầu

`Khoi-dong.cmd` gọi [app.py](app.py). [Launcher](src/backend/app/launcher.py) chọn cổng, mở cửa sổ và dùng lại phiên nếu đang chạy. [FastAPI](src/backend/app/main.py) phục vụ giao diện và API trên cùng địa chỉ. Không cần chạy riêng frontend hay cài Node để mở ứng dụng.

| Lớp | Đọc mã ở đâu | Vai trò |
|---|---|---|
| Giao diện | [screens](src/frontend/src/screens) và [components](src/frontend/src/components) | Hiển thị, nhận thao tác và báo lỗi theo ô |
| Điều phối | [hooks/solver.js](src/frontend/src/hooks/solver.js), [services/api.js](src/frontend/src/services/api.js) | Gửi `POST /api/solve/stream` với `catalog` và `config` |
| Nhận yêu cầu | [middleware](src/backend/src/middleware), [api](src/backend/src/api), [dto](src/backend/src/dto) | Kiểm tra nguồn và dữ liệu JSON |
| Lập lịch | [services](src/backend/src/services) và [schemas](src/backend/src/schemas) | Dựng đồ thị, xếp ca, phân phòng, kiểm định và thử cải thiện bằng RL |
| Lưu kết quả | [repositories](src/backend/src/repositories) và [infra](src/backend/src/infra) | Ghi giao dịch MongoDB hoặc gửi lại gói chờ lưu |
| Trả về | [stream.js](src/frontend/src/services/stream.js) và [results.js](src/frontend/src/screens/results.js) | Đọc tiến độ NDJSON, hiển thị lịch và cho tải CSV |

Xem [cấu hình mặc định](config.yaml) và [biến môi trường tùy chọn](.env.example). Dữ liệu mặc định nằm trong `.runtime`. Để xem danh sách API, chạy `Khoi-dong.cmd --no-browser` và thêm `/openapi.json` vào địa chỉ được in ra. Dùng `scripts\Dung.cmd` sau khi kiểm tra.

## Kiểm thử

```powershell
python -m pip install -r requirements.txt
python -B -X utf8 -m unittest discover -s src/backend/tests -v
node --test src/frontend/tests/frontend.test.mjs
```

Dùng đúng Python của ứng dụng. Kiểm thử JavaScript cần Node 22.12 trở lên. Một số kiểm thử tích hợp hoặc đối chiếu mô hình cần thêm mongod hoặc PyTorch.

## Đọc mã

- [Luồng từ nút chạy đến kết quả](docs/REPORT.md#muc-07)
- [Chín thuật toán và cách tính điểm](docs/REPORT.md#muc-03)
- [Học tăng cường và kiểm định lịch](docs/REPORT.md#muc-09)
- [Hướng dẫn thí nghiệm ngoại tuyến](scripts/ml/README.md)
- [Danh mục tệp và tác dụng](docs/REPORT.md#muc-b)

Dữ liệu cá nhân, tệp trạng thái, hồ sơ cửa sổ và các kho cục bộ nằm ngoài mã nguồn. Giữ nguyên `.runtime` khi cập nhật ứng dụng.
