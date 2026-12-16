# Vận hành và khôi phục ExamDesk

[Hướng dẫn mở ứng dụng](../../README.md) · [Vòng đời lịch sử](../REPORT.md#muc-08) · [Nghiệm thu](../testing/acceptance.md)

## Nếu còn kết quả chưa lưu

**Giữ cửa sổ mở và xuất cả hai CSV.** Khi máy chủ trả về một đợt chưa ghi được, cửa sổ giữ gói dữ liệu trong bộ nhớ. Khôi phục kết nối rồi bấm **Lưu lại vào Lịch sử**. Mở đợt vừa ghi trong Lịch sử để kiểm tra số lượt và lịch đã chọn.

Gói thử lại giữ nguyên mã. Nếu giao dịch đã thành công nhưng mất phản hồi, gửi lại đúng gói không nhân đôi đợt. Đóng cửa sổ hoặc tải lại trang có thể làm mất gói chưa lưu. CSV giữ lịch đã chọn nhưng thiếu dữ liệu cần để khôi phục toàn bộ đợt.

## Xác định đúng kho

Ứng dụng xem `MONGODB_URI` trước. Nếu có, phần lưu trữ kết nối tới kho ngoài. Nếu dùng kho cục bộ, thư mục gốc là `EXAM_DATA` hoặc `.runtime`. Thứ tự chọn cổng là `MONGO_PORT`, tệp `native-mongo.port` rồi giá trị mặc định 27183. Cổng của giao diện và cổng của MongoDB là hai giá trị độc lập.

Đoạn PowerShell sau chạy từ thư mục dự án, chỉ đọc cấu hình và không in chuỗi kết nối.

```powershell
if ($env:MONGODB_URI) {
    Write-Output 'Đang dùng kho MongoDB bên ngoài.'
} else {
    $root = if ($env:EXAM_DATA) { $env:EXAM_DATA } else { '.runtime' }
    $pin = Join-Path $root 'native-mongo.port'
    $port = if ($env:MONGO_PORT) { $env:MONGO_PORT } elseif (Test-Path -LiteralPath $pin) {
        (Get-Content -LiteralPath $pin -Raw).Trim()
    } else { '27183' }
    if ($port -notmatch '^[0-9]{1,5}$' -or [int]$port -lt 1 -or [int]$port -gt 65535) {
        throw 'Cổng MongoDB không hợp lệ.'
    }
    $folder = Join-Path $root "mongo-$port"
    Write-Output $folder
    Test-Path -LiteralPath (Join-Path $folder 'WiredTiger')
}
```

Kết quả `False` trên máy mới có thể là chưa tạo kho. Nếu từng có dữ liệu, kiểm tra lại thư mục và cổng trước khi tiếp tục. Tệp ghim trỏ sai sẽ làm khởi tạo báo lỗi. Giữ nguyên kho ban đầu trong quá trình tìm nguyên nhân.

## Các lỗi thường gặp

| Dấu hiệu | Cách xử lý |
|---|---|
| Lỗi Node.js hoặc npm | Kiểm tra `node -v` và `npm -v`, dùng Node.js từ 22.12. Từ gốc dự án chạy `npm ci` và `npm run build` |
| Không tìm thấy Python | Kiểm tra `python --version` và `.venv\Scripts\python.exe`. Cài thư viện bằng đúng trình thông dịch mà CMD sử dụng |
| Cửa sổ trống hoặc không mở được | Xem `desktop-app.log` trong thư mục dữ liệu. Kiểm tra trình duyệt và cổng `EXAMDESK_PORT` nếu đã đặt |
| Báo thiếu mongod | Kiểm tra cài đặt MongoDB Server và `MONGOD_PATH`. Tập lệnh cài thư viện Python không cài máy chủ MongoDB |
| Cổng thuộc kho khác | Kiểm tra thư mục, cổng, phiên cũ. Không dừng tiến trình của phần mềm khác |
| Lịch sử trống | Kiểm tra URI, thư mục và tệp ghim. Đối chiếu dữ liệu trước khi chuyển cổng |
| Không ghi được | Xem nhật ký MongoDB, trạng thái replica set và quyền ghi. Nếu một tài liệu quá lớn, lưu CSV và xem lại quy mô dữ liệu |
| Thiếu lượt khi mở một đợt | Giữ bản ghi để kiểm tra. Đối chiếu số lượt trong đợt với danh sách khóa, ưu tiên phục hồi từ bản sao |
| Mô hình không sẵn sàng | Có thể dùng lịch gốc. Kiểm tra `RL_MODEL_DIR`, `model-manifest.json` và JSON trọng số cùng phiên bản |
| Mất luồng giữa chừng | Kiểm tra Lịch sử trước khi chạy lại. Một yêu cầu xếp lịch mới sẽ tạo mã mới |

## Sao lưu và thử phục hồi kho cục bộ

1. Xử lý mọi gói chờ, đóng cửa sổ và dùng `scripts\Dung.cmd` nếu cần. Chờ đúng tiến trình MongoDB do ứng dụng quản lý thoát hoàn toàn.
2. Khi kho đã dừng sạch, sao chép trọn thư mục `mongo-<cổng>` và tệp `native-mongo.port` nếu có, ghi lại phiên bản MongoDB cùng đường dẫn và cổng gốc. Giữ bản sao ở nơi hạn chế truy cập.
3. Thử phục hồi trên một bản sao trong thư mục riêng. Dùng phiên bản MongoDB tương thích, giữ đúng cấu trúc và số cổng đã ghi. Bảo đảm cổng đó trống và không có biến URI chuyển hướng sang kho khác.
4. Đặt `EXAM_DATA` cho phiên thử trỏ tới thư mục cha chứa bản sao. Mở bằng CMD, xác nhận số đợt, mở một lịch đã biết, so sánh số môn và thử xuất CSV.
5. Dừng phiên thử với cùng biến môi trường. Chỉ sử dụng bản phục hồi khi đã đối chiếu kết quả. Giữ kho ban đầu để có thể quay lại.

Với kho ngoài, dùng quy trình sao lưu và khôi phục của người quản trị kho. Các bước sao chép thư mục trên chỉ áp dụng cho kho cục bộ đã dừng sạch.
