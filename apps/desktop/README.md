[Mở hướng dẫn WinForms thuần](../desktop-native/README.md) · Tài liệu dưới đây mô tả phiên bản cũ, được giữ để đối chiếu.

# ExamDesk trên Windows

Chạy **node apps/desktop/build.cjs** ở thư mục gốc dự án. Cửa sổ WinForms kiểm tra trạng thái API trên máy và dùng lại dịch vụ đang chạy. Khi chưa có dịch vụ, cửa sổ gọi `node tools/legacy-web/run.cjs` ở thư mục gốc. Lần mở tiếp theo đưa cửa sổ đang chạy trên cùng cổng lên phía trước.

## Dùng cùng lúc với trình duyệt

1. Bấm **Mở bản web** ở góc dưới bên phải. Chọn cùng mã học kỳ ở cả hai cửa sổ.
2. Tạo một đợt ở cửa sổ thứ nhất. Trong cửa sổ thứ hai, mở **Lịch sử**. Có thể theo dõi, so sánh, tải lịch hoặc hủy đợt đang chạy. Khi hủy từ một nơi, cả hai cửa sổ sẽ thấy kết quả.
3. Bảng lịch cung cấp chế độ **Danh sách** và **Theo ca**. Khi xuất trong WinForms, chọn nơi lưu tệp CSV trong hộp thoại của Windows. Bản web dùng cơ chế tải của trình duyệt.
4. Có thể đóng WinForms trong khi bộ giải tiếp tục chạy. Muốn dừng các dịch vụ, dùng **tools/legacy-web/Dung-web.cmd** ở thư mục đã khởi động máy chủ. Nếu đã dừng dịch vụ, bấm **Kết nối lại** trong ứng dụng để khởi động lại.

Giao diện không đồng bộ nội dung biểu mẫu đang gõ, bộ lọc hoặc tùy chọn hiển thị. Danh mục và lịch đã lưu được đồng bộ qua API. Nếu sửa cùng một mục ở hai cửa sổ và gặp thông báo phiên bản cũ, sao lại phần đang nhập trước khi tải danh mục mới.

## Mã nào được dùng chung?

| Thành phần | Vai trò |
| --- | --- |
| [Program.cs](Program.cs) | Quản lý phiên bản cửa sổ đang mở theo cổng API. |
| [MainWindow.cs](MainWindow.cs) | Cửa sổ C# WinForms, thanh trạng thái, mở trình duyệt, kết nối lại và hộp thoại lưu CSV và DIMACS. WebView2 hiển thị ứng dụng React. |
| [LocalServer.cs](LocalServer.cs) | Kiểm tra API bằng HTTP bất đồng bộ. Tự khởi động bộ dịch vụ khi cần. |
| [React](../web/src/app/OnlineApp.tsx) | Một bộ màn hình cho WebView2 và trình duyệt. Máy chủ cung cấp tệp đã đóng gói trong apps/web/dist. |
| [NestJS](../api/src/) | Quản lý dữ liệu trên MongoDB, kiểm tra điều kiện, giữ khóa học kỳ và cấp lượt cho worker. |
| [FastAPI](../scheduler-ai/) | Thực thi thuật toán Python cho từng lượt. WinForms và web đều nhận kết quả qua NestJS. |

## Biên dịch và kiểm thử

Dùng Windows x64 có .NET Framework 4.7.2 trở lên, [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) và các điều kiện trong [README](../../README.md). Trình biên dịch csc.exe của Framework có thể chạy trực tiếp. Có thể mở ExamDesk.csproj trong Visual Studio khi đã cài bộ phát triển desktop .NET Framework.

```powershell
node apps/desktop/build.cjs --build
```

Lần đầu, trình dựng lấy Microsoft.Web.WebView2 phiên bản 1.0.2903.40 từ NuGet, kiểm tra SHA-256 rồi giải nén ở `.runtime/winbuild`. Ứng dụng, các thư viện và giấy phép được đặt trong `.runtime/desktop`. Giữ vị trí thư mục này để cửa sổ tìm được tools/legacy-web/run.cjs. Sau khi chỉnh React, chạy `npm.cmd --prefix apps/web run build` rồi mở lại cửa sổ. Sau khi chỉnh C#, đóng cửa sổ trước khi biên dịch lại.

Khi muốn chạy bài kiểm tra trên dữ liệu mẫu, dùng máy chủ thử nghiệm có HK01 và ít nhất một đợt hoàn tất ở đầu lịch sử. Chọn đúng cổng của máy chủ đó trong biến API_PORT. Bài thử mở WebView2 ẩn, kiểm tra hai cách nhập, tải mẫu DIMACS, kiểm tra chế độ theo ca và tải hai CSV. Nó thay thao tác chọn đường dẫn bằng một thư mục tạm.

```powershell
node apps/desktop/build.cjs --test
```

Để kiểm tra với hai phiên trình duyệt độc lập, chuẩn bị máy chủ thử nghiệm và Playwright như trong [kiểm thử tích hợp](../../docs/testing/acceptance.md), sau đó chạy `npm.cmd --prefix apps/web run test:parallel`. Bài này tạo một học kỳ thử riêng, thực hiện yêu cầu hủy từ cửa sổ thứ hai và kiểm tra cập nhật lịch sử.
