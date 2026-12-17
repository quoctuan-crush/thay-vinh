import {
  COURSE_LIMIT,
  Location,
  integer,
  type CourseInput,
} from "../validation";

interface GraphReader {
  start: (count: number, loc: Location) => void;
  edge: (a: number, b: number) => void;
}
function readGraph(raw: string, reader: GraphReader, maxVertices: number) {
  let header: Location | undefined,
    n = 0,
    declared = 0;
  const seen = new Set<number | string>();
  for (const [index, row] of raw
    .replace(/^\uFEFF/, "")
    .split(/\r\n?|\n/)
    .entries()) {
    if (!row.trim()) continue;
    const fields = row.trim().split(/\s+/),
      loc = new Location("DIMACS", index + 1);
    if (fields[0] === "c") continue;
    if (fields[0] === "p") {
      if (header)
        loc.fail("", "Chỉ được có một dòng khai báo p.", "DUPLICATE_HEADER");
      header = loc;
      if (fields.length !== 4 || !["edge", "col"].includes(fields[1]))
        loc.fail("", "Cần p edge n m hoặc p col n m.", "BAD_HEADER");
      n =
        integer(fields[2], 1, maxVertices) ??
        loc.fail(
          "vertex",
          maxVertices === COURSE_LIMIT
            ? "Cần từ 1 đến 10.000 đỉnh."
            : "Số đỉnh không hợp lệ.",
          "BAD_HEADER",
        );
      declared =
        integer(fields[3], 0, (n * (n - 1)) / 2) ??
        loc.fail(
          "conflictIds",
          "Số cạnh không hợp lệ với " + n + " đỉnh.",
          "BAD_HEADER",
        );
      reader.start(n, loc);
      continue;
    }
    if (!header)
      return loc.fail(
        "",
        "Đặt dòng p edge n m hoặc p col n m trước các cạnh.",
        "MISSING_HEADER",
      );
    if (fields.length !== 3 || fields[0] !== "e")
      loc.fail("conflictIds", "Mỗi cạnh có dạng e u v.", "INVALID_EDGE");
    const vertex = (value: string) =>
      integer(value, 1, n) ??
      loc.fail(
        "conflictIds",
        "Hai đỉnh phải là số nguyên từ 1 đến " + n + ".",
        "INVALID_EDGE",
      );
    const u = vertex(fields[1]),
      v = vertex(fields[2]);
    if (u === v)
      loc.fail(
        "conflictIds",
        "Một môn không thể xung đột với chính nó.",
        "SELF_CONFLICT",
      );
    const a = Math.min(u, v),
      b = Math.max(u, v);
    const key = n <= COURSE_LIMIT ? (a - 1) * n + b : a + ":" + b;
    if (seen.has(key))
      loc.fail(
        "conflictIds",
        "Trùng cạnh giữa đỉnh " + a + " và " + b + ".",
        "DUPLICATE_EDGE",
      );
    if (seen.size >= declared)
      loc.fail(
        "conflictIds",
        "Số cạnh vượt khai báo tại dòng " + header.line + ".",
        "EDGE_COUNT",
      );
    seen.add(key);
    reader.edge(a, b);
  }
  if (!header)
    return new Location("DIMACS", 1).fail(
      "",
      "Thiếu dòng p edge n m hoặc p col n m.",
      "MISSING_HEADER",
    );
  if (seen.size !== declared)
    header.fail(
      "conflictIds",
      "Khai báo " + declared + " cạnh nhưng đọc được " + seen.size + ".",
      "EDGE_COUNT",
    );
}
export function applyGraph(
  raw: string,
  vertices: CourseInput[],
  slots: string[],
) {
  const known = vertices.map((c) => new Set(c.conflictIds));
  readGraph(
    raw,
    {
      start(n, loc) {
        if (vertices.length && vertices.length !== n)
          loc.fail(
            "vertex",
            "Có " +
              n +
              " đỉnh nhưng CSV có " +
              vertices.length +
              " môn. Cần một môn cho mỗi đỉnh.",
            "VERTEX_COUNT",
          );
        if (!vertices.length)
          for (let i = 1; i <= n; i++)
            vertices.push({
              courseId: "M" + i,
              name: "Môn " + i,
              enrolled: 0,
              lecturer: null,
              allowedSlotIds: [...slots],
              requireLab: false,
              conflictIds: [],
              studentIds: [],
            });
      },
      edge(a, b) {
        const left = vertices[a - 1],
          right = vertices[b - 1];
        if (
          !known[a - 1]?.has(right.courseId) &&
          !known[b - 1]?.has(left.courseId)
        )
          left.conflictIds.push(right.courseId);
      },
    },
    COURSE_LIMIT,
  );
  return vertices;
}
export function parseCol(raw: string) {
  const edges: [number, number][] = [];
  let vertices = 0;
  readGraph(
    raw,
    {
      start(n) {
        vertices = n;
      },
      edge(a, b) {
        edges.push([a, b]);
      },
    },
    Number.MAX_SAFE_INTEGER,
  );
  return { vertices, edges: edges.sort(([a, b], [c, d]) => a - c || b - d) };
}
