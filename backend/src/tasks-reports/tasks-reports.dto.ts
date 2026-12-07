import {
  ArrayNotEmpty,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from "class-validator";

export class CreateStaffTasksDto {
  @IsArray()
  @ArrayNotEmpty({ message: "يجب اختيار موظف واحد على الأقل." })
  @IsString({ each: true })
  employeeIds: string[];

  @IsString()
  @IsNotEmpty({ message: "عنوان المهمة مطلوب." })
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsIn(["normal", "high", "urgent"])
  priority?: "normal" | "high" | "urgent";

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  dueDate: string;

  @IsOptional()
  @IsString()
  dueTime?: string;
}

export class UpdateTaskStatusDto {
  @IsIn(["new", "in_progress", "overdue", "completed"])
  status: "new" | "in_progress" | "overdue" | "completed";
}

export class SubmitDailyReportDto {
  @IsString()
  @IsNotEmpty()
  employeeId: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  reportDate?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  progressPercent?: number;

  @IsString()
  @IsNotEmpty()
  summary: string;
}

export class ReviewDailyReportDto {
  @IsIn(["received", "review"])
  status: "received" | "review";

  @IsOptional()
  @IsString()
  hrAuditNote?: string;
}
