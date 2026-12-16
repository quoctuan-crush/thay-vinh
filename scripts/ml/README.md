# Cải thiện lịch thi bằng học tăng cường

Bộ giải luôn tìm lịch hợp lệ trước. Khi người dùng bật RL, lịch gốc còn điểm phạt, có tối thiểu hai ca và còn thời gian, bộ giải thử cải thiện lịch bằng phiên bản đã duyệt. Nếu phương án thử không đạt, kết quả vẫn là lịch gốc.

## Cách chạy từ thư mục gốc

Bộ giải dùng NumPy. Cài thêm PyTorch cho hoạt động huấn luyện ngoại tuyến. Hai thư viện được khai báo trong `pyproject.toml`. Dùng môi trường Python của bộ giải để chạy các lệnh sau.

```sh
python -B -m unittest src.backend.tests.unit.test_policy -v
python -B -m scripts.ml.training.train_double_dqn
python -B -m scripts.ml.evaluation.compare
```

1. `config/manifests/split-manifest.json` chia nguồn dữ liệu tổng hợp thành ba tập trước khi tạo biến thể. Chương trình kiểm tra mã nguồn dữ liệu và mã băm của đồ thị đăng ký. Nếu có giao nhau, chương trình dừng trước khi huấn luyện.
2. `config/training.json` đặt seed, số tập huấn luyện, kích thước bộ nhớ và ngưỡng cập nhật. Mạng trực tuyến chọn hành động tiếp theo, mạng đích tính giá trị tương ứng. Chỉ các mẫu TRAIN được dùng để tính gradient.
3. Sau mỗi 24 tập, đánh giá trên VAL. Chỉ nhận phiên bản tạo toàn lịch hợp lệ, không tăng điểm của bất kỳ lịch nào và giảm tổng điểm so với lịch gốc. Nếu nhiều phiên bản đạt, chọn tổng điểm thấp nhất.
4. Tệp `scripts/ml/artifacts/demo.pt` chỉ dùng ngoại tuyến. Bộ giải đọc các tensor số từ `config/registry/dqn-<mã>.json`, theo `model-manifest.json` trong cùng thư mục. Đặt biến môi trường `RL_MODEL_DIR` để dùng thư mục khác. Khi huấn luyện thành công, lệnh trên thay manifest mẫu bằng phiên bản đạt tiêu chí VAL. Không ghi trực tiếp vào thư mục của bộ giải đang xử lý đợt.
5. Sau khi chốt phiên bản, `compare.py` đánh giá trên TEST rồi ghi `scripts/ml/artifacts/test-report.json`. Không dùng TEST để điều chỉnh trọng số hay tham số.

## Cấu trúc và giới hạn

- `src/backend/src/services/exam_core/rl_env` tạo tối đa 24 đề xuất mỗi bước, gồm dời một môn, đổi ca hai môn hoặc ghép lại phòng. Hành động 0 luôn dành cho dừng. Mỗi đề xuất phải qua bộ kiểm định toàn lịch. Các lựa chọn sai và phần đệm bị che bởi `action_mask`.
- `src/backend/src/services/rl_policy` dùng mạng Double DQN có cơ chế chú ý. Đầu vào mỗi hành động có chín giá trị gồm bốn cờ loại hành động, điểm tương đối, mức giảm dự kiến, thay đổi số phòng, đổi ngày và tiến độ. Điểm Q phải hữu hạn trước khi che. Mô hình chọn hành động từ các ứng viên đã chấm điểm, nên chi phí kiểm định có thể lớn hơn thao tác suy luận.
- Môi trường trả `(obs, info)` khi khởi tạo và `(obs, reward, terminated, truncated, info)` sau mỗi bước. Phần thưởng là mức giảm điểm chia cho điểm gốc, với mẫu số tối thiểu 1. Lưu riêng phương án tốt nhất đã kiểm định trong suốt lượt.
- Bộ giải xác minh phiên bản, kích thước tensor và SHA-256. Nếu thiếu tệp, trọng số hỏng, quá hạn, hoặc điểm không giảm nghiêm ngặt, bộ giải giữ lịch gốc. Chỉ sử dụng thư mục mô hình do nhóm triển khai quản lý.

## Kết quả minh họa trên dữ liệu tổng hợp

Đã chạy mô hình `dqn-3c820cb57d49` bằng Python 3.15, PyTorch 2.15 CPU và NumPy 2.5. Dùng ba nguồn TEST 53, 59, 61 và ba seed 17, 31, 43, tổng cộng chín lịch. Mỗi trường hợp có 5–8 môn và ba phòng. Giới hạn một giây cho mỗi phương pháp. Nhóm cải thiện lịch thử tối đa bốn bước.

| Phương pháp | Lịch hợp lệ | Tổng điểm phạt | Số lịch giống hệt lịch ban đầu |
|---|---:|---:|---:|
| Lịch ban đầu | 9/9 | 236 | 9 |
| Ngẫu nhiên hợp lệ | 9/9 | 199 | 6 |
| Tham lam từng bước | 9/9 | 23 | 0 |
| Double DQN | 9/9 | 19 | 0 |
| SA | 9/9 | 44 | 0 |
| GA | 9/9 | 20 | 0 |
| TABU | 9/9 | 12 | 0 |

Ba bộ giải SA, GA và TABU tự tạo lịch từ cùng dữ liệu. Các phương pháp còn lại dùng cùng phương án ban đầu do bộ sinh chuẩn bị. Những số liệu này chỉ minh họa việc chạy thử, chưa cho phép kết luận về lịch thi thực tế của trường.
