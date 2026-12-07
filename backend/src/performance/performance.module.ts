import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import {
  AttendanceLog,
  AttendanceLogSchema,
} from "../schemas/attendance-log.schema";
import {
  AttendanceViolation,
  AttendanceViolationSchema,
} from "../schemas/attendance-violation.schema";
import { Branch, BranchSchema } from "../schemas/branch.schema";
import { Department, DepartmentSchema } from "../schemas/department.schema";
import {
  EmployeeEvaluation,
  EmployeeEvaluationSchema,
} from "../schemas/employee-evaluation.schema";
import { User, UserSchema } from "../schemas/user.schema";
import { PerformanceController } from "./performance.controller";
import { PerformanceService } from "./performance.service";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: EmployeeEvaluation.name, schema: EmployeeEvaluationSchema },
      { name: AttendanceViolation.name, schema: AttendanceViolationSchema },
      { name: AttendanceLog.name, schema: AttendanceLogSchema },
      { name: User.name, schema: UserSchema },
      { name: Department.name, schema: DepartmentSchema },
      { name: Branch.name, schema: BranchSchema },
    ]),
  ],
  controllers: [PerformanceController],
  providers: [PerformanceService],
  exports: [PerformanceService],
})
export class PerformanceModule {}
