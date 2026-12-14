using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Linq;
using System.Windows.Forms;

namespace ExamDesk
{
    internal static class Ui
    {
        public static readonly Color Green = Color.FromArgb(22, 95, 76), Ink = Color.FromArgb(22, 46, 41), Dim = Color.FromArgb(80, 102, 94), Mist = Color.FromArgb(242, 246, 244), Line = Color.FromArgb(214, 225, 219), Pale = Color.FromArgb(223, 241, 232), Rust = Color.FromArgb(167, 59, 26);
        public static float Dpi;
        public static int U(int px)
        {
            return (int)Math.Round(px * Dpi / 96f);
        }

        public static Padding Pad(int x, int y)
        {
            return new Padding(U(x), U(y), U(x), U(y));
        }

        public static Font Font(float size, bool bold = false)
        {
            return new Font("Segoe UI", size, bold ? FontStyle.Bold : FontStyle.Regular, GraphicsUnit.Point);
        }

        public static void Window(Form f, string title, int width, int height)
        {
            f.Text = title;
            f.StartPosition = FormStartPosition.CenterParent;
            f.Font = Font(10);
            f.ForeColor = Ink;
            f.BackColor = Mist;
            f.KeyPreview = true;
            f.AutoScaleDimensions = new SizeF(Dpi, Dpi);
            f.AutoScaleMode = AutoScaleMode.Dpi;
            f.ClientSize = new Size(U(width), U(height));
            f.ShowInTaskbar = false;
            f.MinimizeBox = false;
            f.MaximizeBox = false;
        }

        public static TableLayoutPanel Table(int[] columns, params int[] rows)
        {
            var t = new TableLayoutPanel
            {
                Dock = DockStyle.Fill,
                Margin = Padding.Empty,
                RowCount = rows.Length,
                ColumnCount = columns.Length
            };
            foreach (var n in columns)
                t.ColumnStyles.Add(new ColumnStyle(n < 0 ? SizeType.Percent : SizeType.Absolute, n < 0 ? -n : U(n)));
            foreach (var n in rows)
                t.RowStyles.Add(new RowStyle(n < 0 ? SizeType.Percent : SizeType.Absolute, n < 0 ? -n : U(n)));
            return t;
        }

        public static TableLayoutPanel Stack(params int[] rows)
        {
            return Table(new[] { -100 }, rows);
        }

        public static T Put<T>(this TableLayoutPanel t, T control, int col = 0, int row = 0)
            where T : Control
        {
            t.Controls.Add(control, col, row);
            return control;
        }

        public static Label Label(string text, float size = 10, bool bold = false, Color? color = null)
        {
            return new Label
            {
                Text = text,
                Font = Font(size, bold),
                ForeColor = color ?? Ink,
                TextAlign = ContentAlignment.MiddleLeft,
                AutoEllipsis = true,
                UseMnemonic = false,
                Margin = Padding.Empty,
                Dock = DockStyle.Fill
            };
        }

        public static ActionButton Btn(string text, int width, EventHandler click, string glyph = "", bool primary = false)
        {
            var b = new ActionButton
            {
                Text = text,
                Width = U(width),
                Height = U(38),
                Symbol = glyph,
                Primary = primary,
                Anchor = AnchorStyles.None,
                Font = Font(10, true),
                Margin = Padding.Empty,
                AccessibleName = text.Replace("&", "")
            };
            b.Click += click;
            return b;
        }

        public static ComboBox Select(string label)
        {
            return new ComboBox
            {
                DropDownStyle = ComboBoxStyle.DropDownList,
                Anchor = AnchorStyles.Left | AnchorStyles.Right,
                AccessibleName = label,
                IntegralHeight = false,
                DropDownHeight = U(280),
                Margin = Pad(3, 0),
                Font = Font(10.5f)
            };
        }

        public static TextBox TextField(string name, string value = "")
        {
            return new TextBox
            {
                AccessibleName = name,
                Text = value,
                Anchor = AnchorStyles.Left | AnchorStyles.Right,
                Margin = Pad(3, 0),
                Font = Font(11)
            };
        }

        public static NumericUpDown Number(string name, int min, int max, int value)
        {
            return new NumericUpDown
            {
                AccessibleName = name,
                Minimum = min,
                Maximum = max,
                Value = value,
                Anchor = AnchorStyles.Left | AnchorStyles.Right,
                Margin = Pad(3, 0)
            };
        }

        public static CheckBox Check(string name, bool value)
        {
            return new CheckBox
            {
                Text = name,
                Checked = value,
                AutoSize = true,
                Anchor = AnchorStyles.Left,
                Margin = Padding.Empty
            };
        }

