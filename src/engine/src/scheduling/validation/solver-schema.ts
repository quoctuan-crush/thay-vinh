import { CODE, nameTooLong } from "../../../../shared/validation/identifiers";
import {
  ALGORITHM_IDS,
  DEFAULT_CONFIG,
  MAX_RUNS,
  type Catalog,
  type Config,
  type Course,
  type Room,
} from "../../../../shared/contracts";

export type Algorithm = (typeof ALGORITHM_IDS)[number];
export interface Subject extends Partial<Course> {
  courseId: string;
  name: string;
  fixedSlotId?: string;
}
export interface Snapshot extends Pick<Catalog, "slots" | "enrollments"> {
  courses: Subject[];
  rooms: (Omit<Room, "lab"> & { lab?: boolean })[];
  weights?: number[];
  invigilatorsPerRoom?: number;
}
export class InputError extends Error {
  constructor(
    message: string,
    readonly details: {
      code?: string;
      line?: number;
      field?: string;
      source?: string;
    } = {},
  ) {
    super(message);
  }
}
export class Deadline extends Error {}
export function checkTime(deadline: number) {
  if (performance.now() >= deadline) throw new Deadline();
}
export function order(a: string, b: string) {
  return a < b ? -1 : a > b ? 1 : 0;
}

const record = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const integer = (
  v: unknown,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= min && v <= max;
const code = (v: unknown): v is string => typeof v === "string" && CODE.test(v);
const codes = (v: unknown): v is string[] => Array.isArray(v) && v.every(code);
const weights = (v: unknown): v is number[] =>
  Array.isArray(v) &&
  v.length === 4 &&
  v.every((w: unknown) => typeof w === "number" && w >= 0 && w <= 1e6);
export const isAlgorithm = (v: unknown): v is Algorithm =>
  ALGORITHM_IDS.some((name) => v === name);
function parseConfig(raw: unknown): Config {
  if (!record(raw)) throw new InputError("Cấu hình không hợp lệ.");
  const {
    algorithms,
    seeds,
    weights: w,
    limitMs,
    maxRlSteps,
    roomIds,
    enableRl,
  } = { ...DEFAULT_CONFIG, ...raw };
  if (
    !Array.isArray(algorithms) ||
    !algorithms.length ||
    !algorithms.every(isAlgorithm) ||
    new Set(algorithms).size !== algorithms.length
  )
    throw new InputError(
      "Chọn ít nhất một thuật toán hợp lệ, mỗi loại chỉ một lần.",
    );
  if (
    !Array.isArray(seeds) ||
    !seeds.length ||
    !seeds.every((s) => integer(s, 0, 2147483647)) ||
    new Set(seeds).size !== seeds.length
  )
    throw new InputError(
      "Giá trị khởi tạo phải là các số nguyên không âm, không trùng nhau.",
    );
  if (seeds.length * algorithms.length > MAX_RUNS)
    throw new InputError("Mỗi đợt tối đa " + MAX_RUNS + " lượt.");
  if (
    !integer(limitMs, 100, 60000) ||
    !integer(maxRlSteps, 1, 100) ||
    typeof enableRl !== "boolean" ||
    !weights(w) ||
    (roomIds !== undefined && !codes(roomIds))
  )
    throw new InputError(
      "Kiểm tra thời gian tối đa, số bước RL, trọng số và danh sách phòng.",
    );
  return {
    algorithms,
    seeds,
    weights: w,
    limitMs,
    maxRlSteps,
    roomIds,
    enableRl,
  };
}
function parseCourse(row: unknown, i: number): Subject {
  function bad(field: string): never {
    throw new InputError("Môn thi ở dòng " + (i + 1) + " không hợp lệ.", {
      source: "grid",
      code: "INVALID_COURSE",
      line: i + 1,
      field,
    });
  }
  if (!record(row) || !code(row.courseId)) return bad("courseId");
  if (typeof row.name !== "string") return bad("name");
  const {
    enrolled,
    lecturer,
    requireLab = false,
    fixedSlotId,
    allowedSlotIds,
    conflictIds,
    durationMinutes,
  } = row;
  if (enrolled != null && !integer(enrolled, 1)) return bad("enrolled");
  if (
    lecturer != null &&
    (typeof lecturer !== "string" || nameTooLong(lecturer))
  )
    return bad("lecturer");
  if (typeof requireLab !== "boolean") return bad("requireLab");
  if (fixedSlotId != null && !code(fixedSlotId)) return bad("fixedSlotId");
  if (allowedSlotIds != null && !codes(allowedSlotIds))
    return bad("allowedSlotIds");
  if (conflictIds != null && (!codes(conflictIds) || conflictIds.length > 9999))
    return bad("conflictIds");
  if (durationMinutes != null && !integer(durationMinutes, 1, 600))
    return bad("durationMinutes");
  return {
    courseId: row.courseId,
    name: row.name,
    enrolled: enrolled ?? undefined,
    lecturer: lecturer || null,
    requireLab,
    fixedSlotId: fixedSlotId ?? undefined,
    allowedSlotIds: allowedSlotIds ?? undefined,
    conflictIds: conflictIds ?? undefined,
    durationMinutes,
  };
}
function rows(data: unknown, label: string): unknown[] {
  if (!Array.isArray(data))
    throw new InputError("Thiếu dữ liệu " + label + ".");
  return data;
}
export function parseBatch(data: unknown) {
  if (!record(data) || !record(data.snapshot))
    throw new InputError("Thiếu dữ liệu xếp lịch.");
  const s = data.snapshot;
  if (
    typeof s.semesterId !== "string" ||
    !s.semesterId.length ||
    s.semesterId.length > 64 ||
    !integer(s.catalogVersion)
  )
    throw new InputError("Học kỳ hoặc phiên bản dữ liệu không hợp lệ.");
  const config = parseConfig(data.config === undefined ? {} : data.config);
  const { invigilatorsPerRoom = 2 } = s;
  if (
    !integer(invigilatorsPerRoom, 1) ||
    (s.weights !== undefined && !weights(s.weights))
  )
    throw new InputError("Kiểm tra định mức giám thị và trọng số.");
  if (
    s.weights !== undefined &&
    !(record(data.config) && data.config.weights !== undefined)
  )
    config.weights = s.weights;
  const courses = rows(s.courses, "môn").map(parseCourse);
  const slots = rows(s.slots, "ca").map((row, i) => {
    if (
      !record(row) ||
      !code(row.slotId) ||
      typeof row.date !== "string" ||
      typeof row.time !== "string" ||
      !integer(row.invigilators) ||
      !integer(row.maxRooms)
    )
      throw new InputError("Ca thi ở dòng " + (i + 1) + " không hợp lệ.");
    return {
      slotId: row.slotId,
      date: row.date,
      time: row.time,
      invigilators: row.invigilators,
      maxRooms: row.maxRooms,
    };
  });
  const rooms = rows(s.rooms, "phòng").map((row, i) => {
    if (
      !record(row) ||
      !code(row.roomId) ||
      typeof row.building !== "string" ||
      !integer(row.capacity, 1) ||
      !codes(row.availableSlotIds) ||
      (row.lab !== undefined && typeof row.lab !== "boolean")
    )
      throw new InputError("Phòng ở dòng " + (i + 1) + " không hợp lệ.");
    return {
      roomId: row.roomId,
      building: row.building,
      capacity: row.capacity,
      availableSlotIds: row.availableSlotIds,
      lab: row.lab ?? false,
    };
  });
  const enrollments = rows(s.enrollments, "đăng ký").map((row, i) => {
    if (!record(row) || !code(row.courseId) || !code(row.studentId))
      throw new InputError("Đăng ký ở dòng " + (i + 1) + " không hợp lệ.");
    return { studentId: row.studentId, courseId: row.courseId };
  });
  const selected = new Set(config.roomIds);
  const pool = selected.size
    ? rooms.filter((r) => selected.has(r.roomId))
    : rooms;
  if (
    selected.size &&
    new Set(pool.map((r) => r.roomId)).size !== selected.size
  )
    throw new InputError("Không tìm thấy phòng đã chọn. Hãy chọn lại phòng.");
  const snapshot: Snapshot = {
    courses,
    slots,
    rooms: pool,
    enrollments,
    weights: config.weights,
    invigilatorsPerRoom,
  };
  return { snapshot, config };
}
