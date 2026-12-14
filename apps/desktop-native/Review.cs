using System;
using System.Threading;
using System.Threading.Tasks;
using System.Drawing;
using System.Windows.Forms;
using System.Linq;
using System.Text.RegularExpressions;

namespace ExamDesk
{
    internal partial class MainWindow
    {
        readonly Label[] numbers = new Label[3], captions = new Label[3];
        readonly Sheet overview = new Sheet("Danh sách ca thi", false);
        readonly Label reviewTitle = Ui.Label("Kiểm tra trước khi xếp lịch", 17, true);
        readonly Label runMessage = Ui.Label("", 10, true, Ui.Green);
        readonly ProgressBar meter = new ProgressBar
        {
            Dock = DockStyle.Fill,
            Style = ProgressBarStyle.Continuous,
            Margin = Ui.Pad(0, 0),
            AccessibleName = "Tiến độ xếp lịch"
        };
        ActionButton advance, cancel;
        Reply badInput;
        Control BuildReview()
        {
            var body = Ui.Stack(61, 112, 14, -100, 84);
            var heading = body.Put(Ui.Table(new[] { -100, 155 }, -100));
            heading.Put(reviewTitle);
            advance = heading.Put(Ui.Btn("&Nâng cao", 147, delegate
            {
                Advanced();
            }, "\uE9E9"), 1);
            var metrics = body.Put(Ui.Table(new[] { -33, 14, -34, 14, -33 }, -100), 0, 1);
            string[] symbols =
            {
                "\uE82D",
                "\uE787",
                "\uE80F"
            };
            for (int i = 0; i < 3; i++)
            {
                var card = metrics.Put(Ui.Table(new[] { 53, -100 }, -60, -40), 2 * i);
                card.BackColor = Color.White;
                card.Padding = Ui.Pad(12, 12);
                var glyph = card.Put(Ui.Label(symbols[i], 19, false, Ui.Green));
                glyph.Font = new Font("Segoe MDL2 Assets", 20);
                glyph.TextAlign = ContentAlignment.MiddleCenter;
                card.SetRowSpan(glyph, 2);
                numbers[i] = card.Put(Ui.Label("", 16, true), 1);
                captions[i] = card.Put(Ui.Label("", 10, false, Ui.Dim), 1, 1);
            }

            overview.Add("slot", "Ngày và ca thi", 284, true);
            overview.Add("rooms", "Phòng mở", 234, true);
            overview.Add("max", "Tối đa phòng", 147);
            overview.Add("staff", "Giám thị", 116);
            overview.Add("capacity", "Sức chứa", 128);
            body.Put(overview, 0, 3);
            var info = body.Put(Ui.Table(new[] { -100, 143 }, 59, 9, -100), 0, 4);
            info.Put(runMessage);
            cancel = info.Put(Ui.Btn("&Hủy xếp lịch", 136, delegate
            {
                CancelRun();
            }, "\uE711"), 1);
            info.Put(meter, 0, 1);
            info.SetColumnSpan(meter, 2);
            return body;
        }

        void Review()
        {
            var data = prepared;
            reviewTitle.Text = "Kiểm tra trước khi xếp lịch   ·   " + data.semesterId;
            numbers[0].Text = data.courses.Length + " môn thi";
            numbers[1].Text = data.slots.Length + " ca thi";
            numbers[2].Text = data.rooms.Length + " phòng thi";
            captions[0].Text = data.courses.Sum(c => (long)c.enrolled).ToString("N0") + " lượt dự thi";
            captions[1].Text = data.slots.Select(x => x.date).Distinct().Count() + " ngày thi";
            captions[2].Text = data.invigilatorsPerRoom + " giám thị mỗi phòng";
            overview.Rows.Clear();
            foreach (var s in data.slots)
            {
                var open = data.rooms.Where(r => r.availableSlotIds.Contains(s.slotId)).ToArray();
                int max = Math.Min(open.Length, Math.Min(s.maxRooms, s.invigilators / data.invigilatorsPerRoom));
                long seats = open.OrderByDescending(r => r.capacity).Take(max).Sum(r => (long)r.capacity);
                overview.Rows.Add(s.Label(), string.Join(", ", open.Select(r => r.roomId)), max, s.invigilators, seats + " chỗ");
            }

            meter.Visible = false;
            meter.Value = 0;
            runMessage.ForeColor = Ui.Green;
            runMessage.Text = "Bạn có thể bắt đầu ngay. ExamDesk sẽ chọn lịch hợp lệ tốt nhất trong các lượt chạy.";
        }

