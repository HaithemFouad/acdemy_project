import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { Department, DepartmentSchema } from "../schemas/department.schema";
import {
  LeaveBalance,
  LeaveBalanceSchema,
} from "../schemas/leave-balance.schema";
import {
  LeaveBalanceHistory,
  LeaveBalanceHistorySchema,
} from "../schemas/leave-balance-history.schema";
import {
  LeavePolicy,
  LeavePolicySchema,
} from "../schemas/leave-policy.schema";
import {
  LeaveRequest,
  LeaveRequestSchema,
} from "../schemas/leave-request.schema";
import { User, UserSchema } from "../schemas/user.schema";
import { LeavesController } from "./leaves.controller";
import { LeavesService } from "./leaves.service";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: LeaveRequest.name, schema: LeaveRequestSchema },
      { name: LeavePolicy.name, schema: LeavePolicySchema },
      { name: LeaveBalance.name, schema: LeaveBalanceSchema },
      { name: LeaveBalanceHistory.name, schema: LeaveBalanceHistorySchema },
      { name: User.name, schema: UserSchema },
      { name: Department.name, schema: DepartmentSchema },
    ]),
  ],
  controllers: [LeavesController],
  providers: [LeavesService],
  exports: [LeavesService],
})
export class LeavesModule {}
