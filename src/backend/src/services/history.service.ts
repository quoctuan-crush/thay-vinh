import {
  Injectable,
  BadRequestException,
  ServiceUnavailableException,
  HttpException,
} from "@nestjs/common";
import type { Save } from "../../../shared/contracts";
import { HistoryRepository } from "../repositories/history.repository";

@Injectable()
export class HistoryService {
  constructor(private readonly repo: HistoryRepository) {}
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
  async save(data: Save) {
    const { runs, status } = data;
    const valid = runs.some(
      (r) =>
        r.status === "SUCCEEDED" &&
        Array.isArray(r.schedule) &&
        r.schedule.length > 0,
    );
    if (
      (status === "COMPLETED") !== valid ||
      (status === "CANCELLED" && runs.length)
    )
      throw new BadRequestException(
        "Trạng thái đợt không khớp với các lượt thi.",
      );
    await this.access(() => this.repo.save(data));
  }
}
