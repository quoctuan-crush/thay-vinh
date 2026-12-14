# ExamDesk · Một lần xếp lịch trên Windows

[Hướng dẫn nhập liệu](../../apps/desktop-native/README.md) · [Báo cáo kiểm tra](../REPORT.md) · [Kiến trúc web lưu trữ](../legacy/http-architecture.md)

**WinForms** giữ dữ liệu đang soạn. **Python** kiểm tra đầu vào, xếp ca và gán phòng. **MongoDB** lưu từng lần chạy để xem lại. Người dùng quyết định nơi lưu CSV. Cả ba bước diễn ra trong cửa sổ ExamDesk.

## Luồng nghiệp vụ

```mermaid
flowchart TD
    A["Tổng quan · Chưa có kết quả ∞"] --> B["1 · Nhập dữ liệu"]
    B --> C["Chọn CSV môn hoặc đăng ký, ca, phòng<br/>Thêm DIMACS nếu cần"]
    B --> D["Nhập tay · Mã sinh viên, ca thi, phòng"]
    C --> E{"Đủ và hợp lệ?"}
    D --> E
    E -->|Chưa| F["Chỉ đúng dòng và cột<br/>Giữ bản cũ nếu hủy"]
    F --> B
    E -->|Có| G["2 · Đối chiếu môn, ca, phòng<br/>Bắt đầu xếp lịch"]
    G --> H["Python · Tạo các lượt, báo tiến độ"]
    H -->|Esc| I["Hủy · Ghi trạng thái nếu kết nối được"]
    I --> G
    H --> J{"Có lịch hợp lệ?"}
    J -->|Không| K["Nêu lý do · Kiểm tra phòng, ca và giới hạn"]
    K --> B
    J -->|Có| L["Lưu dữ liệu và các lượt vào lịch sử"]
    L -->|Đã lưu| M["3 · Xem lịch theo ca"]
    L -->|Lỗi lưu| N["Giữ kết quả trong bộ nhớ · Thử lưu lại"]
    N --> M
    O["Lịch sử · Chọn lần đã lưu"] -->|Mở kết quả| M
    M --> P["Tìm kiếm, lọc hoặc chọn lượt khác"]
    P --> Q["Xuất CSV · Toàn bộ lượt theo môn hoặc phòng"]
    classDef primary fill:#173e31,color:#fff,stroke:#173e31
    classDef warning fill:#fff5e8,color:#7e4019,stroke:#d1aa77
    class B,G,M primary
    class F,I,K,N warning
```

Một **lần chạy** bắt đầu khi bấm **Bắt đầu xếp lịch**. Mỗi cặp thuật toán và seed tạo một **lượt** trong lần đó. Ví dụ, DSATUR và WP cùng chạy với hai seed 17 và 31, tạo bốn lượt để so sánh. Người dùng có thể bỏ qua **Nâng cao**.

## Các thành phần trao đổi dữ liệu thế nào?

```mermaid
sequenceDiagram
    actor U as Người dùng
    participant W as WinForms
    participant B as Python.cs
    participant I as intake.py
    participant S as solve.py và exam_core
    participant D as storage.py
    participant M as MongoDB
    U->>W: Chọn tệp hoặc sửa bảng
    W->>B: parse hoặc validate
    B->>I: JSON qua stdin
    I-->>B: result hoặc error kèm vị trí
    B-->>W: Điền bảng hoặc chọn ô cần sửa
    U->>W: Bắt đầu xếp lịch
    W->>B: snapshot và config
    B->>S: Khởi chạy tiến trình nền
    loop Mỗi lượt hoàn thành
        S-->>B: progress qua stdout
        B-->>W: finished / total
    end
    alt Người dùng nhấn Esc
        W->>B: Hủy tiến trình giải
        B-->>W: Hủy tác vụ, tạo trạng thái CANCELLED
    else Đã giải xong
        S-->>B: result chứa các lượt đã xếp hạng
        B-->>W: Trả kết quả cho màn hình
    end
    W->>B: save với mã lần chạy
    B->>D: Gửi dữ liệu, cấu hình, trạng thái và các lượt
    D->>M: Ghi lịch sử và lượt trong một giao dịch
    M-->>D: Xác nhận hoặc hủy giao dịch
    D-->>B: result hoặc error
    B-->>W: Đã lưu hoặc hiện Thử lưu lại
    opt Có lượt hợp lệ
        W-->>U: Lịch theo ca
        U->>W: Xuất CSV theo môn hoặc phòng
        W-->>U: Tệp UTF-8 trên máy
    end
```

