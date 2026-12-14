using System;
using System.Windows.Forms;
using System.Drawing;
using System.Collections.Generic;
using System.Linq;
using System.Globalization;
using System.Text.RegularExpressions;

namespace ExamDesk
{
    internal partial class MainWindow
    {
        // Exactly one in-memory input set. Only a solver run creates a history record.
        const int Home = -2, Sources = -1;
        sealed class Draft
        {
            public Config Options = new Config();
            public int ChangeId;
            public bool Configured, Dirty;
        }

        Draft current = new Draft();
        int lastSheet;
        readonly ActionButton[] tabs = new ActionButton[3];
        ActionButton manual, deleteRow, sheetAction;
        readonly Sheet courses = new Sheet("Môn thi", true), slots = new Sheet("Ca thi", true), rooms = new Sheet("Phòng thi", true);
        readonly TableLayoutPanel stage = Ui.Stack(-100), editorSlot = Ui.Stack(-100);
        readonly Control[] sheetViews = new Control[3];
        Control editor, dashboard;
        int section = Home;
        readonly Label inputHint = Ui.Label("", 9.5f, false, Ui.Dim);
        readonly NumericUpDown staff = Ui.Number("Giám thị mỗi phòng", 1, 1000000, 2);
        ActionButton bulk;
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
            var edit = Ui.Stack(57, 52, -100, 49);
            editor = Ui.Paper(edit, 19, 13);
            var tools = edit.Put(Ui.Table(new[] { 125, 117, 135, -100, 130, 117, 108 }, -100));
            for (int i = 0; i < 3; i++)
            {
                int index = i;
                tabs[i] = tools.Put(Ui.Link(Sheets()[i].Name, new[] { 120, 112, 130 }[i],
                    delegate { ShowSection(index); Note(""); }), i);
            }
            tools.Put(Ui.Link("Nhập tệp", 121, delegate { PickFiles(); }, "Upload"), 4);
            tools.Put(Ui.Btn("Thêm &dòng", 116, delegate { AddRow(); }, "Plus"), 5);
            deleteRow = tools.Put(Ui.Link("&Xóa dòng", 105, delegate { DeleteRow(); }, "Trash2"), 6);
            edit.Put(BuildFindRow(), 0, 1);
            edit.Put(editorSlot, 0, 2);
            courses.Add("courseId", "Mã môn", 84);
            courses.Add("name", "Tên môn thi", 146, true);
            courses.Add("enrolled", "Sĩ số", 64);
            courses.Add("lecturer", "Giảng viên", 127);
            courses.Add("durationMinutes", "Số phút", 86);
            courses.Add("requireLab", "Máy tính", 85, false, true);
            courses.Add("allowedSlotIds", "Ca cho phép", 118);
            courses.Add("conflictIds", "Môn khác ca", 120);
            courses.Add("studentIds", "Mã sinh viên", 150);
            courses.Columns["studentIds"].ToolTipText = "Bấm F4 để sửa danh sách. Sĩ số tự cập nhật khi có đủ mã hợp lệ.";
            courses.Columns["enrolled"].ToolTipText = "Nhập số lượng hoặc dùng danh sách mã sinh viên để tính tự động.";
            courses.Columns["requireLab"].ToolTipText = "Chỉ chọn nếu môn thi bắt buộc dùng phòng máy.";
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
                if (table == courses) table.Columns["courseId"].Frozen = true;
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
                        MarkEdited();
                        if (table == courses && table.Columns[e.ColumnIndex].Name == "studentIds")
                            UpdateHeadcount(table.Rows[e.RowIndex]);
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
                if (!loading)
                {
                    MarkEdited();
                    if (section == 1) DescribeSheet();
                }
            };
            var notice = edit.Put(Ui.Table(new[] { -100, 181 }, -100), 0, 3);
            notice.Put(inputHint);
            bulk = notice.Put(Ui.Btn("Điền sĩ số chung", 167, delegate
            {
                FillSizes();
            }), 1);
            bulk.Height = Ui.U(33);
            BuildSources();
            dashboard = BuildDashboard();
            stage.Put(dashboard);
            courses.EmptyText = "Bấm Thêm dòng để nhập môn hoặc Nhập tệp để mở CSV / DIMACS.";
            rooms.EmptyText = "Bấm Thêm dòng để khai báo mã phòng và số chỗ.";
            return stage;
        }

        void Hint()
        {
            bulk.Visible = section == 0 && courses.Rows.Cast<DataGridViewRow>().Any(r => Cell(r, "enrolled") == "" || Cell(r, "enrolled") == "0");
            Counts();
            bulk.Enabled = courses.RowCount > 0;
            sheetAction.Visible = section == 1 || section == 0 && courses.RowCount > 0;
            sheetAction.Text = sheetAction.AccessibleName = section == 1 ? "Tạo nhanh ca" : "Sinh viên (F4)";
            sheetAction.Symbol = section == 1 ? "CalendarPlus" : "Users";
            sheetAction.Invalidate();
            InputNotice(new[] { "F4 để nhập mã sinh viên và tự tính sĩ số. Để trống ca nếu được thi mọi ca.", "Tạo nhanh ca cho nhiều ngày hoặc thêm từng dòng. Mỗi ngày từ 2 đến 6 ca.", "Để trống ca mở phòng để dùng mọi ca. Đánh dấu Phòng máy nếu có máy tính." }[Math.Max(section, 0)], false);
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
            if (section != index) findRow.Clear();
            section = index;
            stage.SuspendLayout();
            stage.Controls.Clear();
            if (index == Home)
            {
                RefreshDashboard();
                stage.Put(dashboard);
            }
            else if (index == Sources)
            {
                RefreshFiles();
                stage.Put(sources);
            }
            else
            {
                lastSheet = index;
                editorSlot.Controls.Clear();
                editorSlot.Put(sheetViews[index]);
                stage.Put(editor);
                Hint();
            }
            stage.ResumeLayout(true);
            if (page != 0) Go(0);
            else UpdateHeading();
        }

        void OpenSheet(int index)
        {
            if (busy) return;
            if (!current.Configured) Populate(Catalog.Fresh());
            ShowSection(index);
            Note("");
            if (ActiveSheet().RowCount == 0)
            {
                // A blank course or room offered on first visit is just a
                // placeholder. CellValueChanged tracks the first real edit.
                AddRow(placeholder: index == 0 || index == 2);
                Note(index == 0 ? "Điền mã môn, tên môn và sĩ số. Có thể chỉnh ca trong mục Ca thi." :
                    index == 1 ? "Nhập tối thiểu hai ca trong một ngày." :
                    "Điền mã phòng, tòa nhà và sức chứa. Để trống ca mở phòng nếu dùng được mọi ca.");
            }
        }

        void OpenEditor(int index)
        {
            if (busy) return;
            ShowSection(current.Configured ? index : Sources);
            Note("");
        }

        void Counts()
        {
            var sheets = Sheets();
            for (int i = 0; i < tabs.Length; i++)
            {
                tabs[i].Text = sheets[i].Name + "  (" + sheets[i].RowCount + ")";
                tabs[i].AccessibleName = tabs[i].Text;
                tabs[i].Active = section == i;
                tabs[i].Invalidate();
            }
            deleteRow.Enabled = ActiveSheet().RowCount > 0;
            if (next != null)
            {
                var missing = sheets.FirstOrDefault(s => s.RowCount == 0);
                next.Text = next.AccessibleName = missing == null ? "Tiếp tục" : "Thêm " + missing.Name.ToLowerInvariant();
                next.Invalidate();
            }
            if (section >= 0) DescribeSheet();
        }

        void MarkEdited()
        {
            current.Dirty = true;
            current.ChangeId++;
            if (activeRun != null) { ClearOutcome(); UpdateHeading(); }
            badInput = null;
        }

        void Populate(Catalog data)
        {
            if (data == null) Array.Clear(selectedFiles, 0, selectedFiles.Length);
            findRow.Clear();
            loading = true;
            try
            {
                foreach (var grid in Sheets())
                {
                    grid.CancelEdit();
                    grid.Rows.Clear();
                }
                current = new Draft { Configured = data != null };
                lastSheet = 0;
                prepared = null;
                badInput = null;
                ClearOutcome();
                staff.Value = data == null ? 2 : data.invigilatorsPerRoom;
                if (data == null) return;
                foreach (var slot in data.slots)
                    slots.Rows.Add(slots.RowCount + 1, slot.slotId, slot.DayLabel(), slot.time, slot.invigilators, slot.maxRooms);
                foreach (var room in data.rooms)
                    rooms.Rows.Add(rooms.RowCount + 1, room.roomId, room.building, room.capacity, room.lab, Limit(room.availableSlotIds));
                var roster = data.enrollments.ToLookup(r => r.courseId, r => r.studentId);
                foreach (var course in data.courses) AddCourse(course, roster[course.courseId]);
            }
            finally { loading = false; }
        }

        void NewRun()
        {
            if (busy) return;
            if (section >= 0) ActiveSheet().EndEdit();
            if (current.Dirty && !Ui.Confirm(this, "Bỏ dữ liệu đang nhập để thiết lập lần chạy mới? Lịch sử đã lưu vẫn được giữ nguyên.")) return;
            Populate(null);
            ShowSection(Sources);
            Note("");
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

        void AddRow(bool placeholder = false)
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
                var used = new HashSet<string>(g.Rows.Cast<DataGridViewRow>().Select(r => Cell(r, "slotId")));
                int code = n;
                while (used.Contains("C" + code)) code++;
                var day = last.ToString("dd/MM/yyyy", CultureInfo.InvariantCulture);
                int count = g.Rows.Cast<DataGridViewRow>().Count(r => Cell(r, "date") == day);
                if (count >= 2 && last < DateTime.MaxValue.Date)
                    day = last.AddDays(1).ToString("dd/MM/yyyy", CultureInfo.InvariantCulture);
                g.Rows.Add(n, "C" + code, day, count == 1 ? "13:30" : "07:30", "4", "2");
            }

            loading = false;
            if (!placeholder) MarkEdited();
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
            MarkEdited();
            Hint();
        }

        void UpdateHeadcount(DataGridViewRow row)
        {
            string[] ids = SplitCodes(Cell(row, "studentIds"));
            if (ids.Length == 0 || ids.Any(id => !ValidCode(id)) || ids.Distinct().Count() != ids.Length)
                return;
            loading = true;
            try
            {
                row.Cells["enrolled"].Value = ids.Length.ToString(CultureInfo.InvariantCulture);
                Mark(row.Cells["enrolled"], null);
            }
            finally { loading = false; }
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
                var updateList = bottom.Put(Ui.Btn("Cập nhật", 125, delegate
                {
                    form.DialogResult = DialogResult.OK;
                }, "", true), 2);
                form.AcceptButton = updateList;
                EventHandler update = delegate
                {
                    var ids = SplitCodes(box.Text);
                    var invalid = ids.FirstOrDefault(id => !ValidCode(id));
                    var duplicate = ids.GroupBy(x => x).FirstOrDefault(g => g.Count() > 1);
                    updateList.Enabled = invalid == null && duplicate == null;
                    count.ForeColor = updateList.Enabled ? Ui.Green : Ui.Rust;
                    count.Text = invalid != null ? "Kiểm tra mã " + invalid :
                        duplicate != null ? "Mã bị lặp   ·   " + duplicate.Key :
                        ids.Length == 0 ? "Để trống sẽ giữ sĩ số đã nhập." : "Sĩ số tự tính   ·   " + ids.Length + " sinh viên";
                };
                box.TextChanged += update;
                update(null, null);
                form.CancelButton = bottom.Put(Ui.Btn("Hủy", 85, delegate
                {
                    form.DialogResult = DialogResult.Cancel;
                }), 1);
                if (form.ShowDialog(this) == DialogResult.OK)
                {
                    row.Cells["studentIds"].Value = string.Join(", ", SplitCodes(box.Text));
                    UpdateHeadcount(row);
                    Hint();
                }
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
    }
}
