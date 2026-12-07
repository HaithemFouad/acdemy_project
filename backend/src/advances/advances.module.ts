import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import {
  AdvanceRequest,
  AdvanceRequestSchema,
} from "../schemas/advance-request.schema";
import { Department, DepartmentSchema } from "../schemas/department.schema";
import { User, UserSchema } from "../schemas/user.schema";
import { AdvancesController } from "./advances.controller";
import { AdvancesService } from "./advances.service";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AdvanceRequest.name, schema: AdvanceRequestSchema },
      { name: User.name, schema: UserSchema },
      { name: Department.name, schema: DepartmentSchema },
    ]),
  ],
  controllers: [AdvancesController],
  providers: [AdvancesService],
  exports: [AdvancesService],
})
export class AdvancesModule {}
