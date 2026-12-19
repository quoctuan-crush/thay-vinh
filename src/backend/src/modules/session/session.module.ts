import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../infrastructure/database/database.module";
import { SchedulingModule } from "../scheduling/scheduling.module";
import { SessionService } from "./session.service";
import { SessionController } from "./session.controller";

@Module({
  imports: [DatabaseModule, SchedulingModule],
  controllers: [SessionController],
  providers: [SessionService],
  exports: [SessionService],
})
export class SessionModule {}
