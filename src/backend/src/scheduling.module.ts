import { Module } from "@nestjs/common";
import { SchedulingController } from "./controllers/scheduling.controller";
import { CatalogService } from "./services/catalog.service";
import { SolverService } from "./services/solver.service";
import { HistoryModule } from "./history.module";

@Module({
  imports: [HistoryModule],
  controllers: [SchedulingController],
  providers: [CatalogService, SolverService],
  exports: [SolverService],
})
export class SchedulingModule {}
