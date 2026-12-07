import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type DailyReportDocument = HydratedDocument<DailyReport>;

@Schema({ timestamps: true, collection: "daily_reports" })
export class DailyReport {
  @Prop({ required: true, index: true })
  employeeId: string;

  @Prop({ required: true })
  employeeName: string;

  @Prop({ required: true })
  employeeCode: string;

  @Prop({ required: true })
  departmentId: string;

  @Prop({ required: true })
  departmentName: string;

  @Prop({ required: true })
  branchId: string;

  @Prop({ required: true })
  branchName: string;

  @Prop({ required: true })
  reportDate: string; // yyyy-mm-dd

  @Prop({ default: "17:00" })
  sentTime: string;

  @Prop({ type: Number, default: 100 })
  progressPercent: number | null;

  @Prop({
    required: true,
    enum: ["received", "review", "not_sent", "late"],
    default: "received",
  })
  status: "received" | "review" | "not_sent" | "late";

  @Prop({ default: "" })
  summary: string;

  @Prop({ default: "" })
  hrAuditNote: string;
}

export const DailyReportSchema = SchemaFactory.createForClass(DailyReport);
DailyReportSchema.index({ employeeId: 1, reportDate: 1 }, { unique: true });
