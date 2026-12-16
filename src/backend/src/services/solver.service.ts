import {
  Injectable,
  OnModuleDestroy,
  BadRequestException,
} from "@nestjs/common";
import { spawn, ChildProcessWithoutNullStreams } from "node:child_process";
import { createInterface } from "node:readline";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { root, python } from "../infra/settings";
import { HistoryService } from "./history.service";
import { SolveDto, ParseDto, ValidateDto } from "../dto/requests";
import type {
  SolveEvent,
  Save,
  Failure,
  Intake,
  Run,
  Config,
} from "../../../shared/contracts";

const modulePrefix = "src.backend.src.services.";
function worker(name: string, data: unknown) {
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
async function response<T>(name: string, data: unknown): Promise<T> {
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
  }
}
@Injectable()
export class SolverService implements OnModuleDestroy {
  constructor(private readonly history: HistoryService) {}
  private current?: {
    proc: ChildProcessWithoutNullStreams;
    cancelled: boolean;
  };
  get busy() {
    return !!this.current;
  }
  model() {
    return response<{ ready: boolean; version?: string }>(
      "model_status",
      {},
    ).catch(() => ({ ready: false, version: undefined }));
  }
  intake(action: "parse" | "validate", data: ParseDto | ValidateDto) {
    return response<Intake>("intake", { ...data, action });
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
  async *solve({ catalog, config }: SolveDto): AsyncGenerator<SolveEvent> {
    if (this.busy) {
      yield { type: "error", message: "Đang có một đợt xếp lịch khác." };
      return;
    }
    const id = randomUUID().replaceAll("-", "");
    const snapshot = {
      ...catalog,
      semesterId: id,
      catalogVersion: 1,
      enrollments: catalog.enrollments ?? [],
      weights: config.weights ?? [3, 1, 5, 2],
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
              "Bộ giải dừng trước khi trả kết quả. Kiểm tra Python và nhật ký.",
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
        config: config as Config,
        status,
        runs,
      };
      let saved = false;
      try {
        await this.history.save(pending);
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
