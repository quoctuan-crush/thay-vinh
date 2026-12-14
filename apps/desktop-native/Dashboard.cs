using System;
using System.Drawing;
using System.Linq;
using System.Windows.Forms;

namespace ExamDesk
{
    internal partial class MainWindow
    {
        readonly Metric[] summary = new Metric[3], reviewStats = new Metric[3];
        readonly Sheet subjectList = new Sheet("Danh sách môn trong học kỳ", false);
        readonly Sheet slotList = new Sheet("Ca thi trong học kỳ", false);
        readonly RoomTile[] tiles = new RoomTile[3];
        readonly TableLayoutPanel home = Ui.Stack(134, 15, -100);
        readonly TableLayoutPanel subjectsArea = Ui.Stack(-100), roomArea = Ui.Stack(-100);
        readonly TableLayoutPanel gallery = Ui.Table(new[] { -33, -34, -33 }, -100);
        readonly Label subjectHeading = Ui.Label("Danh sách môn thi", 15, true);
        readonly Label subjectTip = Ui.Label("", 9.5f, false, Ui.Dim);
        ActionButton editSubjects, editRooms;
        Control emptySubjects, emptyRooms;

        TableLayoutPanel Metrics(Metric[] cards)
        {
            var bar = Ui.Table(new[] { -33, 16, -34, 16, -33 }, -100);
            var sheets = Sheets();
            for (int i = 0; i < 3; i++)
            {
                int index = i;
                var metric = cards[i] = bar.Put(new Metric(i, sheets[i].Name), i * 2);
                metric.Click += delegate { Navigate(index + 1); };
                hints.SetToolTip(metric, "Mở bảng " + sheets[i].Name);
            }
            return bar;
        }

        void FitDashboard(bool small)
        {
            home.RowStyles[0].Height = reviewBody.RowStyles[0].Height = Ui.U(small ? 96 : 135);
            home.RowStyles[1].Height = reviewBody.RowStyles[1].Height = Ui.U(small ? 7 : 16);
        }

        void OpenRow(int sheet, int row)
        {
            Navigate(sheet + 1);
            var table = Sheets()[sheet];
            if (row >= 0 && row < table.RowCount)
                table.FocusCell(row, table.Columns[1].Name);
        }

        static void SelectRow(Sheet grid, Action<int> open)
        {
            grid.Cursor = Cursors.Hand;
            grid.CellClick += (s, args) => { if (args.RowIndex >= 0) open(args.RowIndex); };
            grid.KeyDown += (s, args) =>
            {
                if (args.KeyCode != Keys.Enter || grid.CurrentRow == null) return;
                args.SuppressKeyPress = true;
                open(grid.CurrentRow.Index);
            };
        }

