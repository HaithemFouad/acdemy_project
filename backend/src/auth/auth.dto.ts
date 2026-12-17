import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MinLength,
} from "class-validator";

export class LoginDto {
  @IsString()
  @IsNotEmpty({ message: "البريد الإلكتروني أو كود الموظف مطلوب." })
  email: string;

  @IsString()
  @MinLength(6, { message: "كلمة المرور لا تقل عن 6 أحرف." })
  password: string;

  @IsOptional()
  @IsString()
  branchId?: string;

  @IsOptional()
  @IsString()
  departmentId?: string;

  @IsOptional()
  @IsNumber()
  lat?: number;

  @IsOptional()
  @IsNumber()
  lng?: number;
}

export class MobileLoginDto {
  @IsString()
  @IsNotEmpty({ message: "كود الموظف أو البريد مطلوب." })
  employeeCode: string;

  @IsString()
  @MinLength(6, { message: "كلمة المرور لا تقل عن 6 أحرف." })
  password: string;
}

export class RefreshTokenDto {
  @IsOptional()
  @IsString()
  refreshToken?: string;
}

export class ChangePasswordDto {
  @IsString()
  @IsNotEmpty({ message: "كلمة المرور الحالية مطلوبة." })
  currentPassword: string;

  @IsString()
  @MinLength(6, { message: "كلمة المرور الجديدة لا تقل عن 6 أحرف." })
  newPassword: string;
}
