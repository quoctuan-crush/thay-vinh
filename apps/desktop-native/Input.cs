using System;
using System.Windows.Forms;
using System.Drawing;
using System.Collections.Generic;
using System.Linq;
using System.Globalization;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;

namespace ExamDesk
{
    internal partial class MainWindow
    {
        // Keep even incomplete rows when switching terms or going back from the review.
        sealed class Draft
        {
            public Term Term;
            public int Version;
            public int ChangeId;
            private bool dirty;
            public bool Dirty
            {
                get
                {
                    return dirty;
                }

                set
                {
                    if (value)
                        ChangeId++;
                    dirty = value;
                }
            }

            public int Invigilators;
            public object[][][] Values;
            public Config Options = new Config();
        }

        readonly Dictionary<string, Draft> drafts = new Dictionary<string, Draft>();
        Draft current;
        readonly ComboBox termBox = Ui.Select("Học kỳ");
        readonly Sheet courses = new Sheet("Môn thi", true), slots = new Sheet("Ca thi", true), rooms = new Sheet("Phòng thi", true);
        readonly TableLayoutPanel stage = Ui.Stack(-100), editorSlot = Ui.Stack(-100);
        readonly Control[] sheetViews = new Control[3];
        readonly Label sheetTitle = Ui.Label("", 15, true);
        Control editor, dashboard;
        int section = -1;
        readonly Label inputHint = Ui.Label("", 9.5f, false, Ui.Dim);
        readonly NumericUpDown staff = Ui.Number("Giám thị mỗi phòng", 1, 1000000, 2);
        ActionButton import, sample, bulk, original;
        bool loading;
        Sheet[] Sheets()
        {
            return new[]
            {
                courses,
                slots,
                rooms
            };
        }

        Sheet ActiveSheet()
        {
            return Sheets()[Math.Max(0, section)];
        }

        IEnumerable<Term> Terms()
        {
            return termBox.Items.Cast<Term>();
        }

        string Cell(DataGridViewRow row, string name)
        {
            return Convert.ToString(row.Cells[name].Value).Trim();
        }

        bool Checked(DataGridViewRow row, string name)
        {
            return Convert.ToBoolean(row.Cells[name].Value);
        }

