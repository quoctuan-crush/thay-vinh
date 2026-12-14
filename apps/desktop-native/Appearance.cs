using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Windows.Forms;

namespace ExamDesk
{
    // Compiled artwork from ExamDesk and Lucide. No external files are needed at runtime.
    internal static class Art
    {
        static readonly string[] Symbols = "LayoutGrid BookOpen CalendarDays Building2 CalendarPlus CalendarCheck History PanelLeft CircleHelp ArrowUpRight ChevronRight ChevronDown Upload FileText Download Plus Trash2 Save ArrowLeft ArrowRight SlidersHorizontal X Search Clock3 Check Users BookCopy PenLine RotateCcw CheckCheck FileSpreadsheet CircleAlert MapPin Settings2 ListChecks GraduationCap Monitor Play Rows3 CircleCheck".Split(' ');
        static readonly Bitmap Icons = Load("icons.png"), Campus = Load("campus.png"), Logo = Load("mark.png");

        static Bitmap Load(string name)
        {
            using (var stream = typeof(Art).Assembly.GetManifestResourceStream(name))
            using (var source = Image.FromStream(stream))
                return new Bitmap(source);
        }

        public static void ImageAt(Graphics g, Image image, Rectangle dest, Rectangle source)
        {
            if (dest.Width <= 0 || dest.Height <= 0) return;
            var saved = g.Save();
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            g.DrawImage(image, dest, source, GraphicsUnit.Pixel);
            g.Restore(saved);
        }

        public static void Symbol(Graphics g, string name, int x, int y, int size = 18, int tone = 0)
        {
            int index = Array.IndexOf(Symbols, name), d = Ui.U(size);
            if (index < 0) return;
            ImageAt(g, Icons, new Rectangle(x - d / 2, y - d / 2, d, d), new Rectangle(index * 48, tone * 48, 48, 48));
        }

        public static void Brand(Graphics g, int x, int y)
        {
            ImageAt(g, Logo, new Rectangle(x, y, Ui.U(41), Ui.U(41)), new Rectangle(0, 0, Logo.Width, Logo.Height));
        }

        public static void Building(Graphics g, int variant, Rectangle dest)
        {
            if (dest.Width < 12 || dest.Height < 12) return;
            int w = Math.Min(480, dest.Width * 270 / dest.Height), h = Math.Min(270, dest.Height * 480 / dest.Width);
            var crop = new Rectangle(480 * (variant % 3) + (480 - w) / 2, 270 * (variant / 3) + (270 - h) / 2, w, h);
            var state = g.Save();
            using (var clip = Ui.Round(dest, Ui.U(26)))
            {
                g.SetClip(clip);
                ImageAt(g, Campus, dest, crop);
            }
            g.Restore(state);
        }

        public static void Fill(Graphics g, Rectangle box, int diameter, Color color, Color? edge = null)
        {
            if (box.Width < 3 || box.Height < 3) return;
            using (var path = Ui.Round(box, diameter))
            using (var brush = new SolidBrush(color))
            {
                g.FillPath(brush, path);
                if (edge.HasValue)
                    using (var pen = new Pen(edge.Value)) g.DrawPath(pen, path);
            }
        }

        public static void Paper(Graphics g, Rectangle bounds, Color color)
        {
            g.SmoothingMode = SmoothingMode.AntiAlias;
            int diameter = Ui.U(43);
            bounds.Inflate(-Ui.U(2), -Ui.U(3));
            bounds.Y -= Ui.U(1);
            var shadow = bounds;
            shadow.Offset(0, Ui.U(3));
            shadow.Inflate(1, 1);
            Fill(g, shadow, diameter + 2, Color.FromArgb(7, 63, 52, 33));
            Fill(g, bounds, diameter, color);
        }

        public static void Text(Graphics g, string value, Font font, Color ink, Rectangle box, bool center = false)
        {
            if (box.Width <= 0 || box.Height <= 0) return;
            TextRenderer.DrawText(g, value ?? "", font, box, ink, TextFormatFlags.NoPrefix | TextFormatFlags.NoPadding |
                TextFormatFlags.VerticalCenter | TextFormatFlags.SingleLine | TextFormatFlags.EndEllipsis |
                (center ? TextFormatFlags.HorizontalCenter : TextFormatFlags.Left));
        }
    }

    internal sealed class PaperPanel : Panel
    {
        public PaperPanel(Control content, int x, int y)
        {
            DoubleBuffered = true;
            ResizeRedraw = true;
            Dock = DockStyle.Fill;
            BackColor = Color.White;
            Padding = Ui.Pad(x, y);
            Margin = Padding.Empty;
            content.BackColor = Color.White;
            Controls.Add(content);
        }

        protected override void OnPaintBackground(PaintEventArgs e)
        {
            e.Graphics.Clear(Parent == null ? Ui.Mist : Parent.BackColor);
            Art.Paper(e.Graphics, ClientRectangle, Color.White);
        }
    }

    internal class SmoothTable : TableLayoutPanel
    {
        public SmoothTable() { DoubleBuffered = true; }
    }

