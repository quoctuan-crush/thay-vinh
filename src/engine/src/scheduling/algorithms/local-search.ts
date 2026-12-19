import type { Exam } from "../../../../shared/contracts";
import type { TimedProblem } from "../problem";
import { assignments, materialize, type Plan } from "../rooms/allocate";
import { checkTime, Deadline } from "../validation/solver-schema";
import { assess } from "../validation/verify";
import { construct, pair } from "./greedy";
import { Random } from "./random";

interface Move {
  cost: number;
  schedule: Exam[];
  trial: Plan;
  changes: string[];
}
export function improve(p: TimedProblem, method: "SA" | "TABU", seed: number) {
  const rng = new Random(seed),
    tabu = new Map<string, number>();
  let best = construct(p, "DSATUR", seed);
  if (!best) return null;
  const initial = assess(p, best);
  if (initial === null) return null;
  if (!initial) return best;
  let score = initial,
    bestScore = initial,
    current = assignments(best);
  const keys = [...current.keys()];
  let temperature = Math.max(1, score / keys.length);
  try {
    for (
      let step = 0;
      step < Math.min(160, Math.max(24, 4 * keys.length));
      step++
    ) {
      checkTime(p.deadline);
      let accepted: Move | undefined;
      for (let i = 0; i < (method === "TABU" ? 5 : 1); i++) {
        const trial = new Map(current),
          c = rng.pick(keys);
        trial.set(c, rng.pick(p.domains.get(c)!));
        if (keys.length > 1 && rng.random() < 0.35) {
          const d = rng.pick(keys);
          if (c !== d) {
            trial.set(c, current.get(d)!);
            trial.set(d, current.get(c)!);
          }
        }
        const changes = keys.filter((x) => trial.get(x) !== current.get(x));
        if (
          !changes.length ||
          changes.some(
            (x) =>
              !p.domains.get(x)!.includes(trial.get(x)!) ||
              [...p.adj.get(x)!.keys()].some(
                (y) => trial.get(y) === trial.get(x),
              ),
          )
        )
          continue;
        const schedule = materialize(p, trial),
          cost = assess(p, schedule);
        if (!schedule || cost === null) continue;
        if (
          method === "SA" &&
          cost > score &&
          rng.random() > Math.exp((score - cost) / temperature)
        )
          continue;
        if (
          method === "TABU" &&
          cost >= bestScore &&
          changes.some((x) => (tabu.get(pair(x, trial.get(x)!)) ?? -1) > step)
        )
          continue;
        if (!accepted || cost < accepted.cost)
          accepted = { cost, schedule, trial, changes };
      }
      if (accepted) {
        for (const x of accepted.changes)
          tabu.set(pair(x, current.get(x)!), step + 5);
        score = accepted.cost;
        current = accepted.trial;
        if (score < bestScore) {
          bestScore = score;
          best = accepted.schedule;
          if (!score) break;
        }
      }
      temperature = Math.max(0.01, temperature * 0.96);
    }
  } catch (error) {
    if (!(error instanceof Deadline)) throw error;
  }
  return best;
}
