import { isDeepStrictEqual } from "node:util";
import { readFileSync } from "node:fs";
import type { Catalog, Config, Run } from "../../../shared/contracts";
import { prepare } from "../scheduling/problem";
import {
  checkTime,
  Deadline,
  InputError,
  parseBatch,
} from "../scheduling/validation/solver-schema";
import { weighted } from "../scheduling/scoring/penalty";
import { verify } from "../scheduling/validation/verify";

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
    const counts = verify(problem, schedule ?? null);
    if (counts === null || !schedule)
      throw new InputError(
        "Lịch thi không khớp với môn, ca, phòng hoặc sĩ số.",
      );
    const slots = new Set(schedule.map((e) => e.slotId)).size;
    if (run.slotsUsed !== undefined && run.slotsUsed !== slots)
      throw new InputError("Số ca đã dùng không khớp với lịch thi.");
    // An older CSV client can send just the catalog, without scoring weights.
    if (
      run.penaltyBreakdown !== undefined &&
      !isDeepStrictEqual(run.penaltyBreakdown, counts)
    )
      throw new InputError("Chi tiết điểm phạt không khớp với lịch thi.");
    if (config?.weights && run.finalPenalty !== weighted(problem, counts))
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
