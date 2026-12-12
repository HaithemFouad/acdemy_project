import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";
import type { LeaveType } from "./leave-request.schema";

export type LeaveBalanceDocument = HydratedDocument<LeaveBalance>;

@Schema({ timestamps: true, collection: "leave_balances" })
export class LeaveBalance {
  @Prop({ required: true })
  employeeId: string;

  @Prop({ required: true })
  employeeName: string;

  @Prop({ required: true })
  employeeCode: string;

  @Prop({
    required: true,
    enum: ["regular", "casual", "sick", "unpaid", "annual", "emergency"],
  })
  leaveType: LeaveType;

  @Prop({ required: true })
  year: number;

  @Prop({ required: true, min: 0 })
  entitled: number;

  @Prop({ required: true, default: 0, min: 0 })
  used: number;

  @Prop({ required: true, default: 0, min: 0 })
  carriedOver: number;
}

export const LeaveBalanceSchema = SchemaFactory.createForClass(LeaveBalance);
LeaveBalanceSchema.index(
  { employeeId: 1, leaveType: 1, year: 1 },
  { unique: true },
);
