using System;
using System.Linq;
using System.Collections.Generic;
using System.Globalization;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Drawing;

namespace ExamDesk
{
    internal partial class MainWindow
    {
        static bool ValidCode(string v)
        {
            return Regex.IsMatch(v, @"^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}$");
        }

        static int Number(string v, int min, int max)
        {
            int n;
            return int.TryParse(v, NumberStyles.None, CultureInfo.InvariantCulture, out n) && n >= min && n <= max ? n : -1;
        }

        string Problem(Sheet table, DataGridViewRow row, string key)
        {
            string v = Cell(row, key);
            DateTime d;
            switch (key)
            {
                case "courseId":
                case "slotId":
                case "roomId":
                    if (!ValidCode(v))
                        return "Dùng chữ không dấu, số, dấu chấm, gạch ngang hoặc gạch dưới. Mã phải bắt đầu bằng chữ hoặc số.";
                    if (table.Rows.Cast<DataGridViewRow>().Any(r => r != row && Cell(r, key) == v))
                        return "Mã " + v + " bị trùng.";
                    break;
                case "building":
                case "name":
                    if (v.Length < 1 || v.Length > 160)
                        return "Tên cần có từ 1 đến 160 ký tự.";
                    break;
                case "durationMinutes":
                    if (v != "" && Number(v, 1, 600) < 0)
                        return "Thời lượng từ 1 đến 600 phút.";
                    break;
                case "enrolled":
                    if (Cell(row, "studentIds") != "" && SplitCodes(Cell(row, "studentIds")).Length != Number(v, 1, 1000000))
                        return "Sĩ số phải khớp danh sách sinh viên. Bấm F4 để cập nhật danh sách.";
                    goto case "capacity";
                case "maxRooms":
                case "capacity":
                    if (Number(v, 1, 1000000) < 0)
                        return "Nhập số nguyên từ 1 đến 1.000.000.";
                    break;
                case "invigilators":
                    if (Number(v, 0, 1000000) < 0)
                        return "Nhập số giám thị từ 0 đến 1.000.000.";
                    break;
                case "date":
                    if (!DateTime.TryParseExact(v, "dd/MM/yyyy", CultureInfo.InvariantCulture, DateTimeStyles.None, out d))
                        return "Ngày không hợp lệ. Ví dụ 21/12/2026.";
                    break;
                case "time":
                    if (!DateTime.TryParseExact(v, "HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out d))
                        return "Nhập giờ 24 tiếng, ví dụ 07:30.";
                    break;
                case "allowedSlotIds":
                case "availableSlotIds":
                    var keys = SplitCodes(v);
                    if (keys.Length != keys.Distinct().Count())
                        return "Có mã ca lặp lại.";
                    string invalid = keys.FirstOrDefault(k => !slots.Rows.Cast<DataGridViewRow>().Any(r => Cell(r, "slotId") == k));
                    if (invalid != null)
                        return "Chưa có ca " + invalid + " trong bảng Ca thi.";
                    break;
                case "conflictIds":
                case "studentIds":
                    var codes = SplitCodes(v);
                    if (codes.Any(k => !ValidCode(k)) || codes.Distinct().Count() != codes.Length)
                        return "Kiểm tra mã trùng hoặc sai định dạng.";
                    if (key == "conflictIds" && codes.Contains(Cell(row, "courseId")))
                        return "Môn không thể xung đột với chính nó.";
                    if (key == "studentIds" && codes.Length != 0 && codes.Length != Number(Cell(row, "enrolled"), 1, 1000000))
                        return "Cần đủ mã sinh viên theo sĩ số, hoặc để trống nếu chỉ có sĩ số.";
                    break;
            }

            return null;
        }

        static string[] SplitCodes(string v)
        {
            return Regex.Split(v, @"[\s,|;]+").Where(x => x != "").ToArray();
        }

        void CheckEdited(Sheet table, int index, int column)
        {
            var row = table.Rows[index];
            var cell = row.Cells[column];
            var error = Problem(table, row, table.Columns[column].Name);
            Mark(cell, error);
            Hint();
            if (error != null)
                InputNotice("Dòng " + (index + 1) + " · " + table.Columns[column].HeaderText + " — " + error, true);
        }

        void Mark(DataGridViewCell cell, string error)
        {
            cell.ErrorText = error ?? "";
            cell.Style.BackColor = error == null ? Color.Empty : Color.MistyRose;
            cell.Style.SelectionBackColor = error == null ? Color.Empty : Color.FromArgb(255, 218, 202);
        }

        void InputError(Reply issue)
        {
            var table = issue.source == "rooms" ? rooms : issue.source == "slots" ? slots : courses;
            ShowSection(Array.IndexOf(Sheets(), table));
            string prefix = issue.line > 0 ? "Dòng " + issue.line + " · " : "";
            if (issue.line >= 1 && issue.line <= table.RowCount && table.Columns.Contains(issue.field ?? ""))
            {
                table.FocusCell(issue.line - 1, issue.field);
                Mark(table.CurrentCell, issue.message);
                prefix += table.Columns[issue.field].HeaderText + " — ";
            }

            InputNotice(prefix + issue.message, true);
            Note("Kiểm tra bảng " + table.Name + " rồi thử lại.", true);
        }

        InputIssue Bad(Sheet table, int row, string field, string message)
        {
            return new InputIssue(new Reply { source = table == slots ? "slots" : table == rooms ? "rooms" : "grid", field = field, line = row + 1, message = message });
        }

        void CheckSheet(Sheet g)
        {
            if (g.RowCount == 0)
                throw Bad(g, -1, "", "Chưa có dữ liệu. Bấm Thêm dòng trong bảng " + g.Name + ".");
            foreach (DataGridViewRow row in g.Rows)
                foreach (DataGridViewColumn col in g.Columns)
                {
                    var error = Problem(g, row, col.Name);
                    if (error != null)
                        throw Bad(g, row.Index, col.Name, error);
                    if (row.Cells[col.Name].ErrorText != "")
                        Mark(row.Cells[col.Name], null);
                }
        }

        Slot[] ReadSlots()
        {
            slots.EndEdit();
            CheckSheet(slots);
            var all = new List<Slot>();
            foreach (DataGridViewRow row in slots.Rows)
            {
                var date = DateTime.ParseExact(Cell(row, "date"), "dd/MM/yyyy", CultureInfo.InvariantCulture).ToString("yyyy-MM-dd");
                var time = Cell(row, "time");
                if (all.Any(s => s.date == date && s.time == time))
                    throw Bad(slots, row.Index, "time", "Đã có một ca vào ngày và giờ này.");
                all.Add(new Slot { slotId = Cell(row, "slotId"), date = date, time = time, maxRooms = int.Parse(Cell(row, "maxRooms")), invigilators = int.Parse(Cell(row, "invigilators")) });
            }

            foreach (var g in all.GroupBy(s => s.date))
                if (g.Count() < 2 || g.Count() > 6)
                    throw Bad(slots, all.IndexOf(g.First()), "date", "Mỗi ngày cần từ 2 đến 6 ca thi.");
            return all.OrderBy(s => s.date).ThenBy(s => s.time).ToArray();
        }

        async Task<Catalog> ReadCatalog()
        {
            Note("Đang kiểm tra dữ liệu…");
            foreach (var g in Sheets())
                g.EndEdit();
            var times = ReadSlots();
            string[] all = times.Select(s => s.slotId).ToArray();
            var rows = courses.Rows.Cast<DataGridViewRow>().Select(r => new { courseId = Cell(r, "courseId"), name = Cell(r, "name"), lecturer = Cell(r, "lecturer"), enrolled = Cell(r, "enrolled"), studentIds = Cell(r, "studentIds"), durationMinutes = Cell(r, "durationMinutes"), allowedSlotIds = Cell(r, "allowedSlotIds"), conflictIds = Cell(r, "conflictIds"), requireLab = Checked(r, "requireLab") }).ToArray();
            if (rows.Length == 0)
                throw Bad(courses, -1, "", "Tải tệp CSV / DIMACS hoặc thêm ít nhất một môn thi.");
            var data = await Python.Call("intake", new { action = "validate", slots = times, rows });
            CheckSheet(rooms);
            var c = new Catalog
            {
                slots = times,
                invigilatorsPerRoom = (int)staff.Value
            };
            c.rooms = rooms.Rows.Cast<DataGridViewRow>().Select(r => new Room { roomId = Cell(r, "roomId"), building = Cell(r, "building"), capacity = int.Parse(Cell(r, "capacity")), lab = Checked(r, "lab"), availableSlotIds = Cell(r, "availableSlotIds") == "" ? all : SplitCodes(Cell(r, "availableSlotIds")) }).ToArray();
            c.courses = data.rows.Select(x => new Course { courseId = x.courseId, name = x.name, lecturer = x.lecturer, durationMinutes = x.durationMinutes, allowedSlotIds = x.allowedSlotIds, enrolled = x.enrolled, requireLab = x.requireLab, conflictIds = x.conflictIds }).ToArray();
            c.enrollments = data.rows.SelectMany(x => x.studentIds.Select(id => new Registration { courseId = x.courseId, studentId = id })).ToArray();
            badInput = null;
            Hint();
            return c;
        }
    }
}
