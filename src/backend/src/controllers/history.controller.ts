import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  HttpCode,
  UseGuards,
} from "@nestjs/common";
import { HistoryService } from "../services/history.service";
import { HistoryGuard } from "../middleware/local";
import { SaveDto } from "../dto/requests";
@Controller("api")
export class HistoryController {
  constructor(private readonly history: HistoryService) {}
  @Get("history") all() {
    return this.history.list();
  }
  @Get("history/:id") load(@Param("id") id: string) {
    return this.history.load(id);
  }
  @Delete("history/:id") @UseGuards(HistoryGuard) remove(
    @Param("id") id: string,
  ) {
    return this.history.remove(id);
  }
  @Post("storage/retry-save") @HttpCode(200) async save(@Body() data: SaveDto) {
    await this.history.save(data, "retry");
    return { saved: true };
  }
}
