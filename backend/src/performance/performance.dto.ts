import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Min } from "class-validator";

export class DecideEvaluationDto {
  @IsIn(["approved_retain", "approved_pip", "approved_terminate"])
  decisionStatus: "approved_retain" | "approved_pip" | "approved_terminate";

  @IsIn([
    "retain_promote",
    "retain_stable",
    "probation_pip",
    "terminate_remove",
  ])
  recommendation:
    | "retain_promote"
    | "retain_stable"
    | "probation_pip"
    | "terminate_remove";
}

export class BatchApproveEvaluationsDto {
  @IsOptional()
  @IsString()
  cycleKey?: string;
}

export class CreateViolationDto {
  @IsString()
  @IsNotEmpty({ message: "معرّف الموظف مطلوب." })
  employeeId: string;

  @IsInt()
  @Min(1)
  lateMinutes: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  day?: number;
}

export class UpdateViolationActionDto {
  @IsIn(["resolve", "cancel_deduction", "award_point"])
  action: "resolve" | "cancel_deduction" | "award_point";
}
