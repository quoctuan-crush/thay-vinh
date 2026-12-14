[Mở hướng dẫn WinForms thuần](../desktop-native/README.md) · Tài liệu dưới đây mô tả phiên bản cũ, được giữ để đối chiếu.

# ExamDesk · Giao diện xếp lịch thi

## Kết nối hệ thống

Khởi động MongoDB, bộ giải và API theo hướng dẫn ở thư mục gốc. Mở [ExamDesk](http://127.0.0.1:3000/) bằng trình duyệt hoặc mở **node apps/desktop/build.cjs** để dùng cùng giao diện trong cửa sổ WinForms. Trang gửi yêu cầu đến `/api/v1` trên cùng máy chủ. Nếu mất kết nối, trang báo lỗi và cho phép thử lại.

1. Chọn học kỳ hoặc bấm **+ Học kỳ mới**. Mỗi ngày cần từ 2 đến 6 ca. Điền số giám thị có mặt, số phòng tối đa trong ca và số giám thị cần cho mỗi phòng.
2. Bấm **Xếp lịch**. Chọn **Tải tệp DIMACS / CSV** rồi **Xem trước dữ liệu**, hoặc **Nhập từng môn** và bấm **Thêm môn** sau mỗi môn. Bổ sung sĩ số cho các môn thiếu dữ liệu. **Lưu và tiếp tục** thay danh sách của học kỳ. Dùng **Sửa danh sách** để chỉnh dữ liệu hiện có, hoặc **Dùng danh mục đã lưu** để giữ nguyên.
3. Kiểm tra ca và phòng, thêm phòng nếu thiếu. Chọn **Tiếp tục chọn thuật toán**. Mỗi cặp thuật toán và giá trị khởi tạo tạo một lượt. Bật **Áp dụng RL** nếu muốn thử giảm điểm phạt. Kết quả chỉ thay lịch gốc khi hợp lệ và tốt hơn.
4. Chọn **Bắt đầu xếp lịch**. Có thể yêu cầu hủy khi đợt đang chạy. Đóng trang vẫn giữ công việc trên máy chủ. Mở **Lịch sử** để theo dõi hoặc so sánh lại.
5. Chọn **Xem lịch** ở lượt thành công của đợt hoàn tất. Mở từng môn để xem phân bổ phòng và các môn có sinh viên chung. Chọn **Theo ca** để nhóm các môn theo ngày, buổi và giờ. Hai nút xuất CSV tải toàn bộ lịch của lượt đã chọn theo môn hoặc theo phòng.

### Dữ liệu môn thi

Xem [mẫu CSV môn thi và DIMACS](../../README.md). Sĩ số quyết định số chỗ. Các môn có chung giảng viên, chung mã sinh viên hoặc có cạnh xung đột phải thi khác ca. Chỉ nhập sĩ số thì hệ thống chưa xác định được các sinh viên trùng môn.

### Tệp đăng ký

Dùng CSV UTF-8, dấu phẩy hoặc dấu chấm phẩy. Mỗi dòng là một cặp sinh viên và môn. Sinh viên có thể đăng ký nhiều môn. Với cùng mã môn, các dòng phải thống nhất tên, ca được phép và yêu cầu phòng máy.

```csv
ma_sv,ma_mon,ten_mon,ca_cho_phep,phong_may
SV01,MATH,Toán,,0
SV02,MATH,Toán,,0
SV02,WEB,Lập trình Web,C1|C2,1
```

Cột ca để trống cho phép mọi ca hiện có, hoặc dùng dấu `|` để ngăn các mã ca. Giá trị `1` ở cột cuối yêu cầu phòng máy. Dùng đúng mã ca đã khai báo trong học kỳ. Cũng có thể dùng tệp chỉ gồm ba cột đầu nếu mọi môn thi được ở tất cả các ca và không yêu cầu phòng máy.

## Chạy giao diện khi phát triển

Mở terminal ở `apps/web` với Node.js 22.12+ hoặc 24 và npm.

```sh
npm ci
npm run dev
```

Vite chuyển tiếp `/api` tới `http://127.0.0.1:3000`. Chạy `npm run build` để kiểm tra TypeScript rồi đóng gói vào `dist/index.html`. NestJS phục vụ thư mục này.

### Kiểm thử trình duyệt

Dùng cơ sở dữ liệu kiểm thử riêng. Mỗi lần chạy tạo một học kỳ có tiền tố `UITEST-` cùng dữ liệu và kết quả để kiểm tra lại. Cài Playwright và Chromium hoặc đặt `PLAYWRIGHT_PATH` trỏ tới module Playwright có sẵn và `CHROME_PATH` trỏ tới Chrome. Đặt `WEB_URL` theo địa chỉ hệ thống đang chạy, mặc định là `http://127.0.0.1:3000`. Chạy `npm run test:e2e` để kiểm tra nhập liệu, xử lý dòng trùng, tạo và theo dõi đợt, tải hai tệp CSV, xem môn có sinh viên chung và điều hướng trên hai cỡ màn hình.

## Bản thử ngoại tuyến

Mở trực tiếp `docs/legacy/giao-dien-xep-lich-thi.html` hoặc `dist/index.html` qua `file://` để xem bản minh họa, có nhãn **Ngoại tuyến**. Bản này dùng dữ liệu trình duyệt, bộ xếp thử theo lớp và tệp riêng gồm các cột `ma_mon,ten_mon,lop,si_so,hinh_thuc,so_phut`. Chỉ dùng dữ liệu mẫu. Bản thử chưa xét đăng ký cá nhân, giám thị hay ca đóng phòng. Dữ liệu thử lưu cục bộ trong khóa `examdesk-local:1` và tách biệt với lịch trên máy chủ.

## Mã nguồn

- `src/app/OnlineApp.tsx` điều phối học kỳ, lượt đang xem, bộ nhớ đệm truy vấn và điều hướng. `App.tsx` chứa bản minh họa và các thành phần dùng chung.
- `src/features/catalog/` quản lý học kỳ, ca, phòng và nhập đăng ký.
- `src/features/batches/LiveBatch.tsx` cấu hình đợt, theo dõi tiến độ, hủy, so sánh và xuất CSV.
- `src/features/overview/`, `rooms/` và `timetable/` hiển thị biểu đồ, phòng và lịch thi.
- `src/shared/contracts.ts` kiểm tra dữ liệu trả về và chuyển kết quả sang dạng hiển thị. `src/shared/http/client.ts` gửi yêu cầu, đọc lỗi kèm mã tra cứu, kiểm tra phản hồi và tải tệp.
