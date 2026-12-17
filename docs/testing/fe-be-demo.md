# ExamDesk · Từ nút xếp lịch đến hai tệp CSV

**Điều cần trình bày trong một câu.** React gom dữ liệu môn, ca và phòng rồi gửi một yêu cầu đến NestJS. Bộ giải TypeScript tạo lịch hợp lệ, TensorFlow.js có thể cải thiện lịch đó. Giao diện nhận tiến độ theo từng dòng, hiển thị kết quả và cho xuất CSV ngay cả khi chưa lưu được lịch sử.

Tài liệu áp dụng cho `feature/react-nestjs` tại `435f3f1`. Nhánh `test/react-nestjs-integration` bổ sung kiểm thử và tài liệu. [Ba tình huống cần rà](fe-be-review.md) · [Báo cáo đầy đủ](../REPORT.md) · [Lưu đồ](../legacy/luong-xep-lich-thi.html)

## Demo 5 phút

Chuẩn bị máy Windows có Node.js từ 22.12 và npm. Mở [Khoi-dong.cmd](../../Khoi-dong.cmd) trước giờ báo cáo. Kiểm tra phiên bản mô hình trong **Nâng cao**. Muốn trình diễn mở lại lịch sử, chuẩn bị MongoDB có hỗ trợ giao dịch. Có thể mở mục Network trong DevTools và lọc `/api/` để chỉ cho thầy từng yêu cầu.

| Thời gian | Thao tác | Lời trình bày gợi ý |
|---|---|---|
| 0:00–0:35 | Tổng quan → Dùng dữ liệu mẫu | “Bộ mẫu có 6 môn, 164 sinh viên và 202 lượt đăng ký. Một sinh viên có thể học nhiều môn nên hai con số này khác nhau. Hệ thống được phép chọn trong 4 ca và 3 phòng.” |
| 0:35–1:15 | Xem Môn thi, Ca thi và Phòng thi | “Mỗi môn là một đỉnh. Chung sinh viên, chung giảng viên hoặc có khai báo xung đột sẽ tạo cạnh. Hai môn có cạnh phải khác ca. Em còn phải kiểm tra sức chứa, phòng máy, giám thị và thời lượng.” |
| 1:15–2:00 | Tiếp tục xếp lịch → Nâng cao | “React chuẩn hóa ngày và số, gửi dữ liệu môn qua tuyến kiểm tra rồi dựng danh mục. Em giữ DSATUR và WP với hai seed 17, 31. Mỗi cặp thuật toán và seed là một lượt, tổng cộng bốn lượt.” |
| 2:00–2:50 | Bật Tối ưu bằng Deep RL → Bắt đầu xếp lịch tự động | “React gửi một POST chứa danh mục và cấu hình. NestJS kiểm tra DTO rồi gọi tiến trình Node.js. Trong cùng phản hồi, server ghi từng dòng JSON để giao diện biết đã xong bao nhiêu lượt.” |
| 2:50–3:40 | Kết quả lịch thi → So sánh phương án | “Ở lượt DSATUR seed 17, lịch gốc có 81 điểm phạt. Sau khi chọn các bước cải thiện hợp lệ, điểm còn 5 và lịch dùng 3 ca. Điểm càng thấp càng tốt. Việc kiểm tra ràng buộc cứng luôn được giữ.” |
| 3:40–4:25 | Lịch sử đã lưu → Xem lịch → Xuất CSV theo môn và theo phòng | “NestJS ghi thông tin đợt và từng lượt bằng Mongoose. Một môn có thể dùng nhiều phòng. Vì vậy mẫu này cho 6 dòng theo môn và 7 dòng theo phòng, chưa tính tiêu đề.” |
| 4:25–5:00 | Mở [phiếu đối chiếu](fe-be-review.md) | “Phần em kiểm tra là đường đi giữa React và NestJS. Em bổ sung 15 bài tự động và tái hiện được ba điểm cần thống nhất. Ví dụ, giao diện bỏ dấu khi so tên giảng viên nên có thể báo xung đột cho Lê An và Lê Ân.” |

Nếu thấy **Còn 1 đợt chưa lưu**, giữ cửa sổ mở, xuất CSV trước và dùng **Lưu lại vào Lịch sử** khi kho sẵn sàng. Chỉ giới thiệu thao tác mở lại sau khi xác nhận đã lưu.

## Cách lần đến mã nguồn

