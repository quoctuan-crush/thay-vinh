# ExamDesk · Xếp lịch thi và phân phòng

Mở **[Khoi-dong.cmd](Khoi-dong.cmd)** trên Windows để nhập môn, chọn ca, khai báo phòng, so sánh lịch và xuất CSV.

[Đọc báo cáo HTML](docs/REPORT.html) · [Bản Markdown](docs/REPORT.md) · [Mở lưu đồ](docs/legacy/luong-xep-lich-thi.html) · [Tra cấu trúc tệp](docs/legacy/luong-xep-lich-thi.html#thu-muc) · [Kiểm thử](docs/testing/acceptance.md) · [Khôi phục dữ liệu](docs/operations/recovery.md)

## Chạy lần đầu

- Cài Node.js từ 22.12 (kèm npm) và Python từ 3.11. Bản này đã chạy với Node.js 24.21 và Python 3.15. CMD dùng `python` trên PATH. Nếu bạn tự tạo `.venv`, CMD ưu tiên Python trong đó. Nếu thiếu thư viện, lần mở đầu cần kết nối để cài [các phụ thuộc](requirements.txt).
- Ứng dụng dùng Edge hoặc Chrome để hiển thị cửa sổ. Nếu không tìm thấy, trình duyệt mặc định sẽ mở địa chỉ cục bộ.
- Muốn lưu và mở lịch sử, cài MongoDB Server có `mongod` hoặc cấu hình `MONGODB_URI` trỏ đến kho hỗ trợ giao dịch. Khi kho chưa sẵn sàng, vẫn có thể xếp lịch và xuất CSV.
- Mô hình RL mẫu đã đi kèm. PyTorch chỉ cần cho việc huấn luyện và kiểm tra tương đương với mạng khi học.

## Chạy thử trong vài phút

1. Mở `Khoi-dong.cmd`. Chọn **Hướng dẫn nhanh → Chạy thử với dữ liệu mẫu**.
2. Kiểm tra 6 môn, 4 ca và 3 phòng. Có 202 lượt đăng ký của 164 sinh viên.
3. Bấm **Tiếp tục xếp lịch**. Mặc định DSATUR và WP thử với seed 17 và 31, tổng cộng 4 lượt.
4. Bấm **Bắt đầu xếp lịch tự động**. Chọn phương án để xem số ca, điểm phạt và phân phòng.
5. Xuất CSV theo môn và theo phòng. Bộ mẫu có 6 dòng môn và 7 dòng phân phòng, không tính tiêu đề.
6. Xác nhận đã lưu và mở lại trong **Lịch sử**. Nếu còn gói chờ, giữ cửa sổ mở và bấm **Lưu lại vào Lịch sử** sau khi khôi phục kết nối.

## Dùng dữ liệu riêng

Nhập trực tiếp hoặc dùng mẫu CSV cho môn, ca và phòng. Có thể bổ sung đồ thị xung đột DIMACS. Muốn phát hiện sinh viên trùng lịch, cung cấp danh sách đăng ký. Nếu chỉ có sĩ số, hãy khai báo những cặp môn cần tách ca.

Giao diện chạy trong `src/frontend`. Máy chủ NestJS với Express mở trên `127.0.0.1`, chuyển từng đợt cho `src/backend/src/services/solve.py` và truyền tiến độ về cửa sổ. MongoDB lưu bản dữ liệu và các lượt sau khi giải. Cửa sổ có thể tự đóng phiên khi thoát. Dùng [scripts/Dung.cmd](scripts/Dung.cmd) nếu cần dừng thủ công sau khi lưu xong.

## Đường đi của một yêu cầu

[Khoi-dong.cmd](Khoi-dong.cmd) gọi [app.mts](app.mts). Nếu chưa có thư viện, lần đầu cần Internet để chạy `npm ci` và cài [thư viện Python](requirements.txt). Vite đóng gói React, còn tsc biên dịch máy chủ NestJS. [Launcher](src/backend/app/launcher.ts) dùng lại phiên đang hoạt động hoặc mở ứng dụng trên `127.0.0.1`. NestJS phục vụ cả giao diện và API.

| Lớp | Đọc mã ở đâu | Vai trò |
|---|---|---|
| React | [Layout](src/frontend/src/components/Layout.tsx), [Review](src/frontend/src/screens/Review.tsx) | Hiển thị và nhận lệnh |
| Zustand và TanStack Query | [store.ts](src/frontend/src/entities/store.ts), [useExam.ts](src/frontend/src/hooks/useExam.ts) | Giữ bản nháp và nhận tiến độ, quản lý dữ liệu máy chủ |
| HTTP | [api.ts](src/frontend/src/services/api.ts), [contracts.ts](src/shared/contracts.ts) | Gửi `POST /api/solve/stream` và đọc NDJSON |
| NestJS | [main.ts](src/backend/app/main.ts), [controller](src/backend/src/api/scheduling.controller.ts), [DTO](src/backend/src/dto/requests.ts) | Kiểm tra nguồn, chọn tuyến và xác thực JSON |
| Xếp lịch | [SolverService](src/backend/src/services/solver.service.ts), [solve.py](src/backend/src/services/solve.py) | Dùng tiến trình Python để dựng đồ thị, phân phòng, thử RL và kiểm định |
| MongoDB | [HistoryService](src/backend/src/services/history.service.ts), [repository](src/backend/src/repositories/history.repository.ts) | Ghi đợt và các lượt bằng giao dịch Mongoose |
| Phản hồi | [Results](src/frontend/src/screens/Results.tsx), [History](src/frontend/src/screens/History.tsx) | So sánh phương án, xuất CSV và đọc lịch đã lưu |

[AppModule](src/backend/app/app.module.ts) ghép [SchedulingModule](src/backend/src/scheduling.module.ts) với [HistoryModule](src/backend/src/history.module.ts). Ở giao diện, [useSources](src/frontend/src/hooks/useSources.ts) xử lý nhập tệp, [useExam](src/frontend/src/hooks/useExam.ts) theo dõi phiên và điều phối xếp lịch, [useHistory](src/frontend/src/hooks/useHistory.ts) quản lý lịch sử. ESLint kiểm tra quy tắc React Hooks và phát hiện màn hình gọi thẳng dịch vụ hoặc controller gọi thẳng kho dữ liệu.

NestJS đọc số luồng từ `config.yaml` và chuyển cho [tiến trình Python](src/backend/src/infra/python.ts) qua `EXAMDESK_SOLVER_THREADS`. Khi chạy bộ giải Python riêng, mặc định là 2 luồng.

Cấu hình chung nằm trong [config.yaml](config.yaml). Muốn đổi riêng trên máy, sao chép [.env.example](.env.example) thành `.env`. Dữ liệu mặc định nằm trong `.runtime`. Giữ nguyên cổng và đường dẫn dữ liệu khi nâng cấp.

Để tra 14 thao tác API, chạy `.\Khoi-dong.cmd --no-browser` rồi mở đường dẫn `/docs` hoặc `/openapi.json` tại địa chỉ in ra. Đóng phiên bằng `.\scripts\Dung.cmd` sau khi lưu xong.

## Kiểm thử

```powershell
npm ci
npm run lint
npm run build
npm test
python -m pip install -r requirements.txt
python -B -X utf8 -m unittest discover -s src/backend/tests -v
```

Dùng cùng Python với ứng dụng. Nếu dùng môi trường ảo, thay `python` bằng `.\.venv\Scripts\python.exe`. Jest kiểm tra các tuyến NestJS và giao dịch, Vitest kiểm tra React. unittest kiểm tra thuật toán và worker. Để chạy đủ 90 bài cần mongod và PyTorch. Xem [kịch bản nghiệm thu](docs/testing/acceptance.md) trước khi thử ghi hoặc xóa.

## Đọc mã

- [Luồng từ nút chạy đến kết quả](docs/REPORT.md#muc-07)
- [Chín thuật toán và cách tính điểm](docs/REPORT.md#muc-03)
- [Học tăng cường và kiểm định lịch](docs/REPORT.md#muc-09)
- [Hướng dẫn thí nghiệm ngoại tuyến](scripts/ml/README.md)
- [Danh mục tệp và tác dụng](docs/REPORT.md#muc-b)

Dữ liệu cá nhân, tệp trạng thái, hồ sơ cửa sổ và các kho cục bộ nằm ngoài mã nguồn. Giữ nguyên `.runtime` khi cập nhật ứng dụng.
