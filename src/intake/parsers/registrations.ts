import { isDeepStrictEqual } from "node:util";
import type { Course } from "../../shared/contracts";
import {
  CODE,
  COURSE_LIMIT,
  Location,
  integer,
  isRecord,
  text,
  type CourseInput,
} from "../validation";
import { columnKey, csvRows, toRow } from "./csv";

const headers = {
  courseId: ["ma_mon"],
  name: ["ten_mon"],
  studentId: ["ma_sv"],
  enrolled: ["so_sv", "si_so", "so_sinh_vien"],
  lecturer: ["giang_vien"],
  durationMinutes: ["thoi_luong", "so_phut", "thoi_luong_phut"],
  allowedSlotIds: ["ca_cho_phep"],
  requireLab: ["phong_may"],
  vertex: ["dinh", "vertexid"],
  conflictIds: ["mon_xung_dot"],
};
const aliases = new Map<string, string>();
for (const [name, labels] of Object.entries(headers))
  for (const key of [name.toLowerCase(), ...labels]) aliases.set(key, name);
function columns(loc: Location, labels: string[]) {
  const keys: string[] = [];
  for (const [i, label] of labels.entries()) {
    const field =
      aliases.get(columnKey(label)) ??
      loc.fail(
        "",
        "Không nhận ra cột " + (label || i + 1) + ". Kiểm tra tiêu đề CSV.",
        "UNKNOWN_HEADER",
      );
    if (keys.includes(field))
      loc.fail(field, "Trùng cột " + label + ".", "DUPLICATE_HEADER");
    keys.push(field);
  }
  if (
    !keys.includes("courseId") ||
    !keys.includes("name") ||
    !(keys.includes("enrolled") || keys.includes("studentId"))
  )
    loc.fail(
      "",
      "Cần ma_mon, ten_mon và một trong hai cột ma_sv hoặc so_sv.",
      "MISSING_HEADER",
    );
  return keys;
}
function courseFrom(
  row: Record<string, unknown>,
  loc: Location,
  slots: Set<string>,
  rosterOnly = false,
): Course {
  for (const field of [
    "courseId",
    "name",
    "lecturer",
    "durationMinutes",
    "requireLab",
  ]) {
    const value = row[field];
    if (
      value != null &&
      (typeof value === "object" ||
        (typeof value === "boolean" && field !== "requireLab"))
    )
      loc.fail(field, "Giá trị của " + field + " không hợp lệ.");
  }
  const courseId = text(row.courseId),
    name = text(row.name);
  if (!CODE.test(courseId))
    loc.fail(
      "courseId",
      "Mã môn phải bắt đầu bằng chữ không dấu hoặc số, tối đa 64 ký tự. Có thể dùng thêm dấu chấm, gạch ngang và gạch dưới.",
      "INVALID_ID",
    );
  if (!name || [...name].length > 160)
    loc.fail("name", "Tên môn phải có từ 1 đến 160 ký tự.");
  const lecturer = text(row.lecturer).normalize("NFC").replace(/\s+/gu, " ");
  if ([...lecturer].length > 160)
    loc.fail("lecturer", "Tên giảng viên dài quá 160 ký tự.");
  const enrolled = rosterOnly
    ? 0
    : (integer(text(row.enrolled), 1, 1000000) ??
      loc.fail(
        "enrolled",
        "Nhập sĩ số từ 1 đến 1.000.000 cho môn " + courseId + ".",
        "INVALID_ENROLLED",
      ));
  const lab = text(row.requireLab).toLowerCase();
  if (!["", "0", "1", "true", "false"].includes(lab))
    loc.fail("requireLab", "Cột phòng máy chỉ nhận 0 hoặc 1.");
  const allowed = loc.codes(row.allowedSlotIds, "allowedSlotIds");
  for (const slot of allowed)
    if (!slots.has(slot))
      loc.fail(
        "allowedSlotIds",
        "Ca " + slot + " không có trong danh sách ca thi.",
        "UNKNOWN_SLOT",
      );
  const conflictIds = loc.codes(row.conflictIds, "conflictIds").sort();
  if (conflictIds.includes(courseId))
    loc.fail(
      "conflictIds",
      "Môn không thể xung đột với chính nó.",
      "SELF_CONFLICT",
    );
  const course: Course = {
    courseId,
    name,
    lecturer: lecturer || null,
    enrolled,
    allowedSlotIds: allowed.length ? allowed.sort() : [...slots],
    requireLab: lab === "1" || lab === "true",
    conflictIds,
  };
  const minutes = text(row.durationMinutes);
  if (minutes)
    course.durationMinutes =
      integer(minutes, 1, 600) ??
      loc.fail(
        "durationMinutes",
        "Thời lượng phải từ 1 đến 600 phút.",
        "INVALID_DURATION",
      );
  return course;
}
function checkConflicts(
  course: Course,
  all: ReadonlyMap<string, unknown>,
  loc: Location,
) {
  for (const other of course.conflictIds)
    if (!all.has(other))
      loc.fail(
        "conflictIds",
        "Môn xung đột " + other + " không có trong danh sách.",
        "UNKNOWN_CONFLICT",
      );
}

