[Thư mục cha](../README.MD)

# src/backend/src/modules/

Năm nhóm chức năng của API. Mỗi nhóm chứa controller, service và kiểu yêu cầu của mình.

| Nhóm | Đường dẫn dưới `/api` |
|---|---|
| catalog | `sample`, `intake/parse`, `intake/validate` |
| scheduling | `solve/stream`, `solve/cancel` |
| history | `history`, `history/{id}`, `storage/retry-save` |
| export | `export/csv` |
| session | `init`, `heartbeat`, `window-closed`, `shutdown` |

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [catalog/](catalog/README.MD) | Cấp dữ liệu mẫu, đọc tệp và kiểm tra danh sách đăng ký. |
| [export/](export/README.MD) | Kiểm định một lịch trước khi xuất CSV theo môn hoặc theo phòng. |
| [history/](history/README.MD) | Ghi một đợt, thử lưu lại khi mất kết nối và truy vấn hai collection của lịch sử. |
| [scheduling/](scheduling/README.MD) | Tạo, theo dõi và hủy đợt xếp lịch, phát tiến độ qua NDJSON. |
| [session/](session/README.MD) | Báo trạng thái MongoDB và Deep RL, theo dõi cửa sổ và yêu cầu tắt máy chủ. |
