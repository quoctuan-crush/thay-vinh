using System;
using System.Drawing;
using System.Linq;
using System.Windows.Forms;

namespace ExamDesk
{
    internal partial class MainWindow
    {
        readonly TextBox findRow = Ui.TextField("Tìm trong bảng hiện tại");
        readonly Label details = Ui.Label("", 10, true, Ui.Green);

        static readonly string[] UploadNames = { "Môn thi và đăng ký", "Ca thi", "Phòng thi", "Xung đột môn thi" };
        static readonly string[] UploadHints = {
            "CSV · Sĩ số có sẵn hoặc tính theo mã sinh viên",
            "CSV · Ngày, giờ bắt đầu và số giám thị",
            "CSV · Sức chứa, tòa nhà và phòng máy",
            "DIMACS · Chỉ thêm khi cần ràng buộc khác ca"
        };
        static readonly string[] UploadIcons = { "BookOpen", "Clock3", "Building2", "ListChecks" };
        readonly string[] selectedFiles = new string[4];
        readonly EntryChoice[] fileBoxes = new EntryChoice[4];
        readonly ActionButton[] removeFile = new ActionButton[4];
        readonly Label fileCount = Ui.Label("", 10, true, Ui.Green);
        ActionButton applyFiles;

        void BuildSources()
        {
            sources.Padding = Ui.Pad(0, 8);
            var box = sources.Put(Ui.Table(new[] { -61, 16, -39 }, -100));
            var choose = Ui.Stack(43, 35, -25, 8, -25, 8, -25, 8, -25, 60);
            box.Put(Ui.Paper(choose, 20, 14));
            var headingRow = choose.Put(Ui.Table(new[] { -100, 172 }, -100));
            headingRow.Put(Ui.Label("Nhập từ tệp", 16, true));
            headingRow.Put(Ui.Link("Chọn nhiều tệp", 168, delegate { BrowseFiles(-1); }, "Upload"), 1);
            choose.Put(Ui.Label("Chọn 3 CSV để nhập đủ môn, ca và phòng. DIMACS tùy chọn.", 10, false, Ui.Dim), 0, 1);
            for (int i = 0; i < fileBoxes.Length; i++)
            {
                int index = i;
                var row = choose.Put(Ui.Table(new[] { -100, 0 }, -100), 0, 2 + i * 2);
                fileBoxes[i] = row.Put(new EntryChoice());
                EnableFileDrop(fileBoxes[i], i);
                var clear = row.Put(Ui.Link("Bỏ", 63, delegate {
                    selectedFiles[index] = null;
                    RefreshFiles();
                    fileBoxes[index].Focus();
                }, "X"), 1);
                clear.AccessibleName = "Bỏ tệp " + UploadNames[i];
                hints.SetToolTip(clear, clear.AccessibleName + " khỏi lần nhập này");
                removeFile[i] = clear;
            }
            var bar = choose.Put(Ui.Table(new[] { -100, 172 }, -100), 0, 9);
            bar.Put(fileCount);
            applyFiles = bar.Put(Ui.Btn("Nhập tệp", 168, async delegate { await ApplySelection(); }, "ArrowRight", true), 1);
            applyFiles.Trailing = true;
            applyFiles.Height = Ui.U(44);

            var side = Ui.Stack(-100, 10, 56, 55, 36, 44, 44);
            box.Put(Ui.Paper(side, 20, 15), 2);
            side.Put(new CampusBanner(1));
            manual = side.Put(Ui.Btn("&Nhập thủ công", 200, delegate {
                if (current.Configured) { ShowSection(lastSheet); Note(""); }
                else OpenSheet(0);
            }, "PenLine", true), 0, 2);
            manual.Height = Ui.U(46);
            side.Put(Ui.Label("Tải mẫu CSV", 15, true), 0, 3);
            side.Put(Ui.Label("Chọn mẫu môn hoặc đăng ký cho ô đầu.", 10, false, Ui.Dim), 0, 4);
            var names = new[] { "Môn thi", "Đăng ký", "Ca thi", "Phòng thi" };
            var forms = side.Put(Ui.Table(new[] { -50, -50 }, -50, -50), 0, 5);
            side.SetRowSpan(forms, 2);
            for (int i = 0; i < names.Length; i++)
            {
                int index = i;
                var get = forms.Put(Ui.Link(names[i], 122, delegate { SaveBlankCsv(index); }, "Download"), i%2, i/2);
                get.Dock = DockStyle.Fill;
                get.AccessibleName = "Tải mẫu CSV " + names[i].ToLowerInvariant();
                hints.SetToolTip(get, get.AccessibleName);
            }
            box.SizeChanged += delegate
            {
                bool small = box.Height < Ui.U(500);
                choose.RowStyles[0].Height = Ui.U(small ? 37 : 43);
                choose.RowStyles[1].Height = Ui.U(small ? 29 : 35);
                choose.RowStyles[9].Height = Ui.U(small ? 48 : 60);
                for (int i = 3; i <= 7; i += 2) choose.RowStyles[i].Height = Ui.U(small ? 5 : 8);
                side.RowStyles[3].Height = Ui.U(small ? 40 : 55);
            };
            RefreshFiles();
        }

