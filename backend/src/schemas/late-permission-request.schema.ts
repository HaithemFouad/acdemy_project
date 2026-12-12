import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type LatePermissionRequestDocument =
  HydratedDocument<LatePermissionRequest>;

export type LatePermissionStatus = "approved" | "rejected" | "cancelled";

@Schema({ timestamps: true, collection: "late_permission_requests" })
export class LatePermissionRequest {
  @Prop({ required: true, index: true })
  employeeId: string;

  @Prop({ required: true })
  employeeName: string;

  @Prop({ required: true })
  employeeCode: string;

  @Prop({ required: true })
  departmentId: string;

  @Prop({ required: true, index: true })
  dateKey: string; // YYYY-MM-DD

  @Prop({ required: true, index: true })
  periodKey: string;

  @Prop({ required: true, min: 1, max: 120 })
  requestedMinutes: number;

  @Prop({ default: "" })
  reason: string;

  @Prop({
    required: true,
    enum: ["approved", "rejected", "cancelled"],
    default: "approved",
    index: true,
  })
  status: LatePermissionStatus;

  @Prop({ default: true })
  autoApproved: boolean;

  @Prop({ type: String, default: null })
  cancelledById: string | null;

  @Prop({ type: String, default: null })
  cancelledByName: string | null;

  @Prop({ type: Date, default: null })
  cancelledAt: Date | null;
}

export const LatePermissionRequestSchema = SchemaFactory.createForClass(
  LatePermissionRequest,
);
LatePermissionRequestSchema.index({ employeeId: 1, dateKey: 1, status: 1 });
