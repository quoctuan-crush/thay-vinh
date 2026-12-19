import { checkTime, order } from "../validation/solver-schema";
import type { TimedProblem } from "../problem";
import { pack, materialize, type Plan } from "../rooms/allocate";
import { Random } from "./random";

type Method = "WP" | "FF" | "BF" | "DSATUR" | "EXACT";
interface Options {
  attempts?: number;
  preferred?: Plan;
  pheromones?: Map<string, number>;
}
export const pair = (c: string, s: string) => JSON.stringify([c, s]);

export function construct(
  p: TimedProblem,
  method: Method,
  seed: number,
  options: Options = {},
) {
  const rng = new Random(seed),
    remaining = new Set(p.courses.keys()),
    assigned: Plan = new Map();
  const groups = new Map(
    [...p.slots.keys()].map((s) => [s, new Set<string>()]),
  );
  const dynamic = method === "DSATUR" || method === "EXACT";
  const colors = new Map(
    [...remaining].map((c) => [c, new Map<string, number>()]),
  );
  const free = new Map([...p.resources].map(([s, r]) => [s, r.seats]));
  const frames: { id: string; choices: string[]; index: number }[] = [];
  const degree = (a: string, b: string) =>
    p.adj.get(b)!.size - p.adj.get(a)!.size ||
    p.domains.get(a)!.length - p.domains.get(b)!.length ||
    order(a, b);
  const wp = method === "WP" ? [...remaining].sort(degree) : [];
  const compare = (a: string, b: string) =>
    colors.get(b)!.size - colors.get(a)!.size || degree(a, b);
  const budget =
    method === "EXACT" ? Infinity : (options.attempts ?? 3000) + remaining.size;
  let visited = 0;
  function update(c: string, s: string, delta: 1 | -1) {
    if (method === "BF") free.set(s, free.get(s)! - delta * p.sizes.get(c)!);
    if (!dynamic) return;
    // Adjacent courses can share a color. Undo only one contribution.
    for (const n of p.adj.get(c)!.keys())
      if (remaining.has(n)) {
        const counts = colors.get(n)!,
          count = (counts.get(s) ?? 0) + delta;
        if (count) counts.set(s, count);
        else counts.delete(s);
      }
  }
  function choices(c: string) {
    const used = dynamic
      ? colors.get(c)!
      : new Set([...p.adj.get(c)!.keys()].map((n) => assigned.get(n)));
    const slots = p.domains
      .get(c)!
      .filter(
        (s) => !used.has(s) && groups.get(s)!.size < p.resources.get(s)!.limit,
      );
    const { preferred, pheromones } = options;
    if (pheromones || preferred) {
      const ranked = slots.map((s) => ({
        s,
        preferred: preferred?.get(c) === s,
        key: pheromones
          ? -Math.log(1 - rng.random()) /
            ((pheromones.get(pair(c, s)) ?? 1) / (1 + groups.get(s)!.size))
          : rng.random(),
      }));
      return ranked
        .sort(
          (a, b) => Number(b.preferred) - Number(a.preferred) || a.key - b.key,
        )
        .map((x) => x.s);
    }
    if (method === "BF") slots.sort((a, b) => free.get(a)! - free.get(b)!);
    return slots;
  }
  while (remaining.size) {
    checkTime(p.deadline);
    const depth = assigned.size;
    if (depth === frames.length) {
      let id = wp[depth] ?? remaining.values().next().value!;
      if (dynamic) for (const c of remaining) if (compare(c, id) < 0) id = c;
      frames.push({ id, choices: choices(id), index: 0 });
    }
    const frame = frames[depth],
      c = frame.id;
    while (frame.index < frame.choices.length) {
      if (++visited > budget) return null;
      const s = frame.choices[frame.index++],
        group = groups.get(s)!;
      if (!pack(p, s, [...group, c])) continue;
      remaining.delete(c);
      assigned.set(c, s);
      group.add(c);
      update(c, s, 1);
      break;
    }
    if (assigned.size === depth) {
      frames.pop();
      if (!depth) return null;
      const prev = frames[depth - 1].id,
        slot = assigned.get(prev)!;
      assigned.delete(prev);
      groups.get(slot)!.delete(prev);
      remaining.add(prev);
      update(prev, slot, -1);
    }
  }
  return materialize(p, assigned);
}
