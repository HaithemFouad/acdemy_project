import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import {
  AttendanceLog,
  AttendanceLogSchema,
} from "../schemas/attendance-log.schema";
import {
  LateAllowanceConfig,
  LateAllowanceConfigSchema,
} from "../schemas/late-allowance-config.schema";
import {
  LatePermissionRequest,
  LatePermissionRequestSchema,
} from "../schemas/late-permission-request.schema";
import {
  MonthlyLateAllowance,
  MonthlyLateAllowanceSchema,
} from "../schemas/monthly-late-allowance.schema";
import { User, UserSchema } from "../schemas/user.schema";
import { LatePermissionsController } from "./late-permissions.controller";
import { LatePermissionsService } from "./late-permissions.service";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: LateAllowanceConfig.name, schema: LateAllowanceConfigSchema },
      { name: MonthlyLateAllowance.name, schema: MonthlyLateAllowanceSchema },
      { name: LatePermissionRequest.name, schema: LatePermissionRequestSchema },
      { name: AttendanceLog.name, schema: AttendanceLogSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [LatePermissionsController],
  providers: [LatePermissionsService],
  exports: [LatePermissionsService],
})
export class LatePermissionsModule {}
