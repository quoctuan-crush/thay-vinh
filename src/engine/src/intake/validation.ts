import { COURSE_LIMIT } from "../../../shared/constants/limits";
import { CODE } from "../../../shared/validation/identifiers";

export { COURSE_LIMIT, CODE };
import type { Failure, Intake } from "../../../shared/contracts";

export type CourseInput = Intake["rows"][number];
export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
export function text(v: unknown) {
  if (v == null) return "";
  if (typeof v === "string" || typeof v === "number" || typeof v === "boolean")
    return String(v).trim();
  return "";
}
export function integer(value: string, minimum: number, maximum: number) {
  if (!/^\d+$/.test(value)) return undefined;
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= minimum && n <= maximum
    ? n
    : undefined;
}
export class DataError extends Error {
  readonly details: Failure;
  constructor(
    source: string,
    line: number,
    field: string,
    message: string,
    code: string,
  ) {
    super(message);
    this.details = { type: "error", source, line, field, message, code };
  }
}
const labels = {
  allowedSlotIds: "Mã ca",
  availableSlotIds: "Mã ca mở phòng",
  conflictIds: "Mã môn xung đột",
  studentIds: "Mã sinh viên",
};
export class Location {
  constructor(
    readonly source: string,
    readonly line: number,
  ) {}
  fail(field: string, message: string, code = "INVALID_VALUE"): never {
    throw new DataError(this.source, this.line, field, message, code);
  }
  codes(raw: unknown, field: keyof typeof labels): string[] {
    const label = labels[field];
    if (!Array.isArray(raw) && raw != null && typeof raw !== "string")
      this.fail(field, label + " không hợp lệ.", "INVALID_ID");
    const value = text(raw);
    const values = Array.isArray(raw)
      ? raw.map(text)
      : !value
        ? []
        : this.source === "grid"
          ? value.split(/[\s,|;]+/)
          : value.split("|").map((x) => x.trim());
    const seen = new Set<string>();
    for (const id of values) {
      if (!CODE.test(id))
        this.fail(
          field,
          label + " không hợp lệ. Phân cách các mã bằng dấu |.",
          "INVALID_ID",
        );
      if (seen.has(id))
        this.fail(field, label + " " + id + " bị trùng.", "DUPLICATE_ID");
      seen.add(id);
    }
    return values;
  }
}
