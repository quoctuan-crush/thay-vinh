[Thư mục cha](../README.MD)

# src/frontend/src/app/

Dựng cửa sổ, điều hướng giữa màn hình và duy trì phiên cục bộ.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`App.tsx`](App.tsx) | Ghép bộ cung cấp dữ liệu với khung chính của ứng dụng. |
| [`Header.tsx`](Header.tsx) | Hiển thị bước hiện tại, đổi giao diện và chuyển thao tác đến hook phù hợp. |
| [`Layout.tsx`](Layout.tsx) | Chọn màn hình theo trạng thái hiện tại và quản lý hộp thoại, thông báo. |
| [`Providers.tsx`](Providers.tsx) | Tạo QueryClient cho TanStack Query và bọc ứng dụng trong QueryClientProvider. |
| [`Sidebar.tsx`](Sidebar.tsx) | Điều hướng, hiển thị số dòng lỗi và trạng thái MongoDB, Deep RL. |
| [`navigate.ts`](navigate.ts) | Mở dữ liệu mẫu, chuẩn bị danh mục và điều hướng sang màn hình xếp lịch. |
| [`navigation.ts`](navigation.ts) | Khai báo View, EditorView, Upload, nhãn màn hình, nhãn thuật toán và các mẫu tệp. Xuất lại kiểu dòng nhập từ phần dùng chung. |
| [`session.api.ts`](session.api.ts) | Gửi lệnh khởi tạo, duy trì phiên và thông báo khi đóng cửa sổ. |
| [`useExam.ts`](useExam.ts) | Ghép các hook phiên, điều khiển xếp lịch, thử lưu và xuất CSV cho Layout. |
| [`useSession.ts`](useSession.ts) | Đọc trạng thái phiên từ POST /api/init. |
| [`useWindowEvents.ts`](useWindowEvents.ts) | Đăng ký phím tắt, nhịp duy trì cửa sổ và dọn sự kiện khi đóng. |
