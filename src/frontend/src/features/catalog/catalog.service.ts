import { nameTooLong } from "../../../../shared/validation/identifiers";
import type { Draft, EditorView } from "../../app/navigation";
import type { Catalog, Slot, Intake } from "../../../../shared/contracts";
import { code, splitCodes, iso, dmy, parseAsciiInt } from "../../utils/format";
import { api } from "../../services/api";

export class InputIssue extends Error {
  constructor(
    public view: EditorView,
    message: string,
    public row = 0,
  ) {
    super(message);
  }
}
export async function prepare(d: Draft): Promise<Catalog> {
  if (!d.courses.length)
    throw new InputIssue("courses", "Hãy thêm ít nhất một môn thi.");
  if (!Number.isSafeInteger(d.invigilatorsPerRoom) || d.invigilatorsPerRoom < 1)
    throw new InputIssue(
      "rooms",
      "Số giám thị mỗi phòng phải là số nguyên dương.",
    );
  if (!d.slots.length) throw new InputIssue("slots", "Hãy nhập ca thi.");
  const dates = new Map<string, number>(),
    times = new Set<string>(),
    ids = new Set<string>();
  const slots: Slot[] = d.slots.map((s, i) => {
    const date = iso(s.date.trim()),
      time = s.time.trim(),
      slotId = s.slotId.trim(),
      invigilators = parseAsciiInt(s.invigilators, 0, 1_000_000),
      maxRooms = parseAsciiInt(s.maxRooms, 1, 1_000_000);
    if (
      !date ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
      !code.test(slotId) ||
      ids.has(slotId) ||
      times.has(date + time) ||
      invigilators === null ||
      maxRooms === null
    )
      throw new InputIssue(
        "slots",
        "Dòng " +
          (i + 1) +
          " · Kiểm tra mã ca, ngày giờ, số giám thị và giới hạn phòng. Mã ca và giờ thi không được trùng.",
        i,
      );
    times.add(date + time);
    ids.add(slotId);
    dates.set(date, (dates.get(date) ?? 0) + 1);
    return {
      date,
      time,
      slotId,
      invigilators,
      maxRooms,
    };
  });
  for (const [date, n] of dates)
    if (n < 2 || n > 6)
      throw new InputIssue(
        "slots",
        "Ngày " + dmy(date) + " cần từ 2 đến 6 ca.",
      );
  slots.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  if (!d.rooms.length)
    throw new InputIssue("rooms", "Hãy thêm ít nhất một phòng thi.");
  const seen = new Set<string>();
  const rooms = d.rooms.map((r, i) => {
    const roomId = r.roomId.trim(),
      building = r.building.trim(),
      capacity = parseAsciiInt(r.capacity, 1, 1_000_000),
      list = splitCodes(r.availableSlotIds);
    if (
      !code.test(roomId) ||
      !building ||
      nameTooLong(building) ||
      seen.has(roomId) ||
      capacity === null ||
      list.some((id) => !ids.has(id)) ||
      new Set(list).size !== list.length
    )
      throw new InputIssue(
        "rooms",
        "Dòng " +
          (i + 1) +
          " · Kiểm tra mã phòng, tòa, số chỗ và mã ca mở phòng.",
        i,
      );
    seen.add(roomId);
    return {
      roomId,
      building,
      capacity,
      lab: r.lab,
      availableSlotIds: list.length ? list : [...ids],
    };
  });
  const { rows } = await api.validate({ rows: d.courses, slots });
  const courses = rows.map((c) => ({
    courseId: c.courseId,
    name: c.name,
    lecturer: c.lecturer,
    enrolled: c.enrolled,
    durationMinutes: c.durationMinutes,
    requireLab: c.requireLab,
    allowedSlotIds: c.allowedSlotIds,
    conflictIds: c.conflictIds,
  }));
  const enrollments = rows.flatMap((c) =>
    c.studentIds.map((studentId) => ({ courseId: c.courseId, studentId })),
  );
  return {
    invigilatorsPerRoom: d.invigilatorsPerRoom,
    slots,
    rooms,
    courses,
    enrollments,
  };
}
export function imported(data: Intake, d: Draft, hasCourses: boolean): Draft {
  const slots =
    data.slots?.map((s) => ({
      ...s,
      date: dmy(s.date),
      maxRooms: String(s.maxRooms),
      invigilators: String(s.invigilators),
    })) ?? d.slots;
  const list = (a: string[] = []) =>
    slots.every((s) => a.includes(s.slotId)) ? "" : a.join(", ");
  return {
    ...d,
    slots,
    rooms:
      data.rooms?.map((r) => ({
        ...r,
        capacity: String(r.capacity),
        availableSlotIds: list(r.availableSlotIds),
      })) ?? d.rooms,
    courses: !hasCourses
      ? d.courses
      : data.rows.map((c) => ({
          ...c,
          lecturer: c.lecturer ?? "",
          durationMinutes: String(c.durationMinutes ?? 90),
          enrolled: c.enrolled ? String(c.enrolled) : "",
          conflictIds: c.conflictIds.join(", "),
          allowedSlotIds: list(c.allowedSlotIds),
          studentIds: c.studentIds.join(", "),
        })),
  };
}
