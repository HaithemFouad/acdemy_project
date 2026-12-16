import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Min,
} from "class-validator";

const VALID_ROLES = [
  "hr",
  "technical",
  "accountant",
  "cs",
  "assist",
  "department_head",
  "team_lead",
  "admin",
  "ceo",
] as const;

export class CreateEmployeeDto {
  @IsString()
  @IsNotEmpty({ message: "الاسم الكامل مطلوب." })
  fullName: string;

  @IsString()
  @IsNotEmpty({ message: "الاسم الأول بالإنجليزية مطلوب." })
  @Matches(/^[A-Za-z][A-Za-z\s'-]*$/, {
    message: "الاسم الأول بالإنجليزية يجب أن يحتوي على حروف إنجليزية.",
  })
  firstNameEn: string;

  @IsString()
  @IsNotEmpty({ message: "الاسم الثاني بالإنجليزية مطلوب." })
  @Matches(/^[A-Za-z][A-Za-z\s'-]*$/, {
    message: "الاسم الثاني بالإنجليزية يجب أن يحتوي على حروف إنجليزية.",
  })
  secondNameEn: string;

  @IsString()
  @IsNotEmpty({ message: "الاسم الثالث بالإنجليزية مطلوب." })
  @Matches(/^[A-Za-z][A-Za-z\s'-]*$/, {
    message: "الاسم الثالث بالإنجليزية يجب أن يحتوي على حروف إنجليزية.",
  })
  thirdNameEn: string;

  @IsEmail({}, { message: "البريد الإلكتروني غير صحيح." })
  email: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  jobTitle?: string;

  @IsOptional()
  @IsString()
  team?: string | null;

  @IsString()
  @IsNotEmpty()
  branchId: string;

  @IsString()
  @IsNotEmpty()
  departmentId: string;

  @IsString()
  @IsIn(VALID_ROLES, { message: "الدور الوظيفي غير صالح." })
  roleId: string;

  @IsEnum(["office", "remote"])
  workMode: "office" | "remote";

  @IsOptional()
  @IsBoolean()
  isDepartmentLead?: boolean;

  @IsOptional()
  @IsBoolean()
  sendOnboardingEmail?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissions?: string[];

  @IsOptional()
  @IsString()
  bankAccountHolderName?: string;

  @IsOptional()
  @IsString()
  bankName?: string;

  @IsOptional()
  @IsString()
  bankAccountNumber?: string;

  @IsOptional()
  @IsString()
  bankIban?: string;

  @IsOptional()
  @IsString()
  bankSwiftCode?: string;
}

export class UpdateEmployeeDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: "الاسم الكامل لا يمكن أن يكون فارغاً." })
  fullName?: string;

  @IsOptional()
  @IsEmail({}, { message: "البريد الإلكتروني غير صحيح." })
  email?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  jobTitle?: string;

  @IsOptional()
  @IsString()
  team?: string | null;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  branchId?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  departmentId?: string;

  @IsOptional()
  @IsString()
  @IsIn(VALID_ROLES, { message: "الدور الوظيفي غير صالح." })
  roleId?: string;

  @IsOptional()
  @IsEnum(["office", "remote"])
  workMode?: "office" | "remote";

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  attendanceRequired?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  baseSalary?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissions?: string[];

  @IsOptional()
  @IsString()
  bankAccountHolderName?: string;

  @IsOptional()
  @IsString()
  bankName?: string;

  @IsOptional()
  @IsString()
  bankAccountNumber?: string;

  @IsOptional()
  @IsString()
  bankIban?: string;

  @IsOptional()
  @IsString()
  bankSwiftCode?: string;
}
