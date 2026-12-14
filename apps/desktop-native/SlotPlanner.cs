using System;
using System.Collections.Generic;
using System.Drawing;
using System.Globalization;
using System.Linq;
using System.Windows.Forms;

namespace ExamDesk
{
    internal partial class MainWindow
    {
        static Slot[] CalendarSlots(DateTime first, int days, bool weekdays, string[] times, int supervisors, int roomsPerSlot)
        {
            if (days < 1 || days > 90 || times.Length < 2 || times.Length > 6)
                throw new ArgumentException("Chọn 1 đến 90 ngày và 2 đến 6 ca mỗi ngày.");
            if (!times.SequenceEqual(times.OrderBy(x => x, StringComparer.Ordinal)) || times.Distinct().Count() != times.Length)
                throw new ArgumentException("Nhập các giờ bắt đầu khác nhau, từ sớm đến muộn.");
            var all = new List<Slot>();
            for (var date = first.Date; all.Count < days * times.Length; date = date.AddDays(1))
            {
                if (weekdays && (date.DayOfWeek == DayOfWeek.Saturday || date.DayOfWeek == DayOfWeek.Sunday)) continue;
                foreach (var time in times)
                    all.Add(new Slot {
                        slotId = "C" + (all.Count + 1), date = date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
                        time = time, invigilators = supervisors, maxRooms = roomsPerSlot
                    });
            }
            return all.ToArray();
        }