        Control BuildInput()
        {
            var body = Ui.Stack(58, 9, -100);
            var top = body.Put(Ui.Table(new[] { 58, 350, 140, 115, -100, 138 }, -100));
            top.Put(Ui.Label("Học kỳ", 10, true));
            termBox.Width = Ui.U(310);
            top.Put(termBox, 1);
            termBox.SelectionChangeCommitted += async delegate
            {
                var t = (Term)termBox.SelectedItem;
                if (t == null || current == null || t == current.Term)
                    return;
                await Work(async delegate
                {
                    try
                    {
                        if (drafts.ContainsKey(t.semesterId))
                            SetTerm(t, null);
                        else
                            SetTerm(t, (await Python.Call("storage", new { action = "catalog", t.semesterId })).catalog);
                        Note("Đang chỉnh sửa " + t.semesterId + ".");
                    }
                    finally
                    {
                        termBox.SelectedItem = current.Term;
                    }
                });
            };
            top.Put(Ui.Link("Học kỳ &mới", 134, delegate { CreateSemester(); }, "Plus"), 2);
            original = top.Put(Ui.Link("Bản gốc", 111, async delegate { await Original(); }, "RotateCcw"), 3);
            top.Put(Ui.Link("Tải tệp mẫu", 132, delegate { Template(); }, "Download"), 5);
            import = Ui.Btn("Tải CSV / DIM&ACS", 181, delegate { PickFiles(); }, "Upload");
            sample = Ui.Btn("&Dùng dữ liệu mẫu", 174, delegate { UseSample(); }, "FileSpreadsheet");
            import.Height = sample.Height = Ui.U(47);
            body.Put(stage, 0, 2);

            var edit = Ui.Stack(59, -100, 53);
            editor = Ui.Paper(edit, 20, 12);
            var tools = edit.Put(Ui.Table(new[] { -100, 161, 131, 124 }, -100));
            tools.Put(sheetTitle);
            tools.Put(Ui.Link("Về tổng quan", 151, delegate { Navigate(0); }, "ArrowLeft"), 1);
            tools.Put(Ui.Btn("Thêm &dòng", 126, delegate { AddRow(); }, "Plus"), 2);
            tools.Put(Ui.Btn("Xóa dòng", 118, delegate { DeleteRow(); }, "Trash2"), 3);
            edit.Put(editorSlot, 0, 1);
            courses.Add("courseId", "Mã môn", 84);
            courses.Add("name", "Tên môn thi", 146, true);
            courses.Add("enrolled", "Sĩ số", 64);
            courses.Add("lecturer", "Giảng viên", 127);
            courses.Add("durationMinutes", "Số phút", 86);
            courses.Add("requireLab", "Máy tính", 85, false, true);
            courses.Add("allowedSlotIds", "Ca cho phép", 118);
            courses.Add("conflictIds", "Môn khác ca", 120);
            courses.Add("studentIds", "Mã sinh viên", 150);
            slots.Add("slotId", "Mã ca", 125);
            slots.Add("date", "Ngày thi (ngày/tháng/năm)", 201, true);
            slots.Add("time", "Giờ bắt đầu", 140);
            slots.Add("invigilators", "Số giám thị", 153);
            slots.Add("maxRooms", "Số phòng tối đa", 176);
            rooms.Add("roomId", "Mã phòng", 135);
            rooms.Add("building", "Tòa nhà", 130, true);
            rooms.Add("capacity", "Số chỗ", 108);
            rooms.Add("lab", "Phòng máy", 120, false, true);
            rooms.Add("availableSlotIds", "Ca mở phòng", 240, true);
            foreach (var table in Sheets())
            {
                table.Columns.Insert(0, new DataGridViewTextBoxColumn { Name = "index", HeaderText = "#", Width = Ui.U(44), ReadOnly = true, SortMode = DataGridViewColumnSortMode.NotSortable });
                table.Columns[0].DefaultCellStyle.ForeColor = Ui.Dim;
                var tab = new Panel { Margin = Padding.Empty, BackColor = Color.White, Dock = DockStyle.Fill };
                sheetViews[Array.IndexOf(Sheets(), table)] = tab;
                tab.Controls.Add(table);
                if (table == slots)
                {
                    var box = Ui.Table(new[] { 183, 84, -100 }, -100);
                    box.Dock = DockStyle.Top;
                    box.Height = Ui.U(42);
                    box.Put(Ui.Label("Giám thị mỗi phòng", 10, true));
                    box.Put(staff, 1);
                    tab.Controls.Add(box);
                }

                table.CellValueChanged += (sender, e) =>
                {
                    if (!loading && e.RowIndex >= 0 && e.ColumnIndex > 0)
                    {
                        current.Dirty = true;
                        CheckEdited(table, e.RowIndex, e.ColumnIndex);
                    }
                };
                table.CurrentCellDirtyStateChanged += delegate
                {
                    if (table.IsCurrentCellDirty && table.CurrentCell is DataGridViewCheckBoxCell)
                        table.CommitEdit(DataGridViewDataErrorContexts.Commit);
                };
                table.CellDoubleClick += (sender, e) =>
                {
                    if (e.RowIndex < 0 || e.ColumnIndex <= 0)
                        return;
                    if (table == courses && table.Columns[e.ColumnIndex].Name == "studentIds")
                        EditRoster();
                    else
                        table.BeginEdit(true);
                };
                table.KeyDown += (sender, e) =>
                {
                    if (e.KeyCode == Keys.F4 && table == courses && table.CurrentCell != null)
                    {
                        e.Handled = true;
                        EditRoster();
                    }
                    else if (e.KeyCode == Keys.Delete && e.Control)
                    {
                        e.Handled = true;
                        DeleteRow();
                    }
                };
            }

            staff.ValueChanged += delegate
            {
                if (!loading && current != null)
                    current.Dirty = true;
            };
            var notice = edit.Put(Ui.Table(new[] { -100, 181 }, -100), 0, 2);
            notice.Put(inputHint);
            bulk = notice.Put(Ui.Btn("Điền sĩ số chung", 167, delegate
            {
                FillSizes();
            }), 1);
            bulk.Height = Ui.U(33);
            dashboard = BuildDashboard();
            stage.Put(dashboard);
            courses.EmptyText = "Chọn Dùng dữ liệu mẫu để thử ngay hoặc tải tệp CSV / DIMACS.";
            rooms.EmptyText = "Bấm Thêm dòng để khai báo mã phòng và số chỗ.";
            return body;
        }

