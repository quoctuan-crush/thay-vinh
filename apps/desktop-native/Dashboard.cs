using System;
using System.Drawing;
using System.Linq;
using System.Windows.Forms;

namespace ExamDesk
{
    internal partial class MainWindow
    {
        readonly Metric[] reviewStats = new Metric[3], summary = new Metric[3];
        readonly TableLayoutPanel home = Ui.Stack(126, 16, -100), sources = Ui.Stack(-100);
        readonly Label homeTitle = Ui.Label("", 16, true), homeInfo = Ui.Label("", 10.5f, false, Ui.Dim);
        readonly Label panelTitle = Ui.Label("", 15, true);
        readonly EntryChoice[] tasks = new EntryChoice[3], roomLinks = new EntryChoice[3];
        readonly TableLayoutPanel workflow = Ui.Stack(48, 62, -33, 6, -33, 6, -34);
        readonly TableLayoutPanel reference = Ui.Stack(48, -100);
        ActionButton showMore;
        TableLayoutPanel guide, roomList;

        TableLayoutPanel Metrics(Metric[] collection, Action<int> select)
        {
            var bar = Ui.Table(new[] { -33, 16, -34, 16, -33 }, -100);
            for (int i = 0; i < 3; i++)
            {
                int index = i;
                var card = collection[i] = bar.Put(new Metric(i, Sheets()[i].Name), i * 2);
                card.Click += delegate { select(index); };
                hints.SetToolTip(card, "Sửa " + Sheets()[i].Name.ToLowerInvariant());
            }
            return bar;
        }

        void FitDashboard(bool small)
        {
            home.RowStyles[0].Height = reviewBody.RowStyles[0].Height = Ui.U(small ? 96 : 126);
            home.RowStyles[1].Height = reviewBody.RowStyles[1].Height = Ui.U(small ? 7 : 16);
            workflow.RowStyles[0].Height = reference.RowStyles[0].Height = Ui.U(small ? 36 : 48);
            workflow.RowStyles[1].Height = Ui.U(small ? 48 : 62);
        }

        Control BuildDashboard()
        {
            home.Padding = Ui.Pad(0, 9);
            home.Put(Metrics(summary, delegate(int i)
            {
                if (HasOutcome)
                {
                    ShowSchedule();
                    var filter = i == 0 ? byCourse : i == 1 ? bySlot : byRoom;
                    filter.Focus();
                    filter.DroppedDown = true;
                }
                else if (i == 0 && !current.Configured) OpenEditor(0);
                else OpenSheet(i);
            }));
            var columns = home.Put(Ui.Table(new[] { -56, 16, -44 }, -100), 0, 2);
            columns.Put(Ui.Paper(workflow, 23, 15));
            workflow.Put(homeTitle);
            workflow.Put(homeInfo, 0, 1);
            homeInfo.TextAlign = ContentAlignment.TopLeft;
            for (int i = 0; i < 3; i++)
                tasks[i] = workflow.Put(new EntryChoice(), 0, 2 + i * 2);

            columns.Put(Ui.Paper(reference, 22, 15), 2);
            var head = reference.Put(Ui.Table(new[] { -100, 119 }, -100));
            head.Put(panelTitle);
            showMore = head.Put(Ui.Link("Xem tất cả", 116, delegate
            {
                if (HasOutcome) ShowSchedule();
                else if (current.Configured) OpenSheet(2);
                else OpenEditor(0);
            }, "ArrowUpRight"), 1);
            showMore.Trailing = true;
            guide = reference.Put(Ui.Stack(-100, 5, 45, 45, 45), 0, 1);
            guide.Put(new CampusBanner());
            var instructions = new[] { "Nhập môn, ca thi và phòng.", "Kiểm tra dữ liệu rồi xếp lịch.", "Xem lịch theo ca và xuất CSV." };
            for (int i = 0; i < 3; i++)
            {
                var step = guide.Put(Ui.Table(new[] { 40, -100 }, -100), 0, i + 2);
                var number = step.Put(Ui.Label((i + 1).ToString("00"), 10, true, Ui.Green));
                number.TextAlign = ContentAlignment.MiddleCenter;
                number.BackColor = Ui.Pale;
                number.Size = new Size(Ui.U(30), Ui.U(29));
                number.Dock = DockStyle.None;
                number.Anchor = AnchorStyles.Left;
                step.Put(Ui.Label(instructions[i], 10.5f), 1);
            }
            guide.SizeChanged += delegate
            {
                for (int i = 2; i <= 4; i++) guide.RowStyles[i].Height = Ui.U(guide.Height < Ui.U(320) ? 36 : 48);
            };
            roomList = Ui.Stack(-33, 6, -33, 6, -34);
            for (int i = 0; i < 3; i++) roomLinks[i] = roomList.Put(new EntryChoice(), 0, i * 2);
            EnableFileDrop(tasks[0]);
            RefreshDashboard();
            return home;
        }

