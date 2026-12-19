import { isDeepStrictEqual } from "node:util";
import type { Exam } from "../../../../shared/contracts";
import type { Problem } from "../../scheduling/problem";
import { Random } from "../../scheduling/algorithms/random";
import { checkTime, order } from "../../scheduling/validation/solver-schema";

function roomPlan(p: Problem, schedule: Exam[], row: Exam, dst: string) {
  const used = new Set(
    schedule
      .filter((r) => r.slotId === dst && r.courseId !== row.courseId)
      .flatMap((r) => r.rooms.map((v) => v.roomId)),
  );
  const lab = p.courses.get(row.courseId)!.requireLab,
    open = p.resources.get(dst)!.open;
  const rank = (n: number) => (n >= row.enrolled ? n : -n);
  const rooms = [...p.rooms.values()].filter(
    (r) => !used.has(r.roomId) && open.has(r.roomId) && (!lab || r.lab),
  );
  rooms.sort(
    (a, b) =>
      Number(a.capacity < row.enrolled) - Number(b.capacity < row.enrolled) ||
      rank(a.capacity) - rank(b.capacity) ||
      order(a.building, b.building) ||
      order(a.roomId, b.roomId),
  );
  const parts: Exam["rooms"] = [];
  let need = row.enrolled;
  for (const { roomId, building, capacity } of rooms) {
    const allocated = Math.min(capacity, need);
    parts.push({ roomId, building, capacity, allocated });
    need -= allocated;
    if (!need) return parts;
  }
  return [];
}
type Move =
  | { i: number; kind: "swap"; dst: number }
  | { i: number; kind: "move" | "room"; dst: string };
export function* proposals(
  p: Problem,
  schedule: Exam[],
  rng: Random,
  deadline: number,
  limit: number,
) {
  const indices = schedule.map((_, i) => i);
  rng.shuffle(indices);
  const queues = new Map<string, Move[]>();
  function queue(kind: string) {
    const q = queues.get(kind) ?? [];
    queues.set(kind, q);
    return q;
  }
  const subset = indices.slice(0, limit);
  for (const i of subset) {
    checkTime(deadline);
    const row = schedule[i];
    if (row.rooms.length > 1)
      queue("room").push({ i, kind: "room", dst: row.slotId });
    const choices = (
      p.courses.get(row.courseId)!.allowedSlotIds ?? p.slotOrder
    ).filter((s) => s !== row.slotId);
    rng.shuffle(choices);
    const sameDay = (s: string) => Number(p.slots.get(s)!.date === row.date);
    choices.sort((a, b) => sameDay(a) - sameDay(b));
    const moves = queue("move");
    for (const dst of choices.slice(0, 4)) moves.push({ i, kind: "move", dst });
  }
  for (let a = 0; a < subset.length; a++)
    for (const j of subset.slice(a + 1)) {
      const i = subset[a];
      if (schedule[i].slotId !== schedule[j].slotId)
        queue("swap").push({ i, kind: "swap", dst: j });
    }
  rng.shuffle(queue("swap"));
  rng.shuffle(queue("move"));
  const place = (i: number, slotId: string) => ({
    ...schedule[i],
    slotId,
    date: p.slots.get(slotId)!.date,
  });
  // Interleave action families so the limited mask includes varied proposals.
  let remaining = limit;
  while ([...queues.values()].some((q) => q.length)) {
    for (const q of queues.values()) {
      const move = q.pop();
      if (!move) continue;
      checkTime(deadline);
      const { i, kind, dst } = move,
        other = [...schedule];
      if (kind === "swap") {
        other[i] = place(i, schedule[dst].slotId);
        other[dst] = place(dst, schedule[i].slotId);
      } else {
        other[i] = {
          ...place(i, dst),
          rooms: roomPlan(p, schedule, schedule[i], dst),
        };
        if (isDeepStrictEqual(other[i], schedule[i])) continue;
      }
      yield { kind, other, i };
      if (--remaining === 0) return;
    }
  }
}
