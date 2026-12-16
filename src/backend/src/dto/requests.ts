import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  Length,
  Equals,
} from "class-validator";
import type {
  Catalog,
  Config,
  Run,
  Save,
  Status,
} from "../../../shared/contracts";
export class ParseDto {
  @ApiPropertyOptional({ type: String }) @IsOptional() @IsString() csv?: string;
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  slotCsv?: string;
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  roomCsv?: string;
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  dimacs?: string;
  @ApiProperty({ type: [Object] })
  @IsArray()
  @IsObject({ each: true })
  slots: object[] = [];
}
export class ValidateDto {
  @ApiProperty({ type: [Object] })
  @IsArray()
  @IsObject({ each: true })
  slots!: object[];
  @ApiProperty({ type: [Object] })
  @IsArray()
  @IsObject({ each: true })
  rows!: object[];
}
export class SolveDto {
  @ApiProperty({ type: Object }) @IsObject() catalog!: Catalog;
  @ApiPropertyOptional({ type: Object }) @IsObject() config: Partial<Config> =
    {};
}
export class SaveDto implements Save {
  @ApiProperty({ enum: ["save"] }) @Equals("save") action!: "save";
  @ApiProperty() @IsString() @Length(1, 160) id!: string;
  @ApiProperty({ type: Object }) @IsObject() catalog!: Catalog;
  @ApiProperty({ type: Object }) @IsObject() config!: Config;
  @ApiProperty({ type: [Object] })
  @IsArray()
  @ArrayMaxSize(240)
  @IsObject({ each: true })
  runs!: Run[];
  @ApiProperty({ enum: ["COMPLETED", "FAILED", "CANCELLED"] })
  @IsIn(["COMPLETED", "FAILED", "CANCELLED"])
  status!: Status;
}
export class ExportDto {
  @ApiProperty({ type: Object }) @IsObject() catalog!: Catalog;
  @ApiProperty({ type: Object }) @IsObject() run!: Run;
  @ApiPropertyOptional({ type: Boolean }) @IsBoolean() byRoom = false;
}
