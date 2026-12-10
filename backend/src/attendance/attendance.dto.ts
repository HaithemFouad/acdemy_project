import {
  IsBoolean,
  IsNumber,
  IsOptional,
} from "class-validator";

export class ScanAttendanceDto {
  @IsNumber()
  lat: number;

  @IsNumber()
  lng: number;

  @IsNumber()
  accuracyMeters: number;

  @IsOptional()
  @IsBoolean()
  isMockSuspected?: boolean;
}