        void RefreshFiles()
        {
            int count = selectedFiles.Count(p => p != null);
            for (int i = 0; i < fileBoxes.Length; i++)
            {
                int index = i;
                var file = selectedFiles[i];
                var tile = fileBoxes[i];
                tile.Set(UploadNames[i], file == null ? UploadHints[i] : System.IO.Path.GetFileName(file),
                    file == null ? UploadIcons[i] : "Check", file == null ? new[] { 2, 3, 4, 2 }[i] : 2,
                    delegate { BrowseFiles(index); });
                tile.Attached = file != null;
                hints.SetToolTip(tile, file == null ? "Chọn hoặc thả tệp vào đây. " + UploadHints[i] : file + "\nBấm để đổi tệp.");
                ((TableLayoutPanel)tile.Parent).ColumnStyles[1].Width = Ui.U(file == null ? 0 : 66);
                removeFile[i].Visible = file != null;
            }
            fileCount.Text = count == 0 ? "Tối đa 15 MB mỗi tệp" : "Đã chọn " + count + " tệp";
            applyFiles.Text = applyFiles.AccessibleName = count == 0 ? "Nhập tệp" : "Nhập " + count + " tệp";
            applyFiles.Enabled = count > 0;
            manual.Text = current.Configured ? "Về bảng dữ liệu" : "&Nhập thủ công";
            manual.Symbol = current.Configured ? "ArrowLeft" : "PenLine";
            manual.AccessibleName = manual.Text.Replace("&", "");
            manual.Primary = count == 0;
            manual.Invalidate();
            // On entry, UpdateHeading still needs the previous page's button to detach it.
            if (primary == manual || primary == applyFiles) primary = count == 0 ? manual : applyFiles;
        }

        void EnableFileDrop(EntryChoice upload, int target = -1)
        {
            upload.AllowDrop = true;
            upload.DragEnter += (sender, e) =>
            {
                upload.Dragging = !busy && e.Data.GetDataPresent(DataFormats.FileDrop) && (e.AllowedEffect & DragDropEffects.Copy) != 0;
                e.Effect = upload.Dragging ? DragDropEffects.Copy : DragDropEffects.None;
                upload.Invalidate();
            };
            upload.DragLeave += delegate { upload.Dragging = false; upload.Invalidate(); };
            upload.DragDrop += async (sender, e) =>
            {
                upload.Dragging = false;
                upload.Invalidate();
                if (!busy && e.Data.GetDataPresent(DataFormats.FileDrop))
                    await ImportSelection((string[])e.Data.GetData(DataFormats.FileDrop), target);
            };
        }