interface Entry {
  course: Course;
  loc: Location;
  vertex?: number;
  roster: Map<string, number>;
}
const courseKeys = (Object.keys(headers) as (keyof typeof headers)[]).filter(
  (k) => k !== "studentId" && k !== "vertex",
);
export function readCourses(raw: string, ids: string[]) {
  const slots = new Set(ids),
    records = csvRows(raw);
  const header =
    records.next().value ??
    new Location("CSV", 1).fail(
      "",
      "CSV trống. Hãy chọn tệp có tiêu đề và dữ liệu.",
      "EMPTY_CSV",
    );
  const keys = columns(header.loc, header.cells),
    rosterOnly = !keys.includes("enrolled");
  const entries = new Map<string, Entry>(),
    owner = new Map<number, string>();
  for (const { loc, cells } of records) {
    if (cells.length !== keys.length)
      loc.fail(
        "",
        "Có " + cells.length + " cột, tiêu đề có " + keys.length + " cột.",
        "COLUMN_COUNT",
      );
    const row = toRow(keys, cells),
      course = courseFrom(row, loc, slots, rosterOnly);
    const id = course.courseId,
      student = row.studentId;
    if (student !== undefined && !CODE.test(student))
      loc.fail(
        "studentIds",
        "Mã sinh viên trống hoặc không hợp lệ.",
        "INVALID_ID",
      );
    const vertex = row.vertex
      ? (integer(row.vertex, 1, COURSE_LIMIT) ??
        loc.fail("vertex", "Số đỉnh phải từ 1 đến 10.000."))
      : undefined;
    let entry = entries.get(id);
    if (entry) {
      const first = entry.loc.line;
      if (!student)
        loc.fail(
          "courseId",
          "Trùng mã môn " + id + " với dòng " + first + ".",
          "DUPLICATE_ID",
        );
      const previous = entry.roster.get(student);
      if (previous)
        loc.fail(
          "studentIds",
          "Trùng đăng ký của dòng " + previous + ".",
          "DUPLICATE_REGISTRATION",
        );
      const original = entry.course;
      const changed = courseKeys.find(
        (k) => !isDeepStrictEqual(original[k], course[k]),
      );
      if (changed || entry.vertex !== vertex)
        loc.fail(
          changed ?? "vertex",
          "Thông tin môn " + id + " không thống nhất với dòng " + first + ".",
          "INCONSISTENT_COURSE",
        );
    } else {
      if (entries.size >= COURSE_LIMIT)
        loc.fail("courseId", "Chỉ nhận tối đa 10.000 môn.", "TOO_MANY_COURSES");
      if (vertex) {
        if (owner.has(vertex))
          loc.fail(
            "vertex",
            "Đỉnh " + vertex + " đã gắn với môn " + owner.get(vertex) + ".",
            "DUPLICATE_VERTEX",
          );
        owner.set(vertex, id);
      }
      entry = { course, loc, vertex, roster: new Map() };
      entries.set(id, entry);
    }
    if (student) entry.roster.set(student, loc.line);
  }
  if (!entries.size)
    header.loc.fail(
      "",
      "CSV chỉ có tiêu đề. Hãy thêm ít nhất một môn.",
      "EMPTY_CSV",
    );
  const rows: CourseInput[] = [],
    vertices: CourseInput[] = [];
  for (const [id, { course, loc, vertex, roster }] of entries) {
    if (owner.size && (!vertex || vertex > entries.size))
      loc.fail(
        "vertex",
        "Cột dinh phải đánh số đủ từ 1 đến " +
          entries.size +
          " hoặc để trống toàn bộ.",
        "MISSING_VERTEX",
      );
    if (roster.size && course.enrolled && course.enrolled !== roster.size)
      loc.fail(
        "enrolled",
        "Sĩ số môn " + id + " không khớp với " + roster.size + " đăng ký.",
        "ENROLLMENT_MISMATCH",
      );
    checkConflicts(course, entries, loc);
    const input = {
      ...course,
      studentIds: [...roster.keys()],
      enrolled: roster.size || course.enrolled,
    };
    rows.push(input);
    if (vertex) vertices[vertex - 1] = input;
  }
  // CSV display order can differ from the vertex order of a companion COL file.
  return { rows, vertices: owner.size ? vertices : rows };
}
export function readGrid(raw: unknown, ids: string[]): CourseInput[] {
  if (!Array.isArray(raw) || !raw.length)
    return new Location("grid", 1).fail(
      "courseId",
      "Hãy thêm ít nhất một môn.",
      "EMPTY_GRID",
    );
  if (raw.length > COURSE_LIMIT)
    return new Location("grid", COURSE_LIMIT + 1).fail(
      "courseId",
      "Chỉ nhận tối đa 10.000 môn.",
      "TOO_MANY_COURSES",
    );
  const slots = new Set(ids),
    origins = new Map<string, Location>();
  const rows = raw.map((row: unknown, i) => {
    const loc = new Location("grid", i + 1);
    if (!isRecord(row))
      return loc.fail("courseId", "Hãy nhập thông tin môn thi.");
    const course = courseFrom(row, loc, slots),
      id = course.courseId;
    const first = origins.get(id);
    if (first)
      loc.fail(
        "courseId",
        "Trùng mã môn " + id + " với dòng " + first.line + ".",
        "DUPLICATE_ID",
      );
    const studentIds = loc.codes(row.studentIds, "studentIds");
    if (studentIds.length && studentIds.length !== course.enrolled)
      loc.fail(
        "studentIds",
        "Có " +
          studentIds.length +
          " mã sinh viên. Nhập đủ " +
          course.enrolled +
          " mã hoặc để trống danh sách.",
        "ENROLLMENT_MISMATCH",
      );
    origins.set(id, loc);
    return { ...course, studentIds };
  });
  for (const row of rows)
    checkConflicts(row, origins, origins.get(row.courseId)!);
  return rows;
}
