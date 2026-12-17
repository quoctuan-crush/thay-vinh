[Thư mục cha](../README.MD)

# src/solver/src/algorithms/

## Chức năng

Cài đặt chín thuật toán tìm lịch. Mỗi lượt trả về lịch đã kiểm tra hoặc lý do không tìm được lịch.

## Cấu trúc thư mục

| Thành phần | Chức năng |
|---|---|
| [`greedy.ts`](greedy.ts) | WP ưu tiên môn nhiều xung đột. DSATUR ưu tiên môn có nhiều ca đã bị các môn kề chiếm. FF lấy ca đầu tiên phù hợp. BF ưu tiên ca còn ít ghế. EXACT quay lui đến khi có nghiệm, cạn lựa chọn hoặc hết giờ. |
| [`local-search.ts`](local-search.ts) | SA có thể nhận lịch tạm thời kém hơn theo nhiệt độ. TABU hạn chế quay lại các cách gán ca vừa bỏ. |
| [`population.ts`](population.ts) | GA lai và biến đổi các lịch tốt. ACO tăng mức ưu tiên cho cặp môn và ca xuất hiện trong lịch có điểm thấp. |
| [`random.ts`](random.ts) | Sinh dãy số giả ngẫu nhiên theo seed để tái lập kết quả các lượt trước khi chuyển sang TypeScript. |
| [`registry.ts`](registry.ts) | Chọn thuật toán, giới hạn EXACT ở 16 môn và kiểm tra lịch trước khi trả kết quả. |