### Bước 1 · Chuẩn bị đầu vào

| Mã thực hiện | Đầu vào và xử lý | Đầu ra hoặc cách sửa |
| --- | --- | --- |
| [Dashboard.cs](../../apps/desktop-native/Dashboard.cs) · [CatalogTools.cs](../../apps/desktop-native/CatalogTools.cs) | Mở nguồn dữ liệu. Kéo thả hoặc chọn tệp. Phân loại CSV theo tiêu đề và hiển thị tệp trong từng ô. | Người dùng có thể đổi hoặc bỏ từng tệp trước khi nhập. |
| [FileInput.cs](../../apps/desktop-native/FileInput.cs) · [intake.py](../../apps/desktop-native/python/intake.py) | Đọc ca trước để đối chiếu mã ca mở phòng và mã ca được phép. Nhóm đăng ký theo môn, đếm mã sinh viên, ánh xạ cạnh DIMACS vào môn. | Trả `rows`, `slots`, `rooms` tương ứng. Khi lỗi, chỉ `source`, `line` và `field` trong bản tạm. Hủy sửa giữ nguyên bảng đang dùng. |
| [Input.cs](../../apps/desktop-native/Input.cs) · [SlotPlanner.cs](../../apps/desktop-native/SlotPlanner.cs) | Nhập tay hoặc sửa sau khi nạp. F4 mở danh sách mã sinh viên. Tạo nhanh 2–6 ca mỗi ngày trong 1–90 ngày thi. | Tính sĩ số theo danh sách. Từ chối mã trùng, giờ sai thứ tự hoặc thay ca làm mất tham chiếu. |
| [Validation.cs](../../apps/desktop-native/Validation.cs) · [Models.cs](../../apps/desktop-native/Models.cs) | Kết thúc sửa ô, xác nhận bảng, tạo `Catalog` chứa môn, đăng ký, ca, phòng và định mức giám thị. | Quay lại đúng bảng khi thiếu thông tin. Chỉ chuyển sang kiểm tra trước khi chạy khi dữ liệu hợp lệ. |

**Vì sao cần mã sinh viên?** Nếu SV01 đăng ký cả Toán và Anh, hai môn phải khác ca. Chỉ nhập hai sĩ số 35 và 40 thì hệ thống biết cần bao nhiêu ghế nhưng chưa biết SV01 có mặt ở cả hai môn. Dùng CSV đăng ký, F4 hoặc cho biết cặp môn xung đột. Một tệp DIMACS riêng chỉ cung cấp đỉnh và cạnh, cần bổ sung sĩ số.

### Bước 2 · Xếp ca và gán phòng

1. [Review.cs](../../apps/desktop-native/Review.cs) hiển thị tổng môn, ca, phòng và tài nguyên theo ca. `RunSchedule` tạo một mã mới, chụp dữ liệu đang dùng và gắn cấu hình. `semesterId` trong đối tượng gửi cho bộ giải nhận chính mã lần chạy để tương thích với mô hình cũ. Giao diện không yêu cầu học kỳ.
2. [Python.cs](../../apps/desktop-native/Python.cs) dùng `Task.Run`, truyền JSON UTF-8 vào stdin rồi đóng luồng ghi. Mỗi dòng stdout là một sự kiện JSON. stderr được đọc riêng. `Progress<Reply>` cập nhật màn hình. Hủy bằng Esc chỉ nhắm vào tiến trình giải của lần đang chạy.
3. [solve.py](../../apps/desktop-native/python/solve.py) kiểm tra cấu hình, ghép thuật toán với seed và chạy tối đa hai lượt song song trong một tiến trình. Mặc định mỗi lượt có giới hạn 20 giây, RL tắt. **Nâng cao** cho đổi thuật toán, seed, thời gian và RL. Tối đa 240 tổ hợp. EXACT chỉ dùng cho tối đa 16 môn.
4. [exam_core](../../packages/exam-core/src/exam_core) xác định môn trùng sinh viên, cùng giảng viên hoặc có ràng buộc khác ca. Bộ giải chọn ca hợp lệ, gán đủ ghế, xét phòng máy, ca mở, thời lượng, trần phòng và định mức giám thị. Ví dụ, 6 giám thị với định mức 2 người mỗi phòng chỉ đủ cho 3 phòng dù có 5 phòng trống.
5. Ưu tiên lượt hợp lệ, sau đó ít ca hơn, ít điểm phạt hơn rồi thời gian ngắn hơn. [Cách tính điểm](../../packages/exam-core/src/exam_core/scoring/penalty.py) mặc định là `3 × liền ca + 1 × cùng ngày + 5 × phòng thêm + 2 × tòa nhà thêm`. Hai môn liền ca cùng ngày có thể đóng góp ở cả hai hạng đầu. Điểm 0 chỉ cho biết các khoản phạt bằng 0 trong lịch đó.

