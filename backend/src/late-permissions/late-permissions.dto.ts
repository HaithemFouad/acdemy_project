import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from "class-validator";

export class CreateLatePermissionDto {
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: "تاريخ الحضور يجب أن يكون بصيغة YYYY-MM-DD.",
  })
  dateKey: string;

  @IsInt()
  @Min(1, { message: "المدة المطلوبة يجب أن تكون دقيقة واحدة على الأقل." })
  @Max(120, { message: "الحد الأقصى للطلب الواحد هو 120 دقيقة." })
  requestedMinutes: number;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class UpdateLateConfigDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(600)
  monthlyMinutes?: number;

  @IsInt()
  @Min(1)
  @Max(28)
  renewalDay: number;

  @IsString()
  @Matches(/^\d{2}:\d{2}$/, {
    message: "وقت التجديد يجب أن يكون بصيغة HH:MM.",
  })
  renewalTimeHHmm: string;

  @IsOptional()
  @IsString()
  timezone?: string;

  @IsOptional()
  @IsBoolean()
  reasonRequired?: boolean;
}
