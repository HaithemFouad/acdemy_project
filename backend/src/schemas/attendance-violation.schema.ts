import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type AttendanceViolationDocument = HydratedDocument<AttendanceViolation>;

@Schema({ timestamps: true, collection: "attendance_violations" })
export class AttendanceViolation {
  @Prop({ required: true, index: true })
  monthKey: string; // yyyy-mm

  @Prop({ required: true })
  employeeId: string;

  @Prop({ required: true })
  employeeName: string;

  @Prop({ default: "" })
  jobTitle: string;

  @Prop({ required: true })
  departmentId: string;

  @Prop({ default: 0, min: 0 })
  unresolved: number;

  @Prop({ default: 0, min: 0 })
  resolvedThisMonth: number;

  @Prop({ type: Number, default: null })
  lastDay: number | null;

  @Prop({ type: Number, default: null })
  lastLateMinutes: number | null;

  @Prop({ default: 0, min: 0 })
  streak: number;

  @Prop({
    required: true,
    enum: ["active", "cancelled", "none"],
    default: "none",
  })
  deduction: "active" | "cancelled" | "none";

  @Prop({ default: 0, min: 0 })
  points: number;
}

export const AttendanceViolationSchema =
  SchemaFactory.createForClass(AttendanceViolation);
AttendanceViolationSchema.index({ monthKey: 1, employeeId: 1 }, { unique: true });