        void Hint()
        {
            bulk.Visible = section == 0;
            Counts();
            bulk.Enabled = courses.RowCount > 0;
            InputNotice(new[] { "Phân cách các mã bằng dấu phẩy. Bỏ trống ca nếu môn thi được mọi ca.", "Mỗi ngày từ 2 đến 6 ca. Nhập giờ theo dạng 07:30 và kiểm tra số giám thị có mặt.", "Để trống ca mở phòng để dùng mọi ca. Đánh dấu Phòng máy nếu có máy tính." }[Math.Max(section, 0)], false);
        }

        void InputNotice(string text, bool error)
        {
            inputHint.Text = text;
            hints.SetToolTip(inputHint, text);
            inputHint.ForeColor = error ? Ui.Rust : Ui.Dim;
        }

        void ShowSection(int index)
        {
            if (section >= 0) ActiveSheet().EndEdit();
            section = index;
            stage.SuspendLayout();
            stage.Controls.Clear();
            if (section < 0)
            {
                Counts();
                RefreshDashboard();
                stage.Put(dashboard);
            }
            else
            {
                editorSlot.Controls.Clear();
                editorSlot.Put(sheetViews[section]);
                stage.Put(editor);
                Hint();
            }
            stage.ResumeLayout(true);
            UpdateHeading();
        }

        void Counts()
        {
            int missing = Array.FindIndex(Sheets(), sheet => sheet.RowCount == 0);
            next.Text = missing < 0 ? "&Tiếp tục" : "&Thêm " + Sheets()[missing].Name.ToLowerInvariant();
            next.AccessibleName = next.Text.Replace("&", "");
            next.Symbol = missing < 0 ? "ArrowRight" : "Plus";
            if (section >= 0)
                sheetTitle.Text = "Danh sách " + ActiveSheet().Name.ToLowerInvariant() + "   ·   " + ActiveSheet().RowCount;
        }

        void Remember()
        {
            if (current == null)
                return;
            foreach (var g in Sheets())
                g.EndEdit();
            current.Values = Sheets().Select(g => g.Rows.Cast<DataGridViewRow>().Select(row => row.Cells.Cast<DataGridViewCell>().Select(c => c.Value).ToArray()).ToArray()).ToArray();
            current.Invigilators = (int)staff.Value;
        }

        void SetTerm(Term t, Catalog data)
        {
            Remember();
            loading = true;
            try
            {
                if (!Terms().Contains(t))
                    termBox.Items.Add(t);
                termBox.SelectedItem = t;
                original.Visible = t.hasLegacy;
                foreach (var grid in Sheets())
                    grid.Rows.Clear();
                if (data == null)
                {
                    current = drafts[t.semesterId];
                    for (int i = 0; i < 3; i++)
                        foreach (var row in current.Values[i])
                            Sheets()[i].Rows.Add(row);
                    current.Values = null;
                    staff.Value = current.Invigilators;
                }
                else
                {
                    current = drafts[t.semesterId] = new Draft
                    {
                        Term = t,
                        Version = data.catalogVersion
                    };
                    staff.Value = data.invigilatorsPerRoom;
                    foreach (var s in data.slots)
                        slots.Rows.Add(slots.RowCount + 1, s.slotId, DateTime.ParseExact(s.date, "yyyy-MM-dd", CultureInfo.InvariantCulture).ToString("dd/MM/yyyy"), s.time, s.invigilators, s.maxRooms);
                    foreach (var r in data.rooms)
                        rooms.Rows.Add(rooms.RowCount + 1, r.roomId, r.building, r.capacity, r.lab, Limit(r.availableSlotIds));
                    var roster = data.enrollments.ToLookup(r => r.courseId, r => r.studentId);
                    foreach (var c in data.courses)
                        AddCourse(c, roster[c.courseId]);
                }

                ShowSection(-1);
            }
            finally
            {
                loading = false;
            }
        }