        bool HasOutcome
        {
            get { return activeRun != null && activeRun.Valid() && latestDraft == current && latestRevision == current.ChangeId; }
        }

        void RefreshDashboard()
        {
            bool valid = HasOutcome, fresh = !current.Configured && !valid;
            tasks[0].AllowDrop = fresh;
            var actions = valid ? new[] { "Lọc theo môn", "Lọc theo ca", "Lọc theo phòng" } :
                fresh ? new[] { "Nhập môn", "Thiết lập ca", "Thêm phòng" } : new[] { "Sửa môn", "Sửa ca", "Sửa phòng" };
            for (int i = 0; i < 3; i++)
            {
                string action = actions[i];
                if (!valid) summary[i].ShowValue(null, action);
                hints.SetToolTip(summary[i], valid ? action + " trong lịch đang xem" : "Chưa có kết quả. " + action + " cho lần chạy này.");
                tasks[i].Visible = true;
                roomLinks[i].Visible = false;
            }
            showMore.Text = fresh ? "Mẫu CSV" : "Xem tất cả";
            showMore.AccessibleName = showMore.Text;
            panelTitle.Text = fresh ? "Cách sử dụng" : valid ? "Phòng đã dùng" : "Phòng thi";
            var card = fresh ? guide : roomList;
            showMore.Visible = fresh || valid || rooms.RowCount > 0;
            if (card.Parent == null)
            {
                reference.Controls.Remove(fresh ? roomList : guide);
                reference.Put(card, 0, 1);
            }

            if (valid) SchedulePreview();
            else if (!fresh && !loading) DraftPreview();
            else
            {
                homeTitle.Text = "Xếp lịch thi tự động";
                homeInfo.Text = "ExamDesk chọn ca, chia phòng theo sĩ số và tránh trùng lịch cho sinh viên, giảng viên.";
                tasks[0].Set("Nhập từ tệp", "Chọn hoặc thả CSV môn, ca và phòng thi.", "Upload", 2, PickFiles);
                tasks[1].Set("Nhập thủ công", "Khai báo môn thi, giảng viên và sĩ số.", "PenLine", 3, delegate { OpenSheet(0); });
                tasks[2].Set("Mở lịch đã lưu", "Chọn một lần chạy để xem hoặc xuất lại.", "History", 4, delegate { Navigate(4); });
            }
        }