| Bước | Tệp nên mở | Dữ liệu đi qua |
|---|---|---|
| 1. Bấm nút | [Layout.tsx](../../src/frontend/src/components/Layout.tsx), [useExam.ts](../../src/frontend/src/hooks/useExam.ts) | Nút gọi `review()` hoặc `run()`. Zustand giữ bản nháp, lịch đã chuẩn bị và tiến độ. TanStack Query quản lý trạng thái khởi tạo và lịch sử. |
| 2. Chuẩn bị | [catalog.ts](../../src/frontend/src/services/catalog.ts), [contracts.ts](../../src/shared/contracts.ts) | `Draft` chứa nhiều giá trị dạng chuỗi. `prepare()` đổi ngày sang ISO, đổi số, kiểm tra môn và tách các đăng ký thành `Catalog`. |
| 3. Gửi HTTP | [api.ts](../../src/frontend/src/services/api.ts) | `api.solve(catalog, config)` gửi JSON. `readEvents()` ghép phần dữ liệu bị cắt giữa hai lần đọc rồi tách các dòng NDJSON. |
| 4. Nhận HTTP | [app.module.ts](../../src/backend/app/app.module.ts), [requests.ts](../../src/backend/src/dto/requests.ts), [scheduling.controller.ts](../../src/backend/src/controllers/scheduling.controller.ts) | ValidationPipe và class-validator kiểm tra cấu trúc. DTO sai có thể bị từ chối bằng HTTP 400 trước khi mở luồng. |
| 5. Điều phối | [solver.service.ts](../../src/backend/src/services/solver.service.ts), [worker.ts](../../src/backend/src/infra/worker.ts) | NestJS nhận một đợt, tạo bản chụp dữ liệu và gọi chương trình Node.js đã biên dịch từ TypeScript. |
| 6. Tính lịch | [solve.ts](../../src/solver/src/solve.ts), [worker.ts](../../src/solver/src/worker.ts), [optimize.ts](../../src/solver/src/rl_policy/optimize.ts) | Tiến trình giải chia các lượt cho worker threads. Khi bật RL, mô hình đánh giá đề xuất. Chỉ giữ cải thiện có điểm thấp hơn và qua kiểm định. |
| 7. Lưu hoặc thử lại | [history.service.ts](../../src/backend/src/services/history.service.ts), [history.repository.ts](../../src/backend/src/repositories/history.repository.ts), [history.ts](../../src/backend/src/schemas/history.ts) | Mongoose ghi `native_history` và `native_runs` trong giao dịch MongoDB. Khi lưu thất bại, phản hồi có `saved=false` và `pendingSave` để FE giữ trong cửa sổ. |
| 8. Mở và xuất | [useHistory.ts](../../src/frontend/src/hooks/useHistory.ts), [catalog.service.ts](../../src/backend/src/services/catalog.service.ts), [check-runs.ts](../../src/solver/src/validation/check-runs.ts) | Xuất theo đợt đang xem. FE gửi lịch, danh mục, kiểu CSV và cấu hình điểm, phòng. BE kiểm tra lại rồi trả tệp. |

## Nhìn một request trong Network

Chọn `POST /api/solve/stream`. Payload có `catalog` và `config`. Dưới đây chỉ trích phần cấu hình cần chỉ cho thầy.

```json
{
  "algorithms": ["DSATUR", "WP"],
  "seeds": [17, 31],
  "weights": [3, 1, 5, 2],
  "limitMs": 20000,
  "enableRl": true,
  "maxRlSteps": 40
}
```

Phản hồi dùng `application/x-ndjson`. Mỗi dòng là một đối tượng riêng. Ví dụ dưới đây rút gọn các trường và thông báo của một lượt chạy thành công.

```jsonl
{"type":"progress","finished":0,"total":4}
{"type":"progress","finished":1,"total":4}
{"type":"progress","finished":4,"total":4}
{"type":"result","status":"COMPLETED","saved":true,"pendingSave":null}
```

Lỗi nghiệp vụ phát hiện sau khi mở luồng có thể đi kèm HTTP 200. Ví dụ khi một môn thi quá dài, dòng cuối chứa `type=error`, `code=NO_DURATION_SLOT` và vị trí cần sửa. Nếu kết nối đóng trước khi có `result` hoặc `error`, kiểm tra lịch sử trước khi chạy lại.

### Tra nhanh 14 thao tác HTTP

