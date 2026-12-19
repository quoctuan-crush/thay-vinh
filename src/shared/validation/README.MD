[Thư mục cha](../README.MD)

# src/shared/validation/

Chuẩn hóa mã, tên giảng viên, ngày thi và tiêu đề CSV.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`csv-fields.ts`](csv-fields.ts) | Chuẩn hóa tiêu đề tiếng Việt và ánh xạ về tên trường của môn học. |
| [`date.ts`](date.ts) | Đổi ngày nhập dạng ngày/tháng/năm sang ISO và kiểm tra ngày có thật. |
| [`identifiers.ts`](identifiers.ts) | Kiểm tra mã định danh và đếm độ dài tên theo điểm mã Unicode. |
| [`lecturer.ts`](lecturer.ts) | Chuẩn hóa Unicode, hoa thường và khoảng trắng, giữ dấu tiếng Việt. |
