import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { Branch, BranchSchema } from "../schemas/branch.schema";
import {
  TemporaryBranchAssignment,
  TemporaryBranchAssignmentSchema,
} from "../schemas/temporary-branch-assignment.schema";
import { User, UserSchema } from "../schemas/user.schema";
import { BranchAssignmentsController } from "./branch-assignments.controller";
import { BranchAssignmentsService } from "./branch-assignments.service";

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: TemporaryBranchAssignment.name,
        schema: TemporaryBranchAssignmentSchema,
      },
      { name: User.name, schema: UserSchema },
      { name: Branch.name, schema: BranchSchema },
    ]),
  ],
  controllers: [BranchAssignmentsController],
  providers: [BranchAssignmentsService],
  exports: [BranchAssignmentsService],
})
export class BranchAssignmentsModule {}
