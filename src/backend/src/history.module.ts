import { Module } from "@nestjs/common";
import { HistoryController } from "./api/history.controller";
import { HistoryRepository } from "./repositories/history.repository";
import { HistoryService } from "./services/history.service";
import { MongoStore } from "./infra/mongo";

@Module({
  controllers: [HistoryController],
  providers: [MongoStore, HistoryRepository, HistoryService],
  exports: [HistoryService, MongoStore],
})
export class HistoryModule {}
