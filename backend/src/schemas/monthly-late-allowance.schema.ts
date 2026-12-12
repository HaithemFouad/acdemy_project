import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type MonthlyLateAllowanceDocument =
  HydratedDocument<MonthlyLateAllowance>;

@Schema({ timestamps: true, collection: "monthly_late_allowances" })
export class MonthlyLateAllowance {
  @Prop({ required: true, index: true })
  employeeId: string;

  @Prop({ required: true })
  employeeName: string;

  @Prop({ required: true })
  employeeCode: string;

  @Prop({ required: true, index: true })
  periodKey: string; // e.g. "2026-12" derived from HR renewalDay/time/tz

  @Prop({ required: true, default: 120, min: 0 })
  totalMinutes: number;

  @Prop({ required: true, default: 0, min: 0 })
  usedMinutes: number;
}

export const MonthlyLateAllowanceSchema =
  SchemaFactory.createForClass(MonthlyLateAllowance);
MonthlyLateAllowanceSchema.index(
  { employeeId: 1, periodKey: 1 },
  { unique: true },
);
