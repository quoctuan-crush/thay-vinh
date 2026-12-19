import { CODE, integer } from "../validation";
import type { Catalog } from "../../../../shared/contracts";
function* records(text: string) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r\n?|\n/);
  for (const [index, row] of lines.entries()) {
    if (row.trim()) yield { line: index + 1, fields: row.trim().split(/\s+/) };
  }
}
export function parseStuCrs(stu: string, crs: string) {
  const expected = new Map<string, number>(),
    counts = new Map<string, number>();
  const enrollments: Catalog["enrollments"] = [];
  for (const { line, fields } of records(crs)) {
    const [id, n] = fields,
      size = integer(n, 0, Number.MAX_SAFE_INTEGER);
    if (fields.length !== 2 || !CODE.test(id) || size === undefined)
      throw Error("CRS dòng " + line + " sai định dạng.");
    if (expected.has(id) || !size)
      throw Error("CRS dòng " + line + " lặp môn hoặc sĩ số không dương.");
    expected.set(id, size);
  }
  for (const { line, fields } of records(stu)) {
    if (new Set(fields).size !== fields.length)
      throw Error("STU dòng " + line + " lặp đăng ký.");
    for (const courseId of fields) {
      if (!expected.has(courseId))
        throw Error("STU dòng " + line + " có mã môn ngoài CRS.");
      counts.set(courseId, (counts.get(courseId) ?? 0) + 1);
      enrollments.push({ studentId: "SV" + line, courseId });
    }
  }
  if (!expected.size || !enrollments.length)
    throw Error("Tệp STU hoặc CRS rỗng.");
  for (const [id, size] of expected) {
    const count = counts.get(id) ?? 0;
    if (count !== size)
      throw Error(
        "Môn " +
          id +
          " có " +
          count +
          " đăng ký, khác sĩ số " +
          size +
          " trong CRS.",
      );
  }
  return {
    courses: [...expected.keys()].map((courseId) => ({
      courseId,
      name: "Môn " + courseId,
    })),
    enrollments,
  };
}
