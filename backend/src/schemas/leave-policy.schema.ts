import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";
import type { LeaveType } from "./leave-request.schema";

export type LeavePolicyDocument = HydratedDocument<LeavePolicy>;

export type SalaryEffect =
  | { mode: "unset" }
  | { mode: "none" }
  | { mode: "partial"; percent: number }
  | { mode: "full" };

@Schema({ timestamps: true, collection: "leave_policies" })
export class LeavePolicy {
  @Prop({
    required: true,
    enum: ["regular", "casual", "sick", "unpaid", "annual", "emergency"],
    index: true,
  })
  leaveType: LeaveType;

  @Prop({ type: Object, required: true })
  salaryEffect: SalaryEffect;

  @Prop({ default: false })
  carryOverEnabled: boolean;

  @Prop({ default: 0, min: 0 })
  maxCarryOverDays: number;

  @Prop({ required: true })
  effectiveFrom: string; // yyyy-mm-dd

  @Prop({ type: String, default: null })
  effectiveTo: string | null;

  @Prop({ default: "system" })
  createdBy: string;
}

export const LeavePolicySchema = SchemaFactory.createForClass(LeavePolicy);
