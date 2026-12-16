import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type FinanceTemporaryApprovalDocument =
  HydratedDocument<FinanceTemporaryApproval>;

export type TemporaryApprovalStatus =
  | "active"
  | "expiring_soon"
  | "expired"
  | "revoked"
  | "converted";

export interface TemporaryApprovalHistoryItem {
  actionType: "grant" | "extend" | "expire" | "revoke" | "convert";
  actionTitle: string;
  durationAddedHours: number;
  timestamp: string;
  accountantName: string;
  reason: string;
  newExpiresAt: string;
}

@Schema({ timestamps: true, collection: "finance_temporary_approvals" })
export class FinanceTemporaryApproval {
  @Prop({ required: true, unique: true, trim: true })
  code: string;

  @Prop({ required: true, index: true })
  paymentId: string;

  @Prop({ required: true, trim: true })
  paymentCode: string;

  @Prop({ required: true, trim: true })
  studentName: string;

  @Prop({ required: true, trim: true })
  studentCode: string;

  @Prop({ required: true, trim: true })
  parentName: string;

  @Prop({ default: "", trim: true })
  parentPhone: string;

  @Prop({ required: true, trim: true })
  subscriptionCode: string;

  @Prop({ default: "", trim: true })
  subscriptionTitle: string;

  @Prop({ required: true, min: 0 })
  requiredAmount: number;

  @Prop({ required: true, min: 0 })
  paidAmount: number;

  @Prop({ default: "EGP", trim: true })
  currency: string;

  @Prop({ default: 48 })
  baseDurationHours: number;

  @Prop({ required: true, min: 1 })
  totalGrantedHours: number;

  @Prop({ default: 0, min: 0 })
  extensionsCount: number;

  @Prop({ type: Date, required: true })
  grantedAt: Date;

  @Prop({ type: Date, required: true, index: true })
  expiresAt: Date;

  @Prop({
    required: true,
    enum: ["active", "expiring_soon", "expired", "revoked", "converted"],
    default: "active",
    index: true,
  })
  status: TemporaryApprovalStatus;

  @Prop({ required: true, trim: true })
  grantedBy: string;

  @Prop({ required: true, trim: true })
  grantReason: string;

  @Prop({ default: "", trim: true })
  latestExtensionReason: string;

  @Prop({ type: [Object], default: [] })
  history: TemporaryApprovalHistoryItem[];
}

export const FinanceTemporaryApprovalSchema = SchemaFactory.createForClass(
  FinanceTemporaryApproval,
);
