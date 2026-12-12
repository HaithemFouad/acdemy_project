import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type LoginAuditLogDocument = HydratedDocument<LoginAuditLog>;

@Schema({ timestamps: true, collection: "login_audit_logs" })
export class LoginAuditLog {
  @Prop({ required: true, index: true })
  employeeId: string;

  @Prop({ required: true })
  employeeName: string;

  @Prop({ required: true })
  email: string;

  @Prop({
    required: true,
    enum: ["regular_shift", "after_hours_permission", "ceo_exempt"],
  })
  mode: "regular_shift" | "after_hours_permission" | "ceo_exempt";

  @Prop({ type: String, default: null })
  permissionId: string | null;

  @Prop({ default: "" })
  ipAddress: string;

  @Prop({ default: "" })
  branchId: string;

  @Prop({ required: true, default: false })
  attendanceTouched: boolean;

  @Prop({ default: "" })
  note: string;
}

export const LoginAuditLogSchema = SchemaFactory.createForClass(LoginAuditLog);
