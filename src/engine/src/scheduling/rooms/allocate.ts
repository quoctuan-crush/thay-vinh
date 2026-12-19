import type { Exam } from "../../../../shared/contracts";
import type { TimedProblem } from "../problem";
import { checkTime, order } from "../validation/solver-schema";

function* covers(
  p: TimedProblem,
  need: number,
  rooms: string[],
  limit: number,
): Generator<string[]> {
  const cap = (id: string) => p.rooms.get(id)!.capacity;
  if (limit < 1) return;
  for (const room of rooms.sort((a, b) => cap(a) - cap(b) || order(a, b)))
    if (cap(room) >= need) yield [room];
  if (limit < 2) return;
  const ids = rooms
    .filter((id) => cap(id) < need)
    .sort((a, b) => cap(b) - cap(a) || order(a, b));
  const sum = [0];
  for (const id of ids) sum.push(sum[sum.length - 1] + cap(id));
  // Search minimal covers using an explicit stack. Skip a branch if even
  // its largest remaining rooms cannot meet the outstanding demand.
  const stack: [number, string[], number][] = [[0, [], need]];
  while (stack.length) {
    checkTime(p.deadline);
    const [start, chosen, left] = stack.pop()!;
    if (left <= 0) {
      yield chosen;
      continue;
    }
    const end = Math.min(ids.length, start + limit - chosen.length);
    if (sum[end] - sum[start] < left) continue;
    const id = ids[start];
    stack.push(
      [start + 1, chosen, left],
      [start + 1, [...chosen, id], left - cap(id)],
    );
  }
}
export function pack(p: TimedProblem, slot: string, courses: string[]) {
  const { limit, seats, open } = p.resources.get(slot)!;
  const lab = (c: string) => !!p.courses.get(c)!.requireLab;
  const size = (c: string) => p.sizes.get(c)!;
  if (
    courses.length > limit ||
    courses.reduce((n, c) => n + size(c), 0) > seats
  )
    return null;
  const ids = [...courses].sort(
    (a, b) =>
      Number(lab(b)) - Number(lab(a)) || size(b) - size(a) || order(a, b),
  );
  const rooms = new Set(open),
    answer = new Map<string, string[]>(),
    failed = new Set<string>();
  const stack: { signature: string; choices: Iterator<string[]> }[] = [];
  while (answer.size < ids.length) {
    checkTime(p.deadline);
    const i = answer.size,
      c = ids[i];
    if (i === stack.length) {
      const options = [...rooms].filter((r) => !lab(c) || p.rooms.get(r)!.lab);
      const k = limit - (open.size - rooms.size) - (ids.length - i - 1);
      const signature =
        i +
        ":" +
        [...rooms]
          .map((r) => {
            const v = p.rooms.get(r)!;
            return v.capacity + (v.lab ? "L" : "R");
          })
          .sort()
          .join(",");
      stack.push({
        signature,
        choices: failed.has(signature)
          ? [].values()
          : covers(p, size(c), options, k),
      });
    }
    const { signature, choices } = stack[i],
      next = choices.next();
    if (!next.done) {
      for (const r of next.value) rooms.delete(r);
      answer.set(c, next.value);
    } else {
      if (!i) return null;
      if (failed.size < 5000) failed.add(signature);
      stack.pop();
      for (const r of answer.get(ids[i - 1])!) rooms.add(r);
      answer.delete(ids[i - 1]);
    }
  }
  return answer;
}
export type Plan = Map<string, string>;
export function assignments(schedule: Exam[]): Plan {
  return new Map(schedule.map((row) => [row.courseId, row.slotId]));
}
export function materialize(p: TimedProblem, plan: Plan) {
  const groups = new Map<string, string[]>(),
    schedule: Exam[] = [];
  for (const [c, s] of plan) {
    const group = groups.get(s) ?? [];
    group.push(c);
    groups.set(s, group);
  }
  for (const [slotId, group] of groups) {
    const selected = pack(p, slotId, group);
    if (!selected) return null;
    for (const [courseId, ids] of selected) {
      const enrolled = p.sizes.get(courseId)!;
      let need = enrolled;
      const rooms = ids.map((roomId) => {
        const { building, capacity } = p.rooms.get(roomId)!,
          allocated = Math.min(capacity, need);
        need -= allocated;
        return { roomId, building, capacity, allocated };
      });
      schedule.push({
        courseId,
        slotId,
        date: p.slots.get(slotId)!.date,
        enrolled,
        rooms,
      });
    }
  }
  return schedule.sort(
    (a, b) =>
      order(a.date, b.date) ||
      p.pos.get(a.slotId)! - p.pos.get(b.slotId)! ||
      order(a.courseId, b.courseId),
  );
}