        Control SearchBar(TextBox field, string cue)
        {
            var box = Ui.Table(new[] { 37, -100, 14 }, -100);
            box.Height = Ui.U(40);
            box.Dock = DockStyle.None;
            box.Anchor = AnchorStyles.Left | AnchorStyles.Right;
            box.Paint += (sender, e) =>
            {
                var g = e.Graphics;
                g.SmoothingMode = System.Drawing.Drawing2D.SmoothingMode.AntiAlias;
                Art.Fill(g, Rectangle.Inflate(box.ClientRectangle, -1, -1), box.Height, Color.White, field.Focused ? Ui.Green : Ui.Line);
                Art.Symbol(g, "Search", Ui.U(22), box.Height/2, 17, 2);
            };
            field.BorderStyle = BorderStyle.None;
            field.Enter += delegate { box.Invalidate(); };
            field.Leave += delegate { box.Invalidate(); };
            field.HandleCreated += delegate { ShowSearchHint(field.Handle, 0x1501, IntPtr.Zero, cue); };
            box.Put(field, 1);
            return box;
        }

        Control BuildFindRow()
        {
            var bar = Ui.Table(new[] { -100, 144, 238, 94 }, -100);
            bar.Put(details);
            sheetAction = bar.Put(Ui.Link("Sinh viên (F4)", 142, delegate
            {
                if (section == 0) EditRoster();
                else if (section == 1) PlanSlots();
            }, "Users"), 1);
            bar.Put(SearchBar(findRow, "Tìm trong bảng…"), 2);
            var go = bar.Put(Ui.Link("Tìm tiếp", 94, delegate { FindNextRow(); }, "ArrowRight"), 3);
            go.Trailing = true;
            hints.SetToolTip(go, "Enter hoặc F3 để đến dòng khớp tiếp theo");
            findRow.KeyDown += (sender, e) =>
            {
                if (e.KeyCode != Keys.Enter) return;
                e.SuppressKeyPress = true;
                FindNextRow();
            };
            return bar;
        }

        void FindNextRow()
        {
            var grid = ActiveSheet();
            grid.EndEdit();
            string term = Plain(findRow.Text.Trim());
            if (term.Length == 0) { findRow.Focus(); return; }
            int start = grid.CurrentRow == null ? -1 : grid.CurrentRow.Index;
            for (int offset = 1; offset <= grid.RowCount; offset++)
            {
                int row = (start + offset) % grid.RowCount;
                foreach (DataGridViewColumn col in grid.Columns)
                {
                    if (col.Index == 0 || col is DataGridViewCheckBoxColumn) continue;
                    if (Plain(Cell(grid.Rows[row], col.Name)).Contains(term))
                    {
                        grid.FocusCell(row, col.Name);
                        Note("Dòng " + (row + 1) + "   ·   " + col.HeaderText + "   ·   F3 để tìm tiếp.");
                        return;
                    }
                }
            }
            Note("Không có dòng phù hợp trong bảng " + grid.Name + ".");
            findRow.Focus();
            findRow.SelectAll();
        }

        void DescribeSheet()
        {
            var rows = ActiveSheet().Rows.Cast<DataGridViewRow>();
            if (section == 1)
            {
                int days = rows.Select(r => Cell(r, "date")).Where(v => v != "").Distinct().Count();
                details.Text = days + " ngày thi   ·   " + staff.Value + " giám thị mỗi phòng";
                return;
            }
            bool subject = section == 0;
            var numbers = rows.Select(r => Number(Cell(r, subject ? "enrolled" : "capacity"), 1, 1000000)).ToArray();
            long total = numbers.Where(n => n > 0).Sum(n => (long)n);
            int gaps = numbers.Count(n => n < 0);
            string detail = gaps > 0 ? gaps + (subject ? " môn cần sửa sĩ số" : " phòng cần sửa số chỗ") :
                subject ? rows.Count(r => Checked(r, "requireLab")) + " môn cần phòng máy" :
                rows.Count(r => Checked(r, "lab")) + " phòng máy";
            details.Text = total.ToString("N0") + (subject ? " lượt thi" : " chỗ ngồi") + "   ·   " + detail;
        }
    }
}
