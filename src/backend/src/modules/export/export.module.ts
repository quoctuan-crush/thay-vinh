import { Module } from "@nestjs/common";
import { EngineModule } from "../../infrastructure/engine/engine.module";
import { ExportService } from "./export.service";
import { ExportController } from "./export.controller";

@Module({
  imports: [EngineModule],
  controllers: [ExportController],
  providers: [ExportService],
  exports: [],
})
export class ExportModule {}
