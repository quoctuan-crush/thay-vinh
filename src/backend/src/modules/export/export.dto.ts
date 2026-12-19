import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  ValidateNested,
  ValidateIf,
  IsBoolean,
  IsObject,
} from "class-validator";
import type { Catalog, Config, Run } from "../../../../shared/contracts";
import { Type } from "class-transformer";
import { ConfigDto } from "../../common/request.dto";

export class ExportDto {
  @ApiProperty({ type: Object }) @IsObject() catalog!: Catalog;
  @ApiProperty({ type: Object }) @IsObject() run!: Run;
  @ApiPropertyOptional({ type: ConfigDto })
  @ValidateIf((_, value) => value !== undefined)
  @IsObject()
  @Type(() => ConfigDto)
  @ValidateNested()
  config?: Partial<Config>;
  @ApiPropertyOptional({ type: Boolean }) @IsBoolean() byRoom = false;
}
