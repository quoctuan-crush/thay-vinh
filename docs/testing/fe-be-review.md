# Đối chiếu React và NestJS trong ExamDesk

Mốc kiểm tra là `feature/react-nestjs` tại `435f3f1`. Phạm vi gồm nhận dữ liệu, kiểm tra bản nháp, chạy xếp lịch, lưu lại và xuất CSV. Mã ứng dụng và giao diện được giữ nguyên. Ba tình huống dưới đây đã tái hiện trên phiên bản này và đang chờ xử lý.

[Thử với bốn tệp CSV](../../src/backend/tests/e2e/fixtures/README.MD) · [Kịch bản báo cáo](fe-be-demo.md) · [Quy trình kiểm thử chung](acceptance.md)

## Kết luận để nhóm chọn việc

| Ưu tiên đề xuất | Hiện tượng | Tác động | Việc nên nhận |
|---|---|---|---|
| 1 | Lê An và Lê Ân bị tính là cùng giảng viên trên giao diện | Hai cảnh báo đỏ cho lịch hợp lệ, số cạnh trên màn hình lệch với bộ giải | Thống nhất quy tắc so tên ở hai nơi tính xung đột trên FE với bộ giải. |
| 2 | Môn 90 phút bị khóa vào ca 60 phút vẫn được báo sẵn sàng | Người nhập phát hiện lỗi sau khi bắt đầu chạy | Kiểm tra miền ca theo thời lượng ngay tại bảng môn. |
| 3 | Mã ca trùng lại đưa người dùng về bảng Môn thi | Phải tự tìm bảng và dòng cần sửa | Nhận diện `INVALID_SLOTS` và chuyển tới ca sai đầu tiên. |

## Cách tái hiện

Dùng một kỳ thi thử riêng. Với mục 1 và 2, vào **Nhập từ tệp**, chọn [ca-thi.csv](../../src/backend/tests/e2e/fixtures/ca-thi.csv), [phong-thi.csv](../../src/backend/tests/e2e/fixtures/phong-thi.csv) và đúng một tệp môn theo hướng dẫn. Chọn **Nhập vào bảng → Kiểm tra dữ liệu → Tiếp tục xếp lịch**. Chỉ chọn DSATUR, seed 17, tắt RL rồi bấm **Bắt đầu xếp lịch tự động**.

### 1. Hai tên chỉ khác dấu

**Đầu vào.** Dùng [mon-khac-dau.csv](../../src/backend/tests/e2e/fixtures/mon-khac-dau.csv). Hai môn đều thi C1 trong 60 phút. Lê An dạy M1, Lê Ân dạy M2. Mỗi môn có 10 người. Có đủ hai phòng và bốn giám thị.

**Quan sát.** React báo “2 lỗi chặn”, gồm xung đột ca cố định và nhóm hai môn thiếu ca. Màn hình xem lại hiển thị 2 đỉnh và 1 cạnh. Nút chạy vẫn hoạt động. Backend trả `SUCCEEDED` với hai môn ở C1. Đổi tên thứ hai thành Lê An, bộ giải từ chối vì cùng giảng viên bị buộc cùng ca.

**Nguyên nhân.** [Kiểm tra bản nháp](../../src/frontend/src/entities/diagnostics.ts) và [tóm tắt đồ thị](../../src/frontend/src/screens/Review.tsx) dùng [plain()](../../src/frontend/src/entities/format.ts) để bỏ dấu. [lecturerKey() của bộ giải](../../src/solver/src/graph/conflicts.ts) giữ dấu, chuẩn hóa Unicode NFC, khoảng trắng và chữ hoa thường.

**Tiêu chí kiểm tra lại.** Theo quy tắc của bộ giải hiện tại, Lê An và Lê Ân tạo 0 cạnh khi không có xung đột khác. Lê An và LÊ AN vẫn tạo 1 cạnh. Dùng hàm so tên riêng, giữ cách bỏ dấu khi nhận tiêu đề CSV. Nếu nhóm muốn coi các tên khác dấu là cùng người, nên thống nhất quy tắc nhận diện trước khi sửa.

### 2. Ca được phép quá ngắn

**Đầu vào.** Dùng [mon-qua-gio.csv](../../src/backend/tests/e2e/fixtures/mon-qua-gio.csv). C1 bắt đầu 07:30, C2 bắt đầu 08:30 cùng ngày. M3 chỉ được thi C1, thời lượng 90 phút.

**Quan sát.** Màn hình kiểm tra ghi “Dữ liệu đạt chuẩn · Sẵn sàng xếp lịch tự động”. Sau khi mở luồng, backend trả `error` với `code=NO_DURATION_SLOT`, `source=grid`, `line=1`, `field=durationMinutes`. React quay lại Môn thi. Đổi thời lượng thành 60 phút thì lịch thành công ở C1.

**Nguyên nhân.** [inspectDraft()](../../src/frontend/src/entities/diagnostics.ts) kiểm tra số phút trong khoảng 1–600. [Bộ giải](../../src/solver/src/problem.ts) còn loại các ca có thời gian khả dụng ngắn hơn thời lượng thi. Ca cuối trong ngày được tính đến nửa đêm.

