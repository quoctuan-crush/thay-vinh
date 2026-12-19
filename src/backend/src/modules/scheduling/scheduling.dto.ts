import { ApiPropertyOptional } from "@nestjs/swagger";
import { ValidateNested, IsObject } from "class-validator";
import type { Config } from "../../../../shared/contracts";
import { Type } from "class-transformer";
import { CatalogRequest, ConfigDto } from "../../common/request.dto";

export class SolveDto extends CatalogRequest {
  @ApiPropertyOptional({ type: ConfigDto })
  @IsObject()
  @Type(() => ConfigDto)
  @ValidateNested()
  config: Partial<Config> = new ConfigDto();
}
