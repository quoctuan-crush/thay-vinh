using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;

namespace ExamDesk
{
    internal sealed class LocalServer : IDisposable
    {
        internal enum State { Offline, WrongServer, Ready, SolverOffline }
        private readonly HttpClient client;
        private readonly string root;
        public readonly Uri Address;
        private Process started;

        public LocalServer()
        {
            root = Path.GetFullPath(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "..", ".."));
            int port;
            if (!Int32.TryParse(Environment.GetEnvironmentVariable("API_PORT") ?? "3000", out port)
                || port < 1 || port > 65535) throw new Exception("Cổng API không hợp lệ.");
            Address = new Uri("http://127.0.0.1:" + port + "/");
            client = new HttpClient(new HttpClientHandler { UseProxy = false, AllowAutoRedirect = false });
            client.Timeout = TimeSpan.FromSeconds(5);
            client.MaxResponseContentBufferSize = 32768;
        }

        public async Task<State> Check(CancellationToken token)
        {
            try
            {
                using (var result = await client.GetAsync(new Uri(Address, "api/v1/health"), token))
                {
                    if (result.StatusCode != HttpStatusCode.OK) return State.WrongServer;
                    var envelope = new JavaScriptSerializer().DeserializeObject(
                        await result.Content.ReadAsStringAsync()) as Dictionary<string, object>;
                    var data = envelope["data"] as Dictionary<string, object>;
                    var meta = envelope["meta"] as Dictionary<string, object>;
                    if (!Equals(meta["apiVersion"], "v1") || !Equals(data["database"], true)
                        || !Equals(data["ok"], true) || !data.ContainsKey("model")) return State.WrongServer;
                    return Equals(data["solver"], true) ? State.Ready : State.SolverOffline;
                }
            }
            catch (HttpRequestException) { return State.Offline; }
            catch (TaskCanceledException) { token.ThrowIfCancellationRequested(); return State.Offline; }
            catch (ArgumentException) { return State.WrongServer; }
            catch (InvalidOperationException) { return State.WrongServer; }
            catch (KeyNotFoundException) { return State.WrongServer; }
            catch (NullReferenceException) { return State.WrongServer; }
        }

        public async Task<State> EnsureRunning(CancellationToken token)
        {
            var state = await Check(token);
            if (state != State.Offline) return state;
            const string launcher = "tools/legacy-web/run.cjs";
            if (!File.Exists(Path.Combine(root, launcher)))
                throw new Exception("Không tìm thấy tools/legacy-web/run.cjs trong dự án.");
            // Only run the project's own launcher. It checks port ownership before starting MongoDB.
            if (started == null || started.HasExited)
            {
                if (started != null) started.Dispose();
                started = Process.Start(new ProcessStartInfo("node.exe", launcher)
                {
                    UseShellExecute = false, CreateNoWindow = true, WorkingDirectory = root
                });
            }
            var watch = Stopwatch.StartNew();
            while (watch.Elapsed < TimeSpan.FromMinutes(5))
            {
                await Task.Delay(800, token);
                state = await Check(token);
                if (state != State.Offline) return state;
                if (started.HasExited && watch.Elapsed > TimeSpan.FromSeconds(6)) break;
            }
            throw new Exception("Chưa khởi động được máy chủ. Mở tools/legacy-web/Khoi-dong-web.cmd để xem thông báo, sau đó bấm Thử lại.");
        }

        public void Dispose()
        {
            // Closing this client must not stop ongoing batches or the other clients.
            if (started != null) started.Dispose();
            client.Dispose();
        }
    }
}
