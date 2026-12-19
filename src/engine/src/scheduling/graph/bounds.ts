import type { Problem } from "../problem";
import { issue, lecturerKey } from "./conflicts";
import { checkTime, InputError, order } from "../validation/solver-schema";

export function precheck(p: Problem, deadline = Infinity) {
  const fixed = new Map<string, string[]>();
  for (const [c, domain] of p.domains) {
    if (domain.length !== 1) continue;
    const slot = domain[0],
      group = fixed.get(slot) ?? [];
    for (const other of group) {
      const shared = p.adj.get(c)!.get(other);
      if (shared === undefined) continue;
      const teacher = lecturerKey(p.courses.get(c)!);
      const why = shared
        ? "có sinh viên chung"
        : teacher && teacher === lecturerKey(p.courses.get(other)!)
          ? "cùng giảng viên"
          : "xung đột";
      issue(
        p.courses,
        "SHARED_FIXED_SLOT",
        "Hai môn " + why + " bị buộc cùng ca. Hãy cho phép đổi ca",
        [c, other].sort(),
        slot,
      );
    }
    group.push(c);
    fixed.set(slot, group);
  }
  const resources = [...p.resources.values()],
    sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  if (
    sum([...p.sizes.values()]) > sum(resources.map((r) => r.seats)) ||
    p.courses.size > sum(resources.map((r) => r.limit))
  )
    throw new InputError(
      "Toàn kỳ thiếu chỗ hoặc không đủ lượt mở phòng. Hãy thêm ca hoặc mở thêm phòng.",
      { code: "INSUFFICIENT_RESOURCES" },
    );
  for (const [s, ids] of fixed) {
    const r = p.resources.get(s)!;
    if (sum(ids.map((c) => p.sizes.get(c)!)) > r.seats || ids.length > r.limit)
      issue(
        p.courses,
        "SLOT_CAPACITY",
        "Ca bắt buộc không đủ phòng hoặc giám thị",
        ids,
        s,
      );
  }
  const domain = (c: string) => p.domains.get(c)!;
  const compare = (a: string, b: string) =>
    domain(a).length - domain(b).length ||
    p.adj.get(b)!.size - p.adj.get(a)!.size ||
    order(a, b);
  for (const start of [...p.courses.keys()].sort(
    (a, b) => domain(a).length - domain(b).length,
  )) {
    checkTime(deadline);
    const clique = [start],
      union = new Set(domain(start));
    let candidates = [...p.adj.get(start)!.keys()];
    while (
      candidates.length &&
      union.size < clique.length + candidates.length
    ) {
      checkTime(deadline);
      const next = candidates.reduce((a, b) => (compare(a, b) <= 0 ? a : b));
      clique.push(next);
      for (const s of domain(next)) union.add(s);
      if (union.size < clique.length)
        issue(
          p.courses,
          "CLIQUE_CONFLICT",
          "Nhóm môn xung đột có quá ít ca được phép",
          clique,
        );
      candidates = candidates.filter((c) => p.adj.get(next)!.has(c));
    }
  }
}
