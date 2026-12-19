import { ApiProduces, ApiOperation } from "@nestjs/swagger";
import { Controller, Post, HttpCode, Body, Res } from "@nestjs/common";
import type { Response } from "express";
import { once } from "node:events";
import { SchedulingService } from "./scheduling.service";
import { SolveDto } from "./scheduling.dto";

@Controller("api")
export class SchedulingController {
  constructor(private readonly solver: SchedulingService) {}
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
}
