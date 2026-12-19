[Thư mục cha](../README.MD)

# src/frontend/src/

Điểm vào React, bố cục, tính năng, trạng thái Zustand và dịch vụ HTTP.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [app/](app/README.MD) | Dựng cửa sổ, điều hướng giữa màn hình và duy trì phiên cục bộ. |
| [components/](components/README.MD) | Các thành phần giao diện được dùng trong nhiều tính năng. |
| [features/](features/README.MD) | Bảy nhóm màn hình. Mỗi nhóm đặt giao diện gần hook và yêu cầu API mà nó sử dụng. |
| [services/](services/README.MD) | Gửi HTTP và giải mã sự kiện NDJSON cho các nhóm tính năng. |
| [store/](store/README.MD) | Quản lý bản nháp, trạng thái thao tác và kết quả đang mở. |
| [styles/](styles/README.MD) | Quy định bố cục, màu sắc, kiểu chữ và cách hiển thị trên các kích thước màn hình. |
| [utils/](utils/README.MD) | Chuyển đổi văn bản và tải tệp trong trình duyệt. |
| [`main.tsx`](main.tsx) | Gắn React vào phần tử root và nạp phông chữ, CSS. |