        string Limit(string[] ids)
        {
            if (ids == null)
                return "";
            return ids.Length == slots.RowCount && new HashSet<string>(ids).SetEquals(slots.Rows.Cast<DataGridViewRow>().Select(r => Cell(r, "slotId"))) ? "" : string.Join(", ", ids);
        }

        void AddCourse(Course c, IEnumerable<string> ids)
        {
            courses.Rows.Add(courses.RowCount + 1, c.courseId, c.name, c.enrolled == 0 ? "" : c.enrolled.ToString(), c.lecturer, c.durationMinutes, c.requireLab, Limit(c.allowedSlotIds), string.Join(", ", c.conflictIds ?? new string[0]), string.Join(", ", ids));
        }

        void NewDraft()
        {
            string code = "HK-" + DateTime.Today.Year;
            int suffix = 1;
            while (Terms().Any(term => term.semesterId == code))
                code = "HK-" + DateTime.Today.Year + "-" + (suffix++);
            var t = new Term
            {
                semesterId = code,
                name = "Kỳ thi mới"
            };
            SetTerm(t, Catalog.Fresh(t.semesterId, t.name, false));
        }

        void CreateSemester()
        {
            string code = Ui.Ask(this, "Học kỳ mới", "Mã học kỳ (chữ không dấu và số)", "HK" + DateTime.Today.ToString("yyyy") + "-1");
            if (code == null)
                return;
            if (!ValidCode(code) || Terms().Any(term => term.semesterId == code))
            {
                Ui.Message(this, "Mã trống, không hợp lệ hoặc đã có trong danh sách.");
                return;
            }

            string title = Ui.Ask(this, "Học kỳ mới", "Tên học kỳ", "Học kỳ I · " + DateTime.Today.Year + "–" + (DateTime.Today.Year + 1));
            if (title == null)
                return;
            if (title.Length == 0 || title.Length > 160)
            {
                Ui.Message(this, "Tên cần có từ 1 đến 160 ký tự.");
                return;
            }

            SetTerm(new Term { semesterId = code, name = title }, Catalog.Fresh(code, title, false));
            current.Dirty = true;
            Note("Đã tạo học kỳ. Nhập môn và bổ sung phòng thi.");
        }

        void UseSample()
        {
            int seq = 1;
            while (Terms().Any(t => t.semesterId == "MAU-" + seq))
                seq++;
            var term = new Term
            {
                semesterId = "MAU-" + seq,
                name = "Kỳ thi mẫu"
            };
            SetTerm(term, Catalog.Fresh(term.semesterId, term.name, true));
            Note("Đã mở bộ mẫu riêng. Chọn Tiếp tục để xếp lịch.");
        }

        async Task Original()
        {
            if (!Ui.Confirm(this, "Mở danh mục gốc của học kỳ này? Các thay đổi trên bảng hiện tại sẽ được thay thế."))
                return;
            await Work(async delegate
            {
                var data = await Python.Call("storage", new { action = "catalog", current.Term.semesterId, legacy = true });
                SetTerm(current.Term, data.catalog);
                Note("Đã mở bản gốc. Các lần lưu mới chỉ ghi vào bản WinForms.");
            });
        }

