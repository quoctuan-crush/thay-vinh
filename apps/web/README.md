# ExamDesk · Giao diện xếp lịch thi

Mở `giao-dien-xep-lich-thi.html` tại thư mục gốc của dự án để dùng bản đã đóng gói. Toàn bộ phông chữ, biểu tượng, hình minh họa và mã ứng dụng có sẵn trong tệp. Có thể dùng ngoại tuyến.

## Chạy mã nguồn

Mở terminal tại `apps/web/` với Node.js 22.12+ hoặc 24 và npm.

```sh
npm ci
npm run dev
```

`npm run build` kiểm tra kiểu TypeScript rồi tạo một tệp độc lập ở `dist/index.html`. Có thể sao chép tệp này ra thư mục gốc và đổi tên thành `giao-dien-xep-lich-thi.html`.

## Dùng thử

1. Trên Tổng quan, chọn ngày trong biểu đồ cột hoặc hình thức trong biểu đồ vòng để mở lịch đã lọc.
2. Dùng Ctrl + K để tìm môn, lớp và phòng. Trong Phòng thi, chọn ngôi sao để lưu một phòng.
3. Chọn Xếp lịch. Có thể giữ 42 môn minh họa hoặc tải tệp mẫu rồi chọn CSV riêng. Tệp UTF-8 có hàng tiêu đề `ma_mon,ten_mon,lop,si_so,hinh_thuc,so_phut`. Mỗi dòng tương ứng một môn có mã riêng, thuộc một lớp. Tối đa 300 môn và 500 KB.
4. Chọn ngày bắt đầu, số ngày liên tiếp và số ca mỗi ngày. Xem kết quả trước khi lưu. Chọn Lịch sử để mở lại các đợt đã lưu.
5. Xuất CSV tải các dòng đang hiển thị. Tệp kết quả có thêm ngày, ca và phòng nên khác mẫu nhập.

## Cấu trúc

- `src/app/` chứa khung điều hướng, hộp thoại và các kiểu hiển thị.
- `src/features/overview/` chứa bảng tổng quan và thống kê sử dụng phòng.
- `src/features/timetable/` chứa bảng lịch, bộ lọc và nút xuất.
- `src/features/rooms/` chứa thư viện phòng và sáu minh họa tòa nhà vẽ bằng SVG.
- `src/features/batches/` chứa biểu mẫu nhập CSV, thiết lập và xem trước đợt.
- `src/features/history/` cho phép chọn lại lịch cũ.
- `src/shared/exams.ts` chứa dữ liệu mẫu, xếp lịch thử, kiểm tra ràng buộc và xuất CSV.

## Phạm vi

Bản frontend React chạy tại trình duyệt, dùng localStorage. Các trình duyệt và địa chỉ mở tệp khác nhau có thể dùng vùng lưu khác nhau. Chỉ nên thử với dữ liệu minh họa. Để xóa dữ liệu, xóa khóa `examdesk-local:1` trong bộ nhớ cục bộ của trang.

Bộ xếp thử ưu tiên môn thực hành và lớp đông, sau đó lần lượt tìm ngày, ca và phòng còn phù hợp. Kiểm tra trùng lớp, trùng phòng, sức chứa và phòng máy. Mỗi lớp được coi là một nhóm sinh viên. Bản thử chưa xét danh sách đăng ký cá nhân, công tác giám thị, phòng đóng hay phòng dùng chung. Đợt dài hơn bảy ngày có thể chuyển tuần trên biểu đồ. Nếu quá trình tìm chỗ thất bại, người dùng có thể đổi cấu hình. Đó không phải kết luận bài toán vô nghiệm.

Thiết kế hệ thống đầy đủ nằm ở `luong-xep-lich-thi.html`. Giao diện mẫu chưa gọi NestJS, MongoDB hay bộ giải Python. Các thông báo giấy phép phông chữ, biểu tượng và thư viện được đóng kèm bản HTML.
