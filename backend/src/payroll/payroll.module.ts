import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { Department, DepartmentSchema } from "../schemas/department.schema";
import { HrAction, HrActionSchema } from "../schemas/hr-action.schema";
import {
  PayrollPeriod,
  PayrollPeriodSchema,
} from "../schemas/payroll-period.schema";
import { User, UserSchema } from "../schemas/user.schema";
import { PayrollController } from "./payroll.controller";
import { PayrollService } from "./payroll.service";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PayrollPeriod.name, schema: PayrollPeriodSchema },
      { name: HrAction.name, schema: HrActionSchema },
      { name: User.name, schema: UserSchema },
      { name: Department.name, schema: DepartmentSchema },
    ]),
  ],
  controllers: [PayrollController],
  providers: [PayrollService],
  exports: [PayrollService],
})
export class PayrollModule {}
