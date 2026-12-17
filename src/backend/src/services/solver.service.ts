import {
  Injectable,
  OnModuleDestroy,
  BadRequestException,
} from "@nestjs/common";
import type { ChildProcessWithoutNullStreams } from "node:child_process";
import { randomUUID } from "node:crypto";
import { worker, requestIntake } from "../infra/worker";
import { loadRegistry } from "../../../rl/src/registry";
import { DEFAULT_CONFIG, MAX_RUNS } from "../../../shared/contracts";
import { HistoryService } from "./history.service";
import { SolveDto, ParseDto, ValidateDto } from "../dto/requests";
import type {
  SolveEvent,
  Save,
  Failure,
  Run,
  Config,
} from "../../../shared/contracts";

@Injectable()
export class SolverService implements OnModuleDestroy {
  constructor(private readonly history: HistoryService) {}
  private current?: {
    proc: ChildProcessWithoutNullStreams;
    cancelled: boolean;
  };
  checkLimit(config: Partial<Config>) {
    const { algorithms, seeds } = { ...DEFAULT_CONFIG, ...config };
    if (algorithms.length * seeds.length > MAX_RUNS)
      throw new BadRequestException("Mỗi đợt tối đa " + MAX_RUNS + " lượt.");
  }
  get busy() {
    return !!this.current;
  }
  async model() {
    const model = loadRegistry();
    return {
      ready: model.ready,
      version: model.ready ? model.version : undefined,
    };
  }
  intake(action: "parse" | "validate", data: ParseDto | ValidateDto) {
    return requestIntake({ ...data, action });
  }
  cancel() {
    const job = this.current;
    if (job && job.proc.exitCode === null) {
      job.cancelled = true;
      job.proc.kill();
    }
    return { ok: true };
  }
  onModuleDestroy() {
    this.cancel();
  }
  async *solve({
    catalog,
    config: request,
  }: SolveDto): AsyncGenerator<SolveEvent> {
    if (this.busy) {
      yield { type: "error", message: "Đang có một đợt xếp lịch khác." };
      return;
    }
    const config: Config = { ...DEFAULT_CONFIG, ...request };
    const id = randomUUID().replaceAll("-", "");
    const snapshot = {
      ...catalog,
      semesterId: id,
      catalogVersion: 1,
      enrollments: catalog.enrollments ?? [],
      weights: config.weights,
    };
    const { proc, done, lines } = worker("solve", { snapshot, config });
    const job: { proc: ChildProcessWithoutNullStreams; cancelled: boolean } = {
      proc,
      cancelled: false,
    };
    this.current = job;
    let runs: Run[] | undefined;
    let message = "";
    let failure: Failure | undefined;
    try {
      for await (const line of lines) {
        const event = JSON.parse(line) as SolveEvent;
        if (event.type === "progress") yield event;
        else if (event.type === "error") failure = event;
        else {
          runs = event.runs;
          message = event.message;
        }
      }
      const code = await done;
      if (job.cancelled) {
        runs = [];
        message = "Đã dừng xếp lịch theo yêu cầu.";
      } else if (failure || code !== 0 || !runs?.length) {
        yield (
          failure ?? {
            type: "error",
            message:
              "Bộ giải dừng trước khi trả kết quả. Kiểm tra bản dựng TypeScript và nhật ký.",
          }
        );
        return;
      }
      const status = job.cancelled
        ? "CANCELLED"
        : runs.some((r) => r.status === "SUCCEEDED" && r.schedule?.length)
          ? "COMPLETED"
          : "FAILED";
      const pending: Save = {
        action: "save",
        id,
        catalog: { ...catalog, enrollments: snapshot.enrollments },
        config,
        status,
        runs,
      };
      let saved = false;
      try {
        await this.history.save(pending, "solver");
        saved = true;
      } catch {
        /* Keep the complete payload in the window for a retry. */
      }
      yield {
        type: "result",
        id,
        status,
        message,
        runs,
        saved,
        saveError: saved ? undefined : "Chưa lưu được vào MongoDB.",
        pendingSave: saved ? null : pending,
      };
    } finally {
      if (proc.exitCode === null && !proc.killed) proc.kill();
      await done;
      this.current = undefined;
    }
  }
}
