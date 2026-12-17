import { readFileSync } from "node:fs";
import type { Catalog, Config, Run } from "../../../shared/contracts";
import { prepare } from "../problem";
import { checkTime, Deadline, InputError, parseBatch } from "../schemas/solver";
import { assess } from "./verify";

export interface CheckRequest {
  catalog: Catalog;
  runs: Run[];
  config?: Partial<Config>;
}

// Rebuild the graph once for all runs received from the client. Never rerun a solver.
function checkRuns({ catalog, config, runs }: CheckRequest) {
  const { snapshot } = parseBatch({
    snapshot: { ...catalog, semesterId: "verify", catalogVersion: 1 },
    config,
  });
  const deadline = performance.now() + 10000;
  const problem = prepare(snapshot, deadline);
  for (const run of runs) {
    checkTime(deadline);
    if (run.status !== "SUCCEEDED") continue;
    const schedule = run.schedule;
    const penalty = assess(problem, schedule ?? null);
    if (penalty === null || !schedule)
      throw new InputError(
        "Lịch thi không khớp với môn, ca, phòng hoặc sĩ số.",
      );
    const slots = new Set(schedule.map((e) => e.slotId)).size;
    if (run.slotsUsed !== undefined && run.slotsUsed !== slots)
      throw new InputError("Số ca đã dùng không khớp với lịch thi.");
    // An older CSV client can send just the catalog, without scoring weights.
    if (config?.weights && run.finalPenalty !== penalty)
      throw new InputError("Điểm phạt không khớp với lịch thi và trọng số.");
  }
}

try {
  checkRuns(JSON.parse(readFileSync(0, "utf8")));
  console.log(JSON.stringify({ type: "verified" }));
} catch (error) {
  if (!(error instanceof InputError || error instanceof Deadline)) throw error;
  const message =
    error instanceof Deadline
      ? "Quá thời gian kiểm tra lịch thi."
      : error.message;
  console.log(JSON.stringify({ type: "error", message }));
}
