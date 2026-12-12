import { Type } from "class-transformer";
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Min,
  ValidateNested,
} from "class-validator";

const LEAVE_TYPES = [
  "regular",
  "casual",
  "sick",
  "unpaid",
  "annual",
  "emergency",
] as const;

export class CreateLeaveRequestDto {
  @IsString()
  @IsNotEmpty({ message: "معرّف الموظف مطلوب." })
  employeeId: string;

  @IsIn(LEAVE_TYPES, { message: "نوع الإجازة غير صالح." })
  leaveType: "regular" | "casual" | "sick" | "unpaid" | "annual" | "emergency";

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: "تاريخ البداية يجب أن يكون بصيغة yyyy-mm-dd.",
  })
  startDate: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: "تاريخ النهاية يجب أن يكون بصيغة yyyy-mm-dd.",
  })
  endDate: string;

  @IsOptional()
  @IsNumber()
  @Min(0.5)
  days?: number;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsString()
  substitute?: string | null;
}

export class DecideLeaveRequestsDto {
  @IsArray()
  @ArrayNotEmpty({ message: "يجب تحديد طلب واحد على الأقل." })
  @IsString({ each: true })
  ids: string[];

  @IsEnum(["approved", "rejected"], {
    message: "القرار يجب أن يكون approved أو rejected.",
  })
  status: "approved" | "rejected";
}

export class SalaryEffectDto {
  @IsIn(["unset", "none", "partial", "full"])
  mode: "unset" | "none" | "partial" | "full";

  @IsOptional()
  @IsNumber()
  @Min(1)
  percent?: number;
}

export class CreateLeavePolicyDto {
  @IsIn(LEAVE_TYPES, { message: "نوع الإجازة غير صالح." })
  leaveType: "regular" | "casual" | "sick" | "unpaid" | "annual" | "emergency";

  @IsObject()
  @ValidateNested()
  @Type(() => SalaryEffectDto)
  salaryEffect: SalaryEffectDto;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: "تاريخ السريان يجب أن يكون بصيغة yyyy-mm-dd.",
  })
  effectiveFrom: string;

  @IsOptional()
  @IsBoolean()
  carryOverEnabled?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  maxCarryOverDays?: number;
}

export class UpdateLeaveBalanceDto {
  @IsInt()
  @Min(0)
  entitled: number;
}
