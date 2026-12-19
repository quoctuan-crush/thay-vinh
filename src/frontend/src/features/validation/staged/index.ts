import { slotNames } from "../ValidationPage.config";
import type { Draft, Upload } from "../../../app/navigation";
import {
  type FileSlotIndex,
  type FileIssue,
  type FileSlotSummary,
  type StagedFilesReport,
} from "../validation.types";
import { inspectSlots } from "./slots";
import { inspectRooms } from "./rooms";
import { inspectCourses } from "./courses";
import { inspectGraph } from "./graph";

export function inspectStagedFiles(
  uploads: (Upload | null)[],
  fallbackDraft: Draft,
): StagedFilesReport {
  const summaries: (FileSlotSummary | null)[] = [null, null, null, null];
  const allIssues: FileIssue[] = [];

  const push = (issue: FileIssue) => {
    allIssues.push(issue);
    summaries[issue.slot]?.issues.push(issue);
  };

  for (let s = 0; s < 4; s++) {
    const file = uploads[s];
    if (!file) continue;
    const slot = s as FileSlotIndex;
    summaries[slot] = {
      slot,
      fileName: file.name,
      formatLabel: slotNames[slot],
      rowCount: 0,
      errorCount: 0,
      warningCount: 0,
      issues: [],
    };
  }

  const ctx = { uploads, summaries, push };
  const { parsedSlots, knownSlotIds } = inspectSlots(ctx, fallbackDraft);
  const { parsedRooms } = inspectRooms(ctx, knownSlotIds, fallbackDraft);
  const { parsedCourses, csvCourseCount } = inspectCourses(ctx, knownSlotIds);
  inspectGraph(ctx, csvCourseCount);
  // 5. Cross-file feasibility warnings on staged courses vs rooms/slots
  if (
    parsedCourses.length > 0 &&
    parsedRooms.length > 0 &&
    parsedSlots.length > 0
  ) {
    const hasLabRoom = parsedRooms.some((r) => r.lab);
    for (const c of parsedCourses) {
      if (c.requireLab && !hasLabRoom && uploads[0]) {
        push({
          slot: 0,
          fileName: uploads[0].name,
          severity: "warning",
          line: c.line,
          column: "phong_may",
          code: "NO_LAB_ROOM",
          message: `Môn "${c.courseId}" yêu cầu phòng máy nhưng danh sách Phòng thi chưa có phòng máy nào.`,
        });
      }
    }
  }

  let errorCount = 0;
  let warningCount = 0;
  for (const sum of summaries) {
    if (!sum) continue;
    sum.errorCount = sum.issues.filter((i) => i.severity === "error").length;
    sum.warningCount = sum.issues.filter(
      (i) => i.severity === "warning",
    ).length;
    errorCount += sum.errorCount;
    warningCount += sum.warningCount;
  }

  return { summaries, issues: allIssues, errorCount, warningCount };
}
