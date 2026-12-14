using System;
using System.Linq;
using System.Drawing;
using System.IO;
using System.Text;
using System.Threading.Tasks;
using System.Collections.Generic;
using System.Windows.Forms;
using System.Globalization;

namespace ExamDesk
{
    internal partial class MainWindow
    {
        readonly Label[] factsText = new Label[3];
        readonly Label matches = Ui.Label("", 9.5f, false, Ui.Dim);
        readonly Sheet resultTable = new Sheet("Lịch thi theo ca", false);
        readonly ComboBox bySlot = Ui.Select("Lọc ca"), byCourse = Ui.Select("Lọc môn"), byRoom = Ui.Select("Lọc phòng"), variants = Ui.Select("Lượt xếp lịch");
        readonly TextBox search = Ui.TextField("Tìm môn, phòng, giảng viên hoặc mã sinh viên");
        ILookup<string, string> studentCourses;
        Run activeRun;
        Catalog result;
        bool filtering, fromHistory, returnToSummary;
        Control BuildResults()
        {
            var frame = Ui.Stack(-100);
            frame.Padding = Ui.Pad(0, 9);
            var body = Ui.Stack(54, 55, -100, 45, 32);
            frame.Put(Ui.Paper(body, 22, 13));
            var heading = body.Put(Ui.Table(new[] { -100, 86, 376 }, -100));
            heading.Put(Ui.Label("Danh sách ca thi", 15, true));
            heading.Put(Ui.Label("Lượt xếp", 10, true), 1);
            heading.Put(variants, 2);
            variants.SelectionChangeCommitted += delegate
            {
                ChangeRun();
            };
            var filters = body.Put(Ui.Table(new[] { -34, -18, -25, -23, 97 }, -100), 0, 1);
            filters.BackColor = Color.White;
            filters.Put(SearchBar(search, "Môn, phòng, mã sinh viên…"));
            hints.SetToolTip(search, "Tìm môn, giảng viên, phòng hoặc nhập đầy đủ mã sinh viên để xem các môn đã đăng ký.");
            filters.Put(bySlot, 1);
            filters.Put(byCourse, 2);
            filters.Put(byRoom, 3);
            bySlot.SelectedIndexChanged += delegate { FilterResults(); };
            filters.Put(Ui.Link("Bỏ lọc", 94, delegate
            {
                ClearFilter();
            }, "X"), 4);
            search.TextChanged += delegate
            {
                FilterResults();
            };
            byCourse.SelectedIndexChanged += delegate
            {
                FilterResults();
            };
            byRoom.SelectedIndexChanged += delegate
            {
                FilterResults();
            };
            resultTable.RowHeight = 44;
            resultTable.RowTemplate.Height = Ui.U(resultTable.RowHeight);
            body.Put(resultTable, 0, 2);
            resultTable.Add("time", "Ngày và ca", 202);
            resultTable.Add("subject", "Môn thi", 162, true);
            resultTable.Add("room", "Phòng (số chỗ)", 145, true);
            resultTable.Add("count", "Sĩ số", 65);
            resultTable.Add("lecturer", "Giảng viên", 126);
            resultTable.Add("length", "Số phút", 85);
            resultTable.Columns["subject"].DefaultCellStyle.WrapMode = DataGridViewTriState.True;
            resultTable.Columns["room"].DefaultCellStyle.WrapMode = DataGridViewTriState.True;
            resultTable.Columns["lecturer"].DefaultCellStyle.WrapMode = DataGridViewTriState.True;
            resultTable.CellFormatting += (sender, e) =>
            {
                if (e.ColumnIndex != 0 || e.RowIndex < 0 || e.RowIndex != resultTable.FirstDisplayedScrollingRowIndex ||
                    !String.IsNullOrEmpty(Convert.ToString(e.Value))) return;
                e.Value = resultTable.Rows[e.RowIndex].Cells[0].ToolTipText;
                e.FormattingApplied = true;
            };
            resultTable.Scroll += delegate { resultTable.InvalidateColumn(0); };
            var facts = body.Put(Ui.Table(new[] { -33, -32, -35 }, -100), 0, 3);
            string[] icons = { "BookOpen", "Users", "Building2" };
            for (int i = 0; i < 3; i++)
            {
                int index = i;
                var info = facts.Put(Ui.Table(new[] { 34, -100 }, -100), i);
                info.BackColor = Ui.Pale;
                info.Paint += (sender, e) => Art.Symbol(e.Graphics, icons[index], Ui.U(18), info.Height / 2, 18, 2);
                factsText[i] = info.Put(Ui.Label("", 10.5f, true, Ui.Green), 1);
            }
            resultTable.EmptyText = "Không có môn phù hợp. Bấm Bỏ lọc để xem toàn bộ lịch.";
            body.Put(matches, 0, 4);
            return frame;
        }

