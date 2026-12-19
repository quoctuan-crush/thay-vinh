import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsInt,
  IsNumber,
  Min,
  Max,
  ValidateNested,
  ValidateIf,
  IsArray,
  IsBoolean,
  IsIn,
  IsObject,
  IsString,
} from "class-validator";
import type { Catalog, Config } from "../../../shared/contracts";
import { Type } from "class-transformer";
import {
  ALGORITHM_IDS,
  MAX_RUNS,
  DEFAULT_CONFIG,
} from "../../../shared/contracts";

// Validate the request envelope here. The TypeScript solver checks individual records and
// cross-references so row numbers and domain errors survive the round trip.
class CatalogDto implements Catalog {
  @ApiProperty({ type: [Object] })
  @IsArray()
  @ArrayMinSize(1)
  @IsObject({ each: true })
  courses!: Catalog["courses"];
  @ApiProperty({ type: [Object] })
  @IsArray()
  @ArrayMinSize(1)
  @IsObject({ each: true })
  slots!: Catalog["slots"];
  @ApiProperty({ type: [Object] })
  @IsArray()
  @ArrayMinSize(1)
  @IsObject({ each: true })
  rooms!: Catalog["rooms"];
  @ApiPropertyOptional({ type: [Object] })
  @IsArray()
  @IsObject({ each: true })
  enrollments: Catalog["enrollments"] = [];
  @ApiPropertyOptional({ default: 2 })
  @IsInt()
  @Min(1)
  invigilatorsPerRoom = 2;
}
export class ConfigDto implements Config {
  @ApiPropertyOptional({
    enum: ALGORITHM_IDS,
    isArray: true,
    default: DEFAULT_CONFIG.algorithms,
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(ALGORITHM_IDS.length)
  @ArrayUnique()
  @IsIn(ALGORITHM_IDS, { each: true })
  algorithms = [...DEFAULT_CONFIG.algorithms];

  @ApiPropertyOptional({ type: [Number], default: DEFAULT_CONFIG.seeds })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_RUNS)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(2147483647, { each: true })
  seeds = [...DEFAULT_CONFIG.seeds];

  @ApiPropertyOptional({ type: [Number], default: DEFAULT_CONFIG.weights })
  @IsArray()
  @ArrayMinSize(4)
  @ArrayMaxSize(4)
  @IsNumber({}, { each: true })
  @Min(0, { each: true })
  @Max(1000000, { each: true })
  weights = [...DEFAULT_CONFIG.weights];

  @ApiPropertyOptional({
    type: Number,
    minimum: 100,
    maximum: 60000,
    default: DEFAULT_CONFIG.limitMs,
  })
  @IsInt()
  @Min(100)
  @Max(60000)
  limitMs = DEFAULT_CONFIG.limitMs;

  @ApiPropertyOptional({ type: Boolean, default: false })
  @IsBoolean()
  enableRl = DEFAULT_CONFIG.enableRl;

  @ApiPropertyOptional({
    type: Number,
    minimum: 1,
    maximum: 100,
    default: DEFAULT_CONFIG.maxRlSteps,
  })
  @IsInt()
  @Min(1)
  @Max(100)
  maxRlSteps = DEFAULT_CONFIG.maxRlSteps;

  @ApiPropertyOptional({ type: [String] })
  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @IsString({ each: true })
  @ArrayUnique()
  roomIds?: string[];
}
export class CatalogRequest {
  @ApiProperty({ type: CatalogDto })
  @IsObject()
  @Type(() => CatalogDto)
  @ValidateNested()
  catalog!: Catalog;
}
