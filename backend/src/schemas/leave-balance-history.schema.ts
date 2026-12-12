import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";
import type { LeaveType } from "./leave-request.schema";

export type LeaveBalanceHistoryDocument = HydratedDocument<LeaveBalanceHistory>;

export type LeaveBalanceChangeType =
  | "entitlement_init"
  | "deduction"
  | "restoration"
  | "annual_reset"
  | "carry_over"
  | "manual_adjustment";

@Schema({ timestamps: true, collection: "leave_balance_history" })
export class LeaveBalanceHistory {
  @Prop({ required: true, index: true })
  employeeId: string;

  @Prop({ required: true })
  employeeName: string;

  @Prop({ required: true })
  employeeCode: string;

  @Prop({ required: true })
  leaveType: LeaveType;

  @Prop({ required: true, index: true })
  year: number;

  @Prop({
    required: true,
    enum: [
      "entitlement_init",
      "deduction",
      "restoration",
      "annual_reset",
      "carry_over",
      "manual_adjustment",
    ],
  })
  changeType: LeaveBalanceChangeType;

  @Prop({ required: true })
  delta: number;

  @Prop({ required: true })
  balanceBefore: number;

  @Prop({ required: true })
  balanceAfter: number;

  @Prop({ type: String, default: null })
  relatedRequestId: string | null;

  @Prop({ required: true })
  actorId: string;

  @Prop({ required: true })
  actorName: string;

  @Prop({ default: "" })
  note: string;
}

export const LeaveBalanceHistorySchema =
  SchemaFactory.createForClass(LeaveBalanceHistory);