        void DraftPreview()
        {
            homeTitle.Text = "Tiếp tục thiết lập";
            homeInfo.Text = "Chọn mục cần sửa.\nBấm Xếp lịch để kiểm tra dữ liệu.";
            var sets = Sheets();
            var fields = new[] {
                new[] { "courseId", "name", "enrolled" },
                new[] { "slotId", "date", "time", "invigilators", "maxRooms" },
                new[] { "roomId", "building", "capacity" }
            };
            for (int i = 0; i < sets.Length; i++)
            {
                int index = i;
                var grid = sets[i];
                var issue = grid.Rows.Cast<DataGridViewRow>().SelectMany(r => r.Cells.Cast<DataGridViewCell>())
                    .FirstOrDefault(c =>
                    {
                        if (!String.IsNullOrEmpty(c.ErrorText)) return true;
                        string field = c.OwningColumn.Name;
                        if (!fields[index].Contains(field)) return false;
                        string value = Cell(c.OwningRow, field);
                        return value == "" || ((field == "enrolled" || field == "capacity") && Number(value, 1, 1000000) < 0);
                    });
                string caption = grid.RowCount == 0 ? "Thêm dòng đầu tiên" : issue != null ?
                    "Kiểm tra dòng " + (issue.RowIndex + 1) + " · " + issue.OwningColumn.HeaderText :
                    new[] { "Xem sĩ số và danh sách sinh viên", "Xem ngày, giờ thi và giám thị", "Xem sức chứa và ca mở phòng" }[i];
                tasks[i].Set(grid.Name, caption, issue != null ? "CircleAlert" : new[] { "BookOpen", "Clock3", "Building2" }[i], issue == null ? i + 2 : 4,
                    delegate { OpenSheet(index); if (issue != null) grid.FocusCell(issue.RowIndex, issue.OwningColumn.Name); });
            }
            int available = rooms.RowCount;
            if (available < 3)
                roomLinks[available].Set("Thêm phòng thi", "Khai báo mã phòng và số chỗ.", "Plus", 2, delegate { AddRoom(false); });
            if (available < 2)
                roomLinks[available + 1].Set("Thêm phòng máy", "Dùng cho môn cần máy tính.", "Monitor", 3, delegate { AddRoom(true); });
            if (available == 0)
                roomLinks[2].Set("Giám thị theo ca", "Kiểm tra số phòng có thể mở.", "Users", 4, delegate { OpenSheet(1); });
            for (int i = 0; i < Math.Min(3, rooms.RowCount); i++)
            {
                int row = i;
                var data = rooms.Rows[i];
                string id = Cell(data, "roomId"), size = Cell(data, "capacity");
                roomLinks[i].Set(id.Length == 0 ? "Phòng chưa có mã" : id,
                    (size.Length == 0 ? "Thiếu sức chứa" : size + " chỗ") + (Checked(data, "lab") ? " · Phòng máy" : ""),
                    "Building2", 2, delegate { OpenSheet(2); rooms.FocusCell(row, "roomId"); }, i);
            }
        }

        void AddRoom(bool lab)
        {
            if (busy) return;
            OpenEditor(2);
            AddRow();
            if (lab) rooms.CurrentRow.Cells["lab"].Value = true;
            Note(lab ? "Đã chọn Phòng máy. Nhập mã phòng, tòa nhà và số chỗ." : "Nhập mã phòng, tòa nhà và số chỗ.");
        }

        void SchedulePreview()
        {
            var exams = activeRun.schedule;
            var periods = exams.ToLookup(x => x.slotId);
            var allocations = exams.SelectMany(x => x.rooms).ToLookup(x => x.roomId);
            var times = result.slots.Where(s => periods.Contains(s.slotId)).OrderBy(s => s.date).ThenBy(s => s.time).ToArray();
            var used = result.rooms.Where(r => allocations.Contains(r.roomId)).OrderBy(r => r.roomId).ToArray();
            summary[0].ShowValue(exams.Select(x => x.courseId).Distinct().Count(), exams.Sum(e => (long)e.enrolled).ToString("N0") + " lượt thi");
            summary[1].ShowValue(periods.Count, times.Select(t => t.date).Distinct().Count() + " ngày thi");
            summary[2].ShowValue(allocations.Count, used.Count(r => r.lab) + " phòng máy");
            homeTitle.Text = fromHistory ? "Lịch đã lưu" : "Lịch thi theo ca";
            if (times.Length > 3) homeTitle.Text = "Ba ca thi đầu tiên";
            homeInfo.Text = activeRun.algorithm + "   ·   Seed " + activeRun.seed + "   ·   Chọn ca hoặc phòng để xem các môn thi.";
            for (int i = 0; i < 3; i++)
            {
                if (i < times.Length)
                {
                    var slot = times[i];
                    var entries = periods[slot.slotId];
                    tasks[i].Set(slot.Label(), entries.Count() + " môn  ·  " + entries.Sum(e => (long)e.enrolled).ToString("N0") + " lượt thi",
                        "Clock3", i + 2, delegate { ShowSchedule(slot.slotId); });
                }
                else if (i == 2)
                    tasks[i].Set("So sánh các lượt xếp", "Xem số ca, điểm phạt và thời gian.", "ListChecks", 3, CompareRuns);
                else
                    tasks[i].Set("Chọn môn thi", "Xem ca và phòng của một môn.", "BookOpen", 4, delegate { ShowSchedule(); byCourse.Focus(); byCourse.DroppedDown = true; });
                if (i < used.Length)
                {
                    var room = used[i];
                    var bookings = allocations[room.roomId];
                    roomLinks[i].Set(room.roomId + (room.lab ? "  ·  Phòng máy" : ""),
                        room.capacity + " chỗ  ·  " + bookings.Count() + " lượt dùng", "Building2", 2,
                        delegate { ShowSchedule(null, room.roomId); }, i);
                }
                else if (i == 2)
                    roomLinks[i].Set("Xuất lịch theo phòng", "Tạo CSV của cả lượt xếp.", "Download", 2, delegate { SaveCsv(true); });
                else
                    roomLinks[i].Set("Tìm giảng viên", "Tra cứu lịch theo tên giảng viên.", "Users", 3, delegate { ShowSchedule(); search.Focus(); });
            }
        }

