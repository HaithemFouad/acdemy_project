import { IsDateString, IsNotEmpty, IsOptional, IsString } from "class-validator";

export class CreateAfterHoursDto {
  @IsString()
  @IsNotEmpty({ message: "معرّف الموظف مطلوب." })
  employeeId: string;

  @IsOptional()
  @IsDateString({}, { message: "تاريخ ووقت البداية غير صالح." })
  validFrom?: string;

  @IsOptional()
  @IsDateString({}, { message: "تاريخ ووقت النهاية غير صالح." })
  validTo?: string;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class UpdateAfterHoursDto {
  @IsOptional()
  @IsDateString({}, { message: "تاريخ ووقت البداية غير صالح." })
  validFrom?: string;

  @IsOptional()
  @IsDateString({}, { message: "تاريخ ووقت النهاية غير صالح." })
  validTo?: string;

  @IsOptional()
  @IsString()
  reason?: string;
}
