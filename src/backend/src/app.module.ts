import { Module, ValidationPipe } from "@nestjs/common";
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from "@nestjs/core";
import { HistoryModule } from "./modules/history/history.module";
import { SchedulingModule } from "./modules/scheduling/scheduling.module";
import { CatalogModule } from "./modules/catalog/catalog.module";
import { ExportModule } from "./modules/export/export.module";
import { SessionModule } from "./modules/session/session.module";
import { ApiErrors } from "./common/api-exception.filter";
import { LocalMiddleware } from "./common/local.middleware";
import { ResponsePolicy } from "./common/response.interceptor";

@Module({
  imports: [
    HistoryModule,
    SchedulingModule,
    CatalogModule,
    ExportModule,
    SessionModule,
  ],
  providers: [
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
