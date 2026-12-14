using System;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace ExamDesk
{
    internal static class Program
    {
        public static void Prepare()
        {
            var root = new DirectoryInfo(AppDomain.CurrentDomain.BaseDirectory);
            while (root != null && !File.Exists(Path.Combine(root.FullName, @"apps\desktop-native\python\solve.py")))
                root = root.Parent;
            if (root == null)
                throw new Exception("Không tìm thấy thư mục dự án. Hãy mở bằng Khoi-dong.cmd.");
            Environment.CurrentDirectory = root.FullName;
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            using (var g = Graphics.FromHwnd(IntPtr.Zero))
                Ui.Dpi = g.DpiX;
        }

        [STAThread]
        public static void Main(string[] args)
        {
            try
            {
                Prepare();
                bool owner;
                using (var instance = new Mutex(true, @"Local\ExamDesk.Native.Instance", out owner))
                using (var show = new EventWaitHandle(false, EventResetMode.AutoReset, @"Local\ExamDesk.Native.Show"))
                using (var stop = new EventWaitHandle(false, EventResetMode.AutoReset, @"Local\ExamDesk.Native.Stop"))
                {
                    if (args.Contains("--close"))
                    {
                        if (!owner)
                            stop.Set();
                        return;
                    }

                    if (!owner)
                    {
                        show.Set();
                        return;
                    }

                    using (var app = new MainWindow())
                    using (var events = new System.Windows.Forms.Timer
                    {
                        Interval = 350
                    })
                    {
                        events.Tick += delegate
                        {
                            if (show.WaitOne(0))
                            {
                                if (app.WindowState == FormWindowState.Minimized)
                                    app.WindowState = FormWindowState.Normal;
                                app.Activate();
                            }

                            if (stop.WaitOne(0) && app.Enabled)
                                app.Close();
                        };
                        events.Start();
                        Application.Run(app);
                    }
                }
            }
            catch (Exception ex)
            {
                Ui.Message(null, ex.Message);
            }
        }
    }

    internal partial class MainWindow : Form
    {
        readonly Steps steps = new Steps();
        readonly TableLayoutPanel pages = Ui.Stack(-100);
        readonly Control[] screens = new Control[3];
        readonly Label status = Ui.Label("Đang mở dữ liệu học kỳ…", 9.5f, false, Ui.Dim);
        readonly ActionButton history, back, next, start, export, retry;
        readonly TableLayoutPanel footer;
        int page, mongoPid;
        bool busy, ready, closing, exitAllowed;
        Catalog prepared;
        CancellationTokenSource solving;
        object pendingSave;
        Draft pendingDraft;
        int pendingRevision;
        public MainWindow()
        {
            Ui.Window(this, "ExamDesk  ·  Xếp lịch thi", 1210, 768);
            ShowInTaskbar = true;
            MaximizeBox = true;
            MinimizeBox = true;
            StartPosition = FormStartPosition.CenterScreen;
            var work = Screen.PrimaryScreen.WorkingArea;
            MinimumSize = new Size(Math.Min(work.Width, Ui.U(975)), Math.Min(work.Height, Ui.U(620)));
            if (Height > work.Height || Width > work.Width)
                WindowState = FormWindowState.Maximized;
            // Small displays can still reach all commands at high Windows scaling.
            AutoScroll = true;
            var root = Ui.Stack(74, -100, 72);
            root.MinimumSize = new Size(Ui.U(942), Ui.U(534));
            root.Dock = DockStyle.None;
            Controls.Add(root);
            Action fit = delegate
            {
                root.Size = new Size(Math.Max(root.MinimumSize.Width, ClientSize.Width), Math.Max(root.MinimumSize.Height, ClientSize.Height));
            };
            ClientSizeChanged += delegate
            {
                fit();
            };
            fit();
            var head = root.Put(Ui.Table(new[] { -100, 122 }, -100));
            head.BackColor = Color.White;
            head.Padding = Ui.Pad(23, 0);
            head.Put(steps);
            history = head.Put(Ui.Btn("Lịch &sử", 116, async delegate
            {
                await OpenHistory();
            }, "\uE81C"), 1);
            root.Put(pages, 0, 1);
            pages.Padding = Ui.Pad(26, 14);
            screens[0] = BuildInput();
            screens[1] = BuildReview();
            screens[2] = BuildResults();
            footer = root.Put(Ui.Table(new[] { 147, -100, 135, 225 }, -100), 0, 2);
            footer.Padding = Ui.Pad(20, 0);
            footer.BackColor = Color.White;
            back = footer.Put(Ui.Btn("&Quay lại", 135, async delegate
            {
                if (page == 0)
                {
                    await Work(SaveDraft);
                    return;
                }

                Go(page == 2 && fromHistory ? 0 : page - 1);
                Note("Dữ liệu đang nhập được giữ nguyên.");
                if (page == 0 && badInput != null)
                    InputError(badInput);
            }, "\uE72B"));
            footer.Put(status, 1);
            retry = footer.Put(Ui.Btn("Thử lưu lại", 124, async delegate
            {
                await Work(SavePending);
            }), 2);
            next = Ui.Btn("&Tiếp tục", 204, async delegate
            {
                await Work(async delegate
                {
                    prepared = await ReadCatalog();
                    Review();
                    Go(1);
                    Note("Kiểm tra số liệu trước khi bắt đầu.");
                });
            }, "\uE72A", true);
            start = Ui.Btn("&Bắt đầu xếp lịch", 204, async delegate
            {
                await Work(RunSchedule);
            }, "\uE768", true);
            export = Ui.Btn("&Xuất CSV", 204, delegate
            {
                SaveCsv();
            }, "\uE74E", true);
            foreach (var b in new[] { next, start, export })
                b.Height = Ui.U(44);
            status.Margin = Ui.Pad(10, 0);
            status.AccessibleRole = AccessibleRole.StatusBar;
            Go(0);
            Shown += async delegate
            {
                await Work(Initialize);
            };
            FormClosing += ClosingWindow;
        }

        void Note(string text, bool error = false)
        {
            status.Text = text;
            status.ForeColor = error ? Ui.Rust : Ui.Dim;
            status.AccessibleName = text;
        }

        void Go(int target)
        {
            if (target < 0 || target > 2)
                return;
            page = target;
            steps.Current = target;
            steps.AccessibleName = "Bước " + (target + 1) + ": " + new[]
            {
                "Nhập dữ liệu",
                "Xếp lịch",
                "Xem kết quả"
            }[target];
            steps.Invalidate();
            pages.SuspendLayout();
            pages.Controls.Clear();
            pages.Put(screens[target]);
            pages.ResumeLayout();
            AutoScrollPosition = Point.Empty;
            foreach (var b in new[] { next, start, export })
                footer.Controls.Remove(b);
            var primary = target == 0 ? next : target == 1 ? start : export;
            footer.Put(primary, 3);
            back.Text = target == 0 ? "&Lưu dữ liệu" : target == 2 && fromHistory ? "Về &nhập liệu" : "&Quay lại";
            back.AccessibleName = back.Text.Replace("&", "");
            back.Symbol = target == 0 ? "\uE74E" : "\uE72B";
            UpdateButtons();
        }

        void UpdateButtons()
        {
            history.Enabled = !busy && ready;
            back.Enabled = !busy;
            screens[0].Enabled = !busy;
            bulk.Enabled = courses.RowCount > 0;
            next.Enabled = !busy;
            start.Enabled = !busy;
            advance.Enabled = !busy;
            retry.Visible = pendingSave != null && !busy;
            export.Enabled = !busy && activeRun != null && activeRun.Valid();
            cancel.Visible = solving != null;
            cancel.Enabled = solving != null && !solving.IsCancellationRequested;
        }

        async Task Work(Func<Task> work)
        {
            if (busy || closing)
                return;
            busy = true;
            UpdateButtons();
            try
            {
                await work();
            }
            catch (InputIssue ex)
            {
                if (page == 0 && ex.Error.source != null)
                    InputError(ex.Error);
                else
                {
                    if (page == 1)
                        ShowProblem(ex.Message, ex.Error);
                    Note(ex.Message, true);
                }
            }
            catch (Exception ex)
            {
                Note(ex.Message, true);
                if (page == 1)
                    ShowProblem(ex.Message, null);
            }
            finally
            {
                busy = false;
                UpdateButtons();
            }

            if (closing)
                await FinishClose();
        }

        async Task Initialize()
        {
            try
            {
                var info = await Python.Call("storage", new { action = "init" });
                mongoPid = info.mongoPid;
                ready = true;
                foreach (var t in info.semesters)
                    termBox.Items.Add(t);
                if (termBox.Items.Count > 0)
                {
                    var t = (Term)termBox.Items[0];
                    var c = (await Python.Call("storage", new { action = "catalog", t.semesterId })).catalog;
                    SetTerm(t, c);
                    Note("Dữ liệu học kỳ đã sẵn sàng. Nhấp đúp vào ô để sửa.");
                }
                else
                {
                    NewDraft();
                    Note("Chọn Dùng dữ liệu mẫu để thử quy trình lần đầu.");
                }
            }
            catch (Exception e)
            {
                if (current == null)
                    NewDraft();
                Note("Chưa kết nối dữ liệu. " + e.Message, true);
                InputNotice("Có thể nhập, xếp và xuất CSV. Lịch sử chưa khả dụng. " + e.Message, true);
            }
        }

        async Task EnsureStorage()
        {
            if (!ready)
            {
                var response = await Python.Call("storage", new { action = "init" });
                if (response.mongoPid > 0)
                    mongoPid = response.mongoPid;
                ready = true;
                foreach (var item in response.semesters)
                    if (!Terms().Any(t => t.semesterId == item.semesterId))
                        termBox.Items.Add(item);
            }
        }

        async Task SavePending()
        {
            await EnsureStorage();
            // A delayed retry can finish after the user edited a different semester.
            await Python.Call("storage", pendingSave);
            pendingSave = null;
            if (pendingDraft != null && pendingDraft.ChangeId == pendingRevision)
                pendingDraft.Dirty = false;
            pendingDraft = null;
            Note("Đã lưu vào Lịch sử.");
        }

        async void ClosingWindow(object sender, FormClosingEventArgs e)
        {
            if (exitAllowed)
                return;
            e.Cancel = true;
            if (closing)
                return;
            if (busy && solving != null && !Ui.Confirm(this, "Hủy đợt đang chạy và đóng ExamDesk?"))
                return;
            if (page == 0 && current != null)
                foreach (var g in Sheets())
                    g.EndEdit();
            if ((pendingSave != null || drafts.Values.Any(x => x.Dirty)) && !Ui.Confirm(this, "Có dữ liệu chưa lưu. Đóng cửa sổ và bỏ các thay đổi chưa lưu?"))
                return;
            closing = true;
            Note("Đang đóng dữ liệu…");
            if (solving != null)
                solving.Cancel();
            if (!busy)
                await FinishClose();
        }

        async Task FinishClose()
        {
            Enabled = false;
            if (mongoPid > 0)
            {
                try
                {
                    await Python.Call("storage", new { action = "close", mongoPid });
                }
                catch (Exception ex)
                {
                    Ui.Message(this, ex.Message);
                }
            }

            exitAllowed = true;
            BeginInvoke((Action)Close);
        }

        protected override bool ProcessCmdKey(ref Message msg, Keys keys)
        {
            if (keys == Keys.Escape && solving != null)
            {
                CancelRun();
                return true;
            }

            if (!busy && !closing)
            {
                if (keys == (Keys.Control | Keys.Enter))
                {
                    (page == 0 ? next : page == 1 ? start : export).PerformClick();
                    return true;
                }

                if (keys == (Keys.Control | Keys.H))
                {
                    history.PerformClick();
                    return true;
                }

                if (keys == (Keys.Control | Keys.S))
                {
                    if (page == 0)
                        back.PerformClick();
                    if (page == 2)
                        export.PerformClick();
                    return true;
                }

                if (keys == (Keys.Control | Keys.F) && page == 2)
                {
                    search.Focus();
                    search.SelectAll();
                    return true;
                }

                if (page == 0 && keys == (Keys.Control | Keys.O))
                {
                    import.PerformClick();
                    return true;
                }

                if (page == 0 && keys == Keys.Insert)
                {
                    AddRow();
                    return true;
                }
            }

            return base.ProcessCmdKey(ref msg, keys);
        }

        protected override void WndProc(ref Message m)
        {
            if (m.Msg == 0x02E0 && screens != null)
            {
                float dpi = (m.WParam.ToInt64() & 0xffff);
                if (dpi > 0 && Ui.Dpi > 0 && dpi != Ui.Dpi)
                {
                    float ratio = dpi / Ui.Dpi;
                    Ui.Dpi = dpi;
                    // WinForms scales the visible page. Detached pages and their primary buttons
                    // are kept alive to preserve input and must follow monitor changes too.
                    foreach (var screen in screens)
                        if (screen != null && screen.Parent == null)
                            screen.Scale(new SizeF(ratio, ratio));
                    foreach (var b in new[] { next, start, export })
                        if (b != null && b.Parent == null)
                            b.Scale(new SizeF(ratio, ratio));
                }
            }

            base.WndProc(ref m);
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing)
            {
                foreach (var screen in screens)
                    if (screen != null)
                        screen.Dispose();
                foreach (var b in new[] { next, start, export })
                    if (b != null)
                        b.Dispose();
            }

            base.Dispose(disposing);
        }
    }
}
