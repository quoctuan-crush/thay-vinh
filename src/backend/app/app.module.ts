import { Module, ValidationPipe } from "@nestjs/common";
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from "@nestjs/core";
import { SessionController } from "../src/controllers/session.controller";
import { SessionService } from "../src/services/session.service";
import { HistoryModule } from "../src/history.module";
import { SchedulingModule } from "../src/scheduling.module";
import { ApiErrors, LocalMiddleware } from "../src/middleware/local";
import { ResponsePolicy } from "../src/middleware/response.interceptor";

@Module({
  imports: [HistoryModule, SchedulingModule],
  controllers: [SessionController],
  providers: [
    SessionService,
    LocalMiddleware,
    { provide: APP_FILTER, useClass: ApiErrors },
    { provide: APP_INTERCEPTOR, useClass: ResponsePolicy },
    {
      provide: APP_PIPE,
      useFactory: () =>
        new ValidationPipe({
          transform: true,
          whitelist: true,
          forbidNonWhitelisted: true,
          forbidUnknownValues: true,
          validationError: { target: false, value: false },
        }),
    },
  ],
})
export class AppModule {}