**Ví dụ sự kiện** khi đã hoàn tất lượt đầu tiên trong cấu hình mặc định

```json
{"type":"progress","message":"DSATUR · Đã xử lý 1/4 lượt.","finished":1,"total":4}
```

Lỗi dữ liệu trả qua `type=error`. Một thuật toán có thể thất bại trong khi lượt khác vẫn hợp lệ. Hết thời gian tìm kiếm cũng có thể khiến một lượt chưa tìm được lịch. Kiểm tra tài nguyên và ràng buộc trước khi tăng thời gian. Giao tiếp trong bản này không dùng HTTP, URL hay mã trạng thái HTTP.

### Bước 3 · Lưu, xem lại và xuất

| Thao tác | Dữ liệu và cách xử lý | Khi có lỗi |
| --- | --- | --- |
| `init` · [storage_mongo.py](../../apps/desktop-native/python/storage_mongo.py) | Kết nối MongoDB đã cấu hình hoặc kiểm tra đường dẫn dữ liệu của tiến trình cục bộ. Đợi replica set sẵn sàng. | Từ chối cổng trỏ sang thư mục khác. Xem [khôi phục kết nối](../operations/recovery.md). |
| `save` · [storage.py](../../apps/desktop-native/python/storage.py) | Một giao dịch ghi `native_history` gồm `_id`, catalog, cấu hình, trạng thái và mã băm nội dung. Mỗi lượt ở `native_runs` có khóa `<mã lần chạy>:<thứ tự>`. Chạy lại lệnh lưu cùng mã và cùng nội dung được nhận diện. | Nếu cùng mã nhưng khác nội dung, từ chối ghi đè. Khi mất kết nối, [MainWindow.cs](../../apps/desktop-native/MainWindow.cs) giữ gói chờ, cho xuất kết quả và thử lưu lại. Đợt đã hủy hoặc không có lịch hợp lệ chỉ phục vụ tra trạng thái. |
| `history` và `load` · [Results.cs](../../apps/desktop-native/Results.cs) | Danh sách lịch sử lấy bản tóm tắt, tính số môn và ca bên MongoDB. Chọn một lần mới đọc dữ liệu và các lượt liên quan. Mã có tiền tố `legacy:` đọc dữ liệu cũ. | Giữ riêng bảng đang soạn. Không dùng dữ liệu lịch sử thay cho bản nhập dở. |
| So sánh và xuất · [Statistics.cs](../../apps/desktop-native/Statistics.cs) · [Results.cs](../../apps/desktop-native/Results.cs) | Chọn một lượt hợp lệ, xem theo ca, lọc môn hoặc phòng, tra mã sinh viên. Xuất một dòng mỗi môn hoặc mỗi phân bổ phòng. Bao chuỗi chứa dấu phân cách và xử lý chuỗi có thể thành công thức. | Không xuất lượt thiếu lịch. Khi tệp bị khóa, đóng tệp đang mở hoặc chọn tên khác. Bộ lọc không cắt bớt dữ liệu xuất. |

[Kiểm thử nghiệm thu](../testing/acceptance.md) tái hiện các bước trên bằng chính lớp cửa sổ WinForms và một MongoDB tạm.
