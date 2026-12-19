import { parentPort, workerData } from "node:worker_threads";
import { solve } from "../scheduling/algorithms/registry";
import type { Problem } from "../scheduling/problem";
import type { Run } from "../../../shared/contracts";

export type Job = { algorithm: string; seed: number; limitMs: number };
export type Reply = { run: Run; started: number };
const problem: Problem = workerData;
parentPort?.on("message", ({ algorithm, seed, limitMs }: Job) => {
  const started = performance.now();
  let run: Run;
  try {
    run = solve(problem, algorithm, seed, limitMs);
  } catch (error) {
    console.error(error);
    run = { algorithm, seed, status: "FAILED", reason: "SOLVER_ERROR" };
  }
  parentPort!.postMessage({ run, started } satisfies Reply);
});
