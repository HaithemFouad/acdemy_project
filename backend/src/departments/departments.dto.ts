import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from "class-validator";

export class UpsertDepartmentDto {
  @IsString()
  @IsNotEmpty({ message: "اسم القسم مطلوب." })
  nameAr: string;

  @IsOptional()
  @IsString()
  nameEn?: string;

  @IsString()
  @IsNotEmpty()
  branchId: string;

  @IsOptional()
  @IsString()
  managerName?: string;

  @IsString()
  @IsNotEmpty()
  shiftStartHHmm: string;

  @IsString()
  @IsNotEmpty()
  shiftEndHHmm: string;

  @IsInt()
  @Min(0)
  @Max(120)
  earlyCheckInMinutes: number;

  @IsInt()
  @Min(0)
  @Max(60)
  graceMinutes: number;

  @IsInt()
  @Min(1)
  @Max(120)
  qrCheckInCutoffMinutes: number;

  @IsOptional()
  @IsString()
  description?: string;
}