        Control BuildDashboard()
        {
            home.Put(Metrics(summary));
            var columns = home.Put(Ui.Table(new[] { -56, 16, -44 }, -100), 0, 2);
            var left = Ui.Stack(52, -100, 30);
            columns.Put(Ui.Paper(left, 23, 15));
            var line = left.Put(Ui.Table(new[] { -100, 122 }, -100));
            line.Put(subjectHeading);
            editSubjects = line.Put(Ui.Link("Thêm môn", 120, delegate
            {
                Navigate(1);
                AddRow();
            }, "Plus"), 1);
            left.Put(subjectsArea, 0, 1);
            left.Put(subjectTip, 0, 2);
            subjectList.Add("id", "Mã môn", 84);
            subjectList.Add("name", "Tên môn thi", 125, true);
            subjectList.Add("lecturer", "Giảng viên", 114, true);
            subjectList.Add("size", "Sĩ số", 67);
            subjectList.Columns[0].DefaultCellStyle.ForeColor = Ui.Green;
            subjectList.Columns[0].DefaultCellStyle.Font = Ui.Font(10, true);
            subjectList.RowTemplate.Height = Ui.U(47);
            SelectRow(subjectList, i => OpenRow(0, i));
            var choices = Ui.Stack(-50, 10, -50);
            emptySubjects = choices;
            var upload = choices.Put(new EntryChoice("Tải danh sách từ tệp", "CSV, DIMACS hoặc cả hai tệp", "Upload", 2));
            upload.Click += delegate { import.PerformClick(); };
            var manual = choices.Put(new EntryChoice("Nhập từng môn", "Tên môn, sĩ số, giảng viên và thời lượng", "PenLine", 3), 0, 2);
            manual.Click += delegate { Navigate(1); AddRow(); };

            var right = columns.Put(Ui.Stack(-52, 12, -48), 2);
            var roomCard = Ui.Stack(41, -100);
            right.Put(Ui.Paper(roomCard, 18, 12));
            var roomsHeader = roomCard.Put(Ui.Table(new[] { -100, 133 }, -100));
            roomsHeader.Put(Ui.Label("Phòng thi", 15, true));
            editRooms = roomsHeader.Put(Ui.Link("Xem tất cả", 130, delegate
            {
                Navigate(3);
                if (rooms.RowCount == 0) AddRow();
            }, "ArrowUpRight"), 1);
            editRooms.Trailing = true;
            roomCard.Put(roomArea, 0, 1);
            for (int i = 0; i < tiles.Length; i++)
            {
                int row = i;
                tiles[i] = gallery.Put(new RoomTile(), i);
                tiles[i].Click += delegate { OpenRow(2, row); };
            }
            emptyRooms = new EntryChoice("Thêm phòng thi", "Nhập mã phòng và số chỗ ngồi", "Building2", 4);
            emptyRooms.Click += delegate { Navigate(3); AddRow(); };
            var timeCard = Ui.Stack(43, -100);
            right.Put(Ui.Paper(timeCard, 22, 12), 0, 2);
            var slotsHeader = timeCard.Put(Ui.Table(new[] { -100, 118 }, -100));
            slotsHeader.Put(Ui.Label("Ca thi", 15, true));
            slotsHeader.Put(Ui.Link("Chỉnh sửa", 114, delegate { Navigate(2); }, "ArrowUpRight"), 1).Trailing = true;
            timeCard.Put(slotList, 0, 1);
            slotList.ColumnHeadersVisible = false;
            slotList.Add("id", "Mã ca", 54);
            slotList.Add("when", "Giờ và ngày thi", 133, true);
            slotList.Add("staff", "Giám thị", 100);
            slotList.RowTemplate.Height = Ui.U(33);
            slotList.Columns[0].DefaultCellStyle.Font = Ui.Font(10, true);
            slotList.Columns[0].DefaultCellStyle.ForeColor = Ui.Green;
            slotList.EmptyText = "Chọn Chỉnh sửa để thêm ca.";
            SelectRow(slotList, i => OpenRow(1, i));
            return home;
        }

        static long CountOrZero(string text)
        {
            int n;
            return int.TryParse(text, out n) && n > 0 ? n : 0;
        }

