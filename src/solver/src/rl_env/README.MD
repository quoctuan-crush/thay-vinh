[Thư mục cha](../README.MD)

# src/solver/src/rl_env/

## Chức năng

Tạo và kiểm tra các phương án dời môn, đổi ca hoặc dồn phòng cho cả huấn luyện và suy luận.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`actions.ts`](actions.ts) | Đề xuất các cách đổi ca, chuyển môn hoặc phân bổ lại phòng. |
| [`environment.ts`](environment.ts) | Mã hóa 25 lựa chọn với 9 đặc trưng, che hành động sai và tính thưởng sau mỗi bước. |
