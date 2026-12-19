import { ApiProduces } from "@nestjs/swagger";
import {
  Controller,
  Post,
  HttpCode,
  Body,
  StreamableFile,
} from "@nestjs/common";
import { ExportService } from "./export.service";
import { ExportDto } from "./export.dto";

@Controller("api")
export class ExportController {
  constructor(private readonly exporter: ExportService) {}
  @ApiProduces("text/csv")
  @HttpCode(200)
  @Post("export/csv")
  async export(@Body() data: ExportDto) {
    const date = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
    const filename =
      "Lich-theo-" + (data.byRoom ? "phong" : "mon") + "-" + date + ".csv";
    return new StreamableFile(Buffer.from(await this.exporter.csv(data)), {
      type: "text/csv; charset=utf-8",
      disposition: 'attachment; filename="' + filename + '"',
    });
  }
}
