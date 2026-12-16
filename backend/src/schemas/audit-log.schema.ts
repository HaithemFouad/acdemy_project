import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type AuditLogDocument = HydratedDocument<AuditLog>;

@Schema({ timestamps: true, collection: "audit_logs" })
export class AuditLog {
  @Prop({ required: true, index: true })
  actorId: string;

  @Prop({ required: true })
  actorName: string;

  @Prop({ default: "" })
  actorRole: string;

  @Prop({
    required: true,
    enum: [
      "branch_assignment",
      "employee_id",
      "leave",
      "after_hours",
      "late_permission",
      "finance",
    ],
    index: true,
  })
  module:
    | "branch_assignment"
    | "employee_id"
    | "leave"
    | "after_hours"
    | "late_permission"
    | "finance";

  @Prop({ required: true })
  actionType: string;

  @Prop({ type: String, default: null, index: true })
  targetEmployeeId: string | null;

  @Prop({ type: String, default: null })
  targetEmployeeName: string | null;

  @Prop({ type: String, default: null })
  relatedEntityId: string | null;

  @Prop({ type: Object, default: null })
  previousValue: Record<string, unknown> | null;

  @Prop({ type: Object, default: null })
  updatedValue: Record<string, unknown> | null;

  @Prop({ default: "" })
  note: string;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);
AuditLogSchema.index({ createdAt: -1 });
