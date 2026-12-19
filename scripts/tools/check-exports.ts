import { delimiter, join } from "node:path";
import type { Intake } from "../../src/shared/contracts";
import { intake } from "../../src/engine/src/intake/intake";
import { readUtf8 } from "./convert";
import { csvRows, toRow } from "../../src/engine/src/intake/parsers/csv";

function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw Error(message);
}
function field(value: unknown) {
  const text = String(value ?? "");
  return /^[\s\uFEFF]*[=+@-]|^[\r\t\n]/.test(text) ? "'" + text : text;
}
function read(csv: string, kind: "rooms" | "courses") {
  const records = csvRows(csv, kind, ",");
  const header = records.next().value?.cells;
  check(
    header && new Set(header).size === header.length,
    "Tiêu đề CSV bị thiếu hoặc bị trùng.",
  );
  const rows: Record<string, string>[] = [];
  for (const { loc, cells } of records) {
    check(
      cells.length === header.length,
      "Sai số cột ở dòng " + loc.line + ".",
    );
    rows.push(toRow(header, cells));
  }
  return rows;
}
// Check the two exports against the imported catalog independently of the solver.
export function verifyExports(
  source: Intake,
  courseCsv: string,
  roomCsv: string,
) {
  check(
    source.slots && source.rooms && source.rows.length,
    "Cần đủ dữ liệu môn, ca và phòng.",
  );
  const courses = new Map(source.rows.map((c) => [c.courseId, c])),
    slots = new Map(source.slots.map((s) => [s.slotId, s])),
    rooms = new Map(source.rooms.map((r) => [r.roomId, r]));
  const exams = read(courseCsv, "courses"),
    allocations = read(roomCsv, "rooms");
  const assigned = new Map(exams.map((e) => [e.ma_mon, e.ma_ca]));
  check(
    exams.length === courses.size && assigned.size === courses.size,
    "Mỗi môn phải có đúng một dòng lịch.",
  );
  const byCourse = new Map<string, typeof allocations>(),
    booked = new Map<string, Set<string>>();
  for (const a of allocations) {
    const c = courses.get(a.ma_mon),
      room = rooms.get(a.ma_phong),
      slot = slots.get(a.ma_ca);
    check(c && room && slot, "Mã tham chiếu trong lịch phòng không hợp lệ.");
    const used = booked.get(a.ma_ca) ?? new Set<string>();
    check(!used.has(a.ma_phong), "Phòng bị xếp trùng ca.");
    used.add(a.ma_phong);
    booked.set(a.ma_ca, used);
    check(room.availableSlotIds.includes(a.ma_ca), "Phòng đóng trong ca thi.");
    check(!c.requireLab || room.lab, "Môn cần phòng máy.");
    check(
      /^\d+$/.test(a.so_sv_xep) &&
        Number(a.so_sv_xep) > 0 &&
        Number(a.so_sv_xep) <= room.capacity &&
        a.suc_chua_phong === String(room.capacity),
      "Sai số ghế phân bổ.",
    );
    check(a.toa_nha === field(room.building), "Sai tòa nhà.");
    const group = byCourse.get(a.ma_mon) ?? [];
    group.push(a);
    byCourse.set(a.ma_mon, group);
  }
  let enrolled = 0;
  const people = new Map<string, Set<string>>();
  for (const e of exams) {
    const c = courses.get(e.ma_mon),
      s = slots.get(e.ma_ca);
    check(
      c && s && c.allowedSlotIds.includes(e.ma_ca),
      "Môn hoặc ca thi không hợp lệ.",
    );
    const count = booked.get(s.slotId)?.size ?? 0;
    check(
      count <= s.maxRooms && 2 * count <= s.invigilators,
      "Vượt giới hạn phòng hoặc thiếu giám thị theo định mức mặc định.",
    );
    check(
      e.ngay_thi === s.date && e.gio_thi === s.time,
      "Ngày hoặc giờ thi sai.",
    );
    check(
      e.ten_mon === field(c.name) &&
        e.giang_vien === field(c.lecturer) &&
        e.thoi_luong_phut === field(c.durationMinutes),
      "Sai thông tin môn thi.",
    );
    const rows = byCourse.get(e.ma_mon) ?? [];
    check(
      rows.every((a) =>
        ["ngay_thi", "gio_thi", "ma_ca", "ten_mon"].every((k) => a[k] === e[k]),
      ),
      "Lịch môn và lịch phòng không khớp.",
    );
    check(
      rows.reduce((n, r) => n + Number(r.so_sv_xep), 0) === c.enrolled &&
        e.si_so === String(c.enrolled),
      "Sai sĩ số hoặc chưa đủ ghế.",
    );
    check(
      String(rows.reduce((n, r) => n + Number(r.suc_chua_phong), 0)) ===
        e.tong_cho,
      "Sai tổng sức chứa.",
    );
    check(
      field(
        rows.map((r) => r.ma_phong + " (" + r.so_sv_xep + ")").join(" | "),
      ) === e.phong_thi,
      "Sai danh sách phòng.",
    );
    enrolled += c.enrolled;
    for (const id of c.conflictIds)
      check(assigned.get(id) !== s.slotId, "Hai môn xung đột cùng ca.");
    const present = people.get(s.slotId) ?? new Set<string>();
    const ids = c.studentIds.map((id) => "SV:" + id);
    if (c.lecturer) ids.push("GV:" + c.lecturer.toLowerCase());
    for (const id of ids) {
      check(!present.has(id), "Sinh viên hoặc giảng viên bị trùng lịch.");
      present.add(id);
    }
    people.set(s.slotId, present);
  }
  return {
    exams: exams.length,
    allocations: allocations.length,
    enrolled,
    slots: booked.size,
  };
}
if (require.main === module) {
  try {
    const paths = process.env.EXAM_SMOKE_INPUT?.split(delimiter),
      folder = process.argv[2];
    check(
      folder && paths && (paths.length === 3 || paths.length === 4),
      "Cần thư mục kết quả và EXAM_SMOKE_INPUT gồm đường dẫn môn, ca, phòng và DIMACS nếu có.",
    );
    const [csv, slotCsv, roomCsv, dimacs] = paths.map(readUtf8);
    const source = intake({ action: "parse", csv, slotCsv, roomCsv, dimacs });
    console.log(
      verifyExports(
        source,
        readUtf8(join(folder, "external-courses.csv")),
        readUtf8(join(folder, "external-rooms.csv")),
      ),
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
