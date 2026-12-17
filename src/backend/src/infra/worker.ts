import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { once } from "node:events";
import { BadRequestException } from "@nestjs/common";
import { root, settings } from "./settings";
import type { IntakeResult } from "../../../intake/intake";
import type { CheckRequest } from "../../../solver/src/validation/check-runs";
import type { Failure } from "../../../shared/contracts";

const entries = {
  solve: "dist/solver/src/solve.js",
  intake: "dist/intake/worker.js",
  verify: "dist/solver/src/validation/check-runs.js",
};
export function worker(name: keyof typeof entries, data: unknown) {
  const proc = spawn(process.execPath, [entries[name]], {
    env: {
      ...process.env,
      EXAMDESK_SOLVER_THREADS: String(settings.solverThreads),
    },
    cwd: root,
    windowsHide: true,
  });
  proc.stderr.pipe(process.stderr, { end: false });
  const done = once(proc, "close")
    .then(([code]) => code as number | null)
    .catch(() => -1);
  proc.stdin.on("error", () => {
    /* A cancelled worker can close stdin before the last write. */
  });
  proc.stdin.end(JSON.stringify(data));
  const lines = createInterface({ input: proc.stdout, crlfDelay: Infinity });
  return { proc, done, lines };
}
async function requestOnce(name: "intake" | "verify", data: unknown) {
  const { proc, lines, done } = worker(name, data);
  const timeout = setTimeout(() => proc.kill(), 60000);
  try {
    let result: IntakeResult | Failure | { type: "verified" } | undefined;
    for await (const line of lines) result = JSON.parse(line);
    if ((await done) !== 0 || !result) throw Error(name + " worker stopped");
    if (result.type === "error") throw new BadRequestException(result);
    return result;
  } finally {
    clearTimeout(timeout);
    if (proc.exitCode === null && !proc.killed) proc.kill();
  }
}
export async function requestIntake(data: unknown): Promise<IntakeResult> {
  const result = await requestOnce("intake", data);
  if (result.type !== "result" || !Array.isArray(result.rows))
    throw Error("Invalid intake response");
  return result;
}
export async function requestVerification({
  catalog,
  runs,
  config,
}: CheckRequest) {
  const result = await requestOnce("verify", { catalog, runs, config });
  if (result.type !== "verified") throw Error("Invalid verification response");
}
