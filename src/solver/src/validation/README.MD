[Thư mục cha](../README.MD)

# src/solver/src/validation/

## Chức năng

Đối chiếu từng môn, ca, phòng và số ghế với dữ liệu ban đầu trước khi chấp nhận lịch.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`check-runs.ts`](check-runs.ts) | Dựng lại dữ liệu xếp lịch một lần, kiểm tra từng lịch và tính lại điểm khi có trọng số trước khi lưu lại hoặc xuất CSV. |
| [`verify.ts`](verify.ts) | Kiểm tra đủ môn, đúng ca, không trùng phòng, đủ giám thị, đúng sĩ số và loại phòng. |
