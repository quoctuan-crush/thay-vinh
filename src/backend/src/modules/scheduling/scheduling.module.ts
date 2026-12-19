import { Module } from "@nestjs/common";
import { HistoryModule } from "../history/history.module";
import { EngineModule } from "../../infrastructure/engine/engine.module";
import { SchedulingService } from "./scheduling.service";
import { SchedulingController } from "./scheduling.controller";

@Module({
  imports: [HistoryModule, EngineModule],
  controllers: [SchedulingController],
  providers: [SchedulingService],
  exports: [SchedulingService],
})
export class SchedulingModule {}
