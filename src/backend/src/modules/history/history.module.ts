import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../infrastructure/database/database.module";
import { EngineModule } from "../../infrastructure/engine/engine.module";
import { HistoryService } from "./history.service";
import { HistoryController } from "./history.controller";
import { HistoryRepository } from "./history.repository";

@Module({
  imports: [DatabaseModule, EngineModule],
  controllers: [HistoryController],
  providers: [HistoryService, HistoryRepository],
  exports: [HistoryService],
})
export class HistoryModule {}