        [System.Runtime.InteropServices.DllImport("user32.dll", EntryPoint = "SendMessageW", CharSet = System.Runtime.InteropServices.CharSet.Unicode)]
        static extern IntPtr ShowSearchHint(IntPtr handle, int message, IntPtr option, string label);

        void ClearFilter(string slotId = null, string roomId = null)
        {
            filtering = true;
            search.Clear();
            bySlot.SelectedIndex = slotId == null ? 0 : Math.Max(0, bySlot.Items.IndexOf(slotId));
            byRoom.SelectedIndex = roomId == null ? 0 : Math.Max(0, byRoom.Items.IndexOf(roomId));
            byCourse.SelectedIndex = 0;
            filtering = false;
            FilterResults();
        }

        void ShowSchedule(string slotId = null, string roomId = null)
        {
            if (!HasOutcome || busy) return;
            returnToSummary = true;
            ClearFilter(slotId, roomId);
            Go(2);
            Note(fromHistory ? "Đang xem lịch đã lưu." : "");
        }

        void DisplayResults(Catalog c, Run[] runs, bool past)
        {
            result = c;
            studentCourses = (c.enrollments ?? new Registration[0]).ToLookup(r => r.studentId, r => r.courseId);
            attempts = runs;
            returnToSummary = false;
            fromHistory = past;
            latestDraft = current;
            latestRevision = current.ChangeId;
            variants.Items.Clear();
            foreach (var run in runs.Where(r => r.Valid()).OrderBy(r => r.slotsUsed ?? int.MaxValue).ThenBy(r => r.finalPenalty))
                variants.Items.Add(run);
            variants.SelectedIndex = 0;
            ChangeRun();
            Go(2);
        }

        void ChangeRun()
        {
            activeRun = (Run)variants.SelectedItem;
            filtering = true;
            bySlot.Items.Clear();
            bySlot.Items.Add("Tất cả ca");
            var used = new HashSet<string>(activeRun.schedule.Select(e => e.slotId));
            foreach (var slot in result.slots.Where(s => used.Contains(s.slotId)).OrderBy(s => s.date).ThenBy(s => s.time))
                bySlot.Items.Add(slot.slotId);
            byCourse.Items.Clear();
            byRoom.Items.Clear();
            byCourse.Items.Add("Tất cả môn");
            byRoom.Items.Add("Tất cả phòng");
            foreach (var c in result.courses.OrderBy(c => c.courseId))
                byCourse.Items.Add(c.courseId + " · " + c.name);
            foreach (var room in activeRun.schedule.SelectMany(e => e.rooms).Select(r => r.roomId).Distinct().OrderBy(r => r))
                byRoom.Items.Add(room);
            ClearFilter();
            RefreshDashboard();
        }

        static string Plain(string text)
        {
            return new string (text.Normalize(NormalizationForm.FormD).ToLowerInvariant().Replace('đ', 'd').Where(c => CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark).ToArray());
        }