        void ClearOutcome()
        {
            latestDraft = null;
            activeRun = null;
            attempts = new Run[0];
            result = null;
            studentCourses = null;
            fromHistory = false;
            RefreshDashboard();
            UpdateButtons();
        }
    }

    internal sealed class CampusBanner : Control
    {
        readonly int variant;
        public CampusBanner(int image = 0)
        {
            variant = image;
            Dock = DockStyle.Fill;
            Margin = Ui.Pad(6, 6);
            DoubleBuffered = true;
            ResizeRedraw = true;
            AccessibleRole = AccessibleRole.Graphic;
            AccessibleName = "Khu giảng đường";
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            int height = Math.Min(Height, Width * 9 / 16);
            int width = Math.Min(Width, height * 23 / 10);
            Art.Building(e.Graphics, variant, new Rectangle((Width - width) / 2, (Height - height) / 2, width, height));
        }
    }

    internal sealed class EntryChoice : ActionButton
    {
        string description;
        int tone, picture;
        Action action;

        public EntryChoice()
        {
            Font = Ui.Font(12, true);
            Dock = DockStyle.Fill;
            Margin = Padding.Empty;
            Click += delegate { if (action != null) action(); };
        }

        public void Set(string name, string caption, string icon, int color, Action click, int image = -1)
        {
            Text = AccessibleName = name;
            AccessibleDescription = description = caption;
            Symbol = icon;
            tone = color;
            action = click;
            picture = image;
            Visible = true;
            Invalidate();
        }

        public bool Dragging, Attached;

        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics;
            g.Clear(Color.White);
            g.SmoothingMode = System.Drawing.Drawing2D.SmoothingMode.AntiAlias;
            bool over = (hot || Dragging) && Enabled;
            var box = Rectangle.Inflate(ClientRectangle, -1, -1);
            Art.Fill(g, box, Ui.U(28), over || Attached ? Ui.Pale : Color.FromArgb(250, 250, 248), over ? Ui.Green : Ui.Line);
            int mid = Height / 2, left = Ui.U(14), x;
            if (picture >= 0)
            {
                int w = Math.Min(Width / 3, Ui.U(138)), h = Math.Min(Height - Ui.U(16), w * 2 / 3);
                Art.Building(g, picture, new Rectangle(Ui.U(10), mid - h / 2, w, h));
                x = w + Ui.U(22);
            }
            else
            {
                int d = Math.Max(0, Math.Min(Ui.U(46), Height - Ui.U(10)));
                if (d > 0)
                {
                    using (var brush = new SolidBrush(tone == 2 ? Color.FromArgb(225,239,230) :
                        tone == 3 ? Color.FromArgb(237,233,247) : Color.FromArgb(251,240,221)))
                        g.FillEllipse(brush, left, mid - d / 2, d, d);
                    Art.Symbol(g, Symbol, left + d / 2, mid, 21, tone);
                }
                x = left * 2 + d;
            }
            int wText = Width - x - Ui.U(30);
            bool show = Height >= Ui.U(49);
            Art.Text(g, Dragging ? "Thả để chọn tệp" : Text, Font, Ui.Ink, new Rectangle(x, mid - Ui.U(show ? 24 : 13), wText, Ui.U(26)));
            if (show)
                using (var small = Ui.DrawFont(10))
                    Art.Text(g, description, small, Ui.Dim, new Rectangle(x, mid, wText, Ui.U(24)));
            Art.Symbol(g, "ChevronRight", Width - Ui.U(20), mid, 17, 2);
            Cue(g);
        }
    }
}