        void AddRow()
        {
            var g = ActiveSheet();
            g.EndEdit();
            loading = true;
            int n = g.RowCount + 1;
            if (g == courses)
                g.Rows.Add(n, "", "", "", "", "90", false, "", "", "");
            else if (g == rooms)
                g.Rows.Add(n, "", "A", "50", false, "");
            else
            {
                DateTime last;
                if (n == 1 || !DateTime.TryParseExact(Cell(g.Rows[n - 2], "date"), "dd/MM/yyyy", CultureInfo.InvariantCulture, DateTimeStyles.None, out last))
                    last = DateTime.Today;
                g.Rows.Add(n, "C" + n, (n % 2 == 1 && n > 1 ? last.AddDays(1) : last).ToString("dd/MM/yyyy"), n % 2 == 1 ? "07:30" : "13:30", "4", "2");
            }

            loading = false;
            current.Dirty = true;
            Hint();
            g.FocusCell(n - 1, g.Columns[1].Name);
            g.BeginEdit(true);
        }

        void DeleteRow()
        {
            var g = ActiveSheet();
            if (g.CurrentRow == null)
                return;
            int n = g.CurrentRow.Index;
            if (!Ui.Confirm(this, "Xóa dòng " + (n + 1) + " trong bảng " + g.Name + "?"))
                return;
            g.CancelEdit();
            g.Rows.RemoveAt(n);
            for (int i = n; i < g.RowCount; i++)
                g.Rows[i].Cells[0].Value = i + 1;
            current.Dirty = true;
            Hint();
        }

        void EditRoster()
        {
            if (courses.CurrentRow == null)
                return;
            courses.EndEdit();
            var row = courses.CurrentRow;
            using (var form = new Form())
            {
                Ui.Window(form, "Danh sách sinh viên · " + Cell(row, "courseId"), 630, 402);
                var main = Ui.Stack(46, -100, 59);
                main.Padding = Ui.Pad(16, 8);
                form.Controls.Add(main);
                main.Put(Ui.Label("Nhập mã sinh viên, cách nhau bằng dấu phẩy hoặc xuống dòng.", 10, true));
                var box = main.Put(new RichTextBox { Font = Ui.Font(11), Dock = DockStyle.Fill, Text = Cell(row, "studentIds"), MaxLength = int.MaxValue, DetectUrls = false, AccessibleName = "Mã sinh viên" }, 0, 1);
                var bottom = main.Put(Ui.Table(new[] { -100, 94, 140 }, -100), 0, 2);
                var count = bottom.Put(Ui.Label(""));
                EventHandler update = delegate
                {
                    count.Text = SplitCodes(box.Text).Length + " mã   ·   Sĩ số " + Cell(row, "enrolled");
                };
                box.TextChanged += update;
                update(null, null);
                form.CancelButton = bottom.Put(Ui.Btn("Hủy", 85, delegate
                {
                    form.DialogResult = DialogResult.Cancel;
                }), 1);
                form.AcceptButton = bottom.Put(Ui.Btn("Cập nhật", 125, delegate
                {
                    form.DialogResult = DialogResult.OK;
                }, "", true), 2);
                if (form.ShowDialog(this) == DialogResult.OK)
                    row.Cells["studentIds"].Value = string.Join(", ", SplitCodes(box.Text));
            }
        }

        void FillSizes()
        {
            courses.EndEdit();
            var missing = courses.Rows.Cast<DataGridViewRow>().Where(r => Cell(r, "enrolled") == "" || Cell(r, "enrolled") == "0").ToArray();
            if (missing.Length == 0)
            {
                Note("Không có môn nào thiếu sĩ số.");
                return;
            }

            string text = Ui.Ask(this, "Điền sĩ số", "Số sinh viên cho " + missing.Length + " môn còn thiếu", "30");
            if (text == null)
                return;
            int n;
            if (!int.TryParse(text, out n) || n <= 0 || n > 1000000)
            {
                Note("Sĩ số cần từ 1 đến 1.000.000.", true);
                return;
            }

            foreach (var row in missing)
                row.Cells["enrolled"].Value = n;
            Note("Đã bổ sung sĩ số cho " + missing.Length + " môn.");
        }

        async Task SaveDraft()
        {
            var catalog = await ReadCatalog();
            await EnsureStorage();
            if (pendingSave != null && pendingDraft == current)
                await SavePending();
            await Python.Call("storage", new { action = "draft", catalog });
            current.Dirty = false;
            Note("Đã lưu dữ liệu của " + catalog.semesterId + " trong MongoDB.");
        }
    }
}
