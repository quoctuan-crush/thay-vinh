using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Linq;
using System.Windows.Forms;

namespace ExamDesk
{
    internal static class Ui
    {
        public static readonly Color Green = Color.FromArgb(37, 83, 65), Forest = Color.FromArgb(23, 62, 49),
            Ink = Color.FromArgb(25, 27, 25), Dim = Color.FromArgb(70, 79, 74),
            Mist = Color.FromArgb(236, 235, 231), Line = Color.FromArgb(219, 224, 219),
            Pale = Color.FromArgb(232, 240, 235), Rust = Color.FromArgb(163, 55, 20);
        public static float Dpi, BaseDpi;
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
            return Face(size, bold, BaseDpi > 0 ? Dpi / BaseDpi : 1f);
        }

        static Font Face(float size, bool bold, float ratio)
        {
            // 10.5 pt corresponds to a 14-pixel em at 96 DPI. Keep captions legible.
            return new Font(bold && size < 15 ? "Segoe UI Semibold" : "Segoe UI",
                Math.Max(10.5f, size) * ratio, bold && size >= 15 ? FontStyle.Bold : FontStyle.Regular,
                GraphicsUnit.Point);
        }

        // TextRenderer uses the system DPI for point sizes. Fonts created while painting
        // and cell styles are outside the automatic WinForms control scaling pass.
        public static Font DrawFont(float size, bool bold = false)
        {
            return Face(size, bold, Dpi / BaseDpi);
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
            var t = new SmoothTable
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
            return new Picker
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
            d = Math.Max(1, Math.Min(d, Math.Min(r.Width, r.Height)));
            var path = new GraphicsPath();
            path.AddArc(r.Left, r.Top, d, d, 180, 90);
            path.AddArc(r.Right - d, r.Top, d, d, 270, 90);
            path.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90);
            path.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
            path.CloseFigure();
            return path;
        }

        public static ActionButton Link(string title, int width, EventHandler click, string icon = "")
        {
            var b = Btn(title, width, click, icon);
            b.Link = true;
            return b;
        }

        public static PaperPanel Paper(Control content, int x = 22, int y = 16)
        {
            return new PaperPanel(content, x, y);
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
            RowTemplate.Height = Ui.U(42);
            Margin = Padding.Empty;
            ColumnHeadersDefaultCellStyle = new DataGridViewCellStyle
            {
                BackColor = Color.FromArgb(246,247,245),
                ForeColor = Ui.Green,
                SelectionBackColor = Color.FromArgb(246,247,245),
                SelectionForeColor = Ui.Green,
                Font = Ui.Font(10, true),
                Padding = Ui.Pad(5, 0)
            };
            DefaultCellStyle = new DataGridViewCellStyle
            {
                ForeColor = Ui.Ink,
                BackColor = Color.White,
                Font = Ui.Font(10),
                SelectionBackColor = Color.FromArgb(222, 238, 229),
                SelectionForeColor = Ui.Ink,
                Padding = Ui.Pad(5, 0)
            };
            AlternatingRowsDefaultCellStyle.BackColor = Color.White;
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
            c.Tag = width;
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

        protected override void OnHandleCreated(EventArgs e)
        {
            base.OnHandleCreated(e);
            // A table first opened on a secondary monitor may still have the startup font.
            if (Ui.Dpi != Ui.BaseDpi && Columns.Count > 0) FitDpi();
        }

        public int RowHeight = 42;

        public void FitDpi()
        {
            SuspendLayout();
            try
            {
                foreach (DataGridViewColumn c in Columns)
                {
                    int width = c.Tag is int ? (int)c.Tag : c.Name == "index" ? 44 : 0;
                    if (width == 0) continue;
                    if (c.AutoSizeMode == DataGridViewAutoSizeColumnMode.Fill) c.MinimumWidth = Ui.U(width);
                    else c.Width = Ui.U(width);
                }
                ColumnHeadersHeight = Ui.U(38);
                RowTemplate.Height = Ui.U(RowHeight);
                ColumnHeadersDefaultCellStyle.Font = Ui.DrawFont(10, true);
                // A detached grid can inherit the form's old default font on
                // reattachment. Keep an explicit row font at the monitor DPI.
                RowsDefaultCellStyle.Font = DefaultCellStyle.Font = Ui.DrawFont(10.5f);
                foreach (DataGridViewRow row in Rows)
                {
                    row.Height = RowTemplate.Height;
                    if (row.Tag is Exam) row.Cells[0].Style.Font = ColumnHeadersDefaultCellStyle.Font;
                }
            }
            finally { ResumeLayout(true); }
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
