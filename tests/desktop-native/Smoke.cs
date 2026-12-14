using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace ExamDesk
{
    internal partial class MainWindow
    {
        internal async Task Exercise(string dir)
        {
            await Task.Delay(270);
            Assert(opening.Visible && !root.Visible, "Native startup animation");
            SavePreview(dir, "00-opening");
            await Task.Delay(660);
            SavePreview(dir, "00-logo");
            await WaitFor(() => !busy && root.Visible && !opening.Visible, 60000);
            Assert(opening.PaintedFrames > 3 &&
                !File.ReadAllBytes(Path.Combine(dir, "00-opening.png")).SequenceEqual(File.ReadAllBytes(Path.Combine(dir, "00-logo.png"))),
                "Animated logo rendered");
            Assert(ready, "storage init: " + inputHint.Text);
            Assert(mongoPid > 0, "test requires private MongoDB");
            Assert(!GetType().Assembly.GetReferencedAssemblies().Any(a => a.Name.Contains("WebView")), "No embedded browser");
            int opened = 0;
            advance.Click += delegate
            {
                opened++;
            };
            SavePreview(dir, "00-welcome");
            Assert(section == Home && !current.Configured && Sheets().All(s => s.RowCount == 0), "No initial data");
            Assert(summary.All(t => t.Value == "∞") && !navigation[3].Visible, "Placeholders before run");
            var originalSize = ClientSize;
            ClientSize = new Size(Ui.U(972), Ui.U(597));
            await Task.Delay(80);
            SavePreview(dir, "04-compact");
            ClientSize = originalSize;
            setup.PerformClick();
            Assert(section == Sources && import.Visible && manual.Visible && sample.Visible, "Source options");
            SavePreview(dir, "01-sources");
            sample.PerformClick();
            Assert(courses.RowCount == 6 && slots.RowCount == 4 && rooms.RowCount == 3, "Sample input");
            SavePreview(dir, "01-input");
            tabs[2].PerformClick();
            Assert(section == 2 && rooms.Visible, "Room tab");
            tabs[1].PerformClick();
            Assert(section == 1 && slots.Visible, "Slot tab");
            tabs[0].PerformClick();
            Assert(section == 0 && courses.Visible, "Course tab");
            navigation[0].PerformClick();
            Assert(summary.All(t => t.Value == "∞") && navigation[0].Active, "No unrun sample on dashboard");
            setup.PerformClick();
            Assert(section == 0 && courses.RowCount == 6, "Continue editing");
            ClientSize = new Size(Ui.U(972), Ui.U(597));
            await Task.Delay(80);
            SavePreview(dir, "05-compact-data");
            ClientSize = originalSize;
            var keyMessage = new Message();
            Assert(ProcessCmdKey(ref keyMessage, Keys.Control | Keys.Enter), "Ctrl+Enter for the input step");
            await WaitFor(() => !busy);
            Assert(page == 1, "review: " + inputHint.Text);
            SavePreview(dir, "02-review");
            ClientSize = new Size(Ui.U(972), Ui.U(597));
            await Task.Delay(80);
            SavePreview(dir, "06-review-small");
            Assert(overview.Columns.Cast<DataGridViewColumn>().Sum(c => c.Width) <= overview.ClientSize.Width &&
                   Convert.ToString(overview.Rows[0].Cells[0].FormattedValue).Contains("C1"), "Compact review fits slot codes");
            ClientSize = originalSize;
            await Task.Delay(80);
            back.PerformClick();
            Assert(page == 0 && courses.RowCount == 6 && Cell(courses.Rows[1], "name") == "Lập trình Web", "Preserved data on Back");
            next.PerformClick();
            await WaitFor(() => !busy);
            var config = current.Options;
            Assert(config.seeds.SequenceEqual(new[] { 17, 31 }) && config.algorithms.SequenceEqual(new[] { "DSATUR", "WP" }) && config.limitMs == 20000 && !config.enableRl && config.maxRlSteps == 40 && config.weights.SequenceEqual(new double[] { 3, 1, 5, 2 }), "Original defaults");
            int ticks = 0;
            using (var clock = new Timer
            {
                Interval = 30
            })
            {
                clock.Tick += delegate
                {
                    if (solving != null)
                        ticks++;
                };
                clock.Start();
                start.PerformClick();
                await WaitFor(() => !busy, 60000);
            }

            Assert(ticks > 0, "UI timer remained responsive");
            Assert(page == 2 && meter.Value == 4 && resultTable.RowCount == 6 && variants.Items.Count == 4, "Results and progress: " + runMessage.Text);
            Assert(opened == 0 && pendingSave == null, "No advanced dialog, history saved");
            SavePreview(dir, "03-results");
            Assert(primary == export && root.Contains(export) && !root.Contains(sample) && !root.Contains(start), "Only export is primary on results");
            navigation[0].PerformClick();
            Assert(summary.Select(t => t.Value).SequenceEqual(new[] { "6", "3", "3" }), "Dashboard counts actual scheduled courses, slots and rooms");
            SavePreview(dir, "08-outcome");
            navigation[3].PerformClick();
            Assert(page == 2 && activeRun.Valid() && resultTable.RowCount == 6, "Reopen current timetable via navigation");
            ClientSize = new Size(Ui.U(972), Ui.U(597));
            await Task.Delay(80);
            SavePreview(dir, "07-results-small");
            Assert(resultTable.Columns.Cast<DataGridViewColumn>().Sum(c => c.Width) <= resultTable.ClientSize.Width, "Compact result columns fit");
            ClientSize = originalSize;
            export.PerformClick();
            string csv = Path.Combine(dir, "lich-thi.csv");
            string[] lines = File.ReadAllLines(csv);
            Assert(lines.Length == 7 && lines.Any(l => l.Contains("Lập trình Web")) && lines.Any(l => l.Contains("Trần Minh")), "Course CSV with six exams and Unicode");
            Assert(ProcessCmdKey(ref keyMessage, Keys.Control | Keys.F) && search.Focused, "Ctrl+F");
            search.Text = "lap trinh";
            Assert(resultTable.RowCount == 1, "Vietnamese search");
            ClearFilter();
            byRoom.SelectedIndex = 1;
            Assert(resultTable.RowCount > 0 && resultTable.Rows.Cast<DataGridViewRow>().All(r => ((Exam)r.Tag).rooms.Any(a => a.roomId == byRoom.Text)), "Filter room");
            byRoom.SelectedIndex = 0;
            byCourse.SelectedIndex = 1;
            Assert(resultTable.RowCount == 1, "Filter course");
            export.PerformClick();
            Assert(File.ReadAllLines(Path.Combine(dir, "phong.csv")).Length == 1 + activeRun.schedule.Sum(e => e.rooms.Length), "Room export includes all exams");
            var historyRows = (await Python.Call("storage", new { action = "history" })).items;
            Assert(historyRows.Length == 1 && historyRows[0].succeeded == 4, "Stored history");
            reset.PerformClick();
            Assert(section == Sources && page == 0 && Sheets().All(s => s.RowCount == 0), "Clean independent run");
            Assert(summary.All(t => t.Value == "∞") && activeRun == null, "Cleared last result");
            using (var choose = new Timer { Interval = 120 })
            {
                choose.Tick += delegate
                {
                    var window = Application.OpenForms.Cast<Form>().FirstOrDefault(f => f.Text == "Lịch sử xếp lịch");
                    if (window == null || !window.Visible) return;
                    choose.Stop();
                    window.AcceptButton.PerformClick();
                };
                choose.Start();
                history.PerformClick();
                await WaitFor(() => !busy, 30000);
            }
            Assert(page == 2 && resultTable.RowCount == 6 && result.enrollments.Length == 202, "Reloaded result and roster");
            Assert(fromHistory && summary[0].Value == "6" && summary[1].Value == "3", "Opened history updates overview");
            back.PerformClick();
            Assert(page == 0 && section == Sources && !current.Configured, "History did not overwrite input");
            manual.PerformClick();
            Assert(section == 0 && courses.RowCount == 1 && courses.IsCurrentCellInEditMode, "Manual entry");
            courses.EndEdit();
            navigation[0].PerformClick();
            Assert(summary.All(t => t.Value == "∞"), "New input clears historical outcome");
            navigation[1].PerformClick();
            Assert(courses.RowCount == 1, "Unfinished input retained");
            Populate(null);
            ShowSection(Sources);
            sample.PerformClick();
            courses.Rows[1].Cells["enrolled"].Value = "0";
            Assert(courses.Rows[1].Cells["enrolled"].ErrorText != "", "Inline invalid count");
            next.PerformClick();
            await WaitFor(() => !busy);
            Assert(page == 0 && section == 0 && courses.Visible && courses.CurrentCell.RowIndex == 1, "Blocked invalid count at row 2");
            string paired = "ma_mon,ten_mon,so_sv,giang_vien\r\nDB,Cơ sở dữ liệu,12,Nguyễn Minh\r\nWEB,Lập trình Web,18,Trần Huy";
            var csvPath = Path.Combine(dir, "mon.csv");
            var graphPath = Path.Combine(dir, "mau.col");
            File.WriteAllText(csvPath, paired, Encoding.UTF8);
            File.WriteAllText(graphPath, "p edge 2 1\ne 1 2\n");
            await Work(() => ImportFiles(new[] { csvPath, graphPath }));
            Assert(courses.RowCount == 2, "CSV plus DIMACS import");
            next.PerformClick();
            await WaitFor(() => !busy);
            Assert(page == 1 && prepared.enrollments.Length == 0, "Count-only roster");
            start.PerformClick();
            await WaitFor(() => !busy, 60000);
            Assert(page == 2 && activeRun.schedule.Select(e => e.slotId).Distinct().Count() == 2, "Respected DIMACS edge");
            back.PerformClick();
            current.Options.algorithms = new[]
            {
                "GA",
                "ACO"
            };
            current.Options.seeds = Enumerable.Range(0, 120).ToArray();
            bool requested = false;
            EventHandler onProgress = delegate
            {
                if (!requested && solving != null && meter.Value >= 1 && meter.Value < meter.Maximum)
                {
                    requested = true;
                    cancel.PerformClick();
                }
            };
            runMessage.TextChanged += onProgress;
            start.PerformClick();
            await WaitFor(() => !busy, 30000);
            runMessage.TextChanged -= onProgress;
            Assert(requested, "Cancel after the first completed run");
            Assert(page == 1 && runMessage.Text.Contains("Đã hủy") && pendingSave == null, "Cancelled in-progress worker");
            var entries = (await Python.Call("storage", new { action = "history" })).items;
            Assert(entries[0].status == "CANCELLED", "Cancellation saved");
            back.PerformClick();
            await Work(() => ImportFiles(new[] { graphPath }));
            Assert(courses.RowCount == 2 && Cell(courses.Rows[0], "enrolled") == "" && courses.Rows[0].Cells["enrolled"].ErrorText != "", "DIMACS without invented sizes");
            await Work(() => ImportFiles(new[] { csvPath }));
            Assert(courses.RowCount == 2 && Cell(courses.Rows[1], "enrolled") == "18", "CSV restore");
            current.Options = new Config();
            courses.Rows[0].Cells["enrolled"].Value = "999";
            next.PerformClick();
            await WaitFor(() => !busy);
            start.PerformClick();
            await WaitFor(() => !busy);
            Assert(page == 1 && runMessage.ForeColor == Ui.Rust && runMessage.Text.Contains("DB"), "Capacity error gives course and reason");
            back.PerformClick();
            Assert(page == 0 && courses.CurrentRow.Index == 0, "Return to marked row");
            courses.Rows[0].Cells["enrolled"].Value = "12";
            navigation[0].PerformClick();
            navigation[1].PerformClick();
            Assert(courses.RowCount == 2 && Cell(courses.Rows[0], "courseId") == "DB", "Retained edited data");
            bool correctLine = false;
            using (var revise = new Timer
            {
                Interval = 100
            })
            {
                revise.Tick += delegate
                {
                    var edit = Application.OpenForms.Cast<Form>().FirstOrDefault(f => f.Text == "Sửa dữ liệu CSV");
                    if (edit == null)
                        return;
                    revise.Stop();
                    var editor = edit.Controls[0].Controls.OfType<RichTextBox>().Single();
                    correctLine = editor.SelectedText.Trim() == "ERR,Toán,0";
                    editor.SelectedText = "ERR,Toán,22";
                    edit.AcceptButton.PerformClick();
                };
                revise.Start();
                await Work(() => ParseText("ma_mon,ten_mon,so_sv\nWEB,Web,12\nERR,Toán,0", null));
            }

            Assert(correctLine && courses.RowCount == 2 && Cell(courses.Rows[1], "enrolled") == "22", "Highlighted and corrected malformed CSV line 3");
            courses.FocusCell(1, "enrolled");
            Assert(courses.BeginEdit(true), "Manual inline editing");
            ((TextBox)courses.EditingControl).Text = "28";
            courses.EndEdit();
            Assert(Cell(courses.Rows[1], "enrolled") == "28", "Manual headcount changed");
            Populate(null);
            ShowSection(Sources);
            await Work(() => ImportFiles(new[] { csvPath, graphPath }));
            Assert(current.Configured && section == 0 && courses.RowCount == 2 && rooms.RowCount == 0 &&
                slots.RowCount == 2 && summary.All(tile => tile.Value == "∞"), "Standalone file input has no room or result carryover");
            next.PerformClick();
            Assert(section == 2 && rooms.RowCount == 1, "Guide to missing room");
            Assert(!current.Options.enableRl && current.Options.algorithms.SequenceEqual(new[] { "DSATUR", "WP" }),
                "Defaults on new file input");
        }

        void SavePreview(string dir, string name)
        {
            Refresh();
            using (var bitmap = new Bitmap(ClientSize.Width, ClientSize.Height))
            {
                (opening.Visible ? (Control)opening : root).DrawToBitmap(bitmap, new Rectangle(Point.Empty, ClientSize));
                bitmap.Save(Path.Combine(dir, name + ".png"));
            }
        }

        static async Task WaitFor(Func<bool> check, int timeout = 12000)
        {
            var sw = Stopwatch.StartNew();
            while (!check())
            {
                if (sw.ElapsedMilliseconds > timeout)
                    throw new Exception("Timed out waiting for the form");
                await Task.Delay(40);
            }

            await Task.Delay(70);
        }

        void Assert(bool ok, string what)
        {
            if (!ok)
                throw new Exception(what + " | " + status.Text + " | " + inputHint.Text);
            Console.WriteLine("PASS " + what);
        }

        internal void CloseTest()
        {
            current.Dirty = false;
            pendingSave = null;
            Close();
        }
    }

    internal sealed class Smoke : MainWindow
    {
        readonly string dir;
        int exportCount;
        Smoke(string folder)
        {
            dir = folder;
            Opacity = 0;
            ShowInTaskbar = false;
            Shown += async delegate
            {
                try
                {
                    await Exercise(dir);
                    Environment.ExitCode = 0;
                }
                catch (Exception ex)
                {
                    Console.Error.WriteLine(ex.ToString());
                    Environment.ExitCode = 1;
                }
                finally
                {
                    CloseTest();
                }
            };
        }

        internal override string ChooseCsv(out bool group)
        {
            group = exportCount++ > 0;
            return Path.Combine(dir, group ? "phong.csv" : "lich-thi.csv");
        }

        [STAThread]
        public static void Main()
        {
            Environment.ExitCode = 1;
            Console.OutputEncoding = new UTF8Encoding(false);
            Program.Prepare();
            string dir = Environment.GetEnvironmentVariable("EXAM_SMOKE_DIR");
            if (String.IsNullOrWhiteSpace(dir) || dir != Environment.GetEnvironmentVariable("EXAM_DATA") || !String.IsNullOrEmpty(Environment.GetEnvironmentVariable("MONGODB_URI")) || String.IsNullOrEmpty(Environment.GetEnvironmentVariable("MONGO_PORT")) || !Path.GetFullPath(dir).StartsWith(Path.GetFullPath(@".runtime\native-tests\"), StringComparison.OrdinalIgnoreCase))
                throw new Exception("Run tests/desktop-native/verify.ps1 with an isolated database");
            Application.SetUnhandledExceptionMode(UnhandledExceptionMode.ThrowException);
            using (var form = new Smoke(dir))
                Application.Run(form);
        }
    }
}