**Tiêu chí kiểm tra lại.** Báo lỗi sớm ở cột Số phút khi mọi ca được phép đều quá ngắn. Ca vừa đủ hoặc còn ít nhất một ca phù hợp phải được chấp nhận. Luôn kiểm tra lại phía server.

### 3. Mã ca trùng đưa người dùng tới sai bảng

1. Tạo kỳ thi thử với hai ca mặc định. Trong **Ca thi**, sửa mã dòng 2 từ `C2` thành `C1`, giữ hai giờ thi khác nhau.
2. Vào **Nhập từ tệp** và chỉ chọn [mon-qua-gio.csv](../../src/backend/tests/e2e/fixtures/mon-qua-gio.csv). Giữ nguyên các ca trong bản nháp, bỏ qua tệp ca và phòng.
3. Chọn **Nhập vào bảng**. Quan sát tiêu đề màn hình và thông báo trước khi chạy bộ giải.

**Quan sát.** Ứng dụng giữ tệp chờ, báo “Dòng 1 · Kiểm tra lại mã ca thi.” và chuyển về Môn thi. Mã trùng nằm ở dòng 2 của Ca thi. Thử lại yêu cầu nhập với C1 và C2 thì M3 được đọc thành công.

**Nguyên nhân.** [useSources.ts](../../src/frontend/src/hooks/useSources.ts) gửi danh sách mã ca. [intake.ts](../../src/intake/intake.ts) trả `INVALID_SLOTS` với nguồn `grid` và dòng 1. [report()](../../src/frontend/src/hooks/useExam.ts) đang đưa mọi lỗi `grid` về Môn thi.

**Tiêu chí kiểm tra lại.** Trỏ đến dòng 2 trong Ca thi, giữ tệp chờ và cho nhập tiếp sau khi sửa. Lỗi sĩ số hoặc danh sách sinh viên vẫn phải về đúng dòng Môn thi.

## Bằng chứng và giới hạn

| Kiểm tra | Kết quả trên nhánh test |
|---|---|
| [Jest kết nối FE và BE](../../src/backend/tests/e2e/frontend-api.spec.ts) | 10 bài mới dùng trình gọi API thật của React, NestJS mở cổng cục bộ và các tiến trình Node.js thật. Mô phỏng mất kết nối MongoDB, lần ghi lại thành công và thao tác tải tệp. |
| [Vitest cho React](../../src/frontend/tests/solve-stream.test.tsx) | 5 bài mới dựng hook trong jsdom. Bao phủ báo lỗi theo dòng, ngắt luồng và bấm lặp, Escape, xuất khi chưa lưu và thử lại từng đợt. Phản hồi mạng được kiểm soát để tái hiện từng trạng thái. |
| Toàn bộ bộ kiểm thử | 127/127 Jest, 28/28 Vitest. Tổng 155 bài, tăng 15 bài so với 117 Jest và 23 Vitest ở mốc gốc. Lint và build đều đạt. |
| Đối chiếu riêng ngoài 155 bài | Dựng Layout React trong jsdom và kết nối NestJS qua HTTP thật. Với dữ liệu mẫu, MongoDB tạm đã lưu và đọc lại đúng 4 lượt. Hai CSV có 6 và 7 dòng dữ liệu. Với bộ CSV tái hiện, đã kiểm tra cả phản hồi backend lẫn màn hình nhận lỗi. |

Các test tự động xác nhận cách truyền dữ liệu và kết quả bộ giải. Ba khác biệt ở phần hiển thị và điều hướng phía trên vẫn cần sửa. Lượt chạy jsdom chưa kiểm tra bố cục trên trình duyệt hoặc hộp thoại lưu tệp của Windows.

## Chạy lại

Dùng Node.js từ 22.12. Chạy `npm ci` khi mới lấy mã hoặc khi lockfile thay đổi. Để chạy đủ nhóm giao dịch MongoDB, cài `mongod` hoặc đặt `MONGOD_PATH` tới tệp thực thi. Nhóm này dùng cổng và kho tạm riêng. Kiểm tra số bài bị bỏ qua nếu máy thiếu `mongod`.

```powershell
npm run lint
npm run build
npm test
```

Khi chỉ cần kiểm tra 15 bài mới, dùng hai lệnh dưới đây. Lệnh đầu tự biên dịch phần máy chủ trước khi gọi Jest.

```powershell
npm run test:api -- --runTestsByPath src/backend/tests/e2e/frontend-api.spec.ts
npm exec -- vitest run src/frontend/tests/solve-stream.test.tsx
```

Trên Windows, đường dẫn có thư mục bắt đầu bằng dấu chấm từng khiến Jest báo “No tests found”. [Cấu hình Jest](../../package.json) đặt bốn thư mục test vào `roots` rồi dùng mẫu `**/*.spec.ts` trong từng thư mục. Phạm vi vẫn gồm backend, RL, solver và intake.
