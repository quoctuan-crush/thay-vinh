[Thư mục cha](../README.MD)

# src/rl/src/training/

## Chức năng

Tạo dữ liệu tổng hợp, huấn luyện Double DQN, chọn mô hình theo tập VAL và đánh giá trên tập TEST.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`agent.ts`](agent.ts) | Chọn hành động, lưu và lấy mẫu trải nghiệm, tính mục tiêu Double DQN, cập nhật mạng bằng Adam. |
| [`dataset.ts`](dataset.ts) | Sinh tình huống theo seed, tách nguồn TRAIN, VAL, TEST và phát hiện dữ liệu trùng. |
| [`environment.ts`](environment.ts) | Cấp tình huống TRAIN và VAL cho tác nhân, trả quan sát, điểm phạt và phần thưởng. |
| [`evaluate.ts`](evaluate.ts) | So sánh lịch gốc, chọn ngẫu nhiên, chọn tham lam, RL, SA, GA và TABU trên cùng tập TEST. |
| [`train.ts`](train.ts) | Điều khiển các tập học, giảm dần mức khám phá, chạy VAL và giữ phiên bản tốt nhất đạt tiêu chí. |
