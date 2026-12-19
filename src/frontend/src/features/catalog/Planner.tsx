import { CalendarPlus, X } from "lucide-react";
import { useState } from "react";
import { current, edit, update } from "../../store/exam.store";
import { iso, dmy, splitCodes } from "../../utils/format";
import { Button, FieldLabel, Input, InsetPanel } from "../../components/ui";

export function Planner({ close }: { close: () => void }) {
  const [date, setDate] = useState(iso(current().draft.slots[0]?.date ?? ""));
  const [days, setDays] = useState(2);
  const [times, setTimes] = useState("07:30, 13:30");
  const [staff, setStaff] = useState(6);
  const [rooms, setRooms] = useState(3);

  function generate() {
    const list = splitCodes(times);
    if (
      !date ||
      !Number.isInteger(days) ||
      days < 1 ||
      days > 120 ||
      !Number.isInteger(staff) ||
      staff < 0 ||
      !Number.isInteger(rooms) ||
      rooms < 1 ||
      list.length < 2 ||
      list.length > 6 ||
      new Set(list).size !== list.length ||
      list.some((t) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(t))
    ) {
      update({
        error:
          "Chọn 1–120 ngày và 2–6 giờ hợp lệ, không trùng. Kiểm tra số phòng và giám thị.",
      });
      return;
    }
    const slots = Array.from({ length: days }, (_, i) =>
      list.map((time, j) => ({
        slotId: "C" + (i * list.length + j + 1),
        date: dmy(
          new Date(Date.parse(date) + 86400000 * i).toISOString().slice(0, 10),
        ),
        time,
        invigilators: String(staff),
        maxRooms: String(rooms),
      })),
    ).flat();
    edit({ slots });
    close();
  }

  return (
    <InsetPanel className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <CalendarPlus className="size-4 text-indigo-500" />
          Tạo nhanh nhiều ca
        </h3>
        <Button
          variant="ghost"
          size="iconSm"
          aria-label="Đóng công cụ tạo ca"
          onClick={close}
        >
          <X />
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <FieldLabel>
          Ngày đầu
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </FieldLabel>
        <FieldLabel>
          Số ngày
          <Input
            type="number"
            min={1}
            max={120}
            value={days}
            onChange={(e) => setDays(+e.target.value)}
          />
        </FieldLabel>
        <FieldLabel>
          Giờ bắt đầu
          <Input
            value={times}
            className="font-mono text-xs"
            onChange={(e) => setTimes(e.target.value)}
          />
        </FieldLabel>
        <FieldLabel>
          Giám thị mỗi ca
          <Input
            type="number"
            min={0}
            value={staff}
            onChange={(e) => setStaff(+e.target.value)}
          />
        </FieldLabel>
        <FieldLabel>
          Phòng tối đa
          <Input
            type="number"
            min={1}
            value={rooms}
            onChange={(e) => setRooms(+e.target.value)}
          />
        </FieldLabel>
      </div>

      <div className="flex justify-end">
        <Button variant="primary" size="sm" onClick={generate}>
          Thay bảng ca hiện tại
        </Button>
      </div>
    </InsetPanel>
  );
}