        public static string Ask(IWin32Window owner, string title, string label, string initial)
        {
            using (var form = new Form())
            {
                Window(form, title, 455, 168);
                form.FormBorderStyle = FormBorderStyle.FixedDialog;
                var body = Stack(34, 42, -100);
                body.Padding = Pad(18, 12);
                form.Controls.Add(body);
                body.Put(Label(label, 10, true));
                var input = body.Put(TextField(label, initial), 0, 1);
                var buttons = body.Put(Table(new[] { -100, 100, 135 }, -100), 0, 2);
                form.CancelButton = buttons.Put(Btn("Hủy", 90, delegate
                {
                    form.DialogResult = DialogResult.Cancel;
                }), 1);
                form.AcceptButton = buttons.Put(Btn("Xác nhận", 120, delegate
                {
                    form.DialogResult = DialogResult.OK;
                }, "", true), 2);
                return form.ShowDialog(owner) == DialogResult.OK ? input.Text.Trim() : null;
            }
        }

        public static void Message(IWin32Window owner, string text)
        {
            MessageBox.Show(owner, text, "ExamDesk", MessageBoxButtons.OK, MessageBoxIcon.Information);
        }

        public static bool Confirm(IWin32Window owner, string text)
        {
            return MessageBox.Show(owner, text, "ExamDesk", MessageBoxButtons.YesNo, MessageBoxIcon.Question, MessageBoxDefaultButton.Button2) == DialogResult.Yes;
        }

        public static GraphicsPath Round(Rectangle r, int d)
        {
            var path = new GraphicsPath();
            path.AddArc(r.Left, r.Top, d, d, 180, 90);
            path.AddArc(r.Right - d, r.Top, d, d, 270, 90);
            path.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90);
            path.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
            path.CloseFigure();
            return path;
        }

