using System;
using System.Diagnostics;
using System.IO;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

namespace ExamDesk
{
    // Runs the actual WinForms/WebView2 host. Only the interactive Save As picker is replaced.
    internal sealed class Smoke : MainWindow
    {
        private readonly string folder = Path.Combine(Path.GetTempPath(), "examdesk-" + Guid.NewGuid().ToString("N"));
        private string download;
        private Smoke(LocalServer server) : base(server)
        {
            Directory.CreateDirectory(folder);
            Opacity = 0;
            ShowInTaskbar = false;
            WindowState = FormWindowState.Normal;
            ClientSize = new System.Drawing.Size(1360, 860);
            Shown += async delegate { await Verify(); };
        }
        internal override string ChooseTarget(string suggested)
        {
            download = Path.Combine(folder, Path.GetFileName(suggested));
            return download;
        }
        private async Task WaitFor(string expression, int seconds)
        {
            var watch = Stopwatch.StartNew();
            while (watch.Elapsed.TotalSeconds < seconds)
            {
                if (Web.CoreWebView2 != null && await Web.CoreWebView2.ExecuteScriptAsync(expression) == "true") return;
                await Task.Delay(250);
            }
            throw new Exception(StateText + " / Expected " + expression);
        }
        private async Task Verify()
        {
            try
            {
                await WaitFor("!!document.querySelector('.metric')", 95);
                Console.WriteLine("PASS WinForms + WebView2 + React + local API");
                await Task.Delay(2200);
                using (var file = File.Create(Path.Combine(folder, "home.png")))
                    await Web.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, file);
                Console.WriteLine(folder);
                await Web.CoreWebView2.ExecuteScriptAsync("document.querySelector('.main-add').click()");
                await WaitFor("document.querySelectorAll('.source-card').length === 2", 10);
                await Web.CoreWebView2.ExecuteScriptAsync("document.querySelector('.source-card').click()");
                await WaitFor("!!document.querySelector('a[download=\"xung-dot.col\"]')", 10);
                await Web.CoreWebView2.ExecuteScriptAsync("document.querySelector('a[download=\"xung-dot.col\"]').click()");
                for (int i=0; i<60 && (download == null || !File.Exists(download)); i++) await Task.Delay(200);
                if (download == null || !File.Exists(download) || !File.ReadAllText(download).Contains("p edge 2 1"))
                    throw new Exception("Missing DIMACS sample");
                Console.WriteLine("PASS native DIMACS sample");
                await Web.CoreWebView2.ExecuteScriptAsync("document.querySelector('button[aria-label=\"Lịch thi\"]').click()");
                await WaitFor("!!document.querySelector('.export-room')", 15);
                await Web.CoreWebView2.ExecuteScriptAsync("Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim()==='Theo ca')?.click()");
                await WaitFor("document.querySelectorAll('.calendar-subject').length>=2", 8);
                Console.WriteLine("PASS schedule calendar");
                foreach (var kind in new[] { "room", "course" }) {
                    download = null;
                    await WaitFor("!!document.querySelector('.export-" + kind + ":enabled')", 10);
                    string point = await Web.CoreWebView2.ExecuteScriptAsync(
                        "(()=>{const b=document.querySelector('.export-" + kind +
                        "');b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()");
                    var coords = new System.Web.Script.Serialization.JavaScriptSerializer().Deserialize<double[]>(point);
                    foreach (string action in new [] { "mousePressed", "mouseReleased" }) {
                        var input = new { type=action, x=coords[0], y=coords[1], button="left", clickCount=1 };
                        await Web.CoreWebView2.CallDevToolsProtocolMethodAsync("Input.dispatchMouseEvent",
                            new System.Web.Script.Serialization.JavaScriptSerializer().Serialize(input));
                    }
                    for (int i=0; i<60 && (download == null || !File.Exists(download)); i++) await Task.Delay(200);
                    if (download == null || !File.Exists(download) || !File.ReadAllText(download).Contains("MATH"))
                        throw new Exception("Missing CSV " + kind);
                    Console.WriteLine("PASS native CSV " + kind);
                }
                Environment.ExitCode = 0;
            }
            catch (Exception err) {
                Console.Error.WriteLine(err);
                Environment.ExitCode = 1;
            }
            finally { Close(); }
        }
        [STAThread]
        public static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            using (var app = new Smoke(new LocalServer())) Application.Run(app);
        }
    }
}
