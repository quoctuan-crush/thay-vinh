using System;
using System.Diagnostics;
using System.IO;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;

namespace ExamDesk
{
    internal sealed class InputIssue : Exception
    {
        public readonly Reply Error;
        public InputIssue(Reply r) : base(r.message)
        {
            Error = r;
        }
    }

    internal static class Python
    {
        private static string Interpreter()
        {
            var configured = Environment.GetEnvironmentVariable("PYTHON");
            if (!String.IsNullOrWhiteSpace(configured))
                return configured;
            var local = Path.GetFullPath(@".venv\Scripts\python.exe");
            return File.Exists(local) ? local : "python.exe";
        }

        public static Task<Reply> Call(string module, object input)
        {
            return Call(module, input, CancellationToken.None, null);
        }

        public static Task<Reply> Call(string module, object input, CancellationToken token, IProgress<Reply> progress)
        {
            // The worker, JSON serialization and both pipes live off the UI thread.
            return Task.Run(() =>
            {
                var json = new JavaScriptSerializer
                {
                    MaxJsonLength = Int32.MaxValue,
                    RecursionLimit = 128
                };
                var wire = json.Serialize(input);
                token.ThrowIfCancellationRequested();
                var utf8 = new UTF8Encoding(false);
                var info = new ProcessStartInfo(Interpreter(), "-X utf8 -B -u apps/desktop-native/python/" + module + ".py")
                {
                    WorkingDirectory = Environment.CurrentDirectory,
                    UseShellExecute = false,
                    CreateNoWindow = true,
                    RedirectStandardInput = true,
                    RedirectStandardOutput = true,
                    RedirectStandardError = true,
                    StandardOutputEncoding = utf8,
                    StandardErrorEncoding = utf8
                };
                info.EnvironmentVariables["PYTHONIOENCODING"] = "utf-8";
                using (var worker = new Process
                {
                    StartInfo = info
                })
                {
                    try
                    {
                        worker.Start();
                    }
                    catch (System.ComponentModel.Win32Exception)
                    {
                        throw new Exception("Không mở được Python. Kiểm tra biến PYTHON hoặc môi trường .venv.");
                    }

                    var errors = worker.StandardError.ReadToEndAsync();
                    using (token.Register(delegate
                    {
                        TryKill(worker);
                    }))
                    {
                        try
                        {
                            // StandardInput defaults to the Windows code page. Write the UTF-8 bytes directly.
                            using (var inputPipe = worker.StandardInput.BaseStream)
                            {
                                byte[] data = utf8.GetBytes(wire);
                                inputPipe.Write(data, 0, data.Length);
                            }

                            Reply last = null;
                            string line;
                            while ((line = worker.StandardOutput.ReadLine()) != null)
                            {
                                token.ThrowIfCancellationRequested();
                                if (line.Length == 0)
                                    continue;
                                var item = json.Deserialize<Reply>(line);
                                if (item.type == "progress")
                                {
                                    if (progress != null)
                                        progress.Report(item);
                                }
                                else
                                    last = item;
                            }

                            worker.WaitForExit();
                            token.ThrowIfCancellationRequested();
                            if (last != null && last.type == "error")
                                throw new InputIssue(last);
                            if (last == null || last.type != "result" || worker.ExitCode != 0)
                            {
                                var reason = errors.GetAwaiter().GetResult();
                                if (reason.Contains("ModuleNotFoundError") || reason.Contains("ImportError"))
                                    throw new Exception("Thiếu thư viện Python. Chạy python -m pip install -r apps/desktop-native/requirements.txt rồi mở lại.");
                                throw new Exception("Tiến trình " + module + " dừng trước khi trả kết quả (mã " + worker.ExitCode + "). Kiểm tra Python và bộ nhớ máy.");
                            }

                            return last;
                        }
                        catch
                        {
                            token.ThrowIfCancellationRequested();
                            throw;
                        }
                        finally
                        {
                            TryKill(worker);
                            worker.WaitForExit();
                        }
                    }
                }
            }, token);
        }

        static void TryKill(Process worker)
        {
            try
            {
                if (!worker.HasExited)
                    worker.Kill();
            }
            catch (InvalidOperationException)
            {
            }
            catch (System.ComponentModel.Win32Exception)
            {
            }
        }
    }
}
