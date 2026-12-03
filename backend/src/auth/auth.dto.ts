import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from "class-validator";

export class LoginDto {
  @IsEmail({}, { message: "البريد الإلكتروني غير صحيح." })
  email: string;

  @IsString()
  @MinLength(6, { message: "كلمة المرور لا تقل عن 6 أحرف." })
  password: string;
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

export class IssueQrChallengeDto {
  @IsString()
  @IsNotEmpty()
  branchId: string;

  @IsString()
  @IsNotEmpty()
  departmentId: string;
}

export class ExchangeQrChallengeDto {
  @IsString()
  @IsNotEmpty()
  tokenId: string;
}
