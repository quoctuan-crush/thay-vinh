[Thư mục cha](../README.MD)

# src/frontend/src/

## Chức năng

Ghép các màn hình, quản lý trạng thái biểu mẫu và gửi yêu cầu tới NestJS.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`components/`](components/README.MD) | Chứa khung ứng dụng và những thành phần được dùng ở nhiều màn hình. |
| [`entities/`](entities/README.MD) | Quản lý dữ liệu đang chỉnh sửa, định dạng hiển thị và thông báo lỗi. |
| [`hooks/`](hooks/README.MD) | Điều phối thao tác nhập dữ liệu, chạy bộ giải và cập nhật lịch sử trong React. |
| [`screens/`](screens/README.MD) | Hiển thị từng màn hình từ chọn nguồn dữ liệu đến xem kết quả và tra cứu đợt cũ. |
| [`services/`](services/README.MD) | Chuyển dữ liệu biểu mẫu thành yêu cầu HTTP và đọc phản hồi từ máy chủ. |
| [`styles/`](styles/README.MD) | Quy định bố cục, màu sắc, kiểu chữ và cách hiển thị trên các kích thước màn hình. |
| [`types/`](types/README.MD) | Ánh xạ kiểu dữ liệu và mã nghiệp vụ sang nhãn hiển thị trên giao diện. |
| [`app.tsx`](app.tsx) | Điểm khởi đầu của React. Nạp font, CSS và các thành phần cấp ứng dụng. |
