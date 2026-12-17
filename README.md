# ExamDesk · Xếp lịch thi và phân phòng

## Chức năng

ExamDesk xếp ca và phân phòng thi, so sánh phương án, lưu lịch sử và xuất lịch theo môn hoặc theo phòng.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`.github/`](.github/README.MD) | Chứa cấu hình tự động kiểm tra dự án trên GitHub. |
| [`config/`](config/README.MD) | Chứa tham số huấn luyện, cách chia dữ liệu và các phiên bản mô hình RL. |
| [`docs/`](docs/README.MD) | Tập hợp báo cáo kiến trúc, lưu đồ, tài liệu vận hành và tiêu chí nghiệm thu. |
| [`scripts/`](scripts/README.MD) | Chứa công cụ dừng phiên và thư mục kết quả thực nghiệm. |
| [`src/`](src/README.MD) | Mã TypeScript của React, NestJS, nhập liệu, chín thuật toán xếp lịch và Deep RL. |
| [`.env.example`](.env.example) | Mẫu biến môi trường cho kết nối cơ sở dữ liệu và đường dẫn dữ liệu. |
| [`.gitattributes`](.gitattributes) | Quy định cách Git xử lý định dạng và ký tự xuống dòng. |
| [`.gitignore`](.gitignore) | Loại trừ thư viện đã cài, dữ liệu cục bộ và bản dựng khỏi Git. |
| [`app.mts`](app.mts) | Kiểm tra các gói npm và bản dựng trước khi khởi chạy máy chủ. |
| [`config.yaml`](config.yaml) | Đặt cổng máy chủ, cổng MongoDB, số luồng giải và thời gian chờ của phiên. |
| [`eslint.config.mjs`](eslint.config.mjs) | Quy định cách kiểm tra mã TypeScript và React. |
| [`Khoi-dong.cmd`](Khoi-dong.cmd) | Kiểm tra môi trường và khởi động ExamDesk trên Windows. |
| [`package-lock.json`](package-lock.json) | Cố định phiên bản các gói npm và phụ thuộc đi kèm. |
| [`package.json`](package.json) | Khai báo gói npm và lệnh dựng, kiểm thử, huấn luyện, đánh giá. |
