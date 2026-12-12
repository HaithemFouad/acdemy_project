import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type AttendanceLogDocument = HydratedDocument<AttendanceLog>;

@Schema({ timestamps: true, collection: "attendance_logs" })
export class AttendanceLog {
  @Prop({ required: true, index: true })
  employeeId: string;

  @Prop({ required: true })
  employeeName: string;

  @Prop({ required: true, index: true })
  dateKey: string; // YYYY-MM-DD in branch timezone

  @Prop({ required: true })
  branchId: string;

  @Prop({ required: true })
  departmentId: string;

  @Prop({ type: Date, default: null })
  checkInAt: Date | null;

  @Prop({ type: Date, default: null })
  checkOutAt: Date | null;

  @Prop({ default: 0 })
  lateMinutes: number;

  @Prop({ default: 0 })
  rawLateMinutes: number;

  @Prop({ default: 0 })
  excusedLateMinutes: number;

  @Prop({ type: String, default: null })
  approvedLatePermissionId: string | null;

  @Prop({ required: true, default: "accepted_on_time" })
  outcome: string;

  @Prop({ default: 0 })
  checkInDistanceMeters: number;

  @Prop({ default: 0 })
  checkOutDistanceMeters: number;

  @Prop({ default: 0 })
  gpsAccuracyMeters: number;

  @Prop({ default: false })
  isMockSuspected: boolean;
}

export const AttendanceLogSchema = SchemaFactory.createForClass(AttendanceLog);
AttendanceLogSchema.index({ employeeId: 1, dateKey: 1 }, { unique: true });
