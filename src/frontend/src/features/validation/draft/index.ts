import type { Draft, EditorView } from "../../../app/navigation";
import { type DraftIssue, type DraftHealthReport } from "../validation.types";
import { inspectSlots } from "./slots";
import { inspectRooms } from "./rooms";
import { inspectCourses } from "./courses";
import { inspectConflicts } from "./conflicts";

export function inspectDraft(draft: Draft): DraftHealthReport {
  const issues: DraftIssue[] = [];
  const byView: Record<EditorView, { errors: number; warnings: number }> = {
    courses: { errors: 0, warnings: 0 },
    slots: { errors: 0, warnings: 0 },
    rooms: { errors: 0, warnings: 0 },
  };
  const cellMap = new Map<string, DraftIssue>();
  const rowMap = new Map<string, DraftIssue[]>();

  const add = (issue: Omit<DraftIssue, "id">) => {
    const full: DraftIssue = {
      ...issue,
      id: `${issue.view}:${issue.row ?? "all"}:${issue.field ?? "row"}:${issues.length}`,
    };
    issues.push(full);
    if (full.severity === "error") byView[full.view].errors++;
    else byView[full.view].warnings++;

    if (full.row !== undefined) {
      const rKey = `${full.view}:${full.row}`;
      const list = rowMap.get(rKey) ?? [];
      list.push(full);
      rowMap.set(rKey, list);

      if (full.field) {
        const cKey = `${full.view}:${full.row}:${full.field}`;
        const prev = cellMap.get(cKey);
        if (
          !prev ||
          (prev.severity === "warning" && full.severity === "error")
        ) {
          cellMap.set(cKey, full);
        }
      }
    }
  };

  const staffPerRoom = draft.invigilatorsPerRoom;
  if (!Number.isInteger(staffPerRoom) || staffPerRoom < 1) {
    add({
      severity: "error",
      view: "rooms",
      title: "Giám thị / phòng không hợp lệ",
      message: "Số giám thị mỗi phòng phải là số nguyên dương (từ 1 trở lên).",
    });
  }

  const ctx = { draft, add };
  const slots = inspectSlots(ctx, staffPerRoom);
  const rooms = inspectRooms(ctx, slots, staffPerRoom);
  const { validRooms, maxSlotSeats, maxLabSlotSeats } = rooms;
  const courses = inspectCourses(ctx, slots.validSlotIds);
  const { parsedCourses } = courses;
  const { conflictEdges } = inspectConflicts(ctx, courses, rooms);
  const totalSeats = parsedCourses.reduce((s, c) => s + c.enrolled, 0);
  const maxCourseSeats = parsedCourses.reduce(
    (m, c) => Math.max(m, c.enrolled),
    0,
  );

  const errorCount =
    byView.courses.errors + byView.slots.errors + byView.rooms.errors;
  const warningCount =
    byView.courses.warnings + byView.slots.warnings + byView.rooms.warnings;

  return {
    issues,
    errorCount,
    warningCount,
    byView,
    cellMap,
    rowMap,
    stats: {
      totalSeats,
      maxCourseSeats,
      maxSlotSeats,
      maxLabSlotSeats,
      labCourses: parsedCourses.filter((c) => c.requireLab).length,
      labRooms: validRooms.filter((r) => r.lab).length,
      conflictEdges,
    },
  };
}
