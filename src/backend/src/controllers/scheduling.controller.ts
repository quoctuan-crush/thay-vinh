import { ApiProduces, ApiOperation } from "@nestjs/swagger";
import {
  Controller,
  Get,
  Post,
  HttpCode,
  Body,
  Res,
  StreamableFile,
} from "@nestjs/common";
import type { Response } from "express";
import { once } from "node:events";
import { CatalogService } from "../services/catalog.service";
import { SolverService } from "../services/solver.service";
import { ParseDto, ValidateDto, SolveDto, ExportDto } from "../dto/requests";
@Controller("api")
export class SchedulingController {
  constructor(
    private readonly solver: SolverService,
    private readonly catalog: CatalogService,
  ) {}
  @Get("sample") sample() {
    return this.catalog.sample();
  }
  @Post("intake/parse") @HttpCode(200) parse(@Body() data: ParseDto) {
    return this.solver.intake("parse", data);
  }
  @Post("intake/validate") @HttpCode(200) validate(@Body() data: ValidateDto) {
    return this.solver.intake("validate", data);
  }
  @Post("solve/cancel") @HttpCode(200) cancel() {
    return this.solver.cancel();
  }
  @ApiOperation({
    summary: "Xếp lịch và nhận từng sự kiện progress, result hoặc error",
  })
  @ApiProduces("application/x-ndjson")
  @HttpCode(200)
  @Post("solve/stream")
  async stream(@Body() data: SolveDto, @Res() res: Response) {
    this.solver.checkLimit(data.config);
    res.status(200).type("application/x-ndjson");
    res.flushHeaders();
    try {
      for await (const event of this.solver.solve(data)) {
        if (res.destroyed) continue;
        if (!res.write(JSON.stringify(event) + "\n")) {
          const abort = new AbortController();
          const stop = () => abort.abort();
          res.once("close", stop);
          try {
            await once(res, "drain", { signal: abort.signal }).catch(
              () => undefined,
            );
          } finally {
            res.off("close", stop);
          }
        }
      }
    } catch {
      if (!res.destroyed)
        res.write(
          JSON.stringify({
            type: "error",
            message: "Không chạy được bộ giải TypeScript.",
          }) + "\n",
        );
    } finally {
      res.end();
    }
  }
  @ApiProduces("text/csv")
  @HttpCode(200)
  @Post("export/csv")
  async export(@Body() data: ExportDto) {
    const date = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
    const filename =
      "Lich-theo-" + (data.byRoom ? "phong" : "mon") + "-" + date + ".csv";
    return new StreamableFile(Buffer.from(await this.catalog.csv(data)), {
      type: "text/csv; charset=utf-8",
      disposition: 'attachment; filename="' + filename + '"',
    });
  }
}
