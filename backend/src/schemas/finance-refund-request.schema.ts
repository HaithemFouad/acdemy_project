import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type FinanceRefundRequestDocument =
  HydratedDocument<FinanceRefundRequest>;

export type RefundStatus =
  | "Requested"
  | "Calculated"
  | "Scheduled"
  | "Executed"
  | "Rejected";

@Schema({ timestamps: true, collection: "finance_refund_requests" })
export class FinanceRefundRequest {
  @Prop({ required: true, unique: true, trim: true })
  requestNumber: string;

  @Prop({ required: true, trim: true })
  guardianName: string;

  @Prop({ required: true, trim: true })
  guardianPhone: string;

  @Prop({ default: "", trim: true })
  guardianEmail: string;

  @Prop({ default: "", trim: true })
  linkedWalletId: string;

  @Prop({ required: true, trim: true })
  studentName: string;

  @Prop({ required: true, trim: true, index: true })
  studentCode: string;

  @Prop({ default: "", trim: true })
  programTitle: string;

  @Prop({ default: "", trim: true })
  subscriptionTypeLabel: string;

  @Prop({ default: "", trim: true })
  studyStartDate: string;

  @Prop({ default: "", trim: true })
  originalReceiptId: string;

  @Prop({ default: "", trim: true })
  originalPaymentMethod: string;

  @Prop({ default: "", trim: true })
  originalPaymentDate: string;

  @Prop({ required: true, min: 0 })
  originalPaidEgp: number;

  @Prop({ default: 30, min: 1 })
  totalDurationDays: number;

  @Prop({ default: 0, min: 0 })
  dailyRateEgp: number;

  @Prop({ default: 0, min: 0 })
  consumedDays: number;

  @Prop({ default: 0, min: 0 })
  materialsValueEgp: number;

  @Prop({ type: Number, default: null })
  consumptionEgp: number | null;

  @Prop({ default: 0, min: 0 })
  refundAmountEgp: number;

  @Prop({ default: "10 - 15 من الشهر", trim: true })
  executionWindowLabel: string;

  @Prop({ default: "", trim: true })
  monthGroup: string;

  @Prop({
    required: true,
    enum: ["Requested", "Calculated", "Scheduled", "Executed", "Rejected"],
    default: "Requested",
    index: true,
  })
  status: RefundStatus;

  @Prop({ default: false })
  isImmediateUnder30Exception: boolean;

  @Prop({ default: "", trim: true })
  bankSettlementRef: string;

  @Prop({ type: Date, default: null })
  executedAt: Date | null;

  @Prop({ default: "", trim: true })
  accountantName: string;

  @Prop({ default: "", trim: true })
  rejectionReason: string;
}

export const FinanceRefundRequestSchema =
  SchemaFactory.createForClass(FinanceRefundRequest);
