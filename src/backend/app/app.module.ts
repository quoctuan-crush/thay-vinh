import { HistoryService } from "../src/services/history.service";
import { Module } from "@nestjs/common";
import { SessionController } from "../src/api/session.controller";
import { SchedulingController } from "../src/api/scheduling.controller";
import { HistoryController } from "../src/api/history.controller";
import { SessionService } from "../src/services/session.service";
import { SolverService } from "../src/services/solver.service";
import { CatalogService } from "../src/services/catalog.service";
import { HistoryRepository } from "../src/repositories/history.repository";
import { MongoStore } from "../src/infra/mongo";
@Module({
  controllers: [SessionController, SchedulingController, HistoryController],
  providers: [
    HistoryService,
    SessionService,
    SolverService,
    CatalogService,
    HistoryRepository,
    MongoStore,
  ],
})
export class AppModule {}