        void PlanSlots()
        {
            if (busy || section != 1) return;
            slots.EndEdit();
            using (var dialog = new Form())
            {
                Ui.Window(dialog, "Tạo nhanh ca thi", 670, 480);
                dialog.FormBorderStyle = FormBorderStyle.FixedDialog;
                var body = Ui.Stack(42, 33, 34, 39, 42, 42, 39, 38, -100, 55);
                body.Padding = Ui.Pad(23, 13);
                dialog.Controls.Add(body);
                body.Put(Ui.Label("Tạo ca cho nhiều ngày", 16, true));
                body.Put(Ui.Label("Tạo lại bảng ca từ C1. Môn và phòng giữ nguyên các mã ca đã chọn.", 10, false, Ui.Dim), 0, 1);
                var headings = body.Put(Ui.Table(new[] { -38, -31, -31 }, -100), 0, 2);
                var fields = body.Put(Ui.Table(new[] { -38, -31, -31 }, -100), 0, 3);
                headings.Put(Ui.Label("Ngày bắt đầu", 10, true));
                headings.Put(Ui.Label("Số ngày thi", 10, true), 1);
                headings.Put(Ui.Label("Số ca mỗi ngày", 10, true), 2);
                DateTime date;
                if (slots.RowCount == 0 || !DateTime.TryParseExact(Cell(slots.Rows[0], "date"), "dd/MM/yyyy",
                    CultureInfo.InvariantCulture, DateTimeStyles.None, out date) || date.Year < 1753 || date.Year >= 9998)
                    date = DateTime.Today.AddDays(7);
                var first = fields.Put(new DateTimePicker { Format = DateTimePickerFormat.Custom, CustomFormat = "dd/MM/yyyy",
                    AccessibleName = "Ngày bắt đầu", MaxDate = new DateTime(9998, 1, 1), Value = date, Width = Ui.U(178), Anchor = AnchorStyles.Left });
                var days = fields.Put(Ui.Number("Số ngày thi", 1, 90, 1), 1);
                var count = fields.Put(Ui.Number("Số ca mỗi ngày", 2, 6, 4), 2);
                var weekdays = body.Put(Ui.Check("Bỏ qua thứ Bảy và Chủ nhật", false), 0, 4);
                var hours = body.Put(Ui.Table(new[] { -17, -17, -17, -17, -16, -16 }, -100), 0, 5);
                var clocks = new DateTimePicker[6];
                var defaults = new[] { "07:30", "09:45", "13:00", "15:15", "17:30", "19:45" };
                for (int i = 0; i < clocks.Length; i++)
                    clocks[i] = hours.Put(new DateTimePicker { Format = DateTimePickerFormat.Custom,
                        CustomFormat = "HH:mm", ShowUpDown = true, Anchor = AnchorStyles.Left | AnchorStyles.Right,
                        AccessibleName = "Giờ bắt đầu ca " + (i + 1), Value = DateTime.ParseExact(defaults[i], "HH:mm", CultureInfo.InvariantCulture) }, i);
                var resources = body.Put(Ui.Table(new[] { -50, -50 }, -100), 0, 6);
                resources.Put(Ui.Label("Số phòng tối đa mỗi ca", 10, true));
                resources.Put(Ui.Label("Giám thị có mặt mỗi ca", 10, true), 1);
                var numbers = body.Put(Ui.Table(new[] { -50, -50 }, -100), 0, 7);
                int suggested = rooms.RowCount > 0 ? rooms.RowCount : 3;
                var limit = numbers.Put(Ui.Number("Số phòng tối đa", 1, 1000000, suggested));
                var available = numbers.Put(Ui.Number("Giám thị có mặt", 0, 1000000, (int)Math.Min(1000000m, suggested * staff.Value)), 1);
                var preview = body.Put(Ui.Label("", 11, true, Ui.Green), 0, 8);
                var footerBar = body.Put(Ui.Table(new[] { -100, 98, 160 }, -100), 0, 9);
                footerBar.Put(Ui.Label("Có thể sửa từng ca sau khi tạo.", 10, false, Ui.Dim));
                dialog.CancelButton = footerBar.Put(Ui.Btn("Hủy", 90, delegate { dialog.DialogResult = DialogResult.Cancel; }), 1);
                Slot[] plan = null;
                var accept = footerBar.Put(Ui.Btn("Tạo ca", 152, delegate
                {
                    if (plan == null) return;
                    if (slots.RowCount > 0 && !Ui.Confirm(dialog, "Thay " + slots.RowCount + " ca trong bảng bằng " + plan.Length + " ca mới?")) return;
                    dialog.DialogResult = DialogResult.OK;
                }, "CalendarPlus", true), 2);
                dialog.AcceptButton = accept;
                EventHandler refresh = delegate
                {
                    for (int i = 0; i < clocks.Length; i++) clocks[i].Enabled = i < count.Value;
                    try
                    {
                        plan = CalendarSlots(first.Value, (int)days.Value, weekdays.Checked,
                            clocks.Take((int)count.Value).Select(c => c.Value.ToString("HH:mm", CultureInfo.InvariantCulture)).ToArray(),
                            (int)available.Value, (int)limit.Value);
                        CheckRetainedSlots(courses, "allowedSlotIds", plan);
                        CheckRetainedSlots(rooms, "availableSlotIds", plan);
                        int usable = Math.Min((int)limit.Value, (int)(available.Value / staff.Value));
                        if (usable == 0) throw new ArgumentException("Chưa đủ giám thị cho một phòng. Cần ít nhất " + staff.Value + " người.");
                        preview.ForeColor = Ui.Green;
                        preview.Text = plan.Length + " ca   ·   " + plan.First().DayLabel() + " – " + plan.Last().DayLabel() +
                            "   ·   Tối đa " + usable + " phòng/ca";
                    }
                    catch (Exception ex)
                    {
                        if (!(ex is ArgumentException || ex is System.IO.IOException)) throw;
                        preview.Text = ex.Message;
                        preview.ForeColor = Ui.Rust;
                        plan = null;
                    }
                    hints.SetToolTip(preview, preview.Text);
                    accept.Enabled = plan != null;
                };
                foreach (var input in new[] { days, count, limit, available }) input.ValueChanged += refresh;
                foreach (var clock in clocks) clock.ValueChanged += refresh;
                first.ValueChanged += refresh;
                weekdays.CheckedChanged += refresh;
                refresh(null, null);
                if (dialog.ShowDialog(this) != DialogResult.OK || plan == null) return;
                loading = true;
                try { ReplaceSlots(plan); }
                finally { loading = false; }
                MarkEdited();
                Hint();
                Note("Đã tạo " + plan.Length + " ca. Kiểm tra ngày giờ và số giám thị trước khi tiếp tục.");
            }
        }

        void ReplaceSlots(IEnumerable<Slot> plan)
        {
            slots.Rows.Clear();
            foreach (var slot in plan)
                slots.Rows.Add(slots.RowCount + 1, slot.slotId, slot.DayLabel(), slot.time, slot.invigilators, slot.maxRooms);
        }
    }
}
