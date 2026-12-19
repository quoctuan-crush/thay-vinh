import { ApiProperty } from "@nestjs/swagger";
import {
  ArrayMaxSize,
  ValidateNested,
  IsArray,
  IsIn,
  IsObject,
  IsString,
  Length,
  Equals,
} from "class-validator";
import type { Config, Run, Save, Status } from "../../../../shared/contracts";
import { Type } from "class-transformer";
import { MAX_RUNS } from "../../../../shared/contracts";
import { CatalogRequest, ConfigDto } from "../../common/request.dto";

export class SaveDto extends CatalogRequest implements Save {
  @ApiProperty({ enum: ["save"] }) @Equals("save") action!: "save";
  @ApiProperty() @IsString() @Length(1, 160) id!: string;
  @ApiProperty({ type: ConfigDto })
  @IsObject()
  @Type(() => ConfigDto)
  @ValidateNested()
  config!: Config;
  @ApiProperty({ type: [Object] })
  @IsArray()
  @ArrayMaxSize(MAX_RUNS)
  @IsObject({ each: true })
  runs!: Run[];
  @ApiProperty({ enum: ["COMPLETED", "FAILED", "CANCELLED"] })
  @IsIn(["COMPLETED", "FAILED", "CANCELLED"])
  status!: Status;
}
