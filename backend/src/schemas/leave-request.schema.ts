import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type LeaveRequestDocument = HydratedDocument<LeaveRequest>;
export type LeaveType =
  | "regular"
  | "casual"
  | "sick"
  | "unpaid"
  | "annual"
  | "emergency";
export type LeaveRequestStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "cancelled";

@Schema({ timestamps: true, collection: "leave_requests" })
export class LeaveRequest {
  @Prop({ required: true, index: true })
  employeeId: string;

  @Prop({ required: true })
  employeeName: string;

  @Prop({ required: true })
  employeeCode: string;

  @Prop({ default: "" })
  jobTitle: string;

  @Prop({ required: true })
  departmentName: string;

  @Prop({ required: true, enum: ["employee", "teacher"], default: "employee" })
  personKind: "employee" | "teacher";

  @Prop({
    required: true,
    enum: ["regular", "casual", "sick", "unpaid", "annual", "emergency"],
  })
  leaveType: LeaveType;

  @Prop({ required: true })
  startDate: string; // yyyy-mm-dd

  @Prop({ required: true })
  endDate: string; // yyyy-mm-dd

  @Prop({ required: true, min: 0.5 })
  days: number;

  @Prop({
    required: true,
    enum: ["pending", "approved", "rejected", "cancelled"],
    default: "pending",
    index: true,
  })
  status: LeaveRequestStatus;

  @Prop({ default: "" })
  reason: string;

  @Prop({ type: String, default: null })
  substitute: string | null;

  @Prop({ type: Number, default: 0 })
  disciplinePointsUsed: number;

  @Prop({ type: String, default: null })
  decidedBy: string | null;

  @Prop({ type: Date, default: null })
  decidedAt: Date | null;

  @Prop({ type: String, default: null })
  policyId: string | null;
}

export const LeaveRequestSchema = SchemaFactory.createForClass(LeaveRequest);
