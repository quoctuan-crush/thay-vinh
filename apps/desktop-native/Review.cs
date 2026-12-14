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
        readonly TableLayoutPanel reviewBody = Ui.Stack(135, 16, -100);
        readonly Label runsTitle = Ui.Label("", 15, true, Ui.Green);
        readonly Label rule = Ui.Label("", 10, false, Ui.Green);
        readonly Sheet overview = new Sheet("Danh sách ca thi", false);
        readonly Label runMessage = Ui.Label("", 10.5f, false, Ui.Ink);
        readonly ProgressBar meter = new ProgressBar
        {
            Dock = DockStyle.Fill,
            Style = ProgressBarStyle.Continuous,
            Margin = Padding.Empty,
            AccessibleName = "Tiến độ xếp lịch"
        };
        ActionButton advance, cancel, editSlotButton;
        readonly Label[] resourceValues = new Label[3];
        Reply badInput;

        Control BuildReview()
        {
            reviewBody.Padding = Ui.Pad(0, 9);
            reviewBody.Put(Metrics(reviewStats, OpenEditor));
            var columns = reviewBody.Put(Ui.Table(new[] { -61, 15, -39 }, -100), 0, 2);
            var list = Ui.Stack(54, -100);
            columns.Put(Ui.Paper(list, 20, 14));
            var bar = list.Put(Ui.Table(new[] { -100, 121 }, -100));
            bar.Put(Ui.Label("Ca và phòng thi", 15, true));
            editSlotButton = bar.Put(Ui.Link("Sửa ca thi", 118, delegate { OpenEditor(1); }, "ArrowUpRight"), 1);
            editSlotButton.Trailing = true;
            overview.ColumnHeadersDefaultCellStyle.Padding = overview.DefaultCellStyle.Padding = Ui.Pad(2, 0);
            overview.Add("slot", "Ngày và ca thi", 120, true);
            overview.Columns[0].DefaultCellStyle.WrapMode = DataGridViewTriState.True;
            overview.Add("rooms", "Phòng mở", 100, true);
            overview.Columns[1].DefaultCellStyle.WrapMode = DataGridViewTriState.True;
            overview.Add("max", "Tối đa", 60);
            overview.Add("staff", "Giám thị", 73);
            overview.Add("capacity", "Sức chứa", 78);
            overview.Columns[2].ToolTipText = "Số phòng tối đa có thể sử dụng trong ca";
            overview.RowHeight = 51;
            overview.RowTemplate.Height = Ui.U(overview.RowHeight);
            overview.CellFormatting += (sender, e) =>
            {
                if (e.ColumnIndex != 0 || e.RowIndex < 0 || overview.Columns[0].Width >= Ui.U(193)) return;
                Slot slot = overview.Rows[e.RowIndex].Tag as Slot;
                if (slot == null) return;
                e.Value = slot.slotId + "  ·  " + slot.time + "\n" + slot.DayLabel();
                e.FormattingApplied = true;
            };
            list.Put(overview, 0, 1);

            var side = columns.Put(Ui.Stack(177, 13, -100), 2);
            var resources = Ui.Stack(44, -33, -33, -34);
            var summaryCard = side.Put(Ui.Paper(resources, 21, 14));
            resources.Put(Ui.Label("Điều kiện phòng thi", 15, true));
            string[] labels = { "Giám thị mỗi phòng", "Phòng máy", "Môn cần máy tính" };
            string[] symbols = { "Users", "Building2", "Monitor" };
            for (int i = 0; i < 3; i++)
            {
                var row = resources.Put(Ui.Table(new[] { 28, -100, 90 }, -100), 0, i + 1);
                int id = i;
                row.Paint += (sender, e) => Art.Symbol(e.Graphics, symbols[id], Ui.U(10), row.Height / 2, 16, 2);
                row.Put(Ui.Label(labels[i], 10, false, Ui.Dim), 1);
                resourceValues[i] = row.Put(Ui.Label("", 10, true), 2);
                resourceValues[i].TextAlign = ContentAlignment.MiddleRight;
            }
            side.SizeChanged += delegate
            {
                bool enough = side.Height >= Ui.U(437);
                side.RowStyles[0].Height = enough ? Ui.U(177) : 0;
                side.RowStyles[1].Height = enough ? Ui.U(13) : 0;
                summaryCard.Visible = enough;
            };
            var setup = Ui.Stack(54, 90, -100, 9, 46);
            side.Put(Ui.Paper(setup, 20, 14), 0, 2);
            var heading = setup.Put(Ui.Table(new[] { -100, 122 }, -100));
            heading.Put(Ui.Label("Cấu hình", 15, true));
            advance = heading.Put(Ui.Link("&Nâng cao", 119, delegate { Advanced(); }, "SlidersHorizontal"), 1);
            var banner = setup.Put(Ui.Stack(-60, -40), 0, 1);
            banner.Paint += (sender, e) =>
            {
                e.Graphics.SmoothingMode = System.Drawing.Drawing2D.SmoothingMode.AntiAlias;
                Art.Fill(e.Graphics, banner.ClientRectangle, Ui.U(28), Ui.Pale);
            };
            runsTitle.BackColor = rule.BackColor = Ui.Pale;
            banner.Padding = Ui.Pad(14, 7);
            banner.Put(runsTitle).TextAlign = ContentAlignment.BottomLeft;
            banner.Put(rule, 0, 1).TextAlign = ContentAlignment.TopLeft;
            setup.Put(runMessage, 0, 2);
            setup.Put(meter, 0, 3);
            cancel = setup.Put(Ui.Btn("&Hủy xếp lịch", 152, delegate { CancelRun(); }, "X"), 0, 4);
            EventHandler resizeSetup = delegate
            {
                bool compact = setup.Height < Ui.U(310);
                setup.RowStyles[0].Height = Ui.U(compact ? 41 : 54);
                setup.RowStyles[1].Height = Ui.U(compact ? 69 : 90);
                setup.RowStyles[4].Height = solving == null ? 0 : Ui.U(compact ? 39 : 46);
            };
            setup.SizeChanged += resizeSetup;
            cancel.VisibleChanged += resizeSetup;
            return reviewBody;
        }

        void ShowOptions()
        {
            var options = current.Options;
            runsTitle.Text = options.algorithms.Length * options.seeds.Length + " lượt xếp lịch";
            rule.Text = options.algorithms.Length + " thuật toán   ×   " + options.seeds.Length + " giá trị khởi tạo";
        }

        void Review()
        {
            var data = prepared;
            hints.SetToolTip(runMessage, "");
            resourceValues[0].Text = data.invigilatorsPerRoom + " người";
            resourceValues[1].Text = data.rooms.Count(r => r.lab) + " / " + data.rooms.Length;
            resourceValues[2].Text = data.courses.Count(c => c.requireLab) + " môn";
            reviewStats[0].ShowCount(data.courses.Length, data.courses.Sum(c => (long)c.enrolled).ToString("N0") + " lượt thi");
            reviewStats[1].ShowCount(data.slots.Length, data.slots.Select(s => s.date).Distinct().Count() + " ngày thi");
            reviewStats[2].ShowCount(data.rooms.Length, data.rooms.Sum(r => (long)r.capacity).ToString("N0") + " ghế");
            ShowOptions();
            overview.Rows.Clear();
            foreach (var s in data.slots)
            {
                var open = data.rooms.Where(r => r.availableSlotIds.Contains(s.slotId)).ToArray();
                int max = Math.Min(open.Length, Math.Min(s.maxRooms, s.invigilators / data.invigilatorsPerRoom));
                long seats = open.OrderByDescending(r => r.capacity).Take(max).Sum(r => (long)r.capacity);
                string codes = string.Join(", ", open.Select(r => r.roomId));
                string roomText = open.Length == 0 ? "Chưa mở phòng" : codes.Length <= 20 ? codes :
                    open.Length == data.rooms.Length ? "Tất cả " + open.Length + " phòng" : open.Length + " / " + data.rooms.Length + " phòng";
                int index = overview.Rows.Add(s.Label(), roomText, max, s.invigilators, seats + " chỗ");
                overview.Rows[index].Tag = s;
                overview.Rows[index].Cells[0].ToolTipText = s.Label();
                overview.Rows[index].Cells[1].ToolTipText = codes;
                overview.Rows[index].Cells[2].ToolTipText = "Tối đa " + max + " phòng trong ca này";
            }

            overview.ClearSelection();
            meter.Visible = false;
            meter.Value = 0;
            runMessage.ForeColor = Ui.Green;
            runMessage.Text = "Ưu tiên lịch dùng ít ca.\r\nNếu bằng nhau, chọn lịch ít điểm phạt hơn.";
        }

        void ShowProblem(string message, Reply issue)
        {
            badInput = issue;
            runMessage.Text = message;
            hints.SetToolTip(runMessage, message);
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
            ClearOutcome();
            var runId = Guid.NewGuid().ToString("N");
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
                answer = await Python.Call("solve", new { config, snapshot = prepared.Snapshot(config, runId) }, cts.Token, reporter);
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
            pendingDraft = ok ? current : null;
            pendingRevision = current.ChangeId;
            pendingSave = new
            {
                action = "save",
                id = runId,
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
                    ShowOptions();
                    var opts = current.Options;
                    runMessage.Text = "Sẵn sàng chạy " + (opts.algorithms.Length * opts.seeds.Length) + " lượt. " + (opts.enableRl ? "Đã bật RL." : "Đã tắt RL.");
                    runMessage.ForeColor = Ui.Green;
                }
            }
        }
    }
}