    internal class ActionButton : Button
    {
        public string Symbol;
        public bool Primary, Link, Side, Active, Compact, Trailing;
        protected bool hot;
        public ActionButton()
        {
            FlatStyle = FlatStyle.Flat;
            FlatAppearance.BorderSize = 0;
            DoubleBuffered = true;
            ResizeRedraw = true;
            Cursor = Cursors.Hand;
        }

        protected override void OnMouseEnter(EventArgs e)
        {
            base.OnMouseEnter(e);
            hot = true;
            Invalidate();
        }

        protected override void OnMouseLeave(EventArgs e)
        {
            base.OnMouseLeave(e);
            hot = false;
            Invalidate();
        }

        protected void Cue(Graphics g)
        {
            if (Focused && ShowFocusCues)
                ControlPaint.DrawFocusRectangle(g, Rectangle.Inflate(ClientRectangle, -Ui.U(8), -Ui.U(7)));
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics;
            Color parent = Parent == null ? Ui.Mist : Parent.BackColor;
            g.Clear(parent);
            g.SmoothingMode = SmoothingMode.AntiAlias;
            bool over = Enabled && hot, dark = Primary || Active;
            var fg = !Enabled ? Ui.Dim : dark ? Color.White : Side || !Link ? Ui.Ink : Ui.Green;
            var bg = dark ? (Active ? Ui.Forest : Ui.Ink) : Link || Side ? parent : Color.White;
            if (over) bg = dark ? Ui.Green : Ui.Pale;
            if (!Enabled) bg = Color.FromArgb(234, 235, 232);
            var box = Rectangle.Inflate(ClientRectangle, -1, -1);
            if (box.Width < 5 || box.Height < 5) return;
            if (bg != parent || (!Side && !Link))
                Art.Fill(g, box, Side ? Ui.U(30) : box.Height, bg,
                    !Side && !Link && !dark && parent == Color.White ? (Color?)Ui.Line : null);
            bool onlyIcon = Side && Compact;
            int width = TextRenderer.MeasureText(g, Text.Replace("&", ""), Font, Size.Empty, TextFormatFlags.NoPadding).Width;
            int leading = Side ? Ui.U(16) : (Width - width - (String.IsNullOrEmpty(Symbol) ? 0 : Ui.U(26))) / 2;
            leading = Math.Max(Ui.U(4), leading);
            if (!String.IsNullOrEmpty(Symbol))
            {
                int x = onlyIcon ? Width / 2 : leading + Ui.U(9) + (Trailing ? width + Ui.U(8) : 0);
                Art.Symbol(g, Symbol, x, Height / 2, Side ? 19 : 17, !Enabled ? 5 : dark ? 1 : Link ? 2 : 0);
                if (!Trailing) leading += Ui.U(26);
            }
            if (!onlyIcon)
            {
                var flags = TextFormatFlags.VerticalCenter | TextFormatFlags.SingleLine | TextFormatFlags.NoPadding | TextFormatFlags.EndEllipsis;
                if (!ShowKeyboardCues) flags |= TextFormatFlags.HidePrefix;
                TextRenderer.DrawText(g, Text, Font, new Rectangle(leading, 0, Width - leading - Ui.U(3), Height), fg, flags);
            }
            Cue(g);
        }
    }

    internal sealed class BrandButton : ActionButton
    {
        public BrandButton()
        {
            AccessibleName = "ExamDesk · Tổng quan";
            Dock = DockStyle.Fill;
            Margin = Padding.Empty;
            Font = Ui.Font(16.5f, true);
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics;
            g.Clear(Ui.Mist);
            Art.Brand(g, Compact ? (Width - Ui.U(41)) / 2 : Ui.U(4), (Height - Ui.U(41)) / 2);
            if (!Compact)
                Art.Text(g, "ExamDesk", Font, Ui.Green, new Rectangle(Ui.U(54), 0, Width - Ui.U(55), Height));
            Cue(g);
        }
    }

    internal sealed class Metric : ActionButton
    {
        readonly int kind;
        readonly string label;
        string number = "0", tag;
        static readonly string[] Signs = { "BookOpen", "CalendarDays", "Building2" };
        static readonly Color[] Tints = { Ui.Pale, Color.FromArgb(237,233,247), Color.FromArgb(251,240,221) };

        public Metric(int index, string title)
        {
            kind = index;
            label = title;
            Font = Ui.Font(11, true);
            Margin = Padding.Empty;
            Dock = DockStyle.Fill;
        }