Các đường dẫn dưới đây dùng chung tiền tố `/api`. Xem [ba controller](../../src/backend/src/controllers/README.MD) hoặc mở `/docs` trên máy chủ đang chạy.

| Nhóm | Phương thức và đường dẫn | Chức năng |
|---|---|---|
| Phiên | `POST /init`, `POST /heartbeat`, `POST /window-closed`, `POST /shutdown` | Kiểm tra kho và mô hình, duy trì phiên, báo đóng cửa sổ, yêu cầu dừng máy chủ. |
| Đầu vào | `GET /sample`, `POST /intake/parse`, `POST /intake/validate` | Nạp mẫu, đọc dữ liệu từ tệp và kiểm tra các dòng trong bảng. |
| Xếp lịch | `POST /solve/stream`, `POST /solve/cancel` | Bắt đầu và dừng đợt đang chạy. |
| Lịch sử | `GET /history`, `GET /history/:id`, `DELETE /history/:id`, `POST /storage/retry-save` | Liệt kê, đọc, xóa đợt được phép xóa và gửi lại đợt chưa lưu. |
| Tệp | `POST /export/csv` | `byRoom=false` cho bảng theo môn, `true` cho bảng theo phòng. |

## Hai số liệu cần nhớ

- **Demo giao diện.** Với mô hình `dqn-2a2d3b3c4805`, bốn lượt mẫu đều thành công, mỗi lượt 81 → 5 điểm, 3 ca sau tối ưu và 40 bước RL trong lần kiểm tra. Mở lịch sử đọc lại đủ bốn lượt.
- **Đánh giá riêng.** Chạy `npm run rl:evaluate`. Ba nguồn tổng hợp 53, 59, 61 × ba seed 17, 31, 43 cho 9 trường hợp. Mỗi trường hợp tối đa 4 bước và 1.000 ms. Tổng điểm từ 236 xuống 19, giảm 91,95%. Cả 9 lịch hợp lệ. Greedy đạt 23, GA đạt 20, TABU đạt 12. Kết quả giới hạn trong bộ dữ liệu thử này. Các đối chứng như TABU tự xây dựng lịch nên cần nêu rõ cách so sánh.

## 10 câu thầy có thể hỏi

1. **Vì sao tách FE và BE?** React quản lý thao tác, nhập liệu và hiển thị. NestJS kiểm tra request, điều phối tính toán và quản lý lưu trữ.
2. **DTO khác kiểu TypeScript chỗ nào?** Kiểu TypeScript hỗ trợ lúc viết và biên dịch. DTO có decorator để ValidationPipe kiểm tra dữ liệu HTTP lúc chương trình chạy.
3. **Vì sao FE báo đúng mà BE vẫn kiểm tra?** FE giúp sửa sớm. BE phải kiểm tra cả quy tắc cần toàn bộ dữ liệu, như thời gian giữa hai ca hoặc việc trùng phòng.
4. **Vì sao dùng NDJSON?** Server có thể gửi từng sự kiện tiến độ trên cùng phản hồi. React đọc được từng dòng ngay khi đủ dữ liệu.
5. **Một đợt khác một lượt thế nào?** Đợt là một lần bấm chạy. Mỗi cặp thuật toán và seed tạo một lượt trong đợt đó.
6. **Bộ giải chạy ở đâu?** Tiến trình Node.js chạy mã TypeScript đã biên dịch. Các luồng xử lý bên trong chia nhau giải từng lượt. Bản này không cần Python.
7. **RL thay đổi gì?** Double DQN dùng TensorFlow.js chọn bước cải thiện từ lịch gốc. Có 25 vị trí hành động, mỗi vị trí 9 đặc trưng, chiều ẩn 12. Nếu bước tối ưu lỗi hoặc kết quả không tốt hơn, hệ thống có thể giữ lịch gốc.
8. **Mongoose làm gì?** Mongoose ánh xạ schema và cung cấp model để repository đọc, ghi tài liệu trong MongoDB.
9. **Mất MongoDB có mất lịch ngay không?** Cửa sổ đang mở vẫn giữ kết quả để xem, xuất CSV và thử lưu lại. Đóng cửa sổ trước khi lưu có thể làm mất đợt đang chờ.
10. **Em đóng góp phần nào?** “Em dùng mã gọi API của React để test trực tiếp NestJS, kiểm tra trạng thái khi mất kết nối, hủy, thử lưu lại, xác minh hai CSV và ghi ba tình huống kèm dữ liệu tái hiện cho nhóm.”
