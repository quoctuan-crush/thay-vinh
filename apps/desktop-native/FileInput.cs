using System;
using System.Drawing;
using System.Windows.Forms;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace ExamDesk
{
    internal partial class MainWindow
    {
        static readonly string[] Headers = {
            "ma_mon,ten_mon,so_sv,giang_vien,thoi_luong,ca_cho_phep,phong_may,dinh",
            "ma_sv,ma_mon,ten_mon",
            "ma_ca,ngay_thi,gio_bat_dau,so_giam_thi,so_phong_toi_da",
            "ma_phong,toa_nha,so_cho,phong_may,ca_mo_phong"
        };

        void SaveBlankCsv(int index)
        {
            using (var d = new SaveFileDialog
            {
                Title = "Lưu mẫu CSV",
                Filter = "Tệp CSV (*.csv)|*.csv",
                DefaultExt = "csv",
                FileName = new[] { "danh-sach-mon", "dang-ky-sinh-vien", "ca-thi", "phong-thi" }[index]
            })
            {
                if (d.ShowDialog(this) != DialogResult.OK) return;
                try
                {
                    File.WriteAllText(d.FileName, Headers[index] + "\r\n", new UTF8Encoding(true));
                    Note("Đã lưu mẫu CSV. Điền dữ liệu dưới hàng tiêu đề rồi nhập tệp vào ExamDesk.");
                }
                catch (Exception ex)
                {
                    Ui.Message(this, ex.Message);
                }
            }
        }

        void PickFiles()
        {
            if (busy) return;
            if (section == Sources) { BrowseFiles(-1); return; }
            ShowSection(Sources);
            Note("Chọn từng ô hoặc thả nhiều tệp để tự phân loại. Có thể nhập tay phần còn thiếu.");
        }

        async void BrowseFiles(int target)
        {
            const string graph = "*.col;*.dimacs;*.dim;*.edge;*.txt";
            using (var d = new OpenFileDialog
            {
                Title = target < 0 ? "Chọn tệp môn, ca, phòng hoặc xung đột" : "Chọn tệp " + UploadNames[target],
                Multiselect = target < 0,
                Filter = target < 0 ? "CSV và DIMACS|*.csv;" + graph :
                    target == 3 ? "Xung đột DIMACS|" + graph : "Tệp CSV|*.csv"
            })
            {
                if (d.ShowDialog(this) == DialogResult.OK) await ImportSelection(d.FileNames, target);
            }
        }

        static void CheckFile(string path)
        {
            if (!File.Exists(path)) throw new IOException("Không tìm thấy tệp " + Path.GetFileName(path) + ".");
            if (new FileInfo(path).Length > 15 * 1024 * 1024)
                throw new IOException(Path.GetFileName(path) + " vượt giới hạn 15 MiB.");
        }

        // A bulk drop is identified by the header, never by the user's filename or drop order.
        static int FileKind(string path)
        {
            string ext = Path.GetExtension(path).ToLowerInvariant();
            if (new[] { ".col", ".dimacs", ".dim", ".edge", ".txt" }.Contains(ext)) return 3;
            if (ext != ".csv") throw new IOException("Chỉ chọn tệp CSV hoặc DIMACS.");
            using (var reader = new StreamReader(path, new UTF8Encoding(false, true)))
            {
                string line;
                while ((line = reader.ReadLine()) != null)
                {
                    if (String.IsNullOrWhiteSpace(line)) continue;
                    var columns = line.Split(',', ';').Select(c => Plain(c.Trim().Trim('"').Trim()).Replace(' ', '_')).ToArray();
                    if (columns.Contains("ma_ca")) return 1;
                    if (columns.Contains("ma_phong")) return 2;
                    if (columns.Any(c => c == "ma_mon" || c == "courseid" || c == "ten_mon")) return 0;
                    break;
                }
            }
            throw new IOException(Path.GetFileName(path) + " cần hàng tiêu đề có ma_mon, ma_ca hoặc ma_phong.");
        }

        static string[] ArrangeFiles(string[] paths, int target = -1)
        {
            if (paths.Length > 4) throw new IOException("Chọn tối đa 3 CSV và 1 DIMACS.");
            var files = new string[4];
            foreach (string path in paths)
            {
                CheckFile(path);
                int kind = FileKind(path);
                if (paths.Length == 1 && target >= 0 && target != kind)
                    throw new IOException("Hãy đặt " + Path.GetFileName(path) + " vào ô " + UploadNames[kind] + ".");
                if (files[kind] != null) throw new IOException("Chỉ chọn một tệp cho ô " + UploadNames[kind] + ".");
                files[kind] = path;
            }
            return files;
        }

        async Task ImportSelection(string[] paths, int target = -1)
        {
            if (busy || paths == null || paths.Length == 0) return;
            if (section != Sources) ShowSection(Sources);
            await Work(async delegate
            {
                var files = await Task.Run(() => ArrangeFiles(paths, target));
                for (int i = 0; i < files.Length; i++)
                    if (files[i] != null) selectedFiles[i] = files[i];
                RefreshFiles();
                Note(selectedFiles[3] != null && selectedFiles[0] == null
                    ? "DIMACS chỉ có xung đột. Chọn thêm CSV môn để có tên và sĩ số."
                    : "Bấm vào ô để đổi tệp. Chọn Nhập để kiểm tra và đưa dữ liệu vào bảng.");
            });
        }

        async Task ApplySelection()
        {
            if (busy || !selectedFiles.Any(p => p != null)) return;
            var sheets = Sheets();
            var changed = Enumerable.Range(0, 3).Where(i => sheets[i].RowCount > 0 &&
                (selectedFiles[i] != null || (i == 0 && selectedFiles[3] != null))).Select(i => sheets[i].Name).ToArray();
            if (changed.Length > 0)
            {
                string warning = selectedFiles[0] == null && selectedFiles[3] != null && courses.RowCount > 0
                    ? "DIMACS không chứa tên môn, sĩ số hay danh sách sinh viên. Hãy chọn thêm CSV môn nếu muốn giữ các thông tin này.\n\n" : "";
                if (!Ui.Confirm(this, warning + "Thay dữ liệu trong bảng " + string.Join(", ", changed) + "? Các bảng khác được giữ nguyên.")) return;
            }
            await Work(() => ImportFiles((string[])selectedFiles.Clone()));
        }

        async Task ImportFiles(string[] ordered)
        {
            Note("Đang đọc và kiểm tra tệp…");
            var contents = await Task.Run(() =>
            {
                var texts = new string[4];
                for (int i = 0; i < ordered.Length; i++)
                {
                    if (ordered[i] == null) continue;
                    CheckFile(ordered[i]);
                    if (FileKind(ordered[i]) != i)
                        throw new IOException("Loại tệp đã thay đổi. Hãy chọn lại " + Path.GetFileName(ordered[i]) + ".");
                    texts[i] = File.ReadAllText(ordered[i], new UTF8Encoding(false, true));
                }
                return texts;
            });
            await ParseText(contents[0], contents[3], contents[1], contents[2]);
        }

        void CheckRetainedSlots(Sheet table, string key, Slot[] times)
        {
            var valid = new System.Collections.Generic.HashSet<string>(times.Select(s => s.slotId));
            foreach (DataGridViewRow row in table.Rows)
            {
                string missing = SplitCodes(Cell(row, key)).FirstOrDefault(id => !valid.Contains(id));
                if (missing != null)
                    throw new IOException("Ca " + missing + " đang dùng ở " + table.Name + ", dòng " + (row.Index + 1) + ". Bổ sung ca hoặc nhập lại bảng này cùng lúc.");
            }
        }

        async Task ParseText(string csv, string dimacs, string slotCsv = null, string roomCsv = null)
        {
            var firstInput = current.Configured ? null : Catalog.Fresh();
            var times = slotCsv != null ? null : firstInput != null ? firstInput.slots : ReadSlots();
            bool hasCourses = csv != null || dimacs != null;
            Reply data;
            for (;;)
            {
                try
                {
                    data = await Python.Call("intake", new { action = "parse", csv, dimacs, slotCsv, roomCsv, slots = times });
                    break;
                }
                catch (InputIssue issue)
                {
                    var e = issue.Error;
                    string[] sources = { "CSV", "Ca thi", "Phòng thi", "DIMACS" };
                    int which = Array.IndexOf(sources, e.source);
                    if (which < 0) throw;
                    var originals = new[] { csv, slotCsv, roomCsv, dimacs };
                    string fixedText = Correct(e, originals[which]);
                    if (fixedText == null)
                    {
                        Note("Đã hủy nhập. Các bảng hiện tại được giữ nguyên.");
                        return;
                    }
                    if (which == 0) csv = fixedText;
                    else if (which == 1) slotCsv = fixedText;
                    else if (which == 2) roomCsv = fixedText;
                    else dimacs = fixedText;
                }
            }

            // Validate all files against the same slots before touching any editable grid.
            if (data.slots != null)
            {
                if (!hasCourses) CheckRetainedSlots(courses, "allowedSlotIds", data.slots);
                if (data.rooms == null) CheckRetainedSlots(rooms, "availableSlotIds", data.slots);
            }
            if (firstInput != null) Populate(firstInput);
            loading = true;
            try
            {
                if (data.slots != null) ReplaceSlots(data.slots);
                if (data.rooms != null)
                {
                    rooms.Rows.Clear();
                    foreach (var room in data.rooms)
                        rooms.Rows.Add(rooms.RowCount + 1, room.roomId, room.building, room.capacity, room.lab, Limit(room.availableSlotIds));
                }
                if (hasCourses)
                {
                    courses.Rows.Clear();
                    foreach (var row in data.rows) AddCourse(row, row.studentIds);
                }
                Array.Clear(selectedFiles, 0, selectedFiles.Length);
                MarkEdited();
            }
            finally { loading = false; }
            ShowSection(hasCourses ? 0 : data.slots != null ? 1 : 2);
            int missing = Array.FindIndex(data.rows, c => c.enrolled == 0);
            if (missing >= 0)
            {
                InputError(new Reply { line = missing + 1, field = "enrolled", message = "DIMACS thiếu sĩ số. Chọn thêm CSV môn hoặc bấm Điền sĩ số chung." });
                return;
            }
            string counts = courses.RowCount + " môn  ·  " + slots.RowCount + " ca  ·  " + rooms.RowCount + " phòng. ";
            Note(counts + (courses.RowCount == 0 ? "Bổ sung môn thi." : rooms.RowCount == 0
                ? "Bổ sung phòng thi." : firstInput != null && data.slots == null ? "Kiểm tra hai ca mặc định." : "Chọn Tiếp tục để kiểm tra lịch."));
        }

        string Correct(Reply problem, string text)
        {
            using (var form = new Form())
            {
                Ui.Window(form, "Sửa dữ liệu " + problem.source, 795, 430);
                form.MinimumSize = new Size(Ui.U(560), Ui.U(330));
                var body = Ui.Stack(57, -100, 60);
                form.Controls.Add(body);
                body.Padding = Ui.Pad(16, 8);
                body.Put(Ui.Label("Dòng " + problem.line + "   ·   " + problem.message, 10, true, Ui.Rust));
                var editor = body.Put(new RichTextBox { Font = new Font("Consolas", 11), Dock = DockStyle.Fill, WordWrap = false, DetectUrls = false, Text = text, MaxLength = Int32.MaxValue, HideSelection = false, AccessibleName = "Nội dung tệp" }, 0, 1);
                int line = Math.Min(Math.Max(0, problem.line - 1), Math.Max(0, editor.Lines.Length - 1));
                if (editor.Lines.Length > 0)
                    editor.Select(editor.GetFirstCharIndexFromLine(line), editor.Lines[line].Length);
                form.Shown += delegate
                {
                    editor.Focus();
                    editor.ScrollToCaret();
                };
                var bar = body.Put(Ui.Table(new[] { -100, 95, 155 }, -100), 0, 2);
                bar.Put(Ui.Label("Sửa trên bản tạm. Tệp gốc được giữ nguyên.", 9.5f, false, Ui.Dim));
                form.CancelButton = bar.Put(Ui.Btn("Hủy", 86, delegate
                {
                    form.DialogResult = DialogResult.Cancel;
                }), 1);
                form.AcceptButton = bar.Put(Ui.Btn("Kiểm tra lại", 143, delegate
                {
                    form.DialogResult = DialogResult.OK;
                }, "", true), 2);
                return form.ShowDialog(this) == DialogResult.OK ? editor.Text : null;
            }
        }
    }
}
