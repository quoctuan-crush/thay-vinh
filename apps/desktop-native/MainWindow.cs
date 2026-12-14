using System;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

// The command-line compiler does not emit the attribute MSBuild normally supplies.
// WinForms needs it to enable dynamic DPI handling for .NET Framework applications.
#if EXAMDESK_STANDALONE
[assembly: System.Runtime.Versioning.TargetFramework(".NETFramework,Version=v4.8")]
#endif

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
                Ui.BaseDpi = Ui.Dpi = g.DpiX;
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
        readonly TableLayoutPanel heading = Ui.Table(new[] { -100, 158, 207 }, -100);
        readonly Label title = Ui.Label("Tổng quan", 23, true);
        readonly Label stepLabel = Ui.Label("", 10.5f, false, Ui.Dim);
        readonly StepTrail trail = new StepTrail();
        readonly ActionButton[] navigation = new ActionButton[10];
        readonly Opening opening = new Opening();
        readonly ActionButton setup, reset;
        ActionButton primary;
        readonly ToolTip hints = new ToolTip();
        bool collapsed;
        int latestRevision;
        Draft latestDraft;
        readonly TableLayoutPanel pages = Ui.Stack(-100);
        readonly Control[] screens = new Control[3];
        readonly Label status = Ui.Label("", 9.5f, false, Ui.Dim);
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
            AutoScroll = work.Width < Ui.U(975) || work.Height < Ui.U(620);
            root.MinimumSize = new Size(Ui.U(940), Ui.U(555));
            root.Dock = DockStyle.None;
            root.BackColor = Ui.Mist;
            root.Visible = false;
            Controls.Add(root);
            Controls.Add(opening);
            opening.BringToFront();
            BuildRail();
            history = navigation[4];
            var main = root.Put(Ui.Stack(76, -100, 51), 2);
            main.Put(heading);
            var labels = heading.Put(Ui.Stack(-64, -36));
            labels.Put(title).TextAlign = ContentAlignment.BottomLeft;
            var subtitle = labels.Put(new Panel { Dock = DockStyle.Fill, Margin = Padding.Empty }, 0, 1);
            subtitle.Controls.Add(stepLabel);
            subtitle.Controls.Add(trail);
            main.Put(pages, 0, 1);
            screens[0] = BuildInput();
            screens[1] = BuildReview();
            screens[2] = BuildResults();
            setup = Ui.Btn("Nhập dữ liệu", 198, delegate
            {
                if (HasOutcome) ShowSchedule();
                else OpenEditor(lastSheet);
            }, "ArrowRight", true);
            reset = heading.Put(Ui.Link("Lần chạy mới", 150, delegate { NewRun(); }, "Plus"), 1);
            footer = main.Put(Ui.Table(new[] { 149, -100, 135 }, -100), 0, 2);
            back = footer.Put(Ui.Link("&Quay lại", 135, delegate
            {
                if (page == 2 && returnToSummary) ShowSection(Home);
                else Go(page == 2 && !fromHistory ? 1 : 0);
                Note("");
                if (page == 0 && section >= 0 && badInput != null) InputError(badInput);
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
            SetButtonSizes();
            FitWorkspace();
            ClientSizeChanged += delegate { FitWorkspace(); };
            status.Margin = Ui.Pad(10, 0);
            status.AccessibleRole = AccessibleRole.StatusBar;
            Go(0);
            Shown += async delegate
            {
                await opening.Play(Work(Initialize));
                if (IsDisposed || closing) return;
                opening.Visible = false;
                root.Visible = true;
                FitWorkspace();
                setup.Focus();
            };
            FormClosing += ClosingWindow;
        }

        void Note(string text, bool error = false)
        {
            status.Text = text;
            status.ForeColor = error ? Ui.Rust : Ui.Dim;
            status.AccessibleName = text;
            hints.SetToolTip(status, text);
        }

        void BuildRail()
        {
            var side = root.Put(Ui.Stack(76, 9, -100, 45));
            side.Put(brand);
            brand.Click += delegate { Navigate(0); };
            var rail = Ui.Stack(51, 51, 51, 51, 51, 51, 51, -100, 51, 51);
            side.Put(Ui.Paper(rail, 11, 11), 0, 2);
            var captions = new[] { "Tổng quan", "Danh mục", "Xếp lịch", "Lịch thi", "Lịch &sử", "Thu gọn", "Ca thi", "Phòng thi", "Trợ giúp", "Thống kê" };
            var icons = new[] { "LayoutGrid", "BookOpen", "CalendarPlus", "CalendarCheck", "History", "PanelLeft", "Clock3", "Building2", "CircleHelp", "ListChecks" };
            int[] rows = { 0, 1, 4, 5, 8, -1, 2, 3, 9, 6 };
            for (int i = 0; i < captions.Length; i++)
            {
                int item = i;
                var button = navigation[i] = Ui.Btn(captions[i], 172, delegate { Navigate(item); }, icons[i]);
                button.Side = true;
                button.Height = Ui.U(46);
                button.Anchor = AnchorStyles.Left | AnchorStyles.Right;
                button.Font = Ui.Font(10.5f, true);
                hints.SetToolTip(button, captions[i].Replace("&", ""));
                if (i == 5) side.Put(button, 0, 3);
                else rail.Put(button, 0, rows[i]);
            }
        }

        void ShowHelp()
        {
            Ui.Message(this, "Chọn 3 CSV cho môn, ca và phòng thi. Chỉ thêm DIMACS nếu cần.\n" +
                "Bấm Tiếp tục để kiểm tra, sau đó chọn Bắt đầu xếp lịch.\n" +
                "Chọn ca hoặc phòng trên Tổng quan để mở lịch đã lọc.\n\n" +
                "Ctrl + Enter     Thao tác chính\nCtrl + O           Chọn tệp để nhập\nCtrl + H           Mở lịch sử\n" +
                "Ctrl + F            Tìm trong bảng đang xem\nF3                     Tìm dòng tiếp theo trong Danh mục\n" +
                "Insert               Thêm dòng\nF4                     Sửa danh sách sinh viên của môn\n" +
                "Ctrl + S            Xuất lịch CSV\nEsc                   Hủy xếp lịch");
        }

        void SetButtonSizes()
        {
            foreach (var b in new[] { setup, next, start, export })
            {
                b.Size = new Size(Ui.U(196), Ui.U(49));
                b.Trailing = b != export;
                if (b.Parent == null) b.Font = Ui.Font(11, true);
            }
            manual.Size = new Size(Ui.U(200), Ui.U(46));
        }

        void FitWorkspace()
        {
            if (closing || Disposing || IsDisposed || root.IsDisposed) return;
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
            navigation[5].Visible = !slim;
            navigation[5].Text = collapsed ? "Mở rộng" : "Thu gọn";
            navigation[5].AccessibleName = navigation[5].Text;
            if (hints.GetToolTip(navigation[5]) != navigation[5].Text)
                hints.SetToolTip(navigation[5], navigation[5].Text);
            foreach (var b in navigation)
            {
                b.Compact = compact;
                b.Invalidate();
            }
            FitRail();
            root.ResumeLayout(true);
            FitDashboard(shortScreen);
        }

        void FitRail()
        {
            var rail = (TableLayoutPanel)navigation[0].Parent;
            bool compact = ClientSize.Height < Ui.U(675);
            int row = Ui.U(compact ? 42 : 51);
            for (int i = 0; i < rail.RowCount; i++)
                if (i != 7) rail.RowStyles[i].Height = (i == 5 || i == 6) && !HasOutcome ? 0 : row;
            foreach (var button in navigation)
                if (button.Side && button != navigation[5]) button.Height = Ui.U(compact ? 40 : 46);
        }

        async void Navigate(int item)
        {
            if (closing || busy || opening.Visible) return;
            switch (item)
            {
                case 0:
                    ShowSection(Home);
                    Note("");
                    break;
                case 1:
                    OpenEditor(0);
                    break;
                case 2:
                    if (page == 1) return;
                    if (!current.Configured)
                    {
                        ShowSection(Sources);
                        Note("Chọn dữ liệu cho lần chạy này trước khi xếp lịch.");
                        return;
                    }
                    if (page != 0 || section < 0) OpenEditor(lastSheet);
                    next.PerformClick();
                    break;
                case 3:
                    if (section >= 0) ActiveSheet().EndEdit();
                    if (HasOutcome)
                    {
                        if (page != 2) returnToSummary = page == 0 && section == Home;
                        Go(2);
                        Note(fromHistory ? "Đang xem lịch đã lưu." : "");
                    }
                    break;
                case 4:
                    await OpenHistory();
                    break;
                case 6:
                case 7:
                    OpenSheet(item - 5);
                    break;
                case 9:
                    CompareRuns();
                    break;
                case 8:
                    ShowHelp();
                    break;
                case 5:
                    collapsed = !collapsed;
                    FitWorkspace();
                    break;
            }
        }

        void UpdateHeading()
        {
            bool homePage = page == 0 && section == Home;
            bool picking = page == 0 && section == Sources;
            int selected = homePage ? 0 : page == 0 && section > 0 ? section + 5 : page + 1;
            for (int i = 0; i < navigation.Length; i++)
            {
                navigation[i].Active = i == selected;
                navigation[i].Invalidate();
            }
            title.Text = homePage ? "Tổng quan" : picking ? "Thiết lập kỳ thi" : page == 0 ? ActiveSheet().Name :
                page == 1 ? "Xếp lịch thi" : "Lịch thi theo ca";
            bool archived = page == 2 && fromHistory;
            stepLabel.Visible = homePage || archived;
            stepLabel.Text = archived || (homePage && HasOutcome && fromHistory) ? "Lịch sử   ·   Đang xem lịch đã lưu" :
                HasOutcome ? "Kết quả lần chạy hiện tại" : "∞   Chưa có kết quả   ·   Xếp lịch hoặc mở Lịch sử";
            trail.Visible = !homePage && !archived;
            trail.ShowStep(page);
            setup.Text = HasOutcome ? "Xem lịch thi" : current.Configured ? "Tiếp tục thiết lập" : "Nhập dữ liệu";
            setup.AccessibleName = setup.Text;
            heading.SuspendLayout();
            if (primary != null && primary.Parent == heading) heading.Controls.Remove(primary);
            primary = homePage ? setup : picking ? (selectedFiles.Any(p => p != null) ? applyFiles : manual) : page == 0 ? next : page == 1 ? start : export;
            if (!picking) heading.Put(primary, 2);
            if (!picking) primary.Size = new Size(Ui.U(196), Ui.U(49));
            reset.Visible = (page == 0 && (section >= 0 || (homePage && (current.Configured || HasOutcome)))) || (page == 2 && !fromHistory);
            heading.ResumeLayout();
            back.Visible = page != 0;
            footer.ColumnStyles[0].Width = page == 0 ? 0 : Ui.U(149);
            UpdateButtons();
        }

        void Go(int target)
        {
            if (target < 0 || target > 2) return;
            page = target;
            if (target == 0 && section == Home) RefreshDashboard();
            UpdateHeading();
            pages.SuspendLayout();
            pages.Controls.Clear();
            pages.Put(screens[target]);
            pages.ResumeLayout();
            AutoScrollPosition = Point.Empty;
        }

        void UpdateButtons()
        {
            foreach (var item in navigation) item.Enabled = !busy;
            navigation[3].Visible = navigation[9].Visible = HasOutcome;
            FitRail();
            brand.Enabled = setup.Enabled = reset.Enabled = !busy;
            back.Enabled = !busy;
            screens[0].Enabled = !busy;
            bulk.Enabled = courses.RowCount > 0;
            next.Enabled = !busy;
            start.Enabled = !busy;
            advance.Enabled = !busy;
            foreach (var card in reviewStats) card.Enabled = !busy;
            editSlotButton.Enabled = !busy;
            retry.Visible = pendingSave != null && !busy;
            export.Enabled = !busy && HasOutcome;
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
            try { await EnsureStorage(); }
            catch (Exception e)
            {
                Note("Chưa kết nối lịch sử. Bạn vẫn có thể xếp lịch và xuất CSV. " + e.Message, true);
            }
        }

        async Task EnsureStorage()
        {
            if (ready) return;
            var response = await Python.Call("storage", new { action = "init", historyOnly = true });
            if (response.mongoPid > 0) mongoPid = response.mongoPid;
            ready = true;
        }

        async Task<Reply> StorageRequest(object request)
        {
            await EnsureStorage();
            try { return await Python.Call("storage", request); }
            catch
            {
                // The next user retry must re-check the local server, including its data directory.
                ready = false;
                throw;
            }
        }

        async Task SavePending()
        {
            // A retry may finish after a new run has been configured.
            await StorageRequest(pendingSave);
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
            if ((pendingSave != null || current.Dirty) && !Ui.Confirm(this, "Có dữ liệu chưa lưu. Đóng cửa sổ và bỏ các thay đổi chưa lưu?"))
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

            if (!busy && !closing && !opening.Visible)
            {
                if (keys == Keys.F1)
                {
                    ShowHelp();
                    return true;
                }
                if (keys == (Keys.Control | Keys.Enter))
                {
                    primary.PerformClick();
                    return true;
                }

                if (keys == (Keys.Control | Keys.H))
                {
                    history.PerformClick();
                    return true;
                }

                if (page == 2 && keys == (Keys.Control | Keys.S))
                {
                    export.PerformClick();
                    return true;
                }

                if (keys == (Keys.Control | Keys.F) && page == 2)
                {
                    search.Focus();
                    search.SelectAll();
                    return true;
                }

                if (page == 0 && section >= 0 && keys == (Keys.Control | Keys.F))
                {
                    findRow.Focus();
                    findRow.SelectAll();
                    return true;
                }

                if (page == 0 && section >= 0 && keys == Keys.F3)
                {
                    FindNextRow();
                    return true;
                }

                if (page == 0 && keys == (Keys.Control | Keys.O))
                {
                    PickFiles();
                    return true;
                }

                if (page == 0 && keys == Keys.Insert)
                {
                    if (!current.Configured) Populate(Catalog.Fresh());
                    if (section < 0) ShowSection(0);
                    AddRow();
                    return true;
                }
            }

            return base.ProcessCmdKey(ref msg, keys);
        }

        // WM_DPICHANGED can arrive in the middle of a resize. Windows may still
        // apply the old bounds after WinForms has scaled its controls.
        void FinishDpiChange()
        {
            if (closing || Disposing || IsDisposed) return;
            var area = Screen.FromControl(this).WorkingArea;
            int width = Ui.U(975), height = Ui.U(620);
            AutoScroll = area.Width < width || area.Height < height;
            MinimumSize = new Size(Math.Min(area.Width, width), Math.Min(area.Height, height));
            if (WindowState == FormWindowState.Normal)
            {
                Size = new Size(Math.Max(Width, MinimumSize.Width), Math.Max(Height, MinimumSize.Height));
            }
            FitWorkspace();
        }

        protected override void WndProc(ref Message m)
        {
            bool rescale = false;
            if (m.Msg == 0x02E0 && screens != null && !closing && !Disposing)
            {
                float dpi = (m.WParam.ToInt64() & 0xffff);
                if (dpi > 0 && Ui.Dpi > 0 && dpi != Ui.Dpi)
                {
                    float ratio = dpi / Ui.Dpi;
                    Ui.Dpi = dpi;
                    rescale = true;
                    // WinForms scales the visible page. Detached pages and their primary buttons
                    // are kept alive to preserve input and must follow monitor changes too.
                    var detached = new Control[] { dashboard, editor, sources, guide, roomList };
                    foreach (var screen in screens.Concat(sheetViews).Concat(detached))
                        if (screen != null && screen.Parent == null)
                            screen.Scale(new SizeF(ratio, ratio));
                    foreach (var b in new[] { setup, next, start, export })
                        if (b != null && b.Parent == null)
                            b.Scale(new SizeF(ratio, ratio));
                }
            }

            base.WndProc(ref m);
            if (rescale && !closing && !IsDisposed && manual != null && start != null)
            {
                // DataGridView column widths and detached buttons don't follow Control.Scale.
                root.MinimumSize = new Size(Ui.U(940), Ui.U(555));
                if (IsHandleCreated) BeginInvoke((Action)FinishDpiChange);
                foreach (var table in Sheets().Concat(new[] { overview, resultTable }))
                    table.FitDpi();
                FitWorkspace();
                SetButtonSizes();
            }
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing)
            {
                closing = true;
                hints.Dispose();
                foreach (var preview in new Control[] { dashboard, sources, guide, roomList })
                    if (preview != null) preview.Dispose();
                if (editor != null) editor.Dispose();
                foreach (var view in sheetViews)
                    if (view != null) view.Dispose();
                foreach (var screen in screens)
                    if (screen != null)
                        screen.Dispose();
                foreach (var b in new[] { setup, next, start, export })
                    if (b != null)
                        b.Dispose();
            }

            base.Dispose(disposing);
        }
    }
}
