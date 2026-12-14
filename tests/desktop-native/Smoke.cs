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
        static Catalog TestCatalog()
        {
            var data = new Catalog();
            var date = DateTime.Today.AddDays(7);
            data.slots = Enumerable.Range(0, 4).Select(i => new Slot { slotId = "C" + (i + 1), date = date.AddDays(i / 2).ToString("yyyy-MM-dd"), time = i % 2 == 0 ? "07:30" : "13:30", maxRooms = 3, invigilators = 6 }).ToArray();
            var ids = data.slots.Select(s => s.slotId).ToArray();
            data.rooms = new[]
            {
                new Room
                {
                    roomId = "A101",
                    building = "A",
                    capacity = 40,
                    availableSlotIds = ids
                },
                new Room
                {
                    roomId = "A102",
                    building = "A",
                    capacity = 40,
                    availableSlotIds = ids
                },
                new Room
                {
                    roomId = "B201",
                    building = "B",
                    capacity = 35,
                    lab = true,
                    availableSlotIds = ids
                }
            };
            var codes = new[]
            {
                "MATH",
                "WEB",
                "DB",
                "ENG",
                "NET",
                "STAT"
            };
            var names = new[]
            {
                "Toán cao cấp",
                "Lập trình Web",
                "Cơ sở dữ liệu",
                "Tiếng Anh",
                "Mạng máy tính",
                "Xác suất thống kê"
            };
            var lecturers = new[]
            {
                "Trần Minh",
                "Lê Thu",
                "Vũ Hoàng",
                "Phan Thảo",
                "Lê Thu",
                "Trần Minh"
            };
            var sizes = new[]
            {
                46,
                25,
                38,
                35,
                22,
                36
            };
            var starts = new[]
            {
                1,
                34,
                60,
                80,
                15,
                105
            };
            data.courses = codes.Select((code, i) => new Course { courseId = code, name = names[i], lecturer = lecturers[i], enrolled = sizes[i], durationMinutes = i % 2 == 0 ? 90 : 60, allowedSlotIds = ids, requireLab = i == 1 || i == 4, conflictIds = new string[0] }).ToArray();
            data.enrollments = codes.SelectMany((code, i) => Enumerable.Range(starts[i], sizes[i]).Select(n => new Registration { courseId = code, studentId = "SV" + n.ToString("000") })).ToArray();
            return data;
        }

        void LoadTestCatalog()
        {
            Populate(TestCatalog());
            ShowSection(0);
        }

        [System.Runtime.InteropServices.DllImport("user32.dll")]
        static extern IntPtr GetWindowDpiAwarenessContext(IntPtr hwnd);
        [System.Runtime.InteropServices.DllImport("user32.dll")]
        static extern bool AreDpiAwarenessContextsEqual(IntPtr left, IntPtr right);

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
            if (Environment.OSVersion.Version.Major >= 10 && Environment.OSVersion.Version.Build >= 15063)
                Assert(AreDpiAwarenessContextsEqual(GetWindowDpiAwarenessContext(Handle), new IntPtr(-4)), "Per-monitor V2 DPI awareness in native window");
            SavePreview(dir, "00-welcome");
            Assert(section == Home && !current.Configured && Sheets().All(s => s.RowCount == 0), "No initial data");
            Assert(summary.All(t => t.Value == "∞") && !navigation[3].Visible, "Placeholders before run");
            Assert(tasks[0].AllowDrop && !navigation[9].Visible, "Upload ready on home, statistics wait for results");
            var originalSize = Size;
            // Resize the outer window like Windows does. Assigning ClientSize can
            // cache the requested size even when MinimumSize clamps the bounds.
            Console.WriteLine("Initial dpi={0}, outer={1}, client={2}", Ui.Dpi, Size, ClientSize);
            Size = SizeFromClientSize(new Size(Ui.U(972), Ui.U(597)));
            await Task.Delay(150);
            Console.WriteLine("Layout: dpi={0}, client={1}, root={2}, min={3}, work={4}", Ui.Dpi,
                ClientSize, root.Size, MinimumSize, Screen.FromControl(this).WorkingArea.Size);
            Assert(root.Width <= ClientSize.Width && root.Height <= ClientSize.Height,
                "Compact dashboard fits client area at " + Ui.Dpi + " DPI");
            SavePreview(dir, "04-compact");
            navigation[2].PerformClick();
            Assert(section == Sources && !current.Configured, "Scheduling without input opens source choices");
            Assert(manual.Right <= manual.Parent.ClientSize.Width && fileBoxes.All(f => f.Height >= Ui.U(49)),
                "Source controls and descriptions fit the compact window");
            SavePreview(dir, "04-compact-sources");
            var templates = ((TableLayoutPanel)manual.Parent).GetControlFromPosition(0, 5);
            var links = templates.Controls.OfType<ActionButton>().ToArray();
            Assert(links.Length == 4 && links.All(b => b.Visible && b.Text.Length > 0 &&
                b.Width >= TextRenderer.MeasureText(b.Text, b.Font).Width + Ui.U(30)),
                "All four CSV template names fit beside their icons");
            navigation[0].PerformClick();
            summary[1].PerformClick();
            Assert(section == 1 && slots.RowCount == 2 && courses.RowCount == 0, "Set up slots first from home");
            navigation[7].PerformClick();
            Assert(section == 2 && rooms.RowCount == 1 && slots.RowCount == 2, "Room shortcut preserves slots");
            rooms.EndEdit();
            Assert(!current.Dirty, "Opening an empty room form does not create unsaved changes");
            navigation[0].PerformClick();
            Assert(tasks[2].Text == "Phòng thi" && !tasks[0].AllowDrop, "Draft home links replace fresh input actions");
            SavePreview(dir, "04-compact-draft");
            tasks[2].PerformClick();
            Assert(section == 2 && rooms.CurrentCell.OwningColumn.Name == "roomId", "Draft points to missing room code");
            navigation[0].PerformClick();
            roomLinks[2].PerformClick();
            Assert(section == 2 && rooms.RowCount == 2 && Checked(rooms.Rows[1], "lab") && !Checked(rooms.Rows[0], "lab"),
                "Add lab directly without modifying the previous room");
            rooms.EndEdit();
            Populate(null);
            ShowSection(Home);
            Assert(tasks[2].Text == "Mở lịch đã lưu", "Home offers saved schedules instead of demo data");
            tasks[1].PerformClick();
            Assert(section == 0 && courses.RowCount == 1 && Cell(courses.Rows[0], "courseId") == "" &&
                Cell(courses.Rows[0], "name") == "" && rooms.RowCount == 0, "Manual shortcut opens a blank course");
            courses.CancelEdit();
            Assert(!current.Dirty, "Opening an empty course form does not create unsaved changes");
            courses.Rows[0].Cells["courseId"].Value = "TEST101";
            Assert(current.Dirty, "First real edit still triggers the unsaved changes guard");
            Populate(null);
            ShowSection(Home);
            Size = originalSize;
            setup.PerformClick();
            Assert(section == Sources && fileBoxes.All(f => f.Visible && f.AllowDrop) && !applyFiles.Enabled &&
                manual.Visible && primary == manual && !current.Configured, "Four upload targets plus manual entry");
            Assert(setup.Parent == null && next.Parent == null, "Previous page actions removed from import screen");
            SavePreview(dir, "01-sources");
            Assert(Headers[0] == "ma_mon,ten_mon,so_sv,giang_vien,thoi_luong,ca_cho_phep,phong_may,dinh" &&
                Headers[1] == "ma_sv,ma_mon,ten_mon" && Headers[2].StartsWith("ma_ca,") &&
                Headers[3].StartsWith("ma_phong,"), "Four CSV templates");
            var sourceKey = new Message();
            Assert(ProcessCmdKey(ref sourceKey, Keys.Control | Keys.Enter) && courses.RowCount == 1 &&
                Cell(courses.Rows[0], "enrolled") == "" && rooms.RowCount == 0, "Ctrl+Enter opens empty manual entry");
            courses.CancelEdit();
            courses.Rows[0].Cells["studentIds"].Value = "SV1, SV2, SV2";
            Assert(Cell(courses.Rows[0], "enrolled") == "" && courses.Rows[0].Cells["studentIds"].ErrorText != "",
                "Duplicate IDs cannot create a false headcount");
            courses.Rows[0].Cells["studentIds"].Value = "SV1, SV2, SV3";
            Assert(Cell(courses.Rows[0], "enrolled") == "3" && courses.Rows[0].Cells["studentIds"].ErrorText == "",
                "Manual roster automatically updates headcount");
            tabs[1].PerformClick();
            var times = new[] { "07:30", "09:45", "13:00", "15:15" };
            var planned = CalendarSlots(new DateTime(2027, 1, 4), 6, true, times, 18, 9);
            Assert(planned.Length == 24 && planned.Last().slotId == "C24" && planned.Last().date == "2027-01-11" &&
                planned.GroupBy(t => t.date).All(g => g.Count() == 4), "Generate six weekdays of four slots");
            bool refused = false;
            try { CalendarSlots(DateTime.Today, 1, false, new[] { "09:45", "07:30" }, 4, 2); }
            catch (ArgumentException) { refused = true; }
            Assert(refused, "Reject unordered daily start times");
            using (var preview = new Timer { Interval = 130 })
            {
                bool apply = false;
                preview.Tick += delegate
                {
                    var win = Application.OpenForms.Cast<Form>().FirstOrDefault(f => f.Text == "Tạo nhanh ca thi");
                    if (win == null || !win.Visible) return;
                    preview.Stop();
                    if (apply)
                    {
                        if (((Control)win.AcceptButton).Enabled) win.AcceptButton.PerformClick();
                        else win.CancelButton.PerformClick();
                        return;
                    }
                    using (var bitmap = new Bitmap(win.ClientSize.Width, win.ClientSize.Height))
                    {
                        win.Controls[0].DrawToBitmap(bitmap, new Rectangle(Point.Empty, win.ClientSize));
                        bitmap.Save(Path.Combine(dir, "01-calendar.png"));
                    }
                    win.CancelButton.PerformClick();
                };
                preview.Start();
                sheetAction.PerformClick();
                Assert(!preview.Enabled && slots.RowCount == 2, "Cancel slot generation preserves current rows");
                slots.Rows.Clear();
                apply = true;
                preview.Start();
                sheetAction.PerformClick();
                Assert(!preview.Enabled && slots.RowCount == 4 &&
                    slots.Rows.Cast<DataGridViewRow>().Select(r => Cell(r, "time")).SequenceEqual(times),
                    "Apply four default periods through the calendar dialog");
                courses.Rows[0].Cells["allowedSlotIds"].Value = "C4";
                bool retained = false;
                try { CheckRetainedSlots(courses, "allowedSlotIds", planned.Take(2).ToArray()); }
                catch (IOException ex) { retained = ex.Message.Contains("C4"); }
                Assert(retained && slots.RowCount == 4, "Prevent replacement that would orphan a course slot");
            }
            LoadTestCatalog();
            Assert(courses.RowCount == 6 && slots.RowCount == 4 && rooms.RowCount == 3, "Private test fixture");
            SavePreview(dir, "01-input");
            Assert(details.Text.Contains("202") && details.Text.Contains("2 môn"), "Input totals from real rows");
            var findKey = new Message();
            Assert(ProcessCmdKey(ref findKey, Keys.Control | Keys.F) && findRow.Focused, "Find row shortcut");
            findRow.Text = "le thu";
            FindNextRow();
            Assert(courses.CurrentRow.Index == 1 && courses.CurrentCell.OwningColumn.Name == "lecturer", "Accent-insensitive lecturer search");
            Assert(ProcessCmdKey(ref findKey, Keys.F3) && courses.CurrentRow.Index == 4, "F3 advances to the next row");
            tabs[2].PerformClick();
            Assert(section == 2 && rooms.Visible, "Room tab");
            tabs[1].PerformClick();
            Assert(section == 1 && slots.Visible, "Slot tab");
            tabs[0].PerformClick();
            Assert(section == 0 && courses.Visible, "Course tab");
            navigation[0].PerformClick();
            Assert(summary.All(t => t.Value == "∞") && navigation[0].Active, "No result before scheduling");
            SavePreview(dir, "01-draft");
            roomLinks[1].PerformClick();
            Assert(section == 2 && rooms.CurrentRow.Index == 1, "Room preview opens the matching input row");
            navigation[1].PerformClick();
            navigation[0].PerformClick();
            setup.PerformClick();
            Assert(section == 0 && courses.RowCount == 6, "Continue editing");
            Size = SizeFromClientSize(new Size(Ui.U(972), Ui.U(597)));
            await Task.Delay(80);
            SavePreview(dir, "05-compact-data");
            Size = originalSize;
            var keyMessage = new Message();
            Assert(ProcessCmdKey(ref keyMessage, Keys.Control | Keys.Enter), "Ctrl+Enter for the input step");
            await WaitFor(() => !busy);
            Assert(page == 1, "review: " + inputHint.Text);
            SavePreview(dir, "02-review");
            Size = SizeFromClientSize(new Size(Ui.U(972), Ui.U(597)));
            await Task.Delay(80);
            SavePreview(dir, "06-review-small");
            Assert(overview.Columns.Cast<DataGridViewColumn>().Sum(c => c.Width) <= overview.ClientSize.Width &&
                   Convert.ToString(overview.Rows[0].Cells[0].FormattedValue).Contains("C1"), "Compact review fits slot codes");
            Size = originalSize;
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
            Assert(primary == export && root.Contains(export) && !root.Contains(manual) && !root.Contains(start), "Only export is primary on results");
            navigation[0].PerformClick();
            Assert(summary.Select(t => t.Value).SequenceEqual(new[] { "6", "3", "3" }), "Dashboard counts actual scheduled courses, slots and rooms");
            SavePreview(dir, "08-outcome");
            Assert(navigation[9].Visible && factsText[1].Text.Contains("202"), "Results enable statistics and show total seats used");
            tasks[0].PerformClick();
            Assert(page == 2 && bySlot.SelectedIndex == 1 && resultTable.Rows.Cast<DataGridViewRow>().All(r => ((Exam)r.Tag).slotId == bySlot.Text), "Dashboard opens exact slot");
            back.PerformClick();
            Assert(page == 0 && section == Home, "Return from slot preview to summary");
            roomLinks[0].PerformClick();
            Assert(page == 2 && byRoom.SelectedIndex == 1 && bySlot.SelectedIndex == 0 && resultTable.RowCount > 0, "Room preview replaces previous slot filter");
            var occupied = activeRun.schedule.SelectMany(e => e.rooms).Where(a => a.roomId == byRoom.Text).Sum(a => a.allocated);
            Assert(factsText[1].Text.StartsWith(occupied.ToString() + " "), "Filtered totals use allocations for a split exam");
            back.PerformClick();
            using (var chooseRun = new Timer { Interval = 120 })
            {
                chooseRun.Tick += delegate
                {
                    var form = Application.OpenForms.Cast<Form>().FirstOrDefault(f => f.Text == "Thống kê xếp lịch");
                    if (form == null || !form.Visible) return;
                    chooseRun.Stop();
                    var table = form.Controls[0].Controls.OfType<Sheet>().Single();
                    table.FocusCell(1, "algorithm");
                    using (var bitmap = new Bitmap(form.ClientSize.Width, form.ClientSize.Height))
                    {
                        form.Controls[0].DrawToBitmap(bitmap, new Rectangle(Point.Empty, form.ClientSize));
                        bitmap.Save(Path.Combine(dir, "09-statistics.png"));
                    }
                    form.AcceptButton.PerformClick();
                };
                chooseRun.Start();
                navigation[9].PerformClick();
            }
            Assert(page == 2 && variants.SelectedIndex == 1 && variants.SelectedItem == activeRun && resultTable.RowCount == 6, "Compare and open another run without solving again");
            variants.SelectedIndex = 0;
            ChangeRun();
            navigation[0].PerformClick();
            navigation[3].PerformClick();
            Assert(page == 2 && activeRun.Valid() && resultTable.RowCount == 6, "Reopen current timetable via navigation");
            Size = SizeFromClientSize(new Size(Ui.U(972), Ui.U(597)));
            await Task.Delay(80);
            SavePreview(dir, "07-results-small");
            Assert(resultTable.Columns.Cast<DataGridViewColumn>().Sum(c => c.Width) <= resultTable.ClientSize.Width, "Compact result columns fit");
            Size = originalSize;
            export.PerformClick();
            string csv = Path.Combine(dir, "lich-thi.csv");
            string[] lines = File.ReadAllLines(csv);
            Assert(lines.Length == 7 && lines.Any(l => l.Contains("Lập trình Web")) && lines.Any(l => l.Contains("Trần Minh")), "Course CSV with six exams and Unicode");
            Assert(ProcessCmdKey(ref keyMessage, Keys.Control | Keys.F) && search.Focused, "Ctrl+F");
            search.Text = "lap trinh";
            Assert(resultTable.RowCount == 1, "Vietnamese search");
            var student = result.enrollments.First().studentId;
            search.Text = student;
            Assert(resultTable.RowCount == result.enrollments.Count(e => e.studentId == student) &&
                matches.Text.Contains(student), "Find a single student by exact registration ID");
            ClearFilter();
            byRoom.SelectedIndex = 1;
            Assert(resultTable.RowCount > 0 && resultTable.Rows.Cast<DataGridViewRow>().All(r => ((Exam)r.Tag).rooms.Any(a => a.roomId == byRoom.Text)), "Filter room");
            byRoom.SelectedIndex = 0;
            byCourse.SelectedIndex = 1;
            Assert(resultTable.RowCount == 1, "Filter course");
            export.PerformClick();
            Assert(File.ReadAllLines(Path.Combine(dir, "phong.csv")).Length == 1 + activeRun.schedule.Sum(e => e.rooms.Length), "Room export includes all exams");
            var historyRows = (await Python.Call("storage", new { action = "history" })).items;
            Assert(historyRows.Length == 1 && historyRows[0].succeeded == 4 &&
                historyRows[0].courseCount == 6 && historyRows[0].slotCount == 4, "Stored history and compact counts");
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
            LoadTestCatalog();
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
            await Work(() => ImportFiles(ArrangeFiles(new[] { csvPath, graphPath })));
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
            await Work(() => ImportFiles(ArrangeFiles(new[] { graphPath })));
            Assert(courses.RowCount == 2 && Cell(courses.Rows[0], "enrolled") == "" && courses.Rows[0].Cells["enrolled"].ErrorText != "", "DIMACS without invented sizes");
            await Work(() => ImportFiles(ArrangeFiles(new[] { csvPath })));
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
            await ImportSelection(new[] { Path.Combine(dir, "bad.exe") });
            Assert(!current.Configured && status.ForeColor == Ui.Rust, "Invalid drop preserves the source picker");
            string slotPath = Path.Combine(dir, "times.csv"), roomPath = Path.Combine(dir, "rooms.csv");
            File.WriteAllText(slotPath, Headers[2] + "\nT2,04/01/2027,09:45,6,3\nT1,04/01/2027,07:30,6,3\nT3,04/01/2027,13:00,6,3\nT4,04/01/2027,15:15,6,3", Encoding.UTF8);
            File.WriteAllText(roomPath, Headers[3] + "\nR1,A,50,0,\nR2,M,32,1,T1|T2", Encoding.UTF8);
            await ImportSelection(new[] { slotPath }, 1);
            await ImportSelection(new[] { roomPath }, 0);
            Assert(selectedFiles[0] == null && selectedFiles[1] == slotPath && status.ForeColor == Ui.Rust, "Wrong box keeps previous file");
            await ImportSelection(new[] { roomPath, graphPath, csvPath });
            Assert(fileBoxes.All(f => f.Attached) && primary == applyFiles && !current.Configured, "Files staged by role before import");
            removeFile[3].PerformClick();
            Assert(selectedFiles[3] == null && applyFiles.Text == "Nhập 3 tệp", "Remove optional graph");
            SavePreview(dir, "05-three-files");
            var applyKey = new Message();
            Assert(ProcessCmdKey(ref applyKey, Keys.Control | Keys.Enter), "Confirm selection by keyboard");
            await WaitFor(() => !busy);
            Assert(section == 0 && courses.RowCount == 2 && slots.RowCount == 4 && rooms.RowCount == 2 &&
                Cell(slots.Rows[0], "slotId") == "T1" && Checked(rooms.Rows[1], "lab") && Cell(rooms.Rows[1], "availableSlotIds") == "T1, T2",
                "Three CSVs populate all sheets, with chronological slots and lab restrictions");
            await Work(() => ImportFiles(ArrangeFiles(new[] { slotPath })));
            Assert(section == 1 && courses.RowCount == 2 && rooms.RowCount == 2 && Cell(courses.Rows[1], "enrolled") == "18",
                "Slots-only update preserves enrollment and rooms");
            Populate(null);
            ShowSection(Sources);
            var import = fileBoxes[0];
            var drop = new DataObject(DataFormats.FileDrop, new[] { csvPath, graphPath });
            var args = new DragEventArgs(drop, 0, 20, 20, DragDropEffects.Copy, DragDropEffects.Copy);
            var flags = System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic;
            typeof(Control).GetMethod("OnDragEnter", flags).Invoke(import, new object[] { args });
            Assert(((EntryChoice)import).Dragging && args.Effect == DragDropEffects.Copy, "CSV drop target highlight");
            typeof(Control).GetMethod("OnDragDrop", flags).Invoke(import, new object[] { args });
            await WaitFor(() => !busy);
            Assert(!import.Dragging && !current.Configured && selectedFiles[3] == graphPath, "Drop stages both files");
            applyFiles.PerformClick();
            await WaitFor(() => !busy);
            Assert(current.Configured && section == 0 && courses.RowCount == 2 && rooms.RowCount == 0 &&
                slots.RowCount == 2 && summary.All(tile => tile.Value == "∞"), "Standalone file input has no room or result carryover");
            next.PerformClick();
            Assert(section == 2 && rooms.RowCount == 1, "Guide to missing room");
            Assert(!current.Options.enableRl && current.Options.algorithms.SequenceEqual(new[] { "DSATUR", "WP" }),
                "Defaults on new file input");
            rooms.EndEdit();
            rooms.Rows[0].Cells["roomId"].Value = "T101";
            next.PerformClick();
            await WaitFor(() => !busy);
            Assert(page == 1, "Room input on fresh run");
            start.PerformClick();
            await WaitFor(() => !busy, 60000);
            Assert(page == 2, "Single room schedule");
            navigation[0].PerformClick();
            SavePreview(dir, "10-one-room");
            roomLinks[2].PerformClick();
            var roomCsv = File.ReadAllLines(Path.Combine(dir, "phong.csv"));
            Assert(roomCsv.Length == 3 && roomCsv.Skip(1).All(line => line.Contains("T101")), "Export by room from single-room overview");
            Assert(Field("=SUM(A1)") == "'=SUM(A1)" && Field("A,\"B\"") == "\"A,\"\"B\"\"\"",
                "CSV protects formulas and quotes text");
            string input = Environment.GetEnvironmentVariable("EXAM_SMOKE_INPUT");
            if (!string.IsNullOrWhiteSpace(input))
            {
                Populate(null);
                ShowSection(Home);
                tasks[0].PerformClick();
                await ImportSelection(input.Split(Path.PathSeparator));
                Assert(section == Sources && primary == applyFiles && selectedFiles.Take(3).All(p => p != null),
                    "External course, slot and room CSVs selected from dashboard");
                SavePreview(dir, "11-selected");
                applyFiles.PerformClick();
                await WaitFor(() => !busy, 45000);
                Assert(section == 0 && courses.RowCount > 0 && rooms.RowCount > 0, "External import complete");
                next.PerformClick();
                await WaitFor(() => !busy, 45000);
                Assert(page == 1 && prepared != null, "External input ready to schedule");
                Console.WriteLine("Imported {0} courses, {1} students, {2} registrations, {3} slots ({4} per day), {5} rooms.",
                    prepared.courses.Length, prepared.enrollments.Select(x => x.studentId).Distinct().Count(),
                    prepared.enrollments.Length, prepared.slots.Length,
                    string.Join(",", prepared.slots.GroupBy(s => s.date).Select(g => g.Count())), prepared.rooms.Length);
                SavePreview(dir, "12-ready");
                start.PerformClick();
                await WaitFor(() => !busy, 120000);
                Assert(page == 2 && HasOutcome && activeRun.schedule.Length == prepared.courses.Length &&
                    pendingSave == null, "External input scheduled and persisted with default settings");
                Console.WriteLine("External result {0}/{1} valid, {2} slots, {3} penalty",
                    attempts.Count(r => r.Valid()), attempts.Length, activeRun.slotsUsed, activeRun.finalPenalty);
                SavePreview(dir, "13-schedule");
                string courseFile = Path.Combine(dir, "external-courses.csv");
                string roomFile = Path.Combine(dir, "external-rooms.csv");
                WriteCsv(courseFile, false, prepared, activeRun);
                WriteCsv(roomFile, true, prepared, activeRun);
                Assert(File.ReadLines(courseFile).Skip(1).Count() >= prepared.courses.Length &&
                    File.ReadLines(roomFile).Skip(1).Count() >= activeRun.schedule.Sum(e => e.rooms.Length),
                    "Both CSV exports cover the external schedule");
                var saved = (await StorageRequest(new { action = "history" })).items.First();
                var loaded = await StorageRequest(new { action = "load", saved.id });
                Assert(saved.courseCount == prepared.courses.Length && saved.slotCount == prepared.slots.Length &&
                    loaded.catalog.enrollments.Length == prepared.enrollments.Length && loaded.runs.Length == attempts.Length,
                    "External data and all runs restored from isolated MongoDB");
                DisplayResults(loaded.catalog, loaded.runs, true);
                Assert(resultTable.RowCount == prepared.courses.Length, "All exams visible after reopening external history");
            }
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

        internal override string ChooseCsv(bool preferRoom, out bool group)
        {
            group = preferRoom || exportCount++ > 0;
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
