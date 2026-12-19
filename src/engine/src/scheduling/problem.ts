import { DEFAULT_CONFIG } from "../../../shared/contracts";
import {
  checkTime,
  InputError,
  order,
  type Snapshot,
} from "./validation/solver-schema";
import { conflicts, issue } from "./graph/conflicts";
import { capacity } from "./rooms/capacity";

function index<T>(rows: T[], id: (row: T) => string, label: string) {
  if (!rows.length)
    throw new InputError("Thiếu dữ liệu " + label + ".", {
      code: "EMPTY_CATALOG",
    });
  const table = new Map<string, T>();
  for (const row of rows) {
    const key = id(row);
    if (!key || table.has(key))
      throw new InputError("Thiếu hoặc trùng mã " + label + " " + key + ".", {
        code: "DUPLICATE_ID",
      });
    table.set(key, row);
  }
  return table;
}
function calendar(snapshot: Snapshot) {
  const sorted = [...snapshot.slots].sort(
    (a, b) => order(a.date, b.date) || order(a.time, b.time),
  );
  const slots = index(sorted, (s) => s.slotId, "ca"),
    pos = new Map<string, number>(),
    minutes = new Map<string, number>();
  let previous = "",
    start = 0,
    position = 0;
  for (const [id, s] of slots) {
    if (
      !/^\d{4}-\d\d-\d\d$/.test(s.date) ||
      s.date.startsWith("0000") ||
      !Number.isFinite(Date.parse(s.date)) ||
      new Date(s.date).toISOString().slice(0, 10) !== s.date
    )
      throw new InputError("Ngày thi không hợp lệ ở ca " + id + ".", {
        code: "INVALID_DATE",
      });
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(s.time))
      throw new InputError("Giờ thi phải có dạng HH:mm.", {
        code: "INVALID_TIME",
      });
    const [h, m] = s.time.split(":").map(Number),
      next = h * 60 + m;
    if (slots.get(previous)?.date === s.date) {
      if (next === start)
        throw new InputError("Hai ca trùng thời gian.", {
          code: "SLOT_OVERLAP",
        });
      minutes.set(previous, next - start);
      if (++position >= 6)
        throw new InputError("Mỗi ngày tối đa sáu ca.", {
          code: "TOO_MANY_SLOTS",
        });
    } else position = 0;
    pos.set(id, position);
    minutes.set(id, 1440 - next);
    previous = id;
    start = next;
  }
  return { slots, pos, minutes };
}
// Plain data can be cloned into a worker pool without rebuilding the graph.
export function prepare(snapshot: Snapshot, deadline = Infinity) {
  checkTime(deadline);
  const weights = snapshot.weights ?? DEFAULT_CONFIG.weights;
  if (weights.length !== 4 || weights.some((w) => !Number.isFinite(w) || w < 0))
    throw new InputError("Cần bốn trọng số không âm.", {
      code: "INVALID_WEIGHTS",
    });
  const courses = index(snapshot.courses, (c) => c.courseId, "môn"),
    rooms = index(snapshot.rooms, (r) => r.roomId, "phòng");
  const { slots, pos, minutes } = calendar(snapshot);
  const students = new Map<string, Set<string>>(),
    sizes = new Map<string, number>();
  for (const { courseId: id, studentId } of snapshot.enrollments) {
    if (!courses.has(id))
      issue(courses, "UNKNOWN_COURSE", "Đăng ký chứa mã môn không tồn tại", [
        id,
      ]);
    const group = students.get(studentId) ?? new Set<string>();
    if (group.has(id))
      issue(courses, "DUPLICATE_REGISTRATION", "Trùng cặp sinh viên và môn", [
        id,
      ]);
    group.add(id);
    students.set(studentId, group);
    sizes.set(id, (sizes.get(id) ?? 0) + 1);
    if (group.size > slots.size)
      issue(courses, "TOO_FEW_SLOTS", "Một sinh viên thi nhiều môn hơn số ca", [
        ...group,
      ]);
  }
  for (const [id, c] of courses) {
    if (c.enrolled != null) {
      if (!Number.isSafeInteger(c.enrolled) || c.enrolled <= 0)
        issue(courses, "INVALID_ENROLLED", "Sĩ số phải là số nguyên dương", [
          id,
        ]);
      if (sizes.has(id) && sizes.get(id) !== c.enrolled)
        issue(
          courses,
          "ENROLLMENT_MISMATCH",
          "Sĩ số khác số sinh viên đăng ký",
          [id],
        );
      sizes.set(id, c.enrolled);
    }
    if (!sizes.has(id))
      issue(
        courses,
        "NO_ENROLLMENTS",
        "Cần nhập sĩ số hoặc danh sách đăng ký",
        [id],
      );
  }
  const adj = conflicts(courses, students, slots.size, deadline);
  const resources = capacity(slots, rooms, snapshot.invigilatorsPerRoom ?? 2);
  const domains = new Map<string, string[]>(),
    slotIds = [...slots.keys()];
  for (const [id, c] of courses) {
    checkTime(deadline);
    const ids = c.allowedSlotIds ?? slotIds;
    let allowed = new Set(ids);
    if (allowed.size !== ids.length)
      issue(courses, "DUPLICATE_SLOT", "Trùng mã ca được phép", [id]);
    if (ids.some((s) => !slots.has(s)))
      issue(courses, "UNKNOWN_SLOT", "Môn tham chiếu ca không tồn tại", [id]);
    if (c.fixedSlotId) {
      if (!allowed.has(c.fixedSlotId))
        issue(
          courses,
          "INVALID_FIXED_SLOT",
          "Ca cố định nằm ngoài miền cho phép",
          [id],
        );
      allowed = new Set([c.fixedSlotId]);
    }
    const duration = c.durationMinutes;
    if (duration != null) {
      if (!Number.isInteger(duration) || duration < 1 || duration > 600)
        issue(
          courses,
          "INVALID_DURATION",
          "Thời lượng phải từ 1 đến 600 phút",
          [id],
        );
      for (const s of allowed)
        if (minutes.get(s)! < duration) allowed.delete(s);
      if (!allowed.size)
        issue(
          courses,
          "NO_DURATION_SLOT",
          "Không đủ thời gian trước ca tiếp theo hoặc nửa đêm",
          [id],
        );
    }
    const options = slotIds.filter((s) => {
      const r = resources.get(s)!;
      return (
        allowed.has(s) &&
        (c.requireLab ? r.labSeats : r.seats) >= sizes.get(id)!
      );
    });
    if (!options.length)
      issue(
        courses,
        "NO_CAPACITY",
        "Không có ca đủ chỗ. Kiểm tra loại phòng và số giám thị",
        [id],
      );
    domains.set(id, options);
  }
  return {
    courses,
    rooms,
    slots,
    pos,
    sizes,
    adj,
    resources,
    domains,
    weights,
    slotOrder: snapshot.slots.map((s) => s.slotId),
  };
}
export type Problem = ReturnType<typeof prepare>;
export type TimedProblem = Problem & { deadline: number };
