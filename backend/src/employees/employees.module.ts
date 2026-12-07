import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { MailService } from "../mail/mail.service";
import {
  AttendanceLog,
  AttendanceLogSchema,
} from "../schemas/attendance-log.schema";
import { Branch, BranchSchema } from "../schemas/branch.schema";
import { Department, DepartmentSchema } from "../schemas/department.schema";
import {
  EmployeeTransfer,
  EmployeeTransferSchema,
} from "../schemas/employee-transfer.schema";
import { User, UserSchema } from "../schemas/user.schema";
import { EmployeesController } from "./employees.controller";
import { EmployeesService } from "./employees.service";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Branch.name, schema: BranchSchema },
      { name: Department.name, schema: DepartmentSchema },
      { name: AttendanceLog.name, schema: AttendanceLogSchema },
      { name: EmployeeTransfer.name, schema: EmployeeTransferSchema },
    ]),
  ],
  controllers: [EmployeesController],
  providers: [EmployeesService, MailService],
  exports: [EmployeesService],
})
export class EmployeesModule {}
