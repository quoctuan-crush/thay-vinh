import { lecturerKey as normalizeLecturer } from "../../../../shared/validation/lecturer";
import {
  InputError,
  checkTime,
  type Subject,
} from "../validation/solver-schema";

export const lecturerKey = (c: Subject) => normalizeLecturer(c.lecturer);
export function issue(
  courses: Map<string, Subject>,
  code: string,
  message: string,
  ids: string[],
  slot?: string,
): never {
  const fields: Record<string, string> = {
    UNKNOWN_CONFLICT: "conflictIds",
    SELF_CONFLICT: "conflictIds",
    DUPLICATE_CONFLICT: "conflictIds",
    NO_DURATION_SLOT: "durationMinutes",
    INVALID_DURATION: "durationMinutes",
    INVALID_ENROLLED: "enrolled",
    NO_ENROLLMENTS: "enrolled",
    NO_CAPACITY: "enrolled",
    DUPLICATE_REGISTRATION: "studentIds",
    ENROLLMENT_MISMATCH: "studentIds",
  };
  const index = [...courses.keys()].findIndex((c) => ids.includes(c));
  const text =
    message +
    " (môn " +
    ids.slice(0, 4).join(", ") +
    (slot ? ", ca " + slot : "") +
    ").";
  throw new InputError(
    text,
    index < 0
      ? { code }
      : {
          code,
          source: "grid",
          field: fields[code] ?? "allowedSlotIds",
          line: index + 1,
        },
  );
}
export function conflicts(
  courses: Map<string, Subject>,
  students: Map<string, Set<string>>,
  slots: number,
  deadline: number,
) {
  const adj = new Map(
    [...courses.keys()].map((c) => [c, new Map<string, number>()]),
  );
  function link(a: string, b: string, weight = 0) {
    const total = (adj.get(a)!.get(b) ?? 0) + weight;
    adj.get(a)!.set(b, total);
    adj.get(b)!.set(a, total);
  }
  function connect(group: string[], weight: number) {
    for (let i = 0; i < group.length; i++) {
      checkTime(deadline);
      for (let j = 0; j < i; j++) link(group[i], group[j], weight);
    }
  }
  const groups = new Map<string, { ids: string[]; count: number }>();
  for (const group of students.values()) {
    if (group.size < 2) continue;
    const ids = [...group].sort(),
      key = JSON.stringify(ids);
    const entry = groups.get(key);
    if (entry) entry.count++;
    else groups.set(key, { ids, count: 1 });
  }
  for (const { ids, count } of groups.values()) connect(ids, count);
  // Explicit conflicts and shared lecturers add hard edges only.
  const lecturers = new Map<string, string[]>();
  for (const [id, c] of courses) {
    checkTime(deadline);
    const seen = new Set<string>();
    for (const other of c.conflictIds ?? []) {
      if (!adj.has(other))
        issue(courses, "UNKNOWN_CONFLICT", "Môn xung đột không tồn tại", [
          id,
          other,
        ]);
      if (id === other)
        issue(courses, "SELF_CONFLICT", "Môn không thể xung đột với chính nó", [
          id,
        ]);
      if (seen.has(other))
        issue(courses, "DUPLICATE_CONFLICT", "Trùng mã môn xung đột", [
          id,
          other,
        ]);
      seen.add(other);
      link(id, other);
    }
    const key = lecturerKey(c);
    if (key) {
      const group = lecturers.get(key) ?? [];
      group.push(id);
      lecturers.set(key, group);
    }
  }
  for (const ids of lecturers.values()) {
    if (ids.length > slots)
      issue(
        courses,
        "TOO_FEW_SLOTS",
        "Một giảng viên phụ trách nhiều môn hơn số ca",
        ids,
      );
    connect(ids, 0);
  }
  return adj;
}
