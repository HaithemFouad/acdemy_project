import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from "class-validator";

export class UpsertBranchDto {
  @IsString()
  @IsNotEmpty({ message: "اسم الفرع مطلوب." })
  nameAr: string;

  @IsEnum(["physical", "virtual"])
  type: "physical" | "virtual";

  @IsNumber()
  @Min(-90)
  @Max(90)
  lat: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  lng: number;

  @IsNumber()
  @Min(0)
  @Max(5000)
  radiusMeters: number;

  @IsOptional()
  @IsString()
  timezone?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allowedIps?: string[];
}
