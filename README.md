# ExamDesk · Xếp lịch thi và phân phòng

ExamDesk xếp ca và phân phòng thi từ danh sách môn, đăng ký của sinh viên và nguồn lực của trường. Người phụ trách có thể so sánh các phương án, lưu lịch sử và xuất lịch theo môn hoặc theo phòng. Ứng dụng chạy cục bộ trên Windows. Giao diện React, máy chủ NestJS, bộ giải và mô hình TensorFlow.js đều được viết bằng TypeScript.

[Báo cáo kỹ thuật](docs/REPORT.md) · [Demo 5 phút và 10 câu hỏi](docs/testing/fe-be-demo.md) · [Kiểm thử React và NestJS](docs/testing/fe-be-review.md) · [Xử lý sự cố](docs/operations/recovery.md)

Nhánh `test/react-nestjs-integration` bổ sung [15 bài kiểm thử và tài liệu đối chiếu](#kiểm-thử-và-phát-triển) cho luồng React → NestJS trên nền `feature/react-nestjs` tại `435f3f1`. Giao diện và mã xử lý xếp lịch được giữ nguyên.

## Chạy trên Windows

Cài **Node.js từ 22.12** kèm **npm**. Lần đầu chạy cần Internet để tải các gói phụ thuộc. Mô hình đã được huấn luyện và đi kèm mã nguồn.

Nếu đã có mã nguồn, nhấp đúp vào [`Khoi-dong.cmd`](Khoi-dong.cmd) ở thư mục gốc. Để tải nhánh kiểm thử bằng Git, mở PowerShell tại nơi muốn lưu dự án rồi chạy các lệnh sau.

```powershell
git clone --branch test/react-nestjs-integration https://github.com/quoctuan-crush/thay-vinh.git ExamDesk
Set-Location -LiteralPath .\ExamDesk
.\Khoi-dong.cmd
```

[`app.mts`](app.mts) kiểm tra thư viện và bản dựng, sau đó mở ứng dụng trên máy bạn. Máy chủ ưu tiên cổng `13790`. Muốn tự chọn trình duyệt, chạy `.\Khoi-dong.cmd --no-browser` rồi mở địa chỉ được in ra. Sau khi lưu kết quả, chạy [`.\scripts\Dung.cmd`](scripts/Dung.cmd) để dừng phiên.

**MongoDB dùng để lưu lịch sử.** Bạn vẫn có thể xếp lịch và xuất CSV khi chưa cài MongoDB. Để lưu và mở lại các đợt thi, cài MongoDB Server để ứng dụng tìm thấy `mongod` hoặc đặt `MONGODB_URI` trỏ tới một replica set hỗ trợ giao dịch. Xem [cấu hình lưu trữ](#cấu-hình-và-lưu-trữ).

## Thử xếp lịch với 6 môn

1. Vào **Tổng quan → Dùng dữ liệu mẫu**. Kiểm tra 6 môn, 164 sinh viên, 202 lượt đăng ký, 4 ca và 3 phòng.
2. Bấm **Tiếp tục xếp lịch**. Giữ DSATUR và Welsh–Powell (WP) cùng hai seed `17` và `31`. Mỗi seed là một số khởi tạo cho bộ sinh số ngẫu nhiên. Một **đợt** gồm 2 thuật toán × 2 seed = **4 lượt**.
3. Trong **Nâng cao**, bật **Tối ưu bằng Deep RL** rồi bấm **Bắt đầu xếp lịch tự động**. Mỗi lượt có cả điểm phạt gốc và điểm sau tối ưu.
4. Mở **So sánh phương án** và tìm dòng **DSATUR, seed 17**. Trên bộ mẫu, điểm phạt giảm từ **81 xuống 5** và lịch vẫn dùng 3 ca. Trong **Kết quả lịch thi**, chọn **Xuất CSV theo môn** hoặc **Xuất CSV theo phòng**.

**Vì sao 6 môn lại có 7 dòng phân phòng?** Môn Toán cao cấp có 46 sinh viên. Phòng A101 chỉ có 40 chỗ nên 6 người còn lại thi ở A102. Mẫu này tạo 6 dòng theo môn và 7 dòng theo phòng, chưa tính tiêu đề. Toán và Lập trình Web còn có 19 sinh viên chung nên hai môn phải thi khác ca.

> Nếu thấy cảnh báo chưa lưu, giữ cửa sổ mở và xuất CSV trước. Khi MongoDB hoạt động lại, bấm **Lưu lại vào Lịch sử**. Tải lại trang hoặc đóng cửa sổ có thể làm mất các đợt đang chờ lưu.

## Dùng dữ liệu của bạn

Bạn có thể nhập trực tiếp trên giao diện hoặc chọn **Nhập từ tệp → Nhập vào bảng**. Dùng CSV mã hóa UTF-8. Khi khai báo nhiều mã trong một ô CSV, phân cách bằng dấu `|`.

| Dữ liệu | Tiêu đề CSV tham khảo |
|---|---|
| Môn thi theo sĩ số | `ma_mon,ten_mon,so_sv,giang_vien,thoi_luong,ca_cho_phep,phong_may` |
| Đăng ký theo sinh viên | `ma_sv,ma_mon,ten_mon` |
| Ca thi | `ma_ca,ngay_thi,gio_bat_dau,so_giam_thi,so_phong_toi_da` |
| Phòng thi | `ma_phong,toa_nha,so_cho,phong_may,ca_mo_phong` |

Nếu cần phát hiện sinh viên trùng lịch, dùng dữ liệu đăng ký có `ma_sv`. Chỉ biết sĩ số thì hệ thống chưa biết hai môn có bao nhiêu người học chung. Bạn cũng có thể khai báo xung đột bằng đồ thị DIMACS. Với cặp tệp `.stu` và `.crs`, dùng [công cụ chuyển đổi](src/intake/convert.ts) để tạo CSV trước khi nhập. Ví dụ với hai tệp đặt ở thư mục gốc và tên đầu ra chưa tồn tại, chạy `npm run convert -- --stu data.stu --crs data.crs --out courses.csv` sau khi cài thư viện.

Các [tệp CSV kiểm thử](src/backend/tests/e2e/fixtures/README.MD) được thiết kế để tái hiện lỗi. Để chạy thử một đợt bình thường, dùng nút **Dùng dữ liệu mẫu**.

## Từ nút xếp lịch đến kết quả

```mermaid
sequenceDiagram
    participant UI as React
    participant API as NestJS
    participant W as Tiến trình Node.js
    participant DB as MongoDB
    UI->>API: POST /api/intake/validate
    API->>W: Kiểm tra dữ liệu môn và ca
    W-->>API: Các dòng đã chuẩn hóa
    API-->>UI: JSON
    UI->>API: POST /api/solve/stream
    API->>W: Gửi dữ liệu và cấu hình đợt
    loop Trong lúc xếp lịch
        W-->>API: Tiến độ xử lý
        API-->>UI: NDJSON progress
    end
    W-->>API: Các phương án đã kiểm định
    API->>DB: Thử lưu đợt và từng lượt
    alt Lưu thành công
        API-->>UI: NDJSON result, saved = true
    else Chưa lưu được
        API-->>UI: NDJSON result, saved = false, pendingSave
    end
```

React gửi danh mục `catalog` và cấu hình `config` trong một yêu cầu `POST /api/solve/stream`. NestJS dùng `class-validator` để kiểm tra cấu trúc dữ liệu đầu vào (DTO) trước khi mở luồng `application/x-ndjson`. Nếu dữ liệu sai ở bước này, ứng dụng có thể nhận HTTP 400. Khi luồng đã mở, [`readEvents()`](src/frontend/src/services/api.ts) đọc từng dòng JSON. Một dòng `error` có thể kết thúc luồng dù mã HTTP ban đầu là 200.

Bạn có thể xem 14 thao tác HTTP tại `/docs` hoặc tải đặc tả từ `/openapi.json` trên máy chủ đang chạy. [Kịch bản demo](docs/testing/fe-be-demo.md) chỉ ra từng tệp cần mở khi lần theo một yêu cầu.

### Sáu phần của mã nguồn

| Thư mục | Vai trò |
|---|---|
| [`src/frontend`](src/frontend/README.MD) | React 19, Vite và Tailwind hiển thị giao diện. Zustand giữ bản nháp và tiến độ. TanStack Query quản lý dữ liệu phiên và lịch sử. |
| [`src/backend`](src/backend/README.MD) | NestJS 11 nhận HTTP, kiểm tra DTO, gọi tiến trình Node.js và lưu lịch sử bằng Mongoose. |
| [`src/intake`](src/intake/README.MD) | Đọc tệp và bảng nhập tay, chuẩn hóa dữ liệu, trả vị trí dòng hoặc trường có lỗi. |
| [`src/solver`](src/solver/README.MD) | Dựng đồ thị xung đột, xếp ca, phân phòng, tính điểm và kiểm định lịch. |
| [`src/rl`](src/rl/README.MD) | Huấn luyện Double DQN, nạp trọng số và tính điểm cho từng hành động bằng `@tensorflow/tfjs`. |
| [`src/shared`](src/shared/README.MD) | Chia sẻ các kiểu dữ liệu, giới hạn và [cấu hình mặc định](src/shared/contracts.ts) giữa các phần. |

## Đọc kết quả xếp lịch

Mỗi môn là một đỉnh của đồ thị. Hai môn có sinh viên chung, giảng viên chung hoặc xung đột được khai báo phải khác ca. Bộ giải còn kiểm tra thời lượng, phòng máy, sức chứa và số giám thị. Khi cần ghép phòng, hệ thống có thể quay lui để tìm tổ hợp đủ chỗ.

[Chín thuật toán](src/solver/src/algorithms/README.MD) gồm DSATUR, Welsh–Powell, First Fit, Best Fit, Tabu Search, Simulated Annealing, GA, ACO và Exact. Exact tìm lịch hợp lệ cho tối đa 16 môn trong thời gian cho phép. [Thứ tự xếp hạng](src/solver/src/solve.ts) ưu tiên lượt thành công, ít ca, điểm phạt thấp rồi thời gian chạy ngắn.

Với trọng số mặc định, **điểm phạt = 3A + D + 5R + 2B**. Điểm càng thấp càng tốt.

- Với mỗi cặp môn cùng ngày, cộng số sinh viên chung vào `D`. Nếu hai ca liên tiếp, cộng số sinh viên đó vào cả `A`.
- Với mỗi môn, `R` đếm số phòng dùng thêm sau phòng đầu tiên và `B` đếm số tòa dùng thêm sau tòa đầu tiên. Cộng các giá trị này cho toàn bộ lịch.

Ở lượt DSATUR, seed 17, lịch gốc có 19 lượt sinh viên thi liền ca, 19 lượt cùng ngày và một phòng tăng thêm trong cùng tòa. Vì vậy điểm gốc là **3 × 19 + 19 + 5 × 1 + 2 × 0 = 81**.

### Deep RL cải thiện lịch thế nào?

Khi bật học tăng cường sâu (Deep RL), [mạng MaskableAttentionDQN](src/rl/src/network.ts) đánh giá tối đa 25 lựa chọn, gồm cả dừng, với 9 đặc trưng cho mỗi lựa chọn và chiều ẩn 12. [Bước tối ưu](src/solver/src/rl_policy/optimize.ts) chỉ nhận lịch mới nếu lịch vẫn hợp lệ và điểm phạt giảm. Nếu mô hình chưa sẵn sàng, ứng dụng có thể giữ lịch gốc.

| Phép thử với [mô hình đi kèm](config/registry/model-manifest.json) | Điểm gốc | Sau RL | Kết quả |
|---|---:|---:|---|
| Mẫu giao diện, DSATUR, seed 17 | 81 | 5 | Cùng dùng 3 ca, tối đa 40 bước RL |
| Cộng 9 trường hợp trên tập TEST | 236 | 19 | 9/9 lịch hợp lệ, tối đa 4 bước mỗi trường hợp |

Trên cùng tập TEST, TABU tự tạo lịch đạt tổng **12 điểm**. Chín trường hợp này dùng dữ liệu tổng hợp nên chưa đủ để kết luận phương pháp nào tốt nhất cho một kỳ thi thật. Xem [thiết kế thí nghiệm và bảng so sánh](docs/REPORT.md#muc-12).

## Kiểm thử và phát triển

Chạy từ thư mục gốc. `npm ci` cài lại thư viện theo [lockfile](package-lock.json). `npm test` biên dịch phần máy chủ trước khi chạy Jest và Vitest.

```powershell
npm ci
npm run lint
npm run build
npm test
```

[Kết quả kiểm thử tại `747de67`](https://github.com/quoctuan-crush/thay-vinh/actions/runs/50268003270) đạt **127 bài Jest và 28 bài Vitest**. Để chạy đủ nhóm giao dịch MongoDB trên máy cá nhân, cần có `mongod`. Nếu thiếu, kiểm tra số bài bị bỏ qua trong nhật ký.

- [10 bài kết nối React và NestJS](src/backend/tests/e2e/frontend-api.spec.ts) dùng mã gọi API của giao diện với máy chủ HTTP thật, kiểm tra tiến độ, lỗi, thử lưu lại và hai định dạng CSV.
- [5 bài cho hook React](src/frontend/tests/solve-stream.test.tsx) kiểm tra mất luồng, bấm lặp, hủy, điều hướng khi lỗi và giữ dữ liệu chưa lưu.
- [Ba tình huống cần đối chiếu](docs/testing/fe-be-review.md) gồm tên giảng viên khác dấu, môn dài hơn ca được phép và điều hướng khi trùng mã ca. Tài liệu có dữ liệu tái hiện và tiêu chí kiểm tra lại.

### Thử nghiệm mô hình

- `npm run rl:evaluate` đánh giá mô hình đang nạp trên tập TEST và ghi `test-report.json` vào [thư mục kết quả](scripts/ml/README.md) `scripts/ml/artifacts`.
- `npm run rl:train` [huấn luyện ngoại tuyến](src/rl/src/training/README.MD) và lưu bản thử vào `scripts/ml/artifacts/registry` nếu điểm trên tập xác thực (VAL) giảm. Để đánh giá bản thử trong PowerShell, đặt `$env:RL_MODEL_DIR = "scripts/ml/artifacts/registry"` rồi chạy lệnh đánh giá trong cùng cửa sổ. Mở cửa sổ mới để trở về thiết lập ban đầu.
- `npm run rl:train -- --publish` ghi vào `config/registry` và có thể thay đổi mô hình đi kèm dự án. Chỉ dùng khi muốn cập nhật bản này.

## Cấu hình và lưu trữ

Có thể sao chép [`.env.example`](.env.example) thành `.env` nếu cần thay đổi thiết lập. Giữ chuỗi kết nối và dữ liệu sinh viên ngoài Git.

| Thiết lập | Công dụng |
|---|---|
| `EXAMDESK_PORT` | Chọn cổng HTTP thay cho cổng ưu tiên `13790`. |
| `EXAM_DATA` | Chọn thư mục dữ liệu và nhật ký. Mặc định là `.runtime`. |
| `MONGOD_PATH`, `MONGO_PORT` | Chỉ định tệp chạy và cổng MongoDB cục bộ. Cổng mặc định là `27183`. |
| `MONGODB_URI` | Ưu tiên kết nối đến MongoDB bên ngoài khi đã thiết lập. |
| `RL_MODEL_DIR` | Chọn thư mục để đọc mô hình. Mặc định là `config/registry`. |

### Tài liệu và tệp dự án

- [Mã nguồn](src/README.MD) · [Cấu hình mô hình](config/README.MD) · [Tham số máy chủ](config.yaml) · [Các lệnh npm](package.json) · [Tiện ích](scripts/README.MD)
- [Tài liệu](docs/README.MD) · [Quy trình nghiệm thu](docs/testing/acceptance.md) · [Khôi phục lịch sử](docs/operations/recovery.md) · [Kiểm tra tự động](.github/README.MD)
- [Quy tắc ESLint](eslint.config.mjs) · [Quy tắc xuống dòng](.gitattributes) · [Tệp loại khỏi Git](.gitignore)

Sau khi tải mã nguồn, mở [báo cáo HTML](docs/REPORT.html) hoặc [lưu đồ 48 bước](docs/legacy/luong-xep-lich-thi.html) trong trình duyệt để xem các phần tương tác.
