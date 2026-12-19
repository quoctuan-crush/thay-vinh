import type { Exam } from "../../../../shared/contracts";
import type { Problem } from "../problem";
import { breakdown, weighted } from "../scoring/penalty";

// Recompute feasibility from the original resources, including every seat.
export function verify(p: Problem, schedule: Exam[] | null) {
  if (!Array.isArray(schedule) || schedule.length !== p.courses.size)
    return null;
  const assigned = new Map<string, string>(),
    usage = new Map<string, Set<string>>();
  for (const row of schedule) {
    if (!row || !Array.isArray(row.rooms)) return null;
    const { courseId: c, slotId: s, enrolled, date } = row;
    if (
      assigned.has(c) ||
      !p.domains.get(c)?.includes(s) ||
      date !== p.slots.get(s)?.date ||
      enrolled !== p.sizes.get(c)
    )
      return null;
    for (const neighbor of p.adj.get(c)!.keys())
      if (assigned.get(neighbor) === s) return null;
    assigned.set(c, s);
    const pool = p.resources.get(s)!,
      used = usage.get(s) ?? new Set<string>();
    let count = 0;
    for (const room of row.rooms) {
      if (!room) return null;
      const { roomId: id, allocated: n, building, capacity } = room;
      const r = p.rooms.get(id);
      if (
        !r ||
        !pool.open.has(id) ||
        used.has(id) ||
        (p.courses.get(c)!.requireLab && !r.lab)
      )
        return null;
      if (
        !Number.isSafeInteger(n) ||
        n <= 0 ||
        n > r.capacity ||
        capacity !== r.capacity ||
        building !== r.building
      )
        return null;
      count += n;
      used.add(id);
    }
    if (count !== enrolled || used.size > pool.limit) return null;
    usage.set(s, used);
  }
  return breakdown(p, schedule, assigned);
}
export function assess(p: Problem, schedule: Exam[] | null) {
  const counts = verify(p, schedule);
  return counts ? weighted(p, counts) : null;
}
