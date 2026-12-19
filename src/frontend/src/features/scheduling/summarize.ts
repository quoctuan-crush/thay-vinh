import { lecturerKey } from "../../../../shared/validation/lecturer";
import type { Catalog } from "../../../../shared/contracts";

export function summarizeCatalog(catalog: Catalog) {
  const adj = new Map<string, Set<string>>();
  for (const c of catalog.courses) adj.set(c.courseId, new Set());
  const connect = (a: string, b: string) => {
    if (a !== b && adj.has(a) && adj.has(b)) {
      adj.get(a)!.add(b);
      adj.get(b)!.add(a);
    }
  };
  for (const c of catalog.courses) {
    for (const other of c.conflictIds) connect(c.courseId, other);
  }
  const byStu = new Map<string, string[]>();
  for (const e of catalog.enrollments) {
    const list = byStu.get(e.studentId) ?? [];
    for (const prev of list) connect(prev, e.courseId);
    list.push(e.courseId);
    byStu.set(e.studentId, list);
  }
  const byLec = new Map<string, string[]>();
  for (const c of catalog.courses) {
    const key = lecturerKey(c.lecturer);
    if (!key) continue;
    const list = byLec.get(key) ?? [];
    for (const prev of list) connect(prev, c.courseId);
    list.push(c.courseId);
    byLec.set(key, list);
  }
  let edges = 0;
  for (const s of adj.values()) edges += s.size;
  edges = Math.floor(edges / 2);

  const labCourses = catalog.courses.filter((c) => c.requireLab).length;
  const labRooms = catalog.rooms.filter((r) => r.lab).length;
  const totalSeats = catalog.courses.reduce((s, c) => s + c.enrolled, 0);

  return { edges, labCourses, labRooms, totalSeats };
}
