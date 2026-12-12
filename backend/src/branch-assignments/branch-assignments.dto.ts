import {
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from "class-validator";

export class CreateBranchAssignmentDto {
  @IsString()
  @MinLength(1)
  employeeId: string;

  @IsString()
  @MinLength(1)
  targetBranchId: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: "تاريخ البداية يجب أن يكون بصيغة YYYY-MM-DD.",
  })
  startDate: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: "تاريخ النهاية يجب أن يكون بصيغة YYYY-MM-DD.",
  })
  endDate: string;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class DecideBranchAssignmentDto {
  @IsString()
  @IsIn(["approved", "rejected"])
  status: "approved" | "rejected";

  @IsOptional()
  @IsString()
  decisionNote?: string;
}
