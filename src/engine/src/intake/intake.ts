import type { Intake } from "../../../shared/contracts";
import { applyGraph } from "./parsers/dimacs";
import { readCourses, readGrid } from "./parsers/registrations";
import { readRooms, readSlots } from "./parsers/resources";
import { CODE, DataError, Location, isRecord, text } from "./validation";

export type IntakeResult = Intake & { type: "result" };
export function invalidRequest(): never {
  throw new DataError(
    "grid",
    1,
    "",
    "Không đọc được yêu cầu nhập dữ liệu. Hãy kiểm tra định dạng.",
    "INVALID_REQUEST",
  );
}
export function intake(request: unknown): IntakeResult {
  if (!isRecord(request)) return invalidRequest();
  const { action, csv, slotCsv, roomCsv, dimacs } = request;
  if (action !== "parse" && action !== "validate") return invalidRequest();
  const result: IntakeResult = { type: "result", rows: [] };
  if (action === "parse" && slotCsv != null) {
    if (typeof slotCsv !== "string") return invalidRequest();
    result.slots = readSlots(slotCsv);
  }
  const raw: unknown = result.slots ?? request.slots ?? [];
  if (!Array.isArray(raw) || !raw.every(isRecord)) return invalidRequest();
  const slots = raw.map((s) => text(s.slotId)).sort();
  if (
    !slots.length ||
    new Set(slots).size !== slots.length ||
    !slots.every((id) => CODE.test(id))
  )
    return new Location("grid", 1).fail(
      "allowedSlotIds",
      "Kiểm tra lại mã ca thi.",
      "INVALID_SLOTS",
    );
  if (action === "validate") {
    result.rows = readGrid(request.rows, slots);
    return result;
  }
  if (roomCsv != null) {
    if (typeof roomCsv !== "string") return invalidRequest();
    result.rooms = readRooms(roomCsv, slots);
  }
  if (csv == null && dimacs == null && !result.rooms && !result.slots)
    return new Location("grid", 1).fail(
      "",
      "Hãy chọn tệp CSV, DIMACS hoặc cả hai.",
      "NO_FILE",
    );
  if (csv != null && typeof csv !== "string") return invalidRequest();
  const parsed = csv == null ? undefined : readCourses(csv, slots);
  if (parsed) result.rows = parsed.rows;
  if (dimacs != null) {
    if (typeof dimacs !== "string") return invalidRequest();
    const mapped = applyGraph(dimacs, parsed?.vertices ?? [], slots);
    if (!parsed) result.rows = mapped;
  }
  return result;
}