        public static void Icon(Graphics g, string symbol, int x, int y, float size, Color color)
        {
            using (var font = new Font("Segoe MDL2 Assets", size))
                TextRenderer.DrawText(g, symbol, font, new Rectangle(x - U(15), y - U(15), U(30), U(30)), color, TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.NoPadding);
        }
    }

    internal sealed class ActionButton : Button
    {
        public string Symbol;
        public bool Primary;
        bool hot;
        public ActionButton()
        {
            FlatStyle = FlatStyle.Flat;
            FlatAppearance.BorderSize = 0;
            DoubleBuffered = true;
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

        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics;
            g.Clear(Parent.BackColor);
            g.SmoothingMode = SmoothingMode.AntiAlias;
            bool over = Enabled && hot;
            Color bg = !Enabled ? Ui.Mist : Primary ? (over ? Ui.Ink : Ui.Green) : (over ? Ui.Pale : Color.White);
            var fg = !Enabled ? Color.Gray : Primary ? Color.White : Ui.Green;
            var box = new Rectangle(1, 1, Width - 3, Height - 3);
            if (box.Width < 10 || box.Height < 10)
                return;
            using (var path = Ui.Round(box, Ui.U(15)))
            using (var b = new SolidBrush(bg))
            using (var p = new Pen(Primary && Enabled ? bg : Ui.Line))
            {
                g.FillPath(b, path);
                g.DrawPath(p, path);
            }

            var flags = TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.SingleLine;
            if (!ShowKeyboardCues)
                flags |= TextFormatFlags.HidePrefix;
            if (!String.IsNullOrEmpty(Symbol))
            {
                int size = TextRenderer.MeasureText(g, Text.Replace("&", ""), Font).Width;
                Ui.Icon(g, Symbol, Math.Max(Ui.U(15), (Width - size) / 2 - Ui.U(9)), Height / 2, 12, fg);
                box.X += Ui.U(22);
                box.Width -= Ui.U(22);
            }

            TextRenderer.DrawText(g, Text, Font, box, fg, flags);
            if (Focused && ShowFocusCues)
                ControlPaint.DrawFocusRectangle(g, Rectangle.Inflate(ClientRectangle, -5, -5), fg, bg);
        }
    }

    internal sealed class Steps : Control
    {
        public int Current;
        public Steps()
        {
            DoubleBuffered = true;
            Dock = DockStyle.Fill;
            BackColor = Color.White;
            Margin = Padding.Empty;
            AccessibleRole = AccessibleRole.StaticText;
            SetStyle(ControlStyles.ResizeRedraw, true);
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias;
            int mid = Height / 2, d = Ui.U(32);
            using (var brush = new SolidBrush(Ui.Green))
            using (var path = Ui.Round(new Rectangle(Ui.U(4), mid - Ui.U(19), Ui.U(38), Ui.U(38)), Ui.U(19)))
            using (var brand = Ui.Font(15, true))
            using (var font = Ui.Font(10.5f, true))
            using (var pen = new Pen(Ui.Line, Ui.U(2)))
            {
                g.FillPath(brush, path);
                Ui.Icon(g, "\uE787", Ui.U(23), mid, 16, Color.White);
                var flags = TextFormatFlags.Left | TextFormatFlags.VerticalCenter | TextFormatFlags.SingleLine;
                TextRenderer.DrawText(g, "ExamDesk", brand, new Rectangle(Ui.U(48), 0, Ui.U(150), Height), Ui.Ink, flags);
                var names = new[]
                {
                    "Nhập dữ liệu",
                    "Xếp lịch",
                    "Xem kết quả"
                };
                int x = Ui.U(204), space = (Width - x - Ui.U(163)) / 2;
                for (int i = 0; i < 3; i++, x += space)
                {
                    bool here = Current == i, passed = i < Current;
                    var r = new Rectangle(x, mid - d / 2, d, d);
                    using (var fill = new SolidBrush(here ? Ui.Green : passed ? Ui.Pale : Ui.Mist))
                        g.FillEllipse(fill, r);
                    if (passed)
                        Ui.Icon(g, "\uE73E", x + d / 2, mid, 11, Ui.Green);
                    else
                        TextRenderer.DrawText(g, (i + 1).ToString(), font, r, here ? Color.White : Ui.Dim, TextFormatFlags.VerticalCenter | TextFormatFlags.HorizontalCenter);
                    int size = TextRenderer.MeasureText(g, names[i], font).Width;
                    TextRenderer.DrawText(g, names[i], font, new Rectangle(x + d + Ui.U(6), 0, size + Ui.U(4), Height), here ? Ui.Green : Ui.Dim, flags);
                    if (i < 2 && space > size + d + Ui.U(32))
                        g.DrawLine(pen, x + size + d + Ui.U(18), mid, x + space - Ui.U(14), mid);
                }
            }
        }
    }

    internal sealed class Sheet : DataGridView
    {
        public string EmptyText;
        protected override void OnPaint(PaintEventArgs e)
        {
            base.OnPaint(e);
            if (RowCount != 0 || String.IsNullOrEmpty(EmptyText))
                return;
            var area = Rectangle.Inflate(ClientRectangle, -Ui.U(20), -Ui.U(10));
            TextRenderer.DrawText(e.Graphics, EmptyText, DefaultCellStyle.Font, area, Ui.Dim, TextFormatFlags.VerticalCenter | TextFormatFlags.HorizontalCenter | TextFormatFlags.WordBreak);
        }

        public Sheet(string title, bool writable)
        {
            Name = title;
            AccessibleName = title;
            Dock = DockStyle.Fill;
            DoubleBuffered = true;
            AutoGenerateColumns = false;
            EnableHeadersVisualStyles = false;
            BorderStyle = BorderStyle.None;
            BackgroundColor = Color.White;
            GridColor = Ui.Line;
            CellBorderStyle = DataGridViewCellBorderStyle.SingleHorizontal;
            ColumnHeadersBorderStyle = DataGridViewHeaderBorderStyle.None;
            RowHeadersVisible = false;
            AllowUserToOrderColumns = false;
            AllowUserToResizeRows = false;
            AllowUserToAddRows = false;
            AllowUserToDeleteRows = false;
            MultiSelect = false;
            ReadOnly = !writable;
            ColumnHeadersHeightSizeMode = DataGridViewColumnHeadersHeightSizeMode.DisableResizing;
            ColumnHeadersHeight = Ui.U(38);
            RowTemplate.Height = Ui.U(39);
            Margin = Padding.Empty;
            ColumnHeadersDefaultCellStyle = new DataGridViewCellStyle
            {
                BackColor = Ui.Pale,
                ForeColor = Ui.Green,
                SelectionBackColor = Ui.Pale,
                SelectionForeColor = Ui.Green,
                Font = Ui.Font(9.5f, true),
                Padding = Ui.Pad(5, 0)
            };
            DefaultCellStyle = new DataGridViewCellStyle
            {
                ForeColor = Ui.Ink,
                BackColor = Color.White,
                Font = Ui.Font(10),
                SelectionBackColor = Color.FromArgb(199, 230, 216),
                SelectionForeColor = Ui.Ink,
                Padding = Ui.Pad(5, 0)
            };
            AlternatingRowsDefaultCellStyle.BackColor = Color.FromArgb(248, 250, 249);
            EditMode = DataGridViewEditMode.EditOnKeystrokeOrF2;
            SelectionMode = writable ? DataGridViewSelectionMode.CellSelect : DataGridViewSelectionMode.FullRowSelect;
            ClipboardCopyMode = DataGridViewClipboardCopyMode.EnableWithoutHeaderText;
            ShowCellErrors = true;
        }

        public void Add(string name, string title, int width, bool fill = false, bool check = false)
        {
            DataGridViewColumn c = check ? (DataGridViewColumn)new DataGridViewCheckBoxColumn() : new DataGridViewTextBoxColumn();
            c.HeaderText = title;
            c.Name = name;
            c.Width = Ui.U(width);
            c.SortMode = DataGridViewColumnSortMode.NotSortable;
            if (fill)
            {
                c.MinimumWidth = c.Width;
                c.AutoSizeMode = DataGridViewAutoSizeColumnMode.Fill;
            }

            if (name == "index")
            {
                c.ReadOnly = true;
                c.DefaultCellStyle.ForeColor = Ui.Dim;
            }

            Columns.Add(c);
        }

        public void FocusCell(int row, string column)
        {
            if (Rows.Count == 0)
                return;
            var cells = Rows[Math.Max(0, Math.Min(row, Rows.Count - 1))].Cells;
            CurrentCell = Columns.Contains(column) ? cells[column] : cells[Math.Min(1, Columns.Count - 1)];
            Focus();
        }
    }
}
