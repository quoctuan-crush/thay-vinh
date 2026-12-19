import { Controller, Get, Post, HttpCode, Body } from "@nestjs/common";
import { CatalogService } from "./catalog.service";
import { ParseDto, ValidateDto } from "./catalog.dto";

@Controller("api")
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}
  @Get("sample") sample() {
    return this.catalog.sample();
  }
  @Post("intake/parse") @HttpCode(200) parse(@Body() data: ParseDto) {
    return this.catalog.intake("parse", data);
  }
  @Post("intake/validate") @HttpCode(200) validate(@Body() data: ValidateDto) {
    return this.catalog.intake("validate", data);
  }
}
