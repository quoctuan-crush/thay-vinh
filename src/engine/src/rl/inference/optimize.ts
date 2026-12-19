import { loadRegistry } from "../model/registry";
import type { Observation } from "../model/network";
import type { Run } from "../../../../shared/contracts";
import type { Problem } from "../../scheduling/problem";
import { ScheduleEnv } from "../environment/environment";
import { Deadline, checkTime } from "../../scheduling/validation/solver-schema";
import { weighted } from "../../scheduling/scoring/penalty";
import { verify } from "../../scheduling/validation/verify";

export type Policy =
  | { ready: false; reason: string }
  | {
      ready: true;
      version: string;
      action: (state: Observation) => number;
      dispose: () => void;
    };
export async function loadPolicy(): Promise<Policy> {
  const registry = loadRegistry();
  if (!registry.ready) return registry;
  try {
    const tf = await import("@tensorflow/tfjs");
    tf.enableProdMode();
    await tf.setBackend("cpu");
    await tf.ready();
    const { AttentionDqn } = await import("../model/network.js");
    const model = new AttentionDqn(registry.weights);
    return {
      ready: true,
      version: registry.version,
      action: (s) => model.action(s),
      dispose: () => model.dispose(),
    };
  } catch (error) {
    console.error(error);
    return { ready: false, reason: "RL_INFERENCE_FAILED" };
  }
}

export function optimize(
  p: Problem,
  base: Run,
  policy: Policy | undefined,
  steps: number,
  deadline: number,
): Run {
  const { schedule, baselinePenalty: cost } = base;
  if (!schedule || cost === undefined) return base;
  if (!policy) return { ...base, reason: "RL_DISABLED" };
  if (cost <= 0 || p.slots.size < 2)
    return { ...base, reason: "NO_STRICT_IMPROVEMENT" };
  if (!policy.ready) return { ...base, reason: policy.reason };
  try {
    checkTime(deadline);
    const env = new ScheduleEnv(p, schedule, cost, steps, base.seed, deadline);
    let best = schedule,
      bestCost = cost;
    while (!env.done) {
      checkTime(deadline);
      const action = env.choices.size > 1 ? policy.action(env.state) : 0;
      env.step(action);
      if (env.penalty < bestCost) {
        best = env.schedule;
        bestCost = env.penalty;
      }
    }
    checkTime(deadline);
    const run = { ...base, modelVersion: policy.version, rlSteps: env.steps };
    if (bestCost >= cost) return { ...run, reason: "NO_STRICT_IMPROVEMENT" };
    const penaltyBreakdown = verify(p, best);
    if (!penaltyBreakdown || weighted(p, penaltyBreakdown) !== bestCost)
      return { ...run, reason: "INVALID_IMPROVEMENT" };
    checkTime(deadline);
    return {
      ...run,
      schedule: best,
      finalPenalty: bestCost,
      penaltyBreakdown,
      optimization: "RL_APPLIED",
      reason: "STRICT_IMPROVEMENT",
      slotsUsed: new Set(best.map((x) => x.slotId)).size,
    };
  } catch (error) {
    return {
      ...base,
      reason: error instanceof Deadline ? "RL_TIMEOUT" : "RL_INFERENCE_FAILED",
    };
  }
}
