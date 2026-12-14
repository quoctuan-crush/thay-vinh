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
        readonly BrandButton brand = new BrandButton();
        readonly TableLayoutPanel root = Ui.Table(new[] { 200, 26, -100 }, -100);
        readonly TableLayoutPanel heading = Ui.Table(new[] { -100, 186, 178, 202 }, -100);
        readonly Label title = Ui.Label("Tổng quan kỳ thi", 23, true);
        readonly Label stepLabel = Ui.Label("Bước 1/3   ·   Nhập dữ liệu", 10.5f, false, Ui.Dim);
        readonly ActionButton[] navigation = new ActionButton[9];
        readonly ToolTip hints = new ToolTip();
        bool collapsed;
        int latestRevision;
        Draft latestDraft;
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
            Ui.Window(this, "ExamDesk  ·  Xếp lịch thi", 1360, 808);
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            ShowInTaskbar = true;
            MaximizeBox = true;
            MinimizeBox = true;
            StartPosition = FormStartPosition.CenterScreen;
            var work = Screen.PrimaryScreen.WorkingArea;
            MinimumSize = new Size(Math.Min(work.Width, Ui.U(975)), Math.Min(work.Height, Ui.U(620)));
            if (Height > work.Height || Width > work.Width) WindowState = FormWindowState.Maximized;
            AutoScroll = true;
            root.MinimumSize = new Size(Ui.U(940), Ui.U(555));
            root.Dock = DockStyle.None;
            root.BackColor = Ui.Mist;
            Controls.Add(root);
            BuildRail();
            history = navigation[6];
            var main = root.Put(Ui.Stack(76, -100, 51), 2);
            main.Put(heading);
            var labels = heading.Put(Ui.Stack(-64, -36));
            labels.Put(title).TextAlign = ContentAlignment.BottomLeft;
            labels.Put(stepLabel, 0, 1).TextAlign = ContentAlignment.TopLeft;
            main.Put(pages, 0, 1);
            screens[0] = BuildInput();
            screens[1] = BuildReview();
            screens[2] = BuildResults();
            heading.Put(import, 1);
            heading.Put(sample, 2);
            footer = main.Put(Ui.Table(new[] { 149, -100, 135 }, -100), 0, 2);
            back = footer.Put(Ui.Link("&Quay lại", 135, async delegate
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
            }, "ArrowLeft"));
            footer.Put(status, 1);
            retry = footer.Put(Ui.Btn("Thử lưu lại", 124, async delegate
            {
                await Work(SavePending);
            }), 2);
            next = Ui.Btn("&Tiếp tục", 204, async delegate
            {
                int missing = Array.FindIndex(Sheets(), sheet => sheet.RowCount == 0);
                if (missing >= 0)
                {
                    ShowSection(missing);
                    AddRow();
                    Note("Điền thông tin vào dòng mới. Nhấn Insert để thêm dòng tiếp theo.");
                    return;
                }
                await Work(async delegate
                {
                    prepared = await ReadCatalog();
                    Review();
                    Go(1);
                    Note("Kiểm tra số liệu trước khi bắt đầu.");
                });
            }, "ArrowRight", true);
            start = Ui.Btn("&Bắt đầu xếp lịch", 204, async delegate
            {
                await Work(RunSchedule);
            }, "ArrowRight", true);
            export = Ui.Btn("&Xuất CSV", 204, delegate
            {
                SaveCsv();
            }, "Download", true);
            foreach (var b in new[] { next, start, export })
            {
                b.Height = Ui.U(49);
                b.Width = Ui.U(196);
                b.Trailing = b != export;
                b.Font = Ui.Font(11, true);
            }
            FitWorkspace();
            ClientSizeChanged += delegate { FitWorkspace(); };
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

        void BuildRail()
        {
            var side = root.Put(Ui.Stack(76, 9, -100, 45));
            side.Put(brand);
            brand.Click += delegate { Navigate(0); };
            var rail = Ui.Stack(51, 51, 51, 51, 15, 51, 51, -100, 51, 51);
            rail.SizeChanged += delegate
            {
                float height = Math.Min(Ui.U(51), (rail.Height - Ui.U(15)) / 8);
                if (height < Ui.U(34)) return;
                foreach (int row in new[] { 0, 1, 2, 3, 5, 6, 8, 9 })
                    rail.RowStyles[row].Height = height;
            };
            side.Put(Ui.Paper(rail, 11, 11), 0, 2);
            var captions = new[] { "Tổng quan", "Môn thi", "Ca thi", "Phòng thi", "Xếp lịch", "Lịch thi", "Lịch &sử", "Trợ giúp", "Thu gọn" };
            var icons = new[] { "LayoutGrid", "BookOpen", "CalendarDays", "Building2", "CalendarPlus", "CalendarCheck", "History", "CircleHelp", "PanelLeft" };
            int[] rows = { 0, 1, 2, 3, 5, 6, 8, 9 };
            for (int i = 0; i < captions.Length; i++)
            {
                int item = i;
                var button = navigation[i] = Ui.Btn(captions[i], 172, delegate { Navigate(item); }, icons[i]);
                button.Side = true;
                button.Height = Ui.U(46);
                button.Anchor = AnchorStyles.Left | AnchorStyles.Right;
                button.Font = Ui.Font(10.5f, true);
                hints.SetToolTip(button, captions[i].Replace("&", ""));
                if (i == 8) side.Put(button, 0, 3);
                else rail.Put(button, 0, rows[i]);
            }
            var line = rail.Put(new Panel { Height = 1, Anchor = AnchorStyles.Left | AnchorStyles.Right, BackColor = Ui.Line }, 0, 4);
            line.Margin = Ui.Pad(10, 0);
        }

        void FitWorkspace()
        {
            bool slim = ClientSize.Width < Ui.U(1130), shortScreen = ClientSize.Height < Ui.U(710);
            bool compact = slim || collapsed;
            root.SuspendLayout();
            root.Padding = Ui.Pad(slim ? 12 : 23, shortScreen ? 6 : 15);
            root.Size = new Size(Math.Min(Ui.U(1640), Math.Max(root.MinimumSize.Width, ClientSize.Width)),
                Math.Max(root.MinimumSize.Height, ClientSize.Height));
            root.Left = Math.Max(0, (ClientSize.Width - root.Width) / 2);
            root.ColumnStyles[0].Width = Ui.U(compact ? 72 : 200);
            root.ColumnStyles[1].Width = Ui.U(slim ? 13 : 27);
            brand.Compact = compact;
            brand.Invalidate();
            navigation[8].Visible = !slim;
            navigation[8].Text = collapsed ? "Mở rộng" : "Thu gọn";
            navigation[8].AccessibleName = navigation[8].Text;
            hints.SetToolTip(navigation[8], navigation[8].Text);
            foreach (var b in navigation)
            {
                b.Compact = compact;
                b.Invalidate();
            }
            root.ResumeLayout(true);
            FitDashboard(shortScreen);
        }

        async void Navigate(int item)
        {
            if (closing || busy) return;
            if (item < 4)
            {
                if (page != 0) Go(0);
                ShowSection(item - 1);
                Note(item == 0 ? "Chọn thẻ Môn thi, Ca thi hoặc Phòng thi để chỉnh sửa." : "Nhấp đúp vào ô để sửa. Nhấn Insert để thêm dòng.");
            }
            else if (item == 4)
            {
                if (page == 0) next.PerformClick();
                else if (page == 2 && !fromHistory) back.PerformClick();
                else if (page == 2)
                {
                    Go(0);
                    next.PerformClick();
                }
            }
            else if (item == 5)
            {
                if (page == 2) return;
                if (page == 0) ActiveSheet().EndEdit();
                if (activeRun != null && latestDraft == current && current.ChangeId == latestRevision)
                {
                    prepared = result;
                    Review();
                    Go(2);
                    Note("Đang xem lịch đã xếp của " + result.semesterId + ".");
                }
                else if (ready) await OpenHistory();
                else Note("Hãy xếp lịch cho học kỳ này để xem kết quả.", true);
            }
            else if (item == 6) await OpenHistory();
            else if (item == 7)
                Ui.Message(this, "1. Chọn học kỳ. Tải CSV / DIMACS, thêm từng môn, hoặc bấm Dùng dữ liệu mẫu.\n" +
                    "2. Kiểm tra ca và phòng rồi bấm Tiếp tục → Bắt đầu xếp lịch.\n" +
                    "3. Tìm, lọc và Xuất CSV từ màn hình Lịch thi.\n\n" +
                    "Ctrl + Enter     Thao tác chính\nCtrl + O           Mở tệp\nCtrl + S           Lưu dữ liệu hoặc xuất CSV\n" +
                    "Ctrl + F           Tìm trên lịch\nCtrl + H           Lịch sử\nEsc                   Hủy xếp lịch");
            else
            {
                collapsed = !collapsed;
                FitWorkspace();
            }
        }

        void UpdateHeading()
        {
            int selected = page == 0 ? section + 1 : page + 3;
            for (int i = 0; i < navigation.Length; i++)
            {
                navigation[i].Active = i == selected;
                navigation[i].Invalidate();
            }
            title.Text = page == 0 ? (section < 0 ? "Tổng quan kỳ thi" : Sheets()[section].Name)
                                  : page == 1 ? "Xếp lịch thi" : "Lịch thi theo ca";
            string term = page == 0 || current == null ? "" : "    ·    " + (page == 2 ? result.semesterId : current.Term.semesterId);
            stepLabel.Text = page == 2 && fromHistory ? "Lịch sử" + term :
                "Bước " + (page + 1) + "/3    ·    " + new[] { "Nhập dữ liệu", "Xếp lịch", "Xem kết quả" }[page] + term;
            import.Visible = sample.Visible = page == 0;
            heading.SetColumnSpan(title.Parent, page == 0 ? 1 : 3);
        }

        void Go(int target)
        {
            if (target < 0 || target > 2) return;
            page = target;
            UpdateHeading();
            pages.SuspendLayout();
            pages.Controls.Clear();
            pages.Put(screens[target]);
            pages.ResumeLayout();
            AutoScrollPosition = Point.Empty;
            heading.SuspendLayout();
            foreach (var b in new[] { next, start, export }) heading.Controls.Remove(b);
            var primary = target == 0 ? next : target == 1 ? start : export;
            heading.Put(primary, 3);
            heading.ResumeLayout();
            back.Text = target == 0 ? "&Lưu dữ liệu" : target == 2 && fromHistory ? "Về &nhập liệu" : "&Quay lại";
            back.AccessibleName = back.Text.Replace("&", "");
            back.Symbol = target == 0 ? "Save" : "ArrowLeft";
            UpdateButtons();
        }

        void UpdateButtons()
        {
            foreach (var item in navigation) item.Enabled = !busy;
            history.Enabled = !busy && ready;
            brand.Enabled = import.Enabled = sample.Enabled = !busy;
            back.Enabled = !busy;
            screens[0].Enabled = !busy;
            bulk.Enabled = courses.RowCount > 0;
            next.Enabled = !busy;
            start.Enabled = !busy;
            advance.Enabled = !busy;
            foreach (var card in reviewStats) card.Enabled = !busy;
            editSlotButton.Enabled = !busy;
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
                    Note("Chọn thẻ Môn thi, Ca thi hoặc Phòng thi để chỉnh sửa.");
                }
                else
                {
                    NewDraft();
                    Note("Có sẵn hai ca thi. Bạn có thể chỉnh ngày và giờ trong mục Ca thi.");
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
                if (keys == Keys.F1)
                {
                    Navigate(7);
                    return true;
                }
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
                    if (section < 0) ShowSection(0);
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
                    var detached = new Control[] { dashboard, editor, gallery, emptySubjects, emptyRooms, subjectList };
                    foreach (var screen in screens.Concat(sheetViews).Concat(detached))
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
                hints.Dispose();
                foreach (var preview in new Control[] { dashboard, gallery, emptySubjects, emptyRooms, subjectList })
                    if (preview != null) preview.Dispose();
                if (editor != null) editor.Dispose();
                foreach (var view in sheetViews)
                    if (view != null) view.Dispose();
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
