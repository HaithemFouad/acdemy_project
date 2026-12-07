import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { Branch, BranchSchema } from "../schemas/branch.schema";
import {
  DailyReport,
  DailyReportSchema,
} from "../schemas/daily-report.schema";
import { Department, DepartmentSchema } from "../schemas/department.schema";
import { StaffTask, StaffTaskSchema } from "../schemas/staff-task.schema";
import { User, UserSchema } from "../schemas/user.schema";
import { TasksReportsController } from "./tasks-reports.controller";
import { TasksReportsService } from "./tasks-reports.service";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: StaffTask.name, schema: StaffTaskSchema },
      { name: DailyReport.name, schema: DailyReportSchema },
      { name: User.name, schema: UserSchema },
      { name: Department.name, schema: DepartmentSchema },
      { name: Branch.name, schema: BranchSchema },
    ]),
  ],
  controllers: [TasksReportsController],
  providers: [TasksReportsService],
  exports: [TasksReportsService],
})
export class TasksReportsModule {}
