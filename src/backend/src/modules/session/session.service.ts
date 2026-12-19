import { Injectable } from "@nestjs/common";
import { MongoStore } from "../../infrastructure/database/mongo.service";
import { settings } from "../../config/settings";
import { SchedulingService } from "../scheduling/scheduling.service";

@Injectable()
export class SessionService {
  private last = Date.now();
  private closed?: number;
  stopRequested = false;
  constructor(
    private readonly mongo: MongoStore,
    private readonly solver: SchedulingService,
  ) {}
  heartbeat() {
    this.last = Date.now();
    this.closed = undefined;
    return { ok: true, pid: process.pid };
  }
  closeWindow() {
    this.closed = Date.now();
    return { ok: true };
  }
  shouldExit() {
    if (this.stopRequested) return true;
    if (process.env.EXAMDESK_AUTO_EXIT !== "1") return false;
    if (this.closed) return Date.now() - this.closed > settings.closeMs;
    return !this.solver.busy && Date.now() - this.last > settings.idleMs;
  }
  async init() {
    this.heartbeat();
    const [model, dbName] = await Promise.all([
      this.solver.model(),
      this.mongo
        .connect()
        .then((db) => db.name)
        .catch(() => undefined),
    ]);
    return {
      dbReady: !!dbName,
      dbName,
      dbError: dbName
        ? null
        : "MongoDB chưa sẵn sàng. Vẫn có thể xếp lịch và xuất CSV.",
      rlReady: model.ready,
      rlVersion: model.version,
    };
  }
}