        public void ShowCount(int total, string caption)
        {
            number = total.ToString("N0");
            tag = caption;
            AccessibleName = label + " · " + number + " · " + caption;
            Invalidate();
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics;
            g.Clear(Ui.Mist);
            Art.Paper(g, ClientRectangle, hot && Enabled ? Color.FromArgb(251, 254, 251) : Color.White);
            bool small = Height < Ui.U(113);
            int pad = Ui.U(small ? 16 : 22), r = Ui.U(small ? 15 : 20);
            int y = (int)(Height * .30), bottom = (int)(Height * .705);
            using (var brush = new SolidBrush(Tints[kind]))
                g.FillEllipse(brush, pad, y - r, r * 2, r * 2);
            Art.Symbol(g, Signs[kind], pad + r, y, small ? 16 : 19, kind + 2);
            int x = pad + 2 * r + Ui.U(11);
            Art.Text(g, label, Font, Ui.Ink, new Rectangle(x, y - r, Width - x - Ui.U(53), r * 2));
            int right = Width - pad - Ui.U(14);
            using (var pen = new Pen(hot ? Ui.Green : Ui.Line))
                g.DrawEllipse(pen, right - Ui.U(14), y - Ui.U(14), Ui.U(28), Ui.U(28));
            Art.Symbol(g, "ArrowUpRight", right, y, 16, 2);
            using (var large = Ui.Font(small ? 22 : 28, true))
            using (var hint = Ui.Font(9.5f, true))
            {
                Art.Text(g, number, large, Ui.Ink, new Rectangle(pad, bottom - Ui.U(28), Width - pad, Ui.U(56)));
                x = pad + Ui.U(10) + TextRenderer.MeasureText(g, number, large, Size.Empty, TextFormatFlags.NoPadding).Width;
                int w = Math.Min(Width - x - Ui.U(12), TextRenderer.MeasureText(g, tag, hint).Width + Ui.U(7));
                var badge = new Rectangle(x, bottom - Ui.U(13), w, Ui.U(26));
                Art.Fill(g, badge, Ui.U(14), Ui.Pale);
                Art.Text(g, tag, hint, Ui.Green, badge, true);
            }
            Cue(g);
        }
    }

    internal sealed class RoomTile : ActionButton
    {
        public string Code, Detail;
        public int Building;
        public RoomTile()
        {
            Font = Ui.Font(11, true);
            Dock = DockStyle.Fill;
            Margin = Ui.Pad(4, 0);
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics;
            g.Clear(Color.White);
            int line = Ui.U(22), h = Math.Min(Height - 2 * line - Ui.U(6), Width * 2 / 3);
            if (h < Ui.U(36) && Height >= Ui.U(62))
            {
                h = Height - Ui.U(25);
                Art.Building(g, Building, new Rectangle(0, 0, Width, h));
                using (var compact = Ui.Font(9.5f, true))
                    Art.Text(g, Code, compact, Ui.Ink, new Rectangle(0, h + Ui.U(3), Width, line));
                Cue(g);
                return;
            }
            if (h < Ui.U(36)) h = 0;
            int y = Math.Max(0, (Height - h - 2 * line) / 2);
            if (h > 0)
                Art.Building(g, Building, new Rectangle(0, y, Width, h));
            y += h + (h > 0 ? Ui.U(4) : 0);
            Art.Text(g, Code, Font, hot ? Ui.Green : Ui.Ink, new Rectangle(0, y, Width, line));
            using (var small = Ui.Font(9.5f))
                Art.Text(g, Detail, small, Ui.Dim, new Rectangle(0, y + line, Width, line));
            Cue(g);
        }
    }

    // Keep native list, keyboard selection and accessibility. Only the closed field is painted.
    internal sealed class Picker : ComboBox
    {
        public Picker()
        {
            DrawMode = DrawMode.OwnerDrawFixed;
            ItemHeight = Ui.U(33);
            SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint |
                ControlStyles.OptimizedDoubleBuffer | ControlStyles.ResizeRedraw, true);
        }

        protected override void OnSelectedIndexChanged(EventArgs e)
        {
            base.OnSelectedIndexChanged(e);
            Invalidate();
        }

        protected override void OnDrawItem(DrawItemEventArgs e)
        {
            e.DrawBackground();
            if (e.Index >= 0 && e.Index < Items.Count)
                Art.Text(e.Graphics, GetItemText(Items[e.Index]), Font, e.ForeColor,
                    Rectangle.Inflate(e.Bounds, -Ui.U(9), 0));
            e.DrawFocusRectangle();
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics;
            var bg = Parent == null ? Ui.Mist : Parent.BackColor;
            g.Clear(bg);
            g.SmoothingMode = SmoothingMode.AntiAlias;
            var box = Rectangle.Inflate(ClientRectangle, -1, -1);
            Art.Fill(g, box, box.Height, Color.White, Focused ? Ui.Green : bg == Color.White ? Ui.Line : Color.White);
            bool term = AccessibleName == "Học kỳ";
            int x = Ui.U(term ? 40 : 15);
            if (term) Art.Symbol(g, "CalendarDays", Ui.U(22), Height / 2, 17, 2);
            Art.Text(g, SelectedItem == null ? AccessibleName : GetItemText(SelectedItem), Font,
                Enabled ? Ui.Ink : Ui.Dim, new Rectangle(x, 0, Width - x - Ui.U(33), Height));
            Art.Symbol(g, "ChevronDown", Width - Ui.U(18), Height / 2, 17, 2);
        }
    }
}
