# Kiểm thử và nghiệm thu ExamDesk

[Đọc báo cáo và kết quả đo](../REPORT.md#muc-12) · [Mở lưu đồ](../architecture/luong-xep-lich-thi.html) · [Xử lý lỗi lưu](../operations/recovery.md)

## Kiểm thử tự động

Dùng Node.js từ 22.12 và npm. Chạy các lệnh sau tại thư mục gốc.

```powershell
npm ci
npm run check
```

Lệnh `npm run check` kiểm tra ESLint, kiểu TypeScript, bản dựng React và chạy Jest, Vitest. Mốc đối chiếu gồm 125 bài Jest (gồm 24 bài nhập liệu và quy tắc chung) và 26 bài Vitest. Cần Node.js từ 22.12 và mongod cho nhóm giao dịch. Lệnh `npm test` tự biên dịch lại mã phía máy chủ, bộ nhập liệu, bộ giải và Deep RL trước khi chạy Jest. Dùng `npm run build:ui` để kiểm tra thêm bản đóng gói React. Bộ thử MongoDB tạo thư mục và cổng riêng.

Để đánh giá lại chính sách đi kèm, chạy `npm run rl:evaluate`. Kết quả ghi vào `scripts/ml/artifacts/test-report.json`. Khi chỉ đo mô hình hiện hành, giữ nguyên manifest và trọng số.


## Kiểm tra các thay đổi ở React và NestJS

- Đổi mã ca mặc định, chọn **Kỳ thi mới** và giữ bản nháp. Mã vừa sửa vẫn còn.
- Trong bảng môn, dùng Insert để thêm dòng, F4 để sửa sinh viên, Esc để đóng khung và Ctrl+Enter để kiểm tra.
- Thử chọn hai tệp cùng loại một lúc. Giao diện báo lỗi và giữ các tệp đã chọn từ trước.
- Gửi seed trùng hoặc cấu hình vượt 240 lượt. NestJS trả HTTP 400 trước khi mở NDJSON.
- Gửi lại một đợt lưu bị trùng cặp thuật toán và seed. Hệ thống từ chối trước khi ghi MongoDB.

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

Muốn kiểm tra HTTP bằng công cụ tự động, thay lệnh cuối bằng `.\Khoi-dong.cmd --no-browser`. Dùng địa chỉ được in ra. Chế độ này vẫn phục vụ giao diện, không tự mở cửa sổ. Kết thúc bằng `.\scripts\Dung.cmd` trong cùng phiên PowerShell.

## Ma trận nghiệm thu thủ công

| Mã | Thao tác | Điều kiện đạt |
|---|---|---|
| A01 | Mở CMD và chọn Hướng dẫn nhanh → Chạy thử với dữ liệu mẫu | 6 môn, 4 ca, 3 phòng |
| A02 | Tiếp tục với cấu hình mặc định | DSATUR, WP, seed 17 và 31, tổng cộng 4 lượt |
| A03 | Bấm chạy, quan sát bộ đếm | Không tạo hai đợt do bấm đúp, bộ đếm đạt 4/4 |
| A04 | Kiểm tra lịch | Toán và Web khác ca, hai môn máy dùng phòng máy đúng thời điểm |
| A05 | Chọn Nâng cao → Tối ưu bằng Deep RL rồi chạy lại | Chỉ nhận đề xuất khi hợp lệ và giảm điểm. Kiểm tra giao diện hiển thị TensorFlow.js, lịch sử có phiên bản mô hình và 5 điểm ở bộ mẫu với DSATUR seed 17 |
| A06 | Xuất hai CSV | 6 dòng môn, 7 dòng phân phòng, tổng 202 người được phân theo lượt đăng ký |
| A07 | Mở lại cửa sổ hoặc tải lại rồi vào Lịch sử đã lưu | Mở được đợt đã lưu và xuất lại lịch |
| A08 | Dùng hai môn và dữ liệu mục 07.5, ép cả hai vào C1 | Báo SHARED_FIXED_SLOT |
| A09 | Dừng một đợt đủ lâu để có thể bấm dừng | CANCELLED nếu yêu cầu tới khi đang giải, không giữ lịch dở |
| A10 | Mở phiên thử với thư mục mô hình trống | Có thể chạy bộ giải gốc, lựa chọn RL không sẵn sàng |
| A11 | Mô phỏng lỗi lưu trên kho thử | Còn kết quả để xuất, có nút lưu lại và không nhân đôi cùng mã |
| A12 | Xóa riêng đợt thử đã chọn | Các đợt khác vẫn mở được. Thiếu lượt hoặc sai mã liên kết sẽ hủy giao dịch |
| A13 | Mở lưu đồ, kéo, thu phóng, tìm `solve-batch.ts` ở trang cấu trúc | Có thể đi từ bước W1 tới tệp và quay lại |
| A14 | Mở kho thử mới rồi lưu đợt A02 | Ban đầu chỉ có `native_history` và `native_runs` rỗng. Sau khi lưu có 1 đợt và 4 lượt cùng `batchId`, thứ tự 0 đến 3 |
| A15 | Chọn **Lịch sử đã lưu → Dữ liệu** ở đợt A09 | Xem được mã, đầu vào và cấu hình kể cả khi chưa có lịch. Bản nháp đang nhập vẫn còn |
| A16 | Mở đầu báo cáo HTML và lần lượt chọn 9 chặng | Liên kết ở mỗi chặng mở đúng ô trong lưu đồ và đúng mục báo cáo |
| A17 | Tại W9, thử hai lựa chọn | Khi bỏ qua RL, đi tới W13. Khi đủ điều kiện, đi qua W10–W12 trước khi xếp hạng |

Chỉ thực hiện các thử nghiệm xóa, cố tình làm gián đoạn và thay cấu hình trên dữ liệu thử.

## Nhật ký nghiệm thu đề xuất

| Mục ghi nhận | Giá trị cần lưu |
|---|---|
| Môi trường | Phiên bản mã, hệ điều hành, Node.js, MongoDB và phiên bản mô hình |
| Đầu vào | Số môn, số người, số đăng ký, số ca, phòng, cặp xung đột |
| Cấu hình | Thuật toán, seed, giới hạn, trọng số, số bước RL |
| Kết quả | Số lượt đạt, số ca, điểm trước và sau, thời gian, trạng thái lưu |
| Bằng chứng | Kết quả kiểm thử, bảng đối chiếu hai CSV, kết quả mở lại từ lịch sử |
| Nếu sai | Ca tái hiện nhỏ nhất, kết quả mong đợi, thực tế và vị trí xử lý |
