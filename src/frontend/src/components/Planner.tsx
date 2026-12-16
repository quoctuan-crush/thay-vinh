import { useState } from "react";
import { current, edit, update } from "../entities/store";
import { iso, dmy, splitCodes } from "../entities/format";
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
    <div className="inset">
      <h3>Tạo nhanh nhiều ca</h3>
      <div className="fields">
        <label>
          Ngày đầu
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <label>
          Số ngày
          <input
            type="number"
            min={1}
            max={120}
            value={days}
            onChange={(e) => setDays(+e.target.value)}
          />
        </label>
        <label>
          Giờ bắt đầu
          <input value={times} onChange={(e) => setTimes(e.target.value)} />
        </label>
        <label>
          Giám thị mỗi ca
          <input
            type="number"
            min={0}
            value={staff}
            onChange={(e) => setStaff(+e.target.value)}
          />
        </label>
        <label>
          Phòng tối đa
          <input
            type="number"
            min={1}
            value={rooms}
            onChange={(e) => setRooms(+e.target.value)}
          />
        </label>
      </div>
      <button onClick={generate}>Thay bảng ca hiện tại</button>
    </div>
  );
}
