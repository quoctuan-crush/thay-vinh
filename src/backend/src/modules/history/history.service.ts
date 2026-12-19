import { EngineClient } from "../../infrastructure/engine/engine-client.service";
import {
  Injectable,
  BadRequestException,
  ServiceUnavailableException,
  HttpException,
} from "@nestjs/common";
import { MAX_RUNS, type Save } from "../../../../shared/contracts";
import { HistoryRepository } from "./history.repository";

@Injectable()
export class HistoryService {
  constructor(
    private readonly repo: HistoryRepository,
    private readonly engine: EngineClient,
  ) {}
  private async access<T>(operation: () => Promise<T>) {
    try {
      return await operation();
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ServiceUnavailableException(
        "Kho lịch sử chưa sẵn sàng. Kiểm tra MongoDB rồi thử lại.",
      );
    }
  }
  list() {
    return this.access(() => this.repo.list());
  }
  load(id: string) {
    return this.access(() => this.repo.load(id));
  }
  remove(id: string) {
    return this.access(() => this.repo.remove(id));
  }
  async save(data: Save, source: "solver" | "retry") {
    const { runs, status, config } = data;
    const expected = config.algorithms.length * config.seeds.length;
    if (
      expected > MAX_RUNS ||
      (status !== "CANCELLED" && runs.length !== expected)
    ) {
      throw new BadRequestException("Số lượt lưu không khớp với cấu hình đợt.");
    }
    const seen = new Set<string>();
    for (const run of runs) {
      const key = run.algorithm + ":" + run.seed;
      if (
        seen.has(key) ||
        !config.algorithms.includes(run.algorithm) ||
        !config.seeds.includes(run.seed) ||
        !["SUCCEEDED", "SKIPPED", "FAILED", "TIMEOUT"].includes(run.status) ||
        (run.status === "SUCCEEDED"
          ? !Array.isArray(run.schedule) ||
            !run.schedule.length ||
            !Number.isSafeInteger(run.slotsUsed) ||
            !Number.isFinite(run.finalPenalty)
          : run.schedule !== undefined ||
            run.finalPenalty !== undefined ||
            run.slotsUsed !== undefined)
      )
        throw new BadRequestException(
          "Lượt lưu bị trùng, thiếu lịch hoặc sai cấu hình.",
        );
      seen.add(key);
    }
    const valid = runs.some((r) => r.status === "SUCCEEDED");
    if (
      (status === "COMPLETED") !== valid ||
      (status === "CANCELLED" && runs.length)
    )
      throw new BadRequestException(
        "Trạng thái đợt không khớp với các lượt thi.",
      );
    if (source === "retry") await this.engine.verify(data);
    await this.access(() => this.repo.save(data));
  }
}
