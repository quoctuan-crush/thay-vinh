import type { Exam } from "../../../../shared/contracts";
import type { TimedProblem } from "../problem";
import { assignments, type Plan } from "../rooms/allocate";
import { checkTime, Deadline } from "../validation/solver-schema";
import { assess } from "../validation/verify";
import { construct, pair } from "./greedy";
import { Random } from "./random";

export function population(
  p: TimedProblem,
  method: "GA" | "ACO",
  seed: number,
) {
  const rng = new Random(seed),
    pheromones = new Map<string, number>();
  let parents: Plan[] = [],
    best: Exam[] | null = null,
    bestScore = Infinity;
  function crossover() {
    const preferred: Plan = new Map();
    if (parents.length) {
      const pick = () => parents[Math.floor(rng.random() * parents.length)];
      const pair = [pick(), pick()];
      for (const c of p.courses.keys())
        if (rng.random() > 0.15) preferred.set(c, rng.pick(pair).get(c)!);
    }
    return preferred;
  }
  try {
    for (let generation = 0; generation < 6; generation++) {
      const pool: { score: number; plan: Plan }[] = [];
      for (let member = 0; member < 6; member++) {
        checkTime(p.deadline);
        const options =
          generation || member
            ? method === "GA"
              ? { preferred: crossover() }
              : { pheromones }
            : {};
        const schedule = construct(p, "DSATUR", rng.below(2 ** 32), {
          ...options,
          attempts: 300,
        });
        const score = assess(p, schedule);
        if (!schedule || score === null) continue;
        if (score < bestScore) {
          bestScore = score;
          best = schedule;
          if (!score) return best;
        }
        pool.push({ score, plan: assignments(schedule) });
      }
      parents = pool
        .sort((a, b) => a.score - b.score)
        .slice(0, 3)
        .map((x) => x.plan);
      if (method === "ACO") {
        for (const [key, value] of pheromones) pheromones.set(key, 0.8 * value);
        parents.forEach((plan, rank) => {
          for (const [c, s] of plan) {
            const key = pair(c, s);
            pheromones.set(key, (pheromones.get(key) ?? 1) + 2 / (1 + rank));
          }
        });
      }
    }
  } catch (error) {
    if (!best || !(error instanceof Deadline)) throw error;
  }
  return best;
}
