import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { Branch, BranchSchema } from "../schemas/branch.schema";
import { Department, DepartmentSchema } from "../schemas/department.schema";
import {
  EmployeeTransfer,
  EmployeeTransferSchema,
} from "../schemas/employee-transfer.schema";
import { User, UserSchema } from "../schemas/user.schema";
import { TransfersController } from "./transfers.controller";
import { TransfersService } from "./transfers.service";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: EmployeeTransfer.name, schema: EmployeeTransferSchema },
      { name: User.name, schema: UserSchema },
      { name: Branch.name, schema: BranchSchema },
      { name: Department.name, schema: DepartmentSchema },
    ]),
  ],
  controllers: [TransfersController],
  providers: [TransfersService],
})
export class TransfersModule {}
