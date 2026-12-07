import { Type } from "class-transformer";
import {
  ArrayNotEmpty,
  IsArray,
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

const LEAVE_TYPES = ["annual", "sick", "emergency", "unpaid"] as const;

export class CreateLeaveRequestDto {
  @IsString()
  @IsNotEmpty({ message: "معرّف الموظف مطلوب." })
  employeeId: string;

  @IsIn(LEAVE_TYPES, { message: "نوع الإجازة غير صالح." })
  leaveType: "annual" | "sick" | "emergency" | "unpaid";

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
  leaveType: "annual" | "sick" | "emergency" | "unpaid";

  @IsObject()
  @ValidateNested()
  @Type(() => SalaryEffectDto)
  salaryEffect: SalaryEffectDto;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: "تاريخ السريان يجب أن يكون بصيغة yyyy-mm-dd.",
  })
  effectiveFrom: string;
}

export class UpdateLeaveBalanceDto {
  @IsInt()
  @Min(0)
  entitled: number;
}