        void ShowProblem(string message, Reply issue)
        {
            badInput = issue;
            runMessage.Text = message;
            runMessage.ForeColor = Ui.Rust;
        }

        void CancelRun()
        {
            if (solving == null)
                return;
            cancel.Enabled = false;
            runMessage.Text = "Đang dừng bộ giải…";
            solving.Cancel();
        }

        async Task RunSchedule()
        {
            if (pendingSave != null && !Ui.Confirm(this, "Lần trước chưa lưu được. Tiếp tục và bỏ lần lưu đang chờ?"))
                return;
            pendingSave = null;
            var config = current.Options;
            config.Use(prepared);
            var cts = solving = new CancellationTokenSource();
            cancel.Visible = true;
            cancel.Enabled = true;
            meter.Visible = true;
            meter.Value = 0;
            badInput = null;
            meter.Maximum = config.algorithms.Length * config.seeds.Length;
            runMessage.ForeColor = Ui.Green;
            runMessage.Text = "Đang chuẩn bị bộ giải…";
            Note("Nhấn Esc để hủy xếp lịch.");
            var reporter = new Progress<Reply>(p =>
            {
                if (solving != cts || cts.IsCancellationRequested)
                    return;
                meter.Value = Math.Min(meter.Maximum, p.finished);
                runMessage.Text = p.message;
            });
            Reply answer = null;
            try
            {
                answer = await Python.Call("solve", new { config, snapshot = prepared.Snapshot(config) }, cts.Token, reporter);
                cts.Token.ThrowIfCancellationRequested();
            }
            catch (OperationCanceledException)
            {
                answer = new Reply
                {
                    runs = new Run[0],
                    status = "CANCELLED",
                    message = "Đã hủy. Bạn có thể điều chỉnh dữ liệu và chạy lại."
                };
            }
            finally
            {
                solving = null;
                cancel.Visible = false;
                cts.Dispose();
            }

            bool ok = answer.runs.Any(r => r.Valid());
            if (answer.status == null)
                answer.status = ok ? "COMPLETED" : "FAILED";
            runMessage.Text = answer.message;
            runMessage.ForeColor = ok ? Ui.Green : Ui.Rust;
            if (answer.status == "CANCELLED")
                meter.Value = 0;
            else
                meter.Value = meter.Maximum;
            pendingDraft = current;
            pendingRevision = current.ChangeId;
            pendingSave = new
            {
                action = "save",
                id = Guid.NewGuid().ToString("N"),
                catalog = prepared,
                config,
                answer.runs,
                answer.status
            };
            Note("Đang lưu lịch sử…");
            string error = null;
            try
            {
                await SavePending();
            }
            catch (Exception ex)
            {
                error = ex.Message;
            }

            if (ok && !closing)
                DisplayResults(prepared, answer.runs, false);
            if (error != null)
                Note("Chưa lưu được. " + error, true);
            else if (ok)
                Note(answer.message + " Đã lưu vào Lịch sử.");
            else
                Note("Đã lưu trạng thái đợt. Có thể quay lại để sửa dữ liệu.");
        }

