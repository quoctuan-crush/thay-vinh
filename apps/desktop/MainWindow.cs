using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace ExamDesk
{
    internal class MainWindow : Form
    {
        private static readonly Color Green = Color.FromArgb(37, 83, 65);
        private static readonly Color Ground = Color.FromArgb(236, 235, 231);
        private readonly LocalServer server;
        private readonly CancellationTokenSource lifetime = new CancellationTokenSource();
        private readonly ToolStripStatusLabel status = new ToolStripStatusLabel();
        private readonly ToolStripStatusLabel retry = new ToolStripStatusLabel("Kết nối lại");
        private readonly ToolStripStatusLabel browser = new ToolStripStatusLabel("Mở bản web  ↗");
        private readonly Label message = new Label();
        private readonly Button again = new Button();
        private readonly Panel loading = new Panel();
        private readonly System.Windows.Forms.Timer health = new System.Windows.Forms.Timer { Interval = 12000 };
        private bool busy, checking, configured;
        internal readonly WebView2 Web = new WebView2();
        internal string StateText { get { return status.Text; } }

        private static string Caption(int port)
        {
            return "ExamDesk  ·  Xếp lịch thi" + (port == 3000 ? "" : "  ·  " + port);
        }

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern IntPtr FindWindow(string className, string windowName);
        [DllImport("user32.dll")] private static extern bool SetForegroundWindow(IntPtr hWnd);
        [DllImport("user32.dll")] private static extern bool ShowWindow(IntPtr hWnd, int cmd);
        [DllImport("user32.dll")] private static extern bool IsIconic(IntPtr hWnd);
        [DllImport("user32.dll")] private static extern bool DestroyIcon(IntPtr hIcon);

        internal static void ActivateExisting(int port)
        {
            IntPtr window = FindWindow(null, Caption(port));
            if (window == IntPtr.Zero) return;
            if (IsIconic(window)) ShowWindow(window, 9);
            SetForegroundWindow(window);
        }

        private static Icon AppIcon()
        {
            using (var bmp = new Bitmap(64, 64))
            using (var g = Graphics.FromImage(bmp))
            using (var pen = new Pen(Green, 5))
            {
                g.SmoothingMode = SmoothingMode.AntiAlias;
                g.TranslateTransform(32, 32);
                pen.StartCap = pen.EndCap = LineCap.Round;
                for (int i = 0; i < 18; i++) { g.DrawLine(pen, 0, 10, 0, 29); g.RotateTransform(20); }
                IntPtr handle = bmp.GetHicon();
                try { return (Icon)Icon.FromHandle(handle).Clone(); }
                finally { DestroyIcon(handle); }
            }
        }

        internal MainWindow(LocalServer local)
        {
            server = local;
            Text = Caption(local.Address.Port);
            StartPosition = FormStartPosition.CenterScreen;
            AutoScaleMode = AutoScaleMode.Dpi;
            Font = new Font("Segoe UI", 10);
            Icon = AppIcon();
            MinimumSize = new Size(650, 510);
            Rectangle work = Screen.FromPoint(Cursor.Position).WorkingArea;
            Size = new Size(Math.Min(1500, work.Width - 46), Math.Min(980, work.Height - 46));
            if (work.Width <= 1440 || work.Height < 840) WindowState = FormWindowState.Maximized;
            BackColor = Ground;

            Web.Dock = DockStyle.Fill;
            Web.DefaultBackgroundColor = Ground;
            Controls.Add(Web);

            loading.Dock = DockStyle.Fill;
            message.Dock = DockStyle.Fill;
            message.ForeColor = Green;
            message.Font = new Font("Segoe UI", 13);
            message.TextAlign = ContentAlignment.MiddleCenter;
            message.Padding = new Padding(28, 0, 28, 100);
            loading.Controls.Add(message);
            again.Text = "Thử lại";
            again.AutoSize = false;
            again.Size = new Size(138, 43);
            again.BackColor = Green;
            again.ForeColor = Color.White;
            again.FlatStyle = FlatStyle.Flat;
            again.Cursor = Cursors.Hand;
            again.Click += async delegate { await Connect(); };
            loading.Controls.Add(again);
            again.BringToFront();
            loading.Resize += delegate {
                again.Location = new Point((loading.Width - again.Width) / 2, loading.Height / 2 + 28);
            };
            Controls.Add(loading);
            loading.BringToFront();

            var bar = new StatusStrip {
                Dock = DockStyle.Bottom, BackColor = Ground, ForeColor = Green, SizingGrip = false,
                Padding = new Padding(16, 2, 16, 4), Font = new Font("Segoe UI", 9),
                RenderMode = ToolStripRenderMode.System
            };
            status.Spring = true;
            status.TextAlign = ContentAlignment.MiddleLeft;
            bar.Items.Add(status);
            foreach (var link in new[] { retry, browser })
            {
                link.IsLink = true;
                link.LinkBehavior = LinkBehavior.HoverUnderline;
                link.LinkColor = Green;
                link.ActiveLinkColor = Color.Black;
                link.Margin = new Padding(20, 4, 2, 4);
                bar.Items.Add(link);
            }
            browser.Click += delegate {
                try { Process.Start(new ProcessStartInfo(server.Address.AbsoluteUri) { UseShellExecute = true }); }
                catch (Exception err) { MessageBox.Show(this, err.Message, "ExamDesk"); }
            };
            retry.Click += async delegate { await Connect(); };
            Controls.Add(bar);
            bar.BringToFront();
            Shown += async delegate { await Connect(); };
            health.Tick += async delegate { await UpdateHealth(); };
            FormClosed += delegate {
                lifetime.Cancel();
                health.Dispose();
                server.Dispose();
            };
        }

        private void SetStatus(LocalServer.State state)
        {
            bool ready = state == LocalServer.State.Ready;
            status.Text = ready ? "●   Đã kết nối   ·   " + server.Address.Authority :
                state == LocalServer.State.SolverOffline ? "●   Bộ giải tạm ngừng. Bạn vẫn có thể xem lịch đã lưu." :
                "●   Mất kết nối với máy chủ";
            status.ForeColor = ready ? Green : Color.SaddleBrown;
            browser.Enabled = ready || state == LocalServer.State.SolverOffline;
            retry.Visible = !ready;
        }

        private async Task UpdateHealth()
        {
            if (busy || checking || IsDisposed) return;
            checking = true;
            try {
                var state = await server.Check(lifetime.Token);
                if (!IsDisposed && !busy) SetStatus(state);
            }
            catch (OperationCanceledException) { }
            catch (ObjectDisposedException) { }
            finally { checking = false; }
        }

        private async Task Connect()
        {
            if (busy || IsDisposed) return;
            busy = true;
            health.Stop();
            again.Visible = retry.Visible = browser.Enabled = false;
            status.Text = "ExamDesk   ·   Đang kết nối…";
            loading.Visible = true;
            message.Text = "ExamDesk\n\nĐang mở dữ liệu kỳ thi…\nLần đầu có thể mất vài phút để cài gói và biên dịch.";
            try
            {
                var state = await server.EnsureRunning(lifetime.Token);
                lifetime.Token.ThrowIfCancellationRequested();
                if (state == LocalServer.State.WrongServer)
                    throw new Exception("Địa chỉ " + server.Address.Authority + " chưa trả về trạng thái ExamDesk hợp lệ.");
                if (!configured)
                {
                    string profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                        "ExamDesk", "WebView2", server.Address.Port.ToString());
                    var env = await CoreWebView2Environment.CreateAsync(null, profile);
                    lifetime.Token.ThrowIfCancellationRequested();
                    await Web.EnsureCoreWebView2Async(env);
                    lifetime.Token.ThrowIfCancellationRequested();
                    var core = Web.CoreWebView2;
                    core.Settings.AreDevToolsEnabled = false;
                    core.Settings.IsStatusBarEnabled = false;
                    core.Settings.AreHostObjectsAllowed = false;
                    core.NewWindowRequested += delegate(object sender, CoreWebView2NewWindowRequestedEventArgs e) { e.Handled = true; };
                    core.NavigationStarting += delegate(object sender, CoreWebView2NavigationStartingEventArgs e) {
                        Uri target;
                        if (!Uri.TryCreate(e.Uri, UriKind.Absolute, out target) || target.Scheme != "http" ||
                            target.Authority != server.Address.Authority) e.Cancel = true;
                    };
                    core.NavigationCompleted += delegate(object sender, CoreWebView2NavigationCompletedEventArgs e) {
                        if (!e.IsSuccess) { Failed("Không tải được giao diện. Hãy kiểm tra máy chủ và thử lại."); return; }
                        loading.Visible = false;
                        Web.Focus();
                        health.Start();
                    };
                    core.DownloadStarting += SaveDataFile;
                    configured = true;
                }
                SetStatus(state);
                if (!loadingWasError && Web.Source != null && Web.Source.Authority == server.Address.Authority) {
                    loading.Visible = false;
                    await Web.CoreWebView2.ExecuteScriptAsync("window.dispatchEvent(new Event('examdesk:connected'))");
                    health.Start();
                } else {
                    loadingWasError = false;
                    Web.CoreWebView2.Navigate(server.Address.AbsoluteUri);
                }
            }
            catch (WebView2RuntimeNotFoundException) {
                Failed("Máy chưa có Microsoft Edge WebView2 Runtime. Bạn có thể mở bản web để tiếp tục.");
                browser.Enabled = true;
            }
            catch (Exception e) {
                if (!lifetime.IsCancellationRequested) Failed(e.Message);
            }
            finally { busy = false; }
        }

        private bool loadingWasError;
        private void Failed(string detail)
        {
            loadingWasError = true;
            health.Stop();
            status.Text = "Chưa thể mở ứng dụng";
            message.Text = "ExamDesk\n\n" + detail;
            loading.Visible = again.Visible = true;
        }

        internal virtual string ChooseTarget(string suggested)
        {
            bool dimacs = String.Equals(Path.GetExtension(suggested), ".col", StringComparison.OrdinalIgnoreCase);
            using (var dialog = new SaveFileDialog {
                Title = dimacs ? "Lưu tệp DIMACS" : "Lưu tệp CSV",
                Filter = dimacs ? "DIMACS (*.col)|*.col" : "CSV (*.csv)|*.csv",
                FileName = suggested, DefaultExt = dimacs ? "col" : "csv", AddExtension = true, OverwritePrompt = true
            }) return dialog.ShowDialog(this) == DialogResult.OK ? dialog.FileName : null;
        }

        private void SaveDataFile(object sender, CoreWebView2DownloadStartingEventArgs e)
        {
            var deferral = e.GetDeferral();
            e.Handled = true;
            // Show modal WinForms UI only after WebView2 has returned from the event.
            BeginInvoke(new Action(delegate {
                try {
                    string file = Path.GetFileName(e.ResultFilePath);
                    string extension = Path.GetExtension(file);
                    if (!String.Equals(extension, ".csv", StringComparison.OrdinalIgnoreCase) &&
                        !String.Equals(extension, ".col", StringComparison.OrdinalIgnoreCase)) {
                        e.Cancel = true;
                        return;
                    }
                    string target = ChooseTarget(file);
                    if (String.IsNullOrEmpty(target) || !String.Equals(Path.GetExtension(target), extension, StringComparison.OrdinalIgnoreCase))
                        e.Cancel = true;
                    else e.ResultFilePath = target;
                }
                catch (Exception err) { e.Cancel = true; status.Text = err.Message; }
                finally { deferral.Complete(); }
            }));
        }
    }
}
