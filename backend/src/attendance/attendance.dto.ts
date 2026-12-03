import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from "class-validator";

export class IssueQrDto {
  @IsString()
  @IsNotEmpty()
  branchId: string;

  @IsString()
  @IsNotEmpty()
  departmentId: string;

  @IsEnum(["CHECK_IN", "CHECK_OUT"])
  actionType: "CHECK_IN" | "CHECK_OUT";
}

export class ValidateQrDto {
  @IsString()
  @IsNotEmpty()
  tokenId: string;

  @IsOptional()
  @IsEnum(["CHECK_IN", "CHECK_OUT"])
  expectedAction?: "CHECK_IN" | "CHECK_OUT";
}

export class ScanAttendanceDto {
  @IsString()
  @IsNotEmpty()
  tokenId: string;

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
