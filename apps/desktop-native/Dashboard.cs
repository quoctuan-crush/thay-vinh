using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Linq;
using System.Windows.Forms;

namespace ExamDesk
{
    internal partial class MainWindow
    {
        readonly Metric[] reviewStats = new Metric[3];
        readonly SummaryTile[] summary = new SummaryTile[3];
        readonly Label outcomeCaption = Ui.Label("", 10, false, Ui.Dim);
        readonly TableLayoutPanel home = Ui.Stack(-53, 16, -38, 53, 126);
        readonly TableLayoutPanel sources = Ui.Stack(-100);


        TableLayoutPanel ReviewMetrics()
        {
            var bar = Ui.Table(new[] { -33, 16, -34, 16, -33 }, -100);
            for (int i = 0; i < 3; i++)
            {
                int index = i;
                var metric = reviewStats[i] = bar.Put(new Metric(i, Sheets()[i].Name), i * 2);
                metric.Click += delegate { OpenEditor(index); };
                hints.SetToolTip(metric, "Sửa " + Sheets()[i].Name.ToLowerInvariant());
            }
            return bar;
        }

        void FitDashboard(bool small)
        {
            home.RowStyles[4].Height = reviewBody.RowStyles[0].Height = Ui.U(small ? 96 : 126);
            home.RowStyles[1].Height = reviewBody.RowStyles[1].Height = Ui.U(small ? 7 : 16);
            home.RowStyles[3].Height = Ui.U(small ? 41 : 53);
        }

        Control BuildDashboard()
        {
            home.Padding = Ui.Pad(0, 8);
            var intro = Ui.Table(new[] { -56, -44 }, -100);
            home.Put(Ui.Paper(intro, 23, 16));
            var copy = intro.Put(Ui.Stack(-32, 46, 96, -32));
            copy.Padding = Ui.Pad(7, 0);
            copy.Put(Ui.Label("Xếp lịch thi tự động", 19, true, Ui.Green), 0, 1);
            var introText = copy.Put(Ui.Label("ExamDesk chọn ca thi và phân phòng theo sĩ số. " +
                "Dựa vào danh sách đăng ký hoặc các cặp môn xung đột, ứng dụng tách các môn cần thi khác ca.", 11.5f, false, Ui.Ink), 0, 2);
            introText.TextAlign = ContentAlignment.TopLeft;
            introText.UseCompatibleTextRendering = true;
            introText.AutoEllipsis = false;
            intro.Put(new CampusBanner(), 1);
            var guide = Ui.Table(new[] { -33, 1, -34, 1, -33 }, -100);
            home.Put(Ui.Paper(guide, 17, 14), 0, 2);
            var labels = new[] { "Nhập dữ liệu", "Xếp lịch", "Xem kết quả" };
            var descriptions = new[] {
                "Tải tệp, nhập tay hoặc thử dữ liệu mẫu.",
                "Kiểm tra môn, ca và phòng rồi chạy.",
                "Lọc lịch theo môn, phòng và xuất CSV."
            };
            for (int i = 0; i < 3; i++)
            {
                if (i > 0)
                    guide.Put(new Panel { BackColor = Ui.Line, Dock = DockStyle.Fill, Margin = Ui.Pad(0, 9) }, 2 * i - 1);
                var part = guide.Put(Ui.Stack(-40, -60), 2 * i);
                part.Padding = Ui.Pad(15, 0);
                var top = part.Put(Ui.Table(new[] { 41, -100 }, -100));
                var number = top.Put(Ui.Label((i + 1).ToString("00"), 11, true, Ui.Green));
                number.TextAlign = ContentAlignment.MiddleCenter;
                number.BackColor = Ui.Pale;
                number.Height = Ui.U(32);
                number.Width = Ui.U(33);
                number.Dock = DockStyle.None;
                number.Anchor = AnchorStyles.Left;
                top.Put(Ui.Label(labels[i], 12, true), 1);
                var detail = part.Put(Ui.Label(descriptions[i], 10.5f, false, Ui.Dim), 0, 1);
                detail.AutoEllipsis = false;
                detail.UseCompatibleTextRendering = true;
                detail.Padding = Ui.Pad(0, 5);
                detail.TextAlign = ContentAlignment.TopLeft;
            }
            var info = home.Put(Ui.Table(new[] { 184, -100 }, -100), 0, 3);
            info.Put(Ui.Label("Kết quả xếp lịch", 14, true));
            info.Put(outcomeCaption, 1);
            var bar = home.Put(Ui.Table(new[] { -33, 16, -34, 16, -33 }, -100), 0, 4);
            var titles = new[] { "Môn đã xếp", "Ca đã dùng", "Phòng đã dùng" };
            for (int i = 0; i < 3; i++)
                summary[i] = bar.Put(new SummaryTile(i, titles[i]), 2 * i);
            RefreshDashboard();
            return home;
        }

