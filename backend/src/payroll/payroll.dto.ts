import {
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Min,
} from "class-validator";

export class CreateHrActionDto {
  @IsString()
  @IsNotEmpty({ message: "معرّف الموظف مطلوب." })
  employeeId: string;

  @IsIn(["bonus", "deduction", "other"], { message: "نوع الحركة غير صالح." })
  type: "bonus" | "deduction" | "other";

  @IsOptional()
  @IsNumber()
  @Min(0)
  amount?: number | null;

  @IsOptional()
  @IsString()
  currency?: string | null;

  @IsString()
  @IsNotEmpty({ message: "السبب مطلوب." })
  reason: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  effectiveDate?: string;
}
