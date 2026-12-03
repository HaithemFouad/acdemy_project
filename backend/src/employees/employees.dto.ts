import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
} from "class-validator";

export class CreateEmployeeDto {
  @IsString()
  @IsNotEmpty({ message: "الاسم الكامل مطلوب." })
  fullName: string;

  @IsEmail({}, { message: "البريد الإلكتروني غير صحيح." })
  email: string;

  @IsString()
  @IsNotEmpty()
  branchId: string;

  @IsString()
  @IsNotEmpty()
  departmentId: string;

  @IsString()
  @IsIn(
    ["hr", "technical", "accountant", "cs", "assist", "team_lead", "admin", "ceo"],
    { message: "الدور الوظيفي غير صالح." },
  )
  roleId: string;

  @IsEnum(["office", "remote"])
  workMode: "office" | "remote";

  @IsOptional()
  @IsBoolean()
  isDepartmentLead?: boolean;

  @IsOptional()
  @IsBoolean()
  sendOnboardingEmail?: boolean;
}
