using System;
using System.Diagnostics;
using System.IO;
using System.Threading;
using System.Windows.Forms;

namespace ExamDesk
{
    internal static class Program
    {
        [STAThread]
        public static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            try
            {
                // One desktop window per local API. Ordinary browser tabs stay independent.
                var server = new LocalServer();
                bool first;
                using (var single = new Mutex(true, @"Local\ExamDesk-Form-" + server.Address.Port, out first))
                {
                    if (!first)
                    {
                        MainWindow.ActivateExisting(server.Address.Port);
                        return;
                    }
                    using (var window = new MainWindow(server)) Application.Run(window);
                }
            }
            catch (Exception error)
            {
                MessageBox.Show(error.Message, "ExamDesk", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            }
        }
    }
}
