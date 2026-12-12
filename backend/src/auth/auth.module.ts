import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { MongooseModule } from "@nestjs/mongoose";
import { PassportModule } from "@nestjs/passport";
import { AfterHoursModule } from "../after-hours/after-hours.module";
import { BranchAssignmentsModule } from "../branch-assignments/branch-assignments.module";
import { LatePermissionsModule } from "../late-permissions/late-permissions.module";
import {
  AttendanceLog,
  AttendanceLogSchema,
} from "../schemas/attendance-log.schema";
import { Branch, BranchSchema } from "../schemas/branch.schema";
import { Department, DepartmentSchema } from "../schemas/department.schema";
import { User, UserSchema } from "../schemas/user.schema";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { JwtStrategy } from "./jwt.strategy";

@Module({
  imports: [
    PassportModule,
    JwtModule.register({}),
    AfterHoursModule,
    BranchAssignmentsModule,
    LatePermissionsModule,
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Branch.name, schema: BranchSchema },
      { name: Department.name, schema: DepartmentSchema },
      { name: AttendanceLog.name, schema: AttendanceLogSchema },
    ]),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService],
})
export class AuthModule {}
