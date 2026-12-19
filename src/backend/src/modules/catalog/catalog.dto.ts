import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsArray, IsObject, IsOptional, IsString } from "class-validator";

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
