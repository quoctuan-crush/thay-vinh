[Thư mục cha](../README.MD)

# src/frontend/src/features/results/

Xem lịch, so sánh các lượt và tải CSV.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [charts/](charts/README.MD) | Trực quan hóa kết quả đã kiểm định, sức chứa và phân bổ điểm phạt. |
| [`ComparePage.tsx`](ComparePage.tsx) | So sánh các lượt theo số ca, điểm phạt và thời gian thực hiện. |
| [`ResultsPage.tsx`](ResultsPage.tsx) | Xem lịch, phân phòng và biểu đồ. Thành phần Compare so sánh các lượt. |
| [`ScheduleBoard.tsx`](ScheduleBoard.tsx) | Nhóm các môn theo ngày và ca trên bảng lịch. |
| [`ScheduleTable.tsx`](ScheduleTable.tsx) | Trình bày lịch theo từng dòng môn, ca và phân bổ phòng. |
| [`exportCsv.ts`](exportCsv.ts) | Chọn đúng lượt thành công rồi yêu cầu máy chủ tạo CSV. |
| [`results.api.ts`](results.api.ts) | Gửi lịch kèm cấu hình và tải dữ liệu nhị phân theo tên tệp từ máy chủ. |
| [`useResults.tsx`](useResults.tsx) | Lọc môn, ca, phòng và tính dữ liệu để trình bày lịch. |