        void Advanced()
        {
            var active = current.Options;
            using (var form = new Form())
            {
                Ui.Window(form, "Nâng cao · Cấu hình xếp lịch", 675, 532);
                form.FormBorderStyle = FormBorderStyle.FixedDialog;
                var main = Ui.Stack(46, 94, 38, 46, 50, 36, 48, -100, 53);
                form.Controls.Add(main);
                main.Padding = Ui.Pad(21, 15);
                main.Put(Ui.Label("Thuật toán  ·  chọn một hoặc nhiều", 13, true));
                var checks = main.Put(Ui.Table(new[] { -33, -34, -33 }, -33, -34, -33), 0, 1);
                string[] methods =
                {
                    "DSATUR",
                    "WP",
                    "FF",
                    "BF",
                    "EXACT",
                    "SA",
                    "TABU",
                    "GA",
                    "ACO"
                };
                var boxes = methods.Select((m, i) => checks.Put(Ui.Check(m, active.algorithms.Contains(m)), i % 3, i / 3)).ToArray();
                if (prepared.courses.Length > 16)
                {
                    boxes[4].Checked = false;
                    boxes[4].Enabled = false;
                    boxes[4].Text = "EXACT (≤ 16 môn)";
                }

                var names = main.Put(Ui.Table(new[] { -50, -50 }, -100), 0, 2);
                names.Put(Ui.Label("Giá trị khởi tạo (seed)", 10, true));
                names.Put(Ui.Label("Giới hạn mỗi lượt (giây)", 10, true), 1);
                var inputs = main.Put(Ui.Table(new[] { -50, -50 }, -100), 0, 3);
                var seeds = inputs.Put(Ui.TextField("Giá trị khởi tạo", string.Join(", ", active.seeds)));
                var limit = inputs.Put(Ui.Number("Giới hạn thời gian", 0, 60, 0), 1);
                limit.DecimalPlaces = 3;
                limit.Minimum = .1M;
                limit.Value = active.limitMs / 1000M;
                var options = main.Put(Ui.Table(new[] { -62, 106, 94 }, -100), 0, 4);
                var rl = options.Put(Ui.Check("Áp dụng học tăng cường (RL)", active.enableRl));
                options.Put(Ui.Label("Số bước RL"), 1);
                var rlSteps = options.Put(Ui.Number("Số bước RL", 1, 100, active.maxRlSteps), 2);
                rlSteps.Enabled = rl.Checked;
                rl.CheckedChanged += delegate
                {
                    rlSteps.Enabled = rl.Checked;
                };
                var labels = main.Put(Ui.Table(new[] { -25, -25, -25, -25 }, -100), 0, 5);
                var weights = main.Put(Ui.Table(new[] { -25, -25, -25, -25 }, -100), 0, 6);
                var titles = new[]
                {
                    "Liền ca",
                    "Cùng ngày",
                    "Tách phòng",
                    "Tách tòa"
                };
                var scores = titles.Select((text, i) =>
                {
                    labels.Put(Ui.Label(text, 9.5f, true), i);
                    return weights.Put(Ui.Number("Phạt " + text, 0, 1000000, (int)active.weights[i]), i);
                }).ToArray();
                var notice = main.Put(Ui.Label("Mỗi thuật toán chạy một lượt cho mỗi seed. RL chỉ thay lịch khi giảm điểm phạt và vẫn thỏa ràng buộc.", 10, false, Ui.Dim), 0, 7);
                var actions = main.Put(Ui.Table(new[] { 165, -100, 98, 134 }, -100), 0, 8);
                actions.Put(Ui.Btn("Dùng mặc định", 153, delegate
                {
                    current.Options = new Config();
                    form.DialogResult = DialogResult.OK;
                }));
                form.CancelButton = actions.Put(Ui.Btn("Hủy", 86, delegate
                {
                    form.DialogResult = DialogResult.Cancel;
                }), 2);
                form.AcceptButton = actions.Put(Ui.Btn("Áp dụng", 122, delegate
                {
                    var chosen = methods.Where((m, i) => boxes[i].Checked).ToArray();
                    var tokens = SplitCodes(seeds.Text);
                    var values = tokens.Select(t => Number(t, 0, int.MaxValue)).ToArray();
                    notice.ForeColor = Ui.Rust;
                    if (chosen.Length == 0)
                    {
                        notice.Text = "Chọn ít nhất một thuật toán.";
                        return;
                    }

                    if (values.Length == 0 || values.Any(n => n < 0) || values.Distinct().Count() != values.Length)
                    {
                        notice.Text = "Nhập các seed khác nhau từ 0 đến 2147483647, ngăn cách bằng dấu phẩy.";
                        seeds.Focus();
                        return;
                    }

                    if (values.Length * chosen.Length > 240)
                    {
                        notice.Text = "Tối đa 240 lượt. Hãy giảm số seed hoặc thuật toán.";
                        return;
                    }

                    current.Options = new Config
                    {
                        algorithms = chosen,
                        seeds = values,
                        limitMs = (int)(limit.Value * 1000),
                        enableRl = rl.Checked,
                        maxRlSteps = (int)rlSteps.Value,
                        weights = scores.Select(n => (double)n.Value).ToArray()
                    };
                    form.DialogResult = DialogResult.OK;
                }, "", true), 3);
                if (form.ShowDialog(this) == DialogResult.OK)
                {
                    var opts = current.Options;
                    runMessage.Text = "Sẵn sàng chạy " + (opts.algorithms.Length * opts.seeds.Length) + " lượt. " + (opts.enableRl ? "Đã bật RL." : "Đã tắt RL.");
                    runMessage.ForeColor = Ui.Green;
                }
            }
        }
    }
}
