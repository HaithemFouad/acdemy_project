import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type PayrollPeriodDocument = HydratedDocument<PayrollPeriod>;
export type PayrollPeriodStatus = "draft" | "approved" | "locked";

@Schema({ timestamps: true, collection: "payroll_periods" })
export class PayrollPeriod {
  @Prop({ required: true, unique: true })
  periodKey: string; // yyyy-mm

  @Prop({ required: true })
  label: string;

  @Prop({ required: true })
  start: string; // yyyy-mm-dd

  @Prop({ required: true })
  end: string; // yyyy-mm-dd

  @Prop({
    required: true,
    enum: ["draft", "approved", "locked"],
    default: "draft",
  })
  status: PayrollPeriodStatus;

  @Prop({ type: String, default: null })
  approvedBy: string | null;

  @Prop({ type: String, default: null })
  approvedAt: string | null;
}

export const PayrollPeriodSchema = SchemaFactory.createForClass(PayrollPeriod);