        void BuildSources()
        {
            sources.SizeChanged += delegate
            {
                int extra = Math.Max(0, sources.Height - Ui.U(520));
                sources.Padding = new Padding(0, Ui.U(9), 0, extra + Ui.U(9));
            };
            var box = Ui.Table(new[] { -59, 16, -41 }, -100);
            sources.Put(box);
            var choose = Ui.Stack(53, -50, 12, -50, 52);
            box.Put(Ui.Paper(choose, 24, 15));
            choose.Put(Ui.Label("Chọn cách nhập", 16, true));
            import = choose.Put(new EntryChoice("Tải CSV / DIMACS", "Chọn một tệp hoặc ghép CSV với DIMACS.", "Upload", 2), 0, 1);
            import.Click += delegate { PickFiles(); };
            manual = choose.Put(new EntryChoice("Nhập thủ công", "Điền môn thi, ca thi và phòng thi trực tiếp.", "PenLine", 3), 0, 3);
            manual.Click += delegate
            {
                Populate(Catalog.Fresh(false));
                ShowSection(0);
                AddRow();
                Note("Hai ca gợi ý có thể chỉnh trong mục Ca thi.");
            };
            var template = choose.Put(Ui.Link("Tải tệp mẫu", 146, delegate { Template(); }, "Download"), 0, 4);
            template.Anchor = AnchorStyles.Left;
            var tryIt = Ui.Stack(-50, 50, 61, 56, -14);
            box.Put(Ui.Paper(tryIt, 22, 22), 2);
            tryIt.Put(new CampusBanner(1));
            tryIt.Put(Ui.Label("Lần đầu sử dụng?", 15, true), 0, 1);
            tryIt.Put(Ui.Label("Thử xếp lịch ngay, không cần chuẩn bị tệp.", 10.5f, false, Ui.Dim), 0, 2).TextAlign = ContentAlignment.TopLeft;
            sample = tryIt.Put(Ui.Btn("&Dùng dữ liệu mẫu", 201, delegate { UseSample(); }, "ArrowRight", true), 0, 3);
            sample.Anchor = AnchorStyles.Left;
            sample.Height = Ui.U(46);
            sample.Trailing = true;
        }

        bool HasOutcome
        {
            get { return activeRun != null && activeRun.Valid() && latestDraft == current && latestRevision == current.ChangeId; }
        }

        void RefreshDashboard()
        {
            bool valid = HasOutcome;
            outcomeCaption.Text = !valid ? "Số liệu sẽ hiện khi bạn xếp lịch hoặc mở một lịch đã lưu." :
                fromHistory ? "Đang xem lịch đã mở từ Lịch sử." : "Số liệu của lịch đang chọn.";
            if (!valid)
            {
                foreach (var tile in summary) tile.Display(null);
                return;
            }
            var exams = activeRun.schedule;
            summary[0].Display(exams.Select(x => x.courseId).Distinct().Count());
            summary[1].Display(exams.Select(x => x.slotId).Distinct().Count());
            summary[2].Display(exams.SelectMany(x => x.rooms).Select(x => x.roomId).Distinct().Count());
        }

        void ClearOutcome()
        {
            latestDraft = null;
            activeRun = null;
            result = null;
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

    internal sealed class SummaryTile : Control
    {
        public string Value { get; private set; }
        readonly int kind;
        readonly string label;
        static readonly string[] Signs = { "BookOpen", "CalendarDays", "Building2" };
        static readonly Color[] Tints = { Ui.Pale, Color.FromArgb(237, 233, 247), Color.FromArgb(251, 240, 221) };

        public SummaryTile(int index, string title)
        {
            kind = index;
            label = title;
            Font = Ui.Font(11, true);
            Dock = DockStyle.Fill;
            Margin = Padding.Empty;
            DoubleBuffered = true;
            ResizeRedraw = true;
            AccessibleRole = AccessibleRole.StaticText;
        }

        public void Display(int? number)
        {
            Value = number.HasValue ? number.Value.ToString("N0") : "∞";
            AccessibleName = label + " · " + (number.HasValue ? Value : "Chưa có kết quả");
            Invalidate();
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics;
            g.Clear(Ui.Mist);
            Art.Paper(g, ClientRectangle, Color.White);
            int r = Ui.U(21), left = Ui.U(20), mid = Height / 2;
            using (var paint = new SolidBrush(Tints[kind]))
                g.FillEllipse(paint, left, mid - r, 2 * r, 2 * r);
            Art.Symbol(g, Signs[kind], left + r, mid, 20, kind + 2);
            int x = left + 2 * r + Ui.U(14);
            Art.Text(g, label, Font, Ui.Dim, new Rectangle(x, mid - Ui.U(33), Width - x, Ui.U(25)));
            using (var big = Ui.Font(25, true))
                Art.Text(g, Value, big, Ui.Ink, new Rectangle(x, mid - Ui.U(13), Width - x, Ui.U(48)));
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
            if (d > 0)
            {
                using (var brush = new SolidBrush(tone == 2 ? Ui.Pale : Color.FromArgb(237,233,247)))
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
