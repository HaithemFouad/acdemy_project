import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { Department, DepartmentSchema } from "../schemas/department.schema";
import {
  SubstituteAssignment,
  SubstituteAssignmentSchema,
} from "../schemas/substitute-assignment.schema";
import {
  TeacherContract,
  TeacherContractSchema,
} from "../schemas/teacher-contract.schema";
import {
  TeacherSessionEvent,
  TeacherSessionEventSchema,
} from "../schemas/teacher-session-event.schema";
import { User, UserSchema } from "../schemas/user.schema";
import { TeacherAffairsController } from "./teacher-affairs.controller";
import { TeacherAffairsService } from "./teacher-affairs.service";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: TeacherContract.name, schema: TeacherContractSchema },
      { name: TeacherSessionEvent.name, schema: TeacherSessionEventSchema },
      { name: SubstituteAssignment.name, schema: SubstituteAssignmentSchema },
      { name: User.name, schema: UserSchema },
      { name: Department.name, schema: DepartmentSchema },
    ]),
  ],
  controllers: [TeacherAffairsController],
  providers: [TeacherAffairsService],
  exports: [TeacherAffairsService],
})
export class TeacherAffairsModule {}
