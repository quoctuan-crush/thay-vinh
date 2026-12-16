import "reflect-metadata";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { ResponsePolicy } from "../src/middleware/response.interceptor";
import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { NestExpressApplication } from "@nestjs/platform-express";
import express from "express";
import { AppModule } from "./app.module";
import { ApiErrors, LocalMiddleware } from "../src/middleware/local";
import { port, settings } from "../src/infra/settings";
import { SessionService } from "../src/services/session.service";
import { SolverService } from "../src/services/solver.service";

export async function createApp() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
    logger: ["error", "warn"],
  });
  app.use(new LocalMiddleware().use);
  app.use(express.json({ limit: "80mb" }));
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      forbidUnknownValues: true,
    }),
  );
  app.useGlobalFilters(new ApiErrors());
  app.useGlobalInterceptors(new ResponsePolicy());
  const spec = new DocumentBuilder()
    .setTitle("ExamDesk")
    .setVersion("3.0")
    .setDescription("Xếp lịch thi cục bộ. Luồng giải trả từng dòng NDJSON.")
    .build();
  SwaggerModule.setup("docs", app, SwaggerModule.createDocument(app, spec), {
    jsonDocumentUrl: "openapi.json",
  });
  app.useStaticAssets(settings.assets, { prefix: "/assets/" });
  app.useStaticAssets(settings.frontend);
  return app;
}
async function main() {
  const app = await createApp();
  await app.listen(port(process.argv[2] || settings.port), "127.0.0.1");
  const state = app.get(SessionService);
  const timer = setInterval(async () => {
    if (state.shouldExit()) {
      clearInterval(timer);
      app.get(SolverService).cancel();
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
