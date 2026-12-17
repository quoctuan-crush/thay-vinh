import { mkdirSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import type { Exam } from "../../../shared/contracts";
import { Random } from "../../../solver/src/algorithms/random";
import { solve } from "../../../solver/src/algorithms/registry";
import { prepare, type Problem } from "../../../solver/src/problem";
import { ScheduleEnv } from "../../../solver/src/rl_env/environment";
import {
  loadPolicy,
  optimize,
  type Policy,
} from "../../../solver/src/rl_policy/optimize";
import { Deadline } from "../../../solver/src/schemas/solver";
import { assess, verify } from "../../../solver/src/validation/verify";
import { scenario } from "./dataset";
import { configuration } from "./environment";
const methods = ["S0", "random", "greedy", "RL", "SA", "GA", "TABU"] as const;
const limit = 1000;
function trial(
  method: (typeof methods)[number],
  p: Problem,
  initial: Exam[],
  baseline: number,
  seed: number,
  steps: number,
  policy: Policy,
) {
  const started = performance.now(),
    deadline = started + limit;
  let rows: Exam[] | undefined = initial;
  if (method === "RL") {
    const result = optimize(
      p,
      {
        algorithm: "S0",
        seed,
        status: "SUCCEEDED",
        schedule: initial,
        baselinePenalty: baseline,
        finalPenalty: baseline,
      },
      policy,
      steps,
      deadline,
    );
    if (
      result.reason !== "STRICT_IMPROVEMENT" &&
      result.reason !== "NO_STRICT_IMPROVEMENT"
    )
      throw Error(result.reason);
    rows = result.schedule;
  } else if (method === "random" || method === "greedy") {
    try {
      const env = new ScheduleEnv(p, initial, baseline, steps, seed, deadline),
        rng = new Random(seed);
      let best = baseline;
      while (!env.done) {
        const keys = [...env.choices.keys()];
        const action =
          method === "random"
            ? rng.pick(keys)
            : keys.reduce((a, b) =>
                env.choices.get(a)!.cost <= env.choices.get(b)!.cost ? a : b,
              );
        env.step(action);
        if (env.penalty < best) {
          best = env.penalty;
          rows = env.schedule;
        }
      }
    } catch (error) {
      if (!(error instanceof Deadline)) throw error;
      rows = initial;
    }
  } else if (method !== "S0") rows = solve(p, method, seed, limit).schedule;
  const ms = performance.now() - started;
  const parts = verify(p, rows ?? null),
    cost = assess(p, rows ?? null);
  if (method === "RL" && (cost === null || cost > baseline))
    throw Error("RL returned invalid schedule");
  return {
    ms,
    parts,
    cost,
    invalid: !!rows && !parts,
    kept: isDeepStrictEqual(rows, initial),
  };
}
async function evaluate() {
  const { cfg, groups } = configuration();
  const policy = await loadPolicy();
  if (!policy.ready) throw Error(policy.reason);
  try {
    const cases = groups.TEST.flatMap((id) =>
      cfg.variants.map((seed) => {
        const { snapshot, initial } = scenario(id, seed);
        const p = prepare(snapshot),
          baseline = assess(p, initial);
        if (baseline === null) throw Error("Invalid baseline");
        return { p, initial, baseline, seed };
      }),
    );
    const results = Object.fromEntries(
      methods.map((method) => {
        const rows = cases.map(({ p, initial, baseline, seed }) =>
          trial(method, p, initial, baseline, seed, cfg.steps, policy),
        );
        const components = {
          adjacent: 0,
          sameDay: 0,
          extraRooms: 0,
          extraBuildings: 0,
        };
        for (const { parts } of rows)
          if (parts)
            for (const k of Object.keys(
              components,
            ) as (keyof typeof components)[])
              components[k] += parts[k];
        return [
          method,
          {
            feasible: rows.filter((r) => r.parts).length,
            violations: rows.filter((r) => r.invalid).length,
            meanMs: Number(
              (rows.reduce((n, r) => n + r.ms, 0) / rows.length).toFixed(3),
            ),
            totalPenalty: rows.reduce((n, r) => n + (r.cost ?? 0), 0),
            components,
            kept: rows.filter((r) => r.kept).length,
          },
        ];
      }),
    );
    const json = JSON.stringify(
      {
        source: groups.source,
        split: "TEST",
        sourceIds: groups.TEST,
        seeds: cfg.variants,
        cases: cases.length,
        version: policy.version,
        maxMs: limit,
        rlSteps: cfg.steps,
        methods: results,
      },
      null,
      2,
    );
    mkdirSync("scripts/ml/artifacts", { recursive: true });
    writeFileSync("scripts/ml/artifacts/test-report.json", json);
    console.log(json);
  } finally {
    policy.dispose();
  }
}
evaluate().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
