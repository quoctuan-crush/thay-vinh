import { Worker } from "node:worker_threads";
import { join } from "node:path";
import { readFileSync } from "node:fs";
import type { Run, Progress, Failure } from "../../../shared/contracts";
import {
  parseBatch,
  InputError,
  Deadline,
  order,
} from "../scheduling/validation/solver-schema";
import { prepare } from "../scheduling/problem";
import { precheck } from "../scheduling/graph/bounds";
import { loadPolicy, optimize } from "../rl/inference/optimize";
import type { Reply, Job } from "./solver.worker";
import { MAX_EXACT_COURSES } from "../scheduling/algorithms/registry";

type Event =
  Progress | Failure | { type: "result"; message: string; runs: Run[] };
function emit(event: Event) {
  console.log(JSON.stringify(event));
}
function summary(runs: Run[]) {
  const successes = runs.filter((r) => r.status === "SUCCEEDED").length;
  if (successes)
    return successes + "/" + runs.length + " lượt tìm được lịch hợp lệ.";
  const reasons = new Set(runs.map((r) => r.reason));
  if (reasons.has("INFEASIBLE"))
    return "Không có lịch thỏa mọi điều kiện. Hãy thêm ca hoặc nới giới hạn phòng.";
  if (reasons.has("DEADLINE_EXCEEDED"))
    return "Hết thời gian trước khi tìm được lịch. Thử tăng thời gian trong Nâng cao.";
  if (reasons.size === 1 && reasons.has("EXACT_SIZE_LIMIT"))
    return (
      "EXACT chỉ hỗ trợ tối đa " +
      MAX_EXACT_COURSES +
      " môn. Hãy chọn DSATUR hoặc WP."
    );
  if (reasons.has("SOLVER_ERROR"))
    return "Bộ giải gặp lỗi. Hãy kiểm tra dữ liệu và thử thuật toán khác.";
  return "Chưa tìm được lịch hợp lệ. Thử thêm ca, mở thêm phòng hoặc đổi thuật toán.";
}
function rank(a: Run, b: Run) {
  return (
    Number(b.status === "SUCCEEDED") - Number(a.status === "SUCCEEDED") ||
    (a.slotsUsed ?? Infinity) - (b.slotsUsed ?? Infinity) ||
    (a.finalPenalty ?? Infinity) - (b.finalPenalty ?? Infinity) ||
    (a.elapsedMs ?? Infinity) - (b.elapsedMs ?? Infinity) ||
    order(a.algorithm, b.algorithm) ||
    a.seed - b.seed
  );
}
export async function runBatch(
  data: unknown,
  send: (event: Event) => void = emit,
) {
  const { snapshot, config } = parseBatch(data);
  const jobs: Job[] = config.algorithms.flatMap((algorithm) =>
    config.seeds.map((seed) => ({ algorithm, seed, limitMs: config.limitMs })),
  );
  const total = jobs.length,
    runs: Run[] = [];
  const progress = (message: string) =>
    send({ type: "progress", message, finished: runs.length, total });
  progress("Đang kiểm tra môn, ca và phòng thi…");
  const deadline = performance.now() + 10000;
  const problem = prepare(snapshot, deadline);
  precheck(problem, deadline);
  const count = Number(process.env.EXAMDESK_SOLVER_THREADS ?? 2);
  if (!Number.isInteger(count) || count < 1 || count > 8)
    throw new InputError("Số luồng giải phải từ 1 đến 8.");
  progress("Đang xếp lịch thi…");
  const policy = config.enableRl ? await loadPolicy() : undefined;
  const pool: Worker[] = [];
  let next = 0;
  function lane() {
    const worker = new Worker(
      join(process.cwd(), "dist/src/engine/src/runtime/solver.worker.js"),
      { workerData: problem },
    );
    pool.push(worker);
    return new Promise<void>((resolve, reject) => {
      worker.once("error", reject);
      worker.once("exit", (code) => reject(Error("Worker stopped: " + code)));
      function dispatch() {
        if (next === total) {
          resolve();
          return;
        }
        worker.postMessage(jobs[next++]);
      }
      worker.on("message", ({ run, started }: Reply) => {
        try {
          const result = optimize(
            problem,
            run,
            policy,
            config.maxRlSteps,
            started + config.limitMs,
          );
          result.elapsedMs = Math.round(performance.now() - started);
          runs.push(result);
          progress(
            run.algorithm +
              " · Đã xử lý " +
              runs.length +
              "/" +
              total +
              " lượt.",
          );
          dispatch();
        } catch (error) {
          reject(error);
        }
      });
      dispatch();
    });
  }
  try {
    await Promise.all(Array.from({ length: Math.min(count, total) }, lane));
    send({ type: "result", message: summary(runs), runs: runs.sort(rank) });
  } finally {
    await Promise.all(pool.map((worker) => worker.terminate()));
    if (policy?.ready) policy.dispose();
  }
}
async function main() {
  let data: unknown;
  try {
    data = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(0)),
    );
  } catch {
    throw new InputError(
      "Không đọc được dữ liệu xếp lịch. Cần JSON mã hóa UTF-8.",
    );
  }
  await runBatch(data);
}
if (require.main === module)
  main().catch((error: unknown) => {
    if (error instanceof InputError)
      emit({ type: "error", message: error.message, ...error.details });
    else if (error instanceof Deadline)
      emit({
        type: "error",
        message: "Kiểm tra dữ liệu quá lâu. Hãy giảm số môn hoặc số ràng buộc.",
      });
    else {
      console.error(error);
      emit({
        type: "error",
        message: "Không thể xử lý đợt thi. Hãy kiểm tra dữ liệu và thử lại.",
      });
    }
    process.exitCode = 1;
  });
