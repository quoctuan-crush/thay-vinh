import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { once } from "node:events";
import { BadRequestException } from "@nestjs/common";
import { root, python } from "./settings";
import type { Failure } from "../../../shared/contracts";

const modulePrefix = "src.backend.src.services.";
export function worker(
  name: "solve" | "intake" | "model_status",
  data: unknown,
) {
  const { exe, env } = python();
  const proc = spawn(
    exe,
    ["-X", "utf8", "-B", "-u", "-m", modulePrefix + name],
    { env, cwd: root, windowsHide: true },
  );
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
export async function requestWorker<T>(
  name: "intake" | "model_status",
  data: unknown,
): Promise<T> {
  const { proc, lines, done } = worker(name, data);
  const timeout = setTimeout(() => proc.kill(), 60000);
  try {
    let result: T | Failure | undefined;
    for await (const line of lines) result = JSON.parse(line);
    if ((await done) !== 0 || !result) throw Error("Python worker stopped");
    if ((result as Failure).type === "error")
      throw new BadRequestException(result as Failure);
    return result as T;
  } finally {
    clearTimeout(timeout);
    if (proc.exitCode === null && !proc.killed) proc.kill();
  }
}
