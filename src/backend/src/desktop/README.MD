[Thư mục cha](../README.MD)

# src/backend/src/desktop/

Khởi chạy, tìm lại và dừng phiên cục bộ trên Windows.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`launcher.ts`](launcher.ts) | Kiểm tra phiên bằng PID và heartbeat. Mở lại cửa sổ của phiên cũ hoặc chọn cổng và khởi động máy chủ. In URL khi chạy với --no-browser. |
| [`window.ts`](window.ts) | Mở cửa sổ ExamDesk. Trên Windows, Koffi chọn biểu tượng theo DPI cho đúng tiến trình Edge hoặc Chrome. Nếu thiếu Koffi, trình duyệt dùng logo SVG. |
