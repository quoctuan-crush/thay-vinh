[Thư mục cha](../README.MD)

# src/frontend/src/features/history/

Xem dữ liệu của đợt đã lưu và thử lưu lại khi kết nối trở lại.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`HistoryPage.tsx`](HistoryPage.tsx) | Hiển thị tên kho, dữ liệu đầu vào, cấu hình và kết quả theo mã đợt. Cho phép xem lịch hợp lệ hoặc xác nhận xóa đợt. |
| [`history.api.ts`](history.api.ts) | Gửi yêu cầu liệt kê, đọc, xóa và thử lưu lại đợt thi. |
| [`useHistory.ts`](useHistory.ts) | Tải danh sách đợt, mở dữ liệu hoặc lịch đã lưu, xóa đợt và làm mới danh sách. |
| [`useRetrySave.ts`](useRetrySave.ts) | Thử lưu từng đợt còn chờ rồi làm mới lịch sử và trạng thái kết nối. |
