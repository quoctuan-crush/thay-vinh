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
        void Template()
        {
            using (var d = new SaveFileDialog
            {
                Title = "Chọn loại tệp mẫu",
                Filter = "Danh sách môn (*.csv)|*.csv|Đăng ký sinh viên (*.csv)|*.csv|Xung đột DIMACS (*.col)|*.col",
                FileName = "du-lieu-mau"
            })
            {
                if (d.ShowDialog(this) != DialogResult.OK)
                    return;
                var values = new[]
                {
                    "ma_mon,ten_mon,so_sv,giang_vien,thoi_luong,ca_cho_phep,phong_may,dinh\r\nMATH,Toán,25,Nguyễn Minh,90,,0,1\r\nWEB,Lập trình Web,32,Trần Huy,60,,0,2",
                    "ma_sv,ma_mon,ten_mon\r\nSV01,MATH,Toán\r\nSV02,MATH,Toán\r\nSV02,WEB,Lập trình Web\r\nSV03,WEB,Lập trình Web",
                    "c Hai môn phải thi khác ca\r\np edge 2 1\r\ne 1 2"
                };
                try
                {
                    File.WriteAllText(d.FileName, values[d.FilterIndex - 1] + "\r\n", new UTF8Encoding(d.FilterIndex != 3));
                    Note("Đã tạo " + d.FileName);
                }
                catch (Exception ex)
                {
                    Ui.Message(this, ex.Message);
                }
            }
        }

        async void PickFiles()
        {
            using (var d = new OpenFileDialog
            {
                Title = "Chọn CSV, DIMACS hoặc giữ Ctrl để chọn cả hai",
                Multiselect = true,
                Filter = "CSV và DIMACS|*.csv;*.col;*.dimacs;*.dim;*.edge;*.txt|Danh sách CSV|*.csv|Đồ thị DIMACS|*.col;*.dimacs;*.dim;*.edge;*.txt"
            })
            {
                if (d.ShowDialog(this) != DialogResult.OK)
                    return;
                if (courses.RowCount > 0 && !Ui.Confirm(this, "Thay các môn đang hiển thị bằng dữ liệu tệp? Ca và phòng được giữ lại. Lịch sử không đổi."))
                    return;
                await Work(() => ImportFiles(d.FileNames));
            }
        }

        async Task ImportFiles(string[] paths)
        {
            string csv = null, dimacs = null;
            foreach (string file in paths)
            {
                bool sheet = Path.GetExtension(file).ToLowerInvariant() == ".csv";
                if ((sheet ? csv : dimacs) != null)
                    throw new Exception("Chọn tối đa một CSV và một DIMACS cùng lúc.");
                if (new FileInfo(file).Length > 15 * 1024 * 1024)
                    throw new Exception("Mỗi tệp tối đa 15 MiB.");
                string text;
                try
                {
                    text = await Task.Run(() => File.ReadAllText(file, new UTF8Encoding(false, true)));
                }
                catch (DecoderFallbackException)
                {
                    throw new Exception("Tệp không đúng bảng mã. Lưu lại ở dạng UTF-8.");
                }

                if (sheet)
                    csv = text;
                else
                    dimacs = text;
            }

            await ParseText(csv, dimacs);
        }

        async Task ParseText(string csv, string dimacs)
        {
            Note("Đang đọc dữ liệu…");
            // Keep the source picker intact if the user cancels a malformed file.
            Catalog firstInput = current.Configured ? null : Catalog.Fresh(false);
            var times = firstInput != null ? firstInput.slots : ReadSlots();
            for (;;)
            {
                try
                {
                    var data = await Python.Call("intake", new { action = "parse", csv, dimacs, slots = times });
                    if (firstInput != null) Populate(firstInput);
                    loading = true;
                    try
                    {
                        courses.Rows.Clear();
                        foreach (var row in data.rows)
                            AddCourse(row, row.studentIds);
                        MarkEdited();
                        ShowSection(0);
                    }
                    finally
                    {
                        loading = false;
                    }

                    int missing = Array.FindIndex(data.rows, c => c.enrolled == 0);
                    if (missing >= 0)
                        InputError(new Reply { line = missing + 1, field = "enrolled", message = "DIMACS thiếu sĩ số. Điền từng môn hoặc bấm Điền sĩ số chung." });
                    Note("Đã nhập " + data.rows.Length + " môn. " +
                        (rooms.RowCount == 0 ? "Chọn Phòng thi để bổ sung chỗ ngồi." : "Kiểm tra thông tin rồi chọn Tiếp tục."));
                    return;
                }
                catch (InputIssue issue)
                {
                    var e = issue.Error;
                    bool csvError = String.Equals(e.source, "CSV", StringComparison.OrdinalIgnoreCase);
                    if (!csvError && !String.Equals(e.source, "DIMACS", StringComparison.OrdinalIgnoreCase))
                        throw;
                    string fixedText = Correct(e, csvError ? csv : dimacs);
                    if (fixedText == null)
                    {
                        Note("Đã bỏ lần nhập tệp. Bảng hiện tại được giữ nguyên.");
                        return;
                    }

                    if (csvError)
                        csv = fixedText;
                    else
                        dimacs = fixedText;
                }
            }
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
