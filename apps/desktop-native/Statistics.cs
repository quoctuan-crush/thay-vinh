using System;
using System.Drawing;
using System.Linq;
using System.Windows.Forms;

namespace ExamDesk
{
    internal partial class MainWindow
    {
        Run[] attempts = new Run[0];

        // Keep the original Run object so choosing a row selects the same schedule and CSV.
        void CompareRuns()
        {
            if (busy || !HasOutcome) return;
            using (var window = new Form())
            {
                Ui.Window(window, "Thống kê xếp lịch", 922, 487);
                window.MinimumSize = new Size(Ui.U(735), Ui.U(365));
                var body = Ui.Stack(48, 37, -100, 60);
                body.Padding = Ui.Pad(19, 10);
                window.Controls.Add(body);
                body.Put(Ui.Label("So sánh các lượt xếp lịch", 16, true));
                body.Put(Ui.Label(variants.Items.Count + " / " + attempts.Length +
                    " lượt hợp lệ   ·   Ưu tiên ít ca hơn, sau đó chọn điểm phạt thấp hơn.", 10.5f, false, Ui.Dim), 0, 1);
                var table = body.Put(new Sheet("Các lượt xếp lịch", false), 0, 2);
                table.Add("algorithm", "Thuật toán", 112, true);
                table.Add("seed", "Seed", 78);
                table.Add("slots", "Số ca", 72);
                table.Add("rooms", "Số phòng", 98);
                table.Add("score", "Điểm phạt", 104);
                table.Add("elapsed", "Thời gian", 108);
                table.Add("status", "Trạng thái", 129, true);
                table.Columns["rooms"].ToolTipText = "Số phòng khác nhau được sử dụng trong toàn bộ lịch";
                int selected = 0;
                foreach (var run in variants.Items.Cast<Run>().Concat(attempts.Where(r => !r.Valid())))
                {
                    bool usable = run.Valid();
                    int index = table.Rows.Add(run.algorithm, run.seed,
                        usable ? run.schedule.Select(e => e.slotId).Distinct().Count().ToString() : "–",
                        usable ? run.schedule.SelectMany(e => e.rooms).Select(r => r.roomId).Distinct().Count().ToString() : "–",
                        run.finalPenalty.HasValue ? run.finalPenalty.Value.ToString("0.##") : "–",
                        run.elapsedMs.HasValue ? run.elapsedMs.Value.ToString("0.##") + " ms" : "–",
                        run == activeRun ? "Đang xem" : Status.Text(run.status));
                    var row = table.Rows[index];
                    row.Tag = run;
                    if (run == activeRun) selected = index;
                    if (!usable) row.DefaultCellStyle.ForeColor = Ui.Rust;
                    row.Cells["status"].ToolTipText = run.reason ?? "";
                }
                var actions = body.Put(Ui.Table(new[] { -100, 94, 135 }, -100), 0, 3);
                var note = actions.Put(Ui.Label("", 10, false, Ui.Dim));
                window.CancelButton = actions.Put(Ui.Btn("Đóng", 87, delegate { window.DialogResult = DialogResult.Cancel; }), 1);
                var view = actions.Put(Ui.Btn("Xem lịch", 125, delegate { window.DialogResult = DialogResult.OK; }, "CalendarCheck", true), 2);
                window.AcceptButton = view;
                EventHandler update = delegate
                {
                    var target = table.CurrentRow == null ? null : table.CurrentRow.Tag as Run;
                    view.Enabled = target != null && target.Valid();
                    note.Text = view.Enabled ? "Chọn một lượt để xem lịch và xuất CSV." :
                        target == null || String.IsNullOrEmpty(target.reason) ? "Lượt này không có lịch hợp lệ." : target.reason;
                    hints.SetToolTip(note, note.Text);
                };
                table.CurrentCellChanged += update;
                table.CellDoubleClick += (sender, e) => { if (e.RowIndex >= 0) view.PerformClick(); };
                table.KeyDown += (sender, e) => { if (e.KeyCode == Keys.Enter) { e.Handled = true; view.PerformClick(); } };
                window.Shown += delegate { table.FocusCell(selected, "algorithm"); update(null, EventArgs.Empty); };
                if (window.ShowDialog(this) != DialogResult.OK || table.CurrentRow == null) return;
                var choice = (Run)table.CurrentRow.Tag;
                if (!choice.Valid()) return;
                if (page != 2) returnToSummary = page == 0 && section == Home;
                variants.SelectedItem = choice;
                ChangeRun();
                Go(2);
                Note("Đang xem " + choice.algorithm + "   ·   Seed " + choice.seed + ". CSV sẽ xuất lịch của lượt này.");
            }
        }
    }
}
