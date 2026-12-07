import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from "class-validator";

export class CreateAdvanceRequestDto {
  @IsString()
  @IsNotEmpty({ message: "معرّف الموظف مطلوب." })
  employeeId: string;

  @IsNumber()
  @Min(1, { message: "مبلغ السلفة يجب أن يكون أكبر من 0." })
  amount: number;

  @IsInt()
  @Min(1)
  @Max(36)
  installmentMonths: number;

  @IsString()
  @IsNotEmpty({ message: "سبب السلفة مطلوب." })
  reason: string;
}

export class UpdateAdvanceStatusDto {
  @IsIn(["new", "review", "accounting", "approved", "rejected", "received"], {
    message: "حالة السلفة غير صالحة.",
  })
  status:
    | "new"
    | "review"
    | "accounting"
    | "approved"
    | "rejected"
    | "received";

  @IsOptional()
  @IsString()
  decisionNote?: string;
}