        void RefreshDashboard()
        {
            var rows = courses.Rows.Cast<DataGridViewRow>();
            long count = rows.Sum(r => CountOrZero(Cell(r, "enrolled")));
            int days = slots.Rows.Cast<DataGridViewRow>().Select(r => Cell(r, "date")).Where(x => x != "").Distinct().Count();
            long seats = rooms.Rows.Cast<DataGridViewRow>().Sum(r => CountOrZero(Cell(r, "capacity")));
            summary[0].ShowCount(courses.RowCount, count.ToString("N0") + " lượt thi");
            summary[1].ShowCount(slots.RowCount, days + " ngày thi");
            summary[2].ShowCount(rooms.RowCount, seats.ToString("N0") + " ghế");

            bool any = courses.RowCount > 0;
            subjectHeading.Text = any ? "Danh sách môn thi" : "Nhập dữ liệu thi";
            subjectTip.Text = any ? "Chọn một môn để sửa thông tin và danh sách sinh viên." : "Lần đầu sử dụng? Chọn Dùng dữ liệu mẫu ở phía trên.";
            editSubjects.Visible = any;
            subjectsArea.Controls.Clear();
            subjectList.Rows.Clear();
            // The original editable tables remain authoritative, including unfinished cells.
            if (any)
            {
                foreach (var row in rows)
                    subjectList.Rows.Add(Cell(row, "courseId"), Cell(row, "name"), Cell(row, "lecturer"), Cell(row, "enrolled"));
                subjectList.ClearSelection();
            }
            subjectsArea.Put(any ? subjectList : emptySubjects);
            slotList.Rows.Clear();
            foreach (DataGridViewRow row in slots.Rows)
                slotList.Rows.Add(Cell(row, "slotId"), Cell(row, "time") + "  ·  " + Cell(row, "date"), Cell(row, "invigilators") + " giám thị");
            slotList.ClearSelection();
            roomArea.Controls.Clear();
            editRooms.Visible = rooms.RowCount > 0;
            for (int i = 0; i < tiles.Length; i++)
            {
                var tile = tiles[i];
                tile.Visible = i < rooms.RowCount;
                if (i >= rooms.RowCount) continue;
                var room = rooms.Rows[i];
                string building = Cell(room, "building");
                tile.Building = building.Length == 0 ? i : Math.Abs(char.ToUpperInvariant(building[0]) - 'A') % 6;
                tile.Code = Cell(room, "roomId");
                tile.Detail = Cell(room, "capacity") + " chỗ ngồi";
                tile.AccessibleName = tile.Code + " · " + tile.Detail;
                hints.SetToolTip(tile, tile.AccessibleName + (Checked(room, "lab") ? " · Phòng máy" : ""));
                tile.Invalidate();
            }
            roomArea.Put(rooms.RowCount == 0 ? emptyRooms : gallery);
        }
    }

    internal sealed class EntryChoice : ActionButton
    {
        readonly string description;
        readonly int tone;
        public EntryChoice(string name, string caption, string icon, int color)
        {
            Text = name;
            AccessibleName = name;
            AccessibleDescription = description = caption;
            Symbol = icon;
            tone = color;
            Font = Ui.Font(12, true);
            Dock = DockStyle.Fill;
            Margin = Padding.Empty;
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics;
            g.Clear(Color.White);
            g.SmoothingMode = System.Drawing.Drawing2D.SmoothingMode.AntiAlias;
            var box = Rectangle.Inflate(ClientRectangle, -1, -1);
            Art.Fill(g, box, Ui.U(28), hot ? Ui.Pale : Color.FromArgb(250, 250, 248), hot ? Ui.Green : Ui.Line);
            int mid = Height / 2, d = Math.Max(0, Math.Min(Ui.U(46), Height - 8)), left = Ui.U(16);
            if (tone == 4 && Height > Ui.U(65))
            {
                d = Math.Min(Width / 3, Ui.U(118));
                Art.Building(g, 0, new Rectangle(left, mid - d / 4, d, d / 2));
            }
            else if (d > 0)
            {
                using (var brush = new SolidBrush(tone == 2 ? Ui.Pale : tone == 3 ? Color.FromArgb(237,233,247) : Color.FromArgb(251,240,221)))
                    g.FillEllipse(brush, left, mid - d / 2, d, d);
                Art.Symbol(g, Symbol, left + d / 2, mid, 21, tone);
            }
            int x = left * 2 + d, w = Width - x - Ui.U(33);
            bool show = Height >= Ui.U(62);
            Art.Text(g, Text, Font, Ui.Ink, new Rectangle(x, mid - Ui.U(show ? 25 : 13), w, Ui.U(26)));
            if (show)
                using (var small = Ui.Font(10))
                    Art.Text(g, description, small, Ui.Dim, new Rectangle(x, mid, w, Ui.U(26)));
            Art.Symbol(g, "ChevronRight", Width - Ui.U(21), mid, 17, 2);
            Cue(g);
        }
    }
}
