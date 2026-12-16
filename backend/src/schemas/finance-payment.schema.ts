import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type FinancePaymentDocument = HydratedDocument<FinancePayment>;

export type FinancePaymentStatus = "pending" | "approved" | "rejected";
export type FinancePaymentCategory = "standard" | "proxy";
export type FinancePaymentMethodIcon = "bank";

@Schema({ timestamps: true, collection: "finance_payments" })
export class FinancePayment {
  @Prop({ required: true, unique: true, trim: true })
  code: string;

  @Prop({
    required: true,
    enum: ["standard", "proxy"],
    default: "standard",
    index: true,
  })
  paymentCategory: FinancePaymentCategory;

  @Prop({ required: true, trim: true })
  studentName: string;

  @Prop({ required: true, trim: true, index: true })
  studentCode: string;

  @Prop({ default: "", trim: true })
  studentGrade: string;

  @Prop({ required: true, trim: true })
  parentName: string;

  @Prop({ default: "", trim: true })
  parentPhone: string;

  @Prop({ default: "", trim: true })
  parentRelationLabel: string;

  // Proxy payer fields (when paymentCategory === "proxy")
  @Prop({ default: "", trim: true })
  payerName: string;

  @Prop({ default: "", trim: true })
  payerPhone: string;

  @Prop({ default: "", trim: true })
  payerParentCode: string;

  @Prop({ default: "", trim: true })
  beneficiaryEmail: string;

  @Prop({ required: true, trim: true, index: true })
  subscriptionCode: string;

  @Prop({ default: "", trim: true })
  subscriptionTitle: string;

  @Prop({ required: true, min: 0 })
  requiredAmount: number;

  @Prop({ required: true, min: 0 })
  paidAmount: number;

  @Prop({ default: 0, min: 0 })
  overpaymentAmount: number;

  @Prop({ default: "EGP", trim: true })
  currency: string;

  @Prop({ required: true, default: "تحويل بنكي", trim: true })
  paymentMethodTitle: string;

  @Prop({
    enum: ["bank"],
    default: "bank",
  })
  paymentMethodIcon: FinancePaymentMethodIcon;

  @Prop({ default: "", trim: true })
  bankReference: string;

  @Prop({ default: "", trim: true })
  transactionIdOnSlip: string;

  @Prop({ default: "", trim: true })
  senderNameOnSlip: string;

  @Prop({ default: "", trim: true })
  beneficiaryNameOnSlip: string;

  @Prop({ default: "", trim: true })
  targetAcademyIban: string;

  @Prop({ default: "", trim: true })
  bankShortBadge: string;

  @Prop({ default: false })
  ocrBadge: boolean;

  @Prop({ default: "", trim: true })
  ocrConfidenceText: string;

  @Prop({
    enum: ["ocr_thumb", "receipt_verified", "attachment", "mismatch_alert"],
    default: "attachment",
  })
  proofType: "ocr_thumb" | "receipt_verified" | "attachment" | "mismatch_alert";

  @Prop({ default: "", trim: true })
  proofFileName: string;

  @Prop({
    required: true,
    enum: ["pending", "approved", "rejected"],
    default: "pending",
    index: true,
  })
  status: FinancePaymentStatus;

  @Prop({ default: false })
  walletCredited: boolean;

  @Prop({ type: String, default: null })
  reviewerId: string | null;

  @Prop({ default: "قيد الانتظار", trim: true })
  reviewerName: string;

  @Prop({ type: Date, default: null })
  reviewedAt: Date | null;

  @Prop({ default: "", trim: true })
  rejectionReasonNote: string;
}

export const FinancePaymentSchema = SchemaFactory.createForClass(FinancePayment);
FinancePaymentSchema.index({ paymentCategory: 1, status: 1, createdAt: -1 });
