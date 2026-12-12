import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import {
  AfterHoursPermission,
  AfterHoursPermissionSchema,
} from "../schemas/after-hours-permission.schema";
import {
  LoginAuditLog,
  LoginAuditLogSchema,
} from "../schemas/login-audit-log.schema";
import { User, UserSchema } from "../schemas/user.schema";
import { AfterHoursController } from "./after-hours.controller";
import { AfterHoursService } from "./after-hours.service";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AfterHoursPermission.name, schema: AfterHoursPermissionSchema },
      { name: LoginAuditLog.name, schema: LoginAuditLogSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [AfterHoursController],
  providers: [AfterHoursService],
  exports: [AfterHoursService],
})
export class AfterHoursModule {}
