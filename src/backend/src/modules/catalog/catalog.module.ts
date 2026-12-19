import { Module } from "@nestjs/common";
import { EngineModule } from "../../infrastructure/engine/engine.module";
import { CatalogService } from "./catalog.service";
import { CatalogController } from "./catalog.controller";

@Module({
  imports: [EngineModule],
  controllers: [CatalogController],
  providers: [CatalogService],
  exports: [],
})
export class CatalogModule {}
