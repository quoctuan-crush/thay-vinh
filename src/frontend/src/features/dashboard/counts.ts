import type { CourseRow } from "../../../../shared/contracts";
import { splitCodes } from "../../utils/format";

export function countSeats(course: CourseRow) {
  const count = Number(course.enrolled);
  return Number.isSafeInteger(count) && count > 0
    ? count
    : new Set(splitCodes(course.studentIds)).size;
}
