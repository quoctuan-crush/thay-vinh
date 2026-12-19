import { penaltyScores } from "../../../../shared/penalty";
import type { Exam } from "../../../../shared/contracts";
import type { Problem } from "../problem";

export function breakdown(
  p: Problem,
  schedule: Exam[],
  assigned: Map<string, string>,
) {
  let adjacent = 0,
    sameDay = 0,
    extraRooms = 0,
    extraBuildings = 0;
  for (const row of schedule) {
    const { courseId, slotId, rooms } = row;
    extraRooms += rooms.length - 1;
    extraBuildings += new Set(rooms.map((r) => r.building)).size - 1;
    for (const [other, count] of p.adj.get(courseId)!) {
      if (courseId >= other || !count) continue;
      const s = assigned.get(other)!;
      if (row.date === p.slots.get(s)!.date) {
        sameDay += count;
        if (Math.abs(p.pos.get(slotId)! - p.pos.get(s)!) === 1)
          adjacent += count;
      }
    }
  }
  return { adjacent, sameDay, extraRooms, extraBuildings };
}
export function weighted(p: Problem, counts: ReturnType<typeof breakdown>) {
  const parts = penaltyScores(counts, p.weights);
  return (
    parts.adjacent + parts.sameDay + parts.extraRooms + parts.extraBuildings
  );
}
