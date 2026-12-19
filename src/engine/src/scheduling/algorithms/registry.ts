import type { Run } from "../../../../shared/contracts";
import type { Problem, TimedProblem } from "../problem";
import {
  checkTime,
  Deadline,
  isAlgorithm,
  type Algorithm,
} from "../validation/solver-schema";
import { weighted } from "../scoring/penalty";
import { verify } from "../validation/verify";
import { construct } from "./greedy";
import { population } from "./population";
import { improve } from "./local-search";

export const MAX_EXACT_COURSES = 16;
function schedule(p: TimedProblem, algorithm: Algorithm, seed: number) {
  switch (algorithm) {
    case "GA":
    case "ACO":
      return population(p, algorithm, seed);
    case "SA":
    case "TABU":
      return improve(p, algorithm, seed);
    default:
      return construct(p, algorithm, seed);
  }
}
export function solve(
  problem: Problem,
  algorithm: string,
  seed: number,
  limitMs: number,
): Run {
  const start = performance.now(),
    deadline = start + limitMs;
  function finish(
    status: Run["status"],
    reason: string,
    fields: Partial<Run> = {},
  ): Run {
    return {
      algorithm,
      seed,
      status,
      reason,
      elapsedMs: Math.round(performance.now() - start),
      ...fields,
    };
  }
  if (!isAlgorithm(algorithm)) return finish("FAILED", "UNKNOWN_ALGORITHM");
  if (algorithm === "EXACT" && problem.courses.size > MAX_EXACT_COURSES)
    return finish("SKIPPED", "EXACT_SIZE_LIMIT");
  try {
    checkTime(deadline);
    const rows = schedule({ ...problem, deadline }, algorithm, seed);
    if (!rows)
      return finish(
        "FAILED",
        algorithm === "EXACT" ? "INFEASIBLE" : "NO_SOLUTION_FOUND",
      );
    const penaltyBreakdown = verify(problem, rows);
    if (!penaltyBreakdown) return finish("FAILED", "SOLVER_ERROR");
    const cost = weighted(problem, penaltyBreakdown);
    return finish("SUCCEEDED", "BASELINE", {
      penaltyBreakdown,
      schedule: rows,
      baselinePenalty: cost,
      finalPenalty: cost,
      optimization: "BASELINE_KEPT",
      slotsUsed: new Set(rows.map((x) => x.slotId)).size,
      rlSteps: 0,
    });
  } catch (error) {
    if (error instanceof Deadline)
      return finish("TIMEOUT", "DEADLINE_EXCEEDED");
    throw error;
  }
}
