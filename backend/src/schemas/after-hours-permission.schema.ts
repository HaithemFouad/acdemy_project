import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type AfterHoursPermissionDocument =
  HydratedDocument<AfterHoursPermission>;

export type AfterHoursStatus = "active" | "revoked";

@Schema({ timestamps: true, collection: "after_hours_permissions" })
export class AfterHoursPermission {
  @Prop({ required: true, index: true })
  employeeId: string;

  @Prop({ required: true })
  employeeCode: string;

  @Prop({ required: true })
  employeeName: string;

  @Prop({ type: Date, default: null })
  validFrom: Date | null;

  @Prop({ type: Date, default: null })
  validTo: Date | null;

  @Prop({ default: "" })
  reason: string;

  @Prop({
    required: true,
    enum: ["active", "revoked"],
    default: "active",
    index: true,
  })
  status: AfterHoursStatus;

  @Prop({ required: true })
  grantedById: string;

  @Prop({ required: true })
  grantedByName: string;

  @Prop({ type: String, default: null })
  modifiedById: string | null;

  @Prop({ type: String, default: null })
  modifiedByName: string | null;

  @Prop({ type: String, default: null })
  revokedById: string | null;

  @Prop({ type: String, default: null })
  revokedByName: string | null;

  @Prop({ type: Date, default: null })
  revokedAt: Date | null;
}

export const AfterHoursPermissionSchema =
  SchemaFactory.createForClass(AfterHoursPermission);
AfterHoursPermissionSchema.index({
  employeeId: 1,
  status: 1,
  validFrom: 1,
  validTo: 1,
});