        void FilterResults()
        {
            if (filtering || activeRun == null)
                return;
            var selected = byCourse.SelectedIndex <= 0 ? null : byCourse.Text.Split(' ')[0];
            var room = byRoom.SelectedIndex <= 0 ? null : byRoom.Text;
            string query = search.Text.Trim();
            var phrase = Plain(query);
            var registered = studentCourses.Contains(query) ? new HashSet<string>(studentCourses[query]) : null;
            var subjects = result.courses.ToDictionary(c => c.courseId);
            var exams = activeRun.schedule.ToLookup(e => e.slotId);
            var rows = new List<DataGridViewRow>();
            int count = 0, periods = 0;
            foreach (var time in result.slots.OrderBy(s => s.date).ThenBy(s => s.time))
            {
                if (bySlot.SelectedIndex > 0 && time.slotId != bySlot.Text) continue;
                bool first = true;
                foreach (var exam in exams[time.slotId].OrderBy(e => e.courseId))
                {
                    var c = subjects[exam.courseId];
                    if (selected != null && selected != exam.courseId)
                        continue;
                    if (room != null && !exam.rooms.Any(r => r.roomId == room))
                        continue;
                    var allocation = string.Join(", ", exam.rooms.Select(r => r.roomId + " (" + r.allocated + ")"));
                    if (registered != null ? !registered.Contains(c.courseId) :
                        phrase != "" && !Plain(c.courseId + " " + c.name + " " + c.lecturer + " " + time.Label() + " " + allocation).Contains(phrase))
                        continue;
                    var row = new DataGridViewRow();
                    string roomLabel = exam.rooms.Length <= 3 ? allocation :
                        exam.rooms[0].roomId + " và " + (exam.rooms.Length - 1) + " phòng khác";
                    row.CreateCells(resultTable, first ? time.Label() : "", c.courseId + " · " + c.name, roomLabel, exam.enrolled, c.lecturer ?? "Chưa phân công", c.durationMinutes.HasValue ? c.durationMinutes.ToString() : "Theo ca");
                    row.Height = Ui.U(resultTable.RowHeight);
                    if (first)
                        periods++;
                    row.DefaultCellStyle.BackColor = periods % 2 == 0 ? Color.FromArgb(249, 250, 248) : Color.White;
                    row.Cells[0].ToolTipText = time.Label();
                    row.Cells[1].ToolTipText = c.courseId + " · " + c.name;
                    row.Cells[2].ToolTipText = allocation;
                    row.Cells[0].Style.ForeColor = Ui.Green;
                    row.Cells[0].Style.Font = resultTable.ColumnHeadersDefaultCellStyle.Font;
                    row.Cells[0].Style.BackColor = periods % 2 == 0 ? Ui.Pale : Color.FromArgb(244, 248, 244);
                    row.Tag = exam;
                    rows.Add(row);
                    count++;
                    first = false;
                }
            }

            resultTable.Rows.Clear();
            if (rows.Count > 0)
            {
                resultTable.Rows.AddRange(rows.ToArray());
                resultTable.ClearSelection();
            }

            var allocations = rows.SelectMany(row => ((Exam)row.Tag).rooms).Where(r => room == null || r.roomId == room).ToArray();
            factsText[0].Text = count + " / " + activeRun.schedule.Length + " môn  ·  " + periods + " ca";
            factsText[1].Text = allocations.Sum(r => (long)r.allocated).ToString("N0") + " lượt thi" + (room == null ? "" : " tại " + room);
            factsText[2].Text = allocations.Select(r => r.roomId).Distinct().Count() + " phòng  ·  " +
                allocations.Sum(r => (long)r.capacity - r.allocated).ToString("N0") + " chỗ dư";
            hints.SetToolTip(factsText[2], "Tổng số chỗ còn trống trong các phòng đã phân theo từng ca đang lọc.");
            matches.Text = (registered != null ? "Đang xem các môn của " + query + ".   " :
                activeRun.optimization == "RL_APPLIED" ? "RL đã cải thiện lịch.   " : "") +
                "Xuất CSV sẽ lưu toàn bộ lịch, kể cả khi đang lọc.";

        }

        async Task OpenHistory()
        {
            await Work(async delegate
            {
                Note("Đang đọc lịch sử…");
                var items = (await StorageRequest(new { action = "history" })).items;
                using (var window = new Form())
                {
                    Ui.Window(window, "Lịch sử xếp lịch", 816, 502);
                    window.MinimumSize = new Size(Ui.U(705), Ui.U(365));
                    var body = Ui.Stack(56, -100, 59);
                    window.Controls.Add(body);
                    body.Padding = Ui.Pad(18, 8);
                    body.Put(Ui.Label("Lịch sử xếp lịch", 16, true));
                    var list = body.Put(new Sheet("Các đợt xếp lịch", false), 0, 1);
                    list.Add("date", "Thời điểm chạy", 179, true);
                    list.Add("courses", "Số môn", 90);
                    list.Add("slots", "Ca đã nhập", 114);
                    list.Add("valid", "Lượt hợp lệ", 111, true);
                    list.Add("status", "Trạng thái", 139);
                    foreach (var row in items)
                    {
                        var time = DateTimeOffset.Parse(row.createdAt, CultureInfo.InvariantCulture).ToLocalTime().ToString("dd/MM/yyyy  HH:mm:ss");
                        list.Rows.Add(time, row.courseCount.HasValue ? row.courseCount.ToString() : "–",
                            row.slotCount.HasValue ? row.slotCount.ToString() : "–",
                            row.succeeded + "/" + row.runsTotal, Status.Text(row.status));
                    }

                    var bar = body.Put(Ui.Table(new[] { -100, 99, 131 }, -100), 0, 2);
                    var hint = bar.Put(Ui.Label(items.Length == 0 ? "Chưa có lần xếp lịch nào." : "Chọn một đợt có lượt đạt để xem lại.", 9.5f, false, Ui.Dim));
                    window.CancelButton = bar.Put(Ui.Btn("Đóng", 88, delegate
                    {
                        window.DialogResult = DialogResult.Cancel;
                    }), 1);
                    var open = bar.Put(Ui.Btn("Xem lịch", 122, delegate
                    {
                        window.DialogResult = DialogResult.OK;
                    }, "", true), 2);
                    window.AcceptButton = open;
                    EventHandler update = delegate
                    {
                        var row = list.CurrentRow;
                        open.Enabled = row != null && items[row.Index].status == "COMPLETED" && items[row.Index].succeeded > 0;
                        if (row != null)
                            hint.Text = open.Enabled ? "Nhấp đúp để mở lịch đã chọn." : "Đợt này chưa có lịch hợp lệ để xem.";
                    };
                    list.CurrentCellChanged += update;
                    list.CellDoubleClick += (sender, e) =>
                    {
                        if (e.RowIndex >= 0)
                            open.PerformClick();
                    };
                    list.KeyDown += (sender, e) =>
                    {
                        if (e.KeyCode == Keys.Enter)
                        {
                            e.Handled = true;
                            open.PerformClick();
                        }
                    };
                    window.Shown += update;
                    if (window.ShowDialog(this) != DialogResult.OK)
                    {
                        Note("Đã đóng Lịch sử.");
                        return;
                    }

                    var selected = items[list.CurrentRow.Index];
                    var old = await StorageRequest(new { action = "load", selected.id });
                    if (!old.runs.Any(r => r.Valid()))
                        throw new Exception("Đợt này chưa có kết quả hợp lệ.");
                    DisplayResults(old.catalog, old.runs, true);
                    Note("Đang xem Lịch sử. Bảng nhập liệu hiện tại được giữ nguyên.");
                }
            });
        }

