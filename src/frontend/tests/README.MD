[Thư mục cha](../README.MD)

# src/frontend/tests/

## Chức năng

Kiểm tra thao tác trên giao diện, định dạng dữ liệu, biểu đồ và thông báo lỗi.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`charts.test.tsx`](charts.test.tsx) | Đối chiếu thống kê theo ca, bốn thành phần điểm phạt và biểu đồ kết quả. |
| [`core.test.ts`](core.test.ts) | Kiểm tra ngày, seed, nhận dạng tệp, đọc NDJSON tiếng Việt và gửi yêu cầu xóa đúng mã. |
| [`diagnostics.test.tsx`](diagnostics.test.tsx) | Kiểm tra tệp nhiều dòng, lỗi giữa các tệp, cảnh báo thiếu tài nguyên và chuyển tới vị trí lỗi. |
| [`solve-stream.test.tsx`](solve-stream.test.tsx) | Kiểm tra cách React xử lý lỗi theo dòng, mất luồng, hủy, xuất khi chưa lưu và thử lưu lại từng đợt. |
| [`workspace.test.tsx`](workspace.test.tsx) | Thử điều hướng, nhập bảng, phím tắt, chặn thao tác lặp và giữ bản nháp khi người dùng chưa xác nhận. |
