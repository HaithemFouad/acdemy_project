import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import {
  AttendanceLog,
  AttendanceLogSchema,
} from "../schemas/attendance-log.schema";
import { Department, DepartmentSchema } from "../schemas/department.schema";
import { User, UserSchema } from "../schemas/user.schema";
import { HrController } from "./hr.controller";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Department.name, schema: DepartmentSchema },
      { name: AttendanceLog.name, schema: AttendanceLogSchema },
    ]),
  ],
  controllers: [HrController],
})
export class HrModule {}
