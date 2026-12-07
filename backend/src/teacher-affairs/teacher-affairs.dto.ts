import {
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Min,
} from "class-validator";

export class CreateTeacherContractDto {
  @IsString()
  @IsNotEmpty()
  teacherId: string;

  @IsIn(["fixed", "percentage", "fixed_plus_percentage"])
  model: "fixed" | "percentage" | "fixed_plus_percentage";

  @IsOptional()
  @IsNumber()
  @Min(0)
  fixedAmount?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  percentage?: number;

  @IsString()
  @IsNotEmpty()
  currency: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  effectiveFrom: string;
}

export class CreateTeacherEventDto {
  @IsString()
  @IsNotEmpty()
  teacherId: string;

  @IsIn(["absent", "late", "left_early"])
  type: "absent" | "late" | "left_early";

  @IsString()
  @IsNotEmpty()
  sessionTitle: string;

  @IsString()
  @IsNotEmpty()
  scheduledAt: string;

  @IsOptional()
  @IsString()
  noticeGivenAt?: string | null;

  @IsOptional()
  @IsNumber()
  @Min(0)
  minutesLate?: number;

  @IsNumber()
  @Min(0)
  classValue: number;

  @IsOptional()
  @IsString()
  currency?: string;
}

export class CreateSubAssignmentDto {
  @IsString()
  @IsNotEmpty()
  sessionTitle: string;

  @IsString()
  @IsNotEmpty()
  scheduledAt: string;

  @IsString()
  @IsNotEmpty()
  originalTeacherId: string;

  @IsString()
  @IsNotEmpty()
  substituteTeacherId: string;

  @IsOptional()
  @IsString()
  selectedBy?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  actualMinutes?: number;
}
