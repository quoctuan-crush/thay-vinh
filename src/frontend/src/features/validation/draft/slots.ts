import type { SlotRow } from "../../../app/navigation";
import { code, dmy, iso, parseAsciiInt } from "../../../utils/format";
import { type DraftContext, TIME_RE } from "../validation.types";

export function inspectSlots(
  { draft, add }: DraftContext,
  staffPerRoom: number,
) {
  // 1. Inspect Slots
  const validSlotIds = new Set<string>();
  const slotMeta = new Map<
    string,
    { date: string; invigilators: number; maxRooms: number }
  >();
  const dateRows = new Map<string, { time: string; row: number }[]>();
  const seenSlotIds = new Map<string, number>();

  if (!draft.slots.length) {
    add({
      severity: "error",
      view: "slots",
      title: "Chưa có ca thi",
      message: "Hãy thêm ít nhất 2 ca thi trong cùng một ngày.",
    });
  }

  draft.slots.forEach((s: SlotRow, i: number) => {
    const sid = s.slotId.trim();
    const date = iso(s.date.trim());
    const time = s.time.trim();

    if (!code.test(sid)) {
      add({
        severity: "error",
        view: "slots",
        row: i,
        field: "slotId",
        title: `Ca thi dòng ${i + 1} · Mã ca sai`,
        message:
          "Mã ca phải gồm 1–64 ký tự chữ không dấu, số, dấu chấm hoặc gạch ngang/dưới.",
      });
    } else if (seenSlotIds.has(sid)) {
      add({
        severity: "error",
        view: "slots",
        row: i,
        field: "slotId",
        title: `Ca thi dòng ${i + 1} · Trùng mã ca`,
        message: `Mã ca "${sid}" đã xuất hiện ở dòng ${seenSlotIds.get(sid)! + 1}.`,
      });
    } else {
      seenSlotIds.set(sid, i);
      validSlotIds.add(sid);
    }

    if (!date) {
      add({
        severity: "error",
        view: "slots",
        row: i,
        field: "date",
        title: `Ca thi dòng ${i + 1} · Ngày thi không hợp lệ`,
        message: "Nhập ngày hợp lệ theo dạng dd/mm/yyyy (ví dụ 15/06/2027).",
      });
    }

    if (!TIME_RE.test(time)) {
      add({
        severity: "error",
        view: "slots",
        row: i,
        field: "time",
        title: `Ca thi dòng ${i + 1} · Giờ bắt đầu sai`,
        message:
          "Nhập giờ theo định dạng 24 giờ HH:MM (ví dụ 07:30 hoặc 13:30).",
      });
    }

    if (date && TIME_RE.test(time)) {
      const list = dateRows.get(date) ?? [];
      const dup = list.find((x) => x.time === time);
      if (dup) {
        add({
          severity: "error",
          view: "slots",
          row: i,
          field: "time",
          title: `Ca thi dòng ${i + 1} · Trùng ngày và giờ`,
          message: `Thời điểm ${s.date.trim()} · ${time} bị trùng với dòng ${dup.row + 1}.`,
        });
      } else {
        list.push({ time, row: i });
        dateRows.set(date, list);
      }
    }

    const inv = parseAsciiInt(s.invigilators, 0, 1_000_000);
    if (inv === null) {
      add({
        severity: "error",
        view: "slots",
        row: i,
        field: "invigilators",
        title: `Ca thi dòng ${i + 1} · Giám thị không hợp lệ`,
        message: "Số giám thị phải là số nguyên không âm.",
      });
    } else if (
      Number.isInteger(staffPerRoom) &&
      staffPerRoom >= 1 &&
      inv < staffPerRoom
    ) {
      add({
        severity: "warning",
        view: "slots",
        row: i,
        field: "invigilators",
        title: `Ca thi dòng ${i + 1} · Thiếu giám thị mở phòng`,
        message: `Ca có ${inv} giám thị nhưng cần ${staffPerRoom} giám thị/phòng nên ca này sẽ mở được 0 phòng.`,
      });
    }

    const maxR = parseAsciiInt(s.maxRooms, 1, 1_000_000);
    if (maxR === null) {
      add({
        severity: "error",
        view: "slots",
        row: i,
        field: "maxRooms",
        title: `Ca thi dòng ${i + 1} · Phòng tối đa không hợp lệ`,
        message: "Giới hạn số phòng mỗi ca phải là số nguyên từ 1 trở lên.",
      });
    }

    if (code.test(sid) && date && inv !== null && maxR !== null) {
      slotMeta.set(sid, { date, invigilators: inv, maxRooms: maxR });
    }
  });

  for (const [date, list] of dateRows) {
    if (list.length < 2) {
      add({
        severity: "error",
        view: "slots",
        row: list[0].row,
        field: "date",
        title: `Ngày ${dmy(date)} chưa đủ ca`,
        message: `Ngày ${dmy(date)} mới có 1 ca. Mỗi ngày thi cần từ 2 đến 6 ca.`,
      });
    } else if (list.length > 6) {
      add({
        severity: "error",
        view: "slots",
        row: list[6].row,
        field: "date",
        title: `Ngày ${dmy(date)} vượt quá 6 ca`,
        message: `Ngày ${dmy(date)} đang có ${list.length} ca (tối đa 6 ca mỗi ngày).`,
      });
    }
  }

  return { validSlotIds, slotMeta };
}
