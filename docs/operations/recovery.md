# Chạy và khôi phục

## Cấu hình

`run.cjs` đọc các biến môi trường của tiến trình. Ở mặc định, MongoDB của dự án chỉ lắng nghe tại 127.0.0.1 trên cổng 27183 và giữ dữ liệu ở `.runtime/mongo-27183`. Trình khởi động tạo replica set một thành viên để sử dụng giao dịch. Dữ liệu của mỗi thư mục độc lập.

| Biến | Mặc định hoặc mục đích |
| --- | --- |
| API_PORT, SOLVER_PORT, MONGO_PORT | 3000, 8000, 27183 |
| EXAM_DATA | Thư mục .runtime của dự án |
| PYTHON, MONGOD_PATH | Đường dẫn chương trình khi cần chọn thủ công |
| SEED_DEMO | 1 tạo ví dụ HK01 khi danh sách học kỳ còn trống. Dùng 0 để bắt đầu trống. |
| MONGODB_URI | Nếu đặt, dùng replica set đã có và không khởi động MongoDB của dự án. Chỉ trỏ vào cơ sở dữ liệu dành riêng cho ứng dụng. |
| SCHEDULER_AI_INTERNAL_URL, INTERNAL_TOKEN | Dùng khi tách dịch vụ xếp lịch riêng. Hai đầu cần cùng khóa. Trình chạy cục bộ tự sinh khóa mỗi phiên. |
| WORKER_CONCURRENCY | 2 lượt đồng thời, tối đa 8 |
| WRITE_LIMIT_PER_MINUTE | 120 yêu cầu ghi trên mỗi địa chỉ IP ở một tiến trình API |
| RETENTION_DAYS | 0 cho phép xóa thủ công đợt đã đóng. Đặt lớn hơn 0 để yêu cầu giữ lịch sử trong số ngày đã chọn. |

## Xử lý sự cố

- **Cổng bận**. Kiểm tra [sức khỏe hệ thống](http://127.0.0.1:3000/api/v1/health). Nếu dịch vụ đã chạy, mở ứng dụng. Dùng Dung.cmd tại đúng thư mục khi muốn dừng. Không dừng MongoDB của phần mềm khác.
- **Máy vừa khởi động lại**. Chạy Khoi-dong.cmd tại thư mục cũ, kiểm tra database và solver đều true. Khi tiến trình bị ngắt, lượt PENDING có thể được nhận tiếp. Lượt RUNNING hết hạn được đánh dấu INTERRUPTED. Khi mọi lượt đã đóng, đợt có ít nhất một lịch hợp lệ sẽ hoàn tất, đợt còn lại chuyển FAILED. Có thể tạo đợt mới trong cùng học kỳ.
- **Mất kết nối sau khi gửi**. Đọc lịch sử hoặc gửi lại cùng yêu cầu và cùng khóa. Khi gặp 409, kiểm tra mã lỗi để phân biệt kỳ bận, danh mục vừa đổi hoặc khóa đã được dùng với nội dung khác. 429 kèm Retry-After. Với 5xx, ghi lại traceId, kiểm tra kết nối và trạng thái đợt trước khi gửi lại.
- **Mất mô hình**. Kiểm tra [trạng thái](http://127.0.0.1:3000/api/v1/models/status). Nếu không sẵn sàng, có thể xếp lịch bằng bộ giải gốc.
- **Sao lưu**. Dừng sạch bộ chạy và chờ mongod thoát trước khi sao chép toàn bộ thư mục dữ liệu cục bộ. Không đưa thư mục này, CSV đăng ký hoặc khóa nội bộ lên Git. Để thử khôi phục, dùng một bản sao và đặt EXAM_DATA trỏ vào thư mục cha chứa mongo-27183.

## Chạy bằng Docker Compose

Dùng Docker có Compose v2. Dừng bản cục bộ trên cổng 3000 trước. Mở PowerShell từ thư mục gốc và giữ nguyên cửa sổ cho cả lệnh khởi động và dừng.

```powershell
$env:INTERNAL_TOKEN=[guid]::NewGuid().ToString('N')
docker compose -f infra/compose.yaml up --build -d --wait
docker compose -f infra/compose.yaml ps
```

Mở [ExamDesk](http://127.0.0.1:3000). Chỉ cổng giao diện và API được công bố trên máy cục bộ. MongoDB dùng volume mongo-data riêng. Để dừng và giữ dữ liệu, chạy `docker compose -f infra/compose.yaml down`.
