import "reflect-metadata";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module";
import { openWindow } from "./desktop/window";
import { LocalMiddleware } from "./common/local.middleware";
import { port, settings } from "./config/settings";
import { SessionService } from "./modules/session/session.service";
import { SchedulingService } from "./modules/scheduling/scheduling.service";

export async function createApp() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
    logger: ["error", "warn"],
  });
  // Apply the local origin check before JSON parsing, Swagger and static files.
  const local = app.get(LocalMiddleware);
  app.use(local.use.bind(local));
  app.useBodyParser("json", { limit: "80mb" });
  const spec = new DocumentBuilder()
    .setTitle("ExamDesk")
    .setVersion("3.0")
    .setDescription("Xếp lịch thi cục bộ. Luồng giải trả từng dòng NDJSON.")
    .build();
  SwaggerModule.setup("docs", app, SwaggerModule.createDocument(app, spec), {
    jsonDocumentUrl: "openapi.json",
  });
  app.useStaticAssets(settings.frontend);
  return app;
}
async function main() {
  const app = await createApp();
  const listenPort = port(process.argv[2] || settings.port);
  await app.listen(listenPort, "127.0.0.1");
  // The server outlives the launcher and owns the Windows icon handles.
  if (process.env.EXAMDESK_AUTO_EXIT === "1")
    openWindow("http://127.0.0.1:" + listenPort);
  const state = app.get(SessionService);
  const timer = setInterval(async () => {
    if (state.shouldExit()) {
      clearInterval(timer);
      app.get(SchedulingService).cancel();
      await app.close();
    }
  }, 250);
  process.once("SIGTERM", () => {
    state.stopRequested = true;
  });
  process.once("SIGINT", () => {
    state.stopRequested = true;
  });
}
if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
