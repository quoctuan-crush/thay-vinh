import { parseAsciiInt } from "../../../utils/format";
import { COURSE_LIMIT } from "../../../../../shared/constants/limits";
import { type StageContext } from "../validation.types";

export function inspectGraph(
  { uploads, summaries, push }: StageContext,
  csvCourseCount: number | null,
) {
  // 4. Validate DIMACS Graph (slot 3)
  if (uploads[3]) {
    const file = uploads[3];
    const lines = file.text.replace(/^\uFEFF/, "").split(/\r?\n/);
    let headerLine: number | null = null;
    let nVertices = 0;
    let declaredEdges = 0;
    const seenEdges = new Set<string>();

    lines.forEach((rawLine, idx) => {
      const lineNo = idx + 1;
      const parts = rawLine.trim().split(/\s+/).filter(Boolean);
      if (!parts.length || parts[0] === "c") return;

      if (parts[0] === "p") {
        if (headerLine !== null) {
          push({
            slot: 3,
            fileName: file.name,
            severity: "error",
            line: lineNo,
            code: "DUPLICATE_HEADER",
            message: `Chỉ được có duy nhất một dòng khai báo "p" (đã có ở dòng ${headerLine}).`,
          });
          return;
        }
        headerLine = lineNo;
        if (parts.length !== 4 || (parts[1] !== "edge" && parts[1] !== "col")) {
          push({
            slot: 3,
            fileName: file.name,
            severity: "error",
            line: lineNo,
            code: "BAD_HEADER",
            message:
              'Dòng khai báo phải có dạng "p edge n m" hoặc "p col n m".',
          });
          return;
        }
        const n = parseAsciiInt(parts[2], 1, COURSE_LIMIT);
        if (n === null) {
          push({
            slot: 3,
            fileName: file.name,
            severity: "error",
            line: lineNo,
            code: "BAD_HEADER",
            message: `Số đỉnh "${parts[2]}" không hợp lệ (cần từ 1 đến 10.000).`,
          });
          return;
        }
        nVertices = n;
        const m = parseAsciiInt(parts[3], 0, Math.floor((n * (n - 1)) / 2));
        if (m === null) {
          push({
            slot: 3,
            fileName: file.name,
            severity: "error",
            line: lineNo,
            code: "BAD_HEADER",
            message: `Số cạnh "${parts[3]}" không hợp lệ với đồ thị ${n} đỉnh.`,
          });
          return;
        }
        declaredEdges = m;

        if (
          csvCourseCount !== null &&
          csvCourseCount > 0 &&
          csvCourseCount !== n
        ) {
          push({
            slot: 3,
            fileName: file.name,
            severity: "error",
            line: lineNo,
            code: "VERTEX_COUNT",
            message: `Đồ thị khai báo ${n} đỉnh nhưng tệp CSV có ${csvCourseCount} môn thi. Số đỉnh phải khớp số môn.`,
          });
        }
        return;
      }

      if (headerLine === null) {
        push({
          slot: 3,
          fileName: file.name,
          severity: "error",
          line: lineNo,
          code: "MISSING_HEADER",
          message:
            'Cần đặt dòng "p edge n m" hoặc "p col n m" trước danh sách các cạnh.',
        });
        return;
      }

      if (parts.length !== 3 || parts[0] !== "e") {
        push({
          slot: 3,
          fileName: file.name,
          severity: "error",
          line: lineNo,
          code: "INVALID_EDGE",
          message: `Cú pháp dòng cạnh "${rawLine.trim()}" không hợp lệ. Mỗi cạnh phải có dạng "e u v".`,
        });
        return;
      }

      if (nVertices > 0) {
        const u = parseAsciiInt(parts[1], 1, nVertices);
        const v = parseAsciiInt(parts[2], 1, nVertices);
        if (u === null || v === null) {
          push({
            slot: 3,
            fileName: file.name,
            severity: "error",
            line: lineNo,
            code: "INVALID_EDGE",
            message: `Hai đỉnh "${parts[1]}", "${parts[2]}" phải là số nguyên từ 1 đến ${nVertices}.`,
          });
          return;
        }
        if (u === v) {
          push({
            slot: 3,
            fileName: file.name,
            severity: "error",
            line: lineNo,
            code: "SELF_CONFLICT",
            message: `Cạnh khuyên "e ${u} ${v}" không hợp lệ (môn không thể xung đột với chính nó).`,
          });
          return;
        }
        const key = `${Math.min(u, v)}-${Math.max(u, v)}`;
        if (seenEdges.has(key)) {
          push({
            slot: 3,
            fileName: file.name,
            severity: "error",
            line: lineNo,
            code: "DUPLICATE_EDGE",
            message: `Cạnh giữa đỉnh ${Math.min(u, v)} và ${Math.max(u, v)} bị khai báo trùng.`,
          });
          return;
        }
        seenEdges.add(key);
      }
    });

    summaries[3]!.rowCount = seenEdges.size;

    if (headerLine === null) {
      push({
        slot: 3,
        fileName: file.name,
        severity: "error",
        line: 1,
        code: "MISSING_HEADER",
        message: 'Thiếu dòng khai báo "p edge n m" hoặc "p col n m".',
      });
    } else if (nVertices > 0 && seenEdges.size !== declaredEdges) {
      push({
        slot: 3,
        fileName: file.name,
        severity: "error",
        line: headerLine,
        code: "EDGE_COUNT",
        message: `Dòng ${headerLine} khai báo ${declaredEdges} cạnh nhưng thực tế đọc được ${seenEdges.size} cạnh hợp lệ.`,
      });
    }

    if (!uploads[0] && headerLine !== null) {
      push({
        slot: 3,
        fileName: file.name,
        severity: "warning",
        line: headerLine,
        code: "DIMACS_WITHOUT_CSV",
        message: `Đồ thị ${nVertices} đỉnh chưa kèm CSV môn thi: sau khi nhập sẽ tạo nháp M1..M${nVertices} chưa có sĩ số.`,
      });
    }
  }
}
