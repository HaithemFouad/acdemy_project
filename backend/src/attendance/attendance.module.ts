import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import {
  AttendanceLog,
  AttendanceLogSchema,
} from "../schemas/attendance-log.schema";
import { Branch, BranchSchema } from "../schemas/branch.schema";
import { Department, DepartmentSchema } from "../schemas/department.schema";
import { QrToken, QrTokenSchema } from "../schemas/qr-token.schema";
import { AttendanceController } from "./attendance.controller";
import { AttendanceService } from "./attendance.service";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: QrToken.name, schema: QrTokenSchema },
      { name: AttendanceLog.name, schema: AttendanceLogSchema },
      { name: Branch.name, schema: BranchSchema },
      { name: Department.name, schema: DepartmentSchema },
    ]),
  ],
  controllers: [AttendanceController],
  providers: [AttendanceService],
  exports: [AttendanceService],
})
export class AttendanceModule {}