        static string Field(object value)
        {
            string text = Convert.ToString(value, CultureInfo.InvariantCulture) ?? "";
            if (System.Text.RegularExpressions.Regex.IsMatch(text, @"^[\s\uFEFF]*[=+@-]|^[\r\t\n]"))
                text = "'" + text;
            if (text.IndexOfAny(new[] { ',', '"', '\n', '\r' }) >= 0)
                text = "\"" + text.Replace("\"", "\"\"") + "\"";
            return text;
        }

        static void CsvLine(StreamWriter writer, params object[] values)
        {
            writer.WriteLine(string.Join(",", values.Select(Field)));
        }

        static void WriteCsv(string path, bool grouped, Catalog catalog, Run run)
        {
            if (!run.Valid())
                throw new Exception("Cần có lịch hợp lệ trước khi xuất.");
            var courses = catalog.courses.ToDictionary(c => c.courseId);
            var times = catalog.slots.ToDictionary(t => t.slotId);
            using (var w = new StreamWriter(path, false, new UTF8Encoding(true)))
            {
                w.NewLine = "\r\n";
                if (grouped)
                    w.WriteLine("date,slotId,roomId,building,courseId,allocated,capacity,time,courseName");
                else
                    w.WriteLine("courseId,courseName,date,slotId,enrolled,rooms,capacity,lecturer,durationMinutes,time");
                foreach (var e in run.schedule.OrderBy(e => e.date).ThenBy(e => times[e.slotId].time).ThenBy(e => e.courseId))
                {
                    var c = courses[e.courseId];
                    string time = times[e.slotId].time;
                    if (grouped)
                    {
                        foreach (var r in e.rooms)
                            CsvLine(w, e.date, e.slotId, r.roomId, r.building, e.courseId, r.allocated, r.capacity, time, c.name);
                    }
                    else
                        CsvLine(w, c.courseId, c.name, e.date, e.slotId, e.enrolled, string.Join(" | ", e.rooms.Select(r => r.roomId + " (" + r.allocated + ")")), e.rooms.Sum(r => (long)r.capacity), c.lecturer, c.durationMinutes, time);
                }
            }
        }

        internal virtual string ChooseCsv(bool preferRoom, out bool byRoomGroup)
        {
            using (var d = new SaveFileDialog
            {
                Title = "Xuất lịch thi",
                Filter = "Theo môn (*.csv)|*.csv|Theo phòng (*.csv)|*.csv",
                AddExtension = true,
                DefaultExt = "csv",
                FilterIndex = preferRoom ? 2 : 1,
                OverwritePrompt = true,
                FileName = "Lich-thi-" + DateTime.Now.ToString("yyyyMMdd-HHmmss") + ".csv"
            })
            {
                bool save = d.ShowDialog(this) == DialogResult.OK;
                byRoomGroup = d.FilterIndex == 2;
                return save ? d.FileName : null;
            }
        }

        void SaveCsv(bool preferRoom = false)
        {
            try
            {
                bool group;
                string file = ChooseCsv(preferRoom, out group);
                if (file == null)
                    return;
                if (!String.Equals(Path.GetExtension(file), ".csv", StringComparison.OrdinalIgnoreCase))
                    throw new Exception("Hãy dùng phần mở rộng .csv.");
                WriteCsv(file, group, result, activeRun);
                Note("Đã xuất " + Path.GetFileName(file) + "   ·   " + activeRun.schedule.Length + " môn.");
            }
            catch (Exception e)
            {
                Ui.Message(this, "Không xuất được lịch. " + e.Message);
            }
        }
    }
}
