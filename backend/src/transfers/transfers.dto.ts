import { IsNotEmpty, IsOptional, IsString } from "class-validator";

export class CreateTransferDto {
  @IsString()
  @IsNotEmpty()
  employeeId: string;

  @IsString()
  @IsNotEmpty()
  toDepartmentId: string;

  @IsString()
  @IsNotEmpty()
  toBranchId: string;

  @IsOptional()
  @IsString()
  reason?: string;
}
