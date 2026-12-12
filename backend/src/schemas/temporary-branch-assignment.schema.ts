import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type TemporaryBranchAssignmentDocument =
  HydratedDocument<TemporaryBranchAssignment>;

export type TemporaryAssignmentStatus =
  | "pending_ceo"
  | "approved"
  | "rejected"
  | "cancelled";

@Schema({ timestamps: true, collection: "temporary_branch_assignments" })
export class TemporaryBranchAssignment {
  @Prop({ required: true, index: true })
  employeeId: string;

  @Prop({ required: true })
  employeeCode: string;

  @Prop({ required: true })
  employeeName: string;

  @Prop({ required: true })
  originalBranchId: string;

  @Prop({ required: true })
  targetBranchId: string;

  @Prop({ required: true })
  startDate: string; // YYYY-MM-DD in Africa/Cairo

  @Prop({ required: true })
  endDate: string; // YYYY-MM-DD in Africa/Cairo

  @Prop({ default: "" })
  reason: string;

  @Prop({
    required: true,
    enum: ["pending_ceo", "approved", "rejected", "cancelled"],
    default: "pending_ceo",
    index: true,
  })
  status: TemporaryAssignmentStatus;

  @Prop({ required: true })
  createdById: string;

  @Prop({ required: true })
  createdByName: string;

  @Prop({ type: String, default: null })
  decidedById: string | null;

  @Prop({ type: String, default: null })
  decidedByName: string | null;

  @Prop({ type: Date, default: null })
  decidedAt: Date | null;

  @Prop({ type: String, default: "" })
  decisionNote: string;
}

export const TemporaryBranchAssignmentSchema = SchemaFactory.createForClass(
  TemporaryBranchAssignment,
);
TemporaryBranchAssignmentSchema.index({
  employeeId: 1,
  status: 1,
  startDate: 1,
  endDate: 1,
});
