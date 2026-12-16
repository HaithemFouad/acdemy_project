import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type FinanceTeacherDueDocument = HydratedDocument<FinanceTeacherDue>;

export type DisbursementStatus =
  | "Pending"
  | "Prepared"
  | "Paid"
  | "Failed"
  | "On Hold";

@Schema({ timestamps: true, collection: "finance_teacher_dues" })
export class FinanceTeacherDue {
  @Prop({ required: true, index: true, trim: true })
  periodKey: string; // yyyy-mm

  @Prop({ required: true, index: true, trim: true })
  teacherCode: string;

  @Prop({ type: String, default: null })
  teacherId: string | null;

  @Prop({ required: true, trim: true })
  teacherName: string;

  @Prop({ default: "", trim: true })
  subject: string;

  @Prop({ default: 0, min: 0 })
  sessionsCount: number;

  @Prop({ default: 0, min: 0 })
  baseDues: number;

  @Prop({ default: 0 })
  bonuses: number;

  @Prop({ default: 0 })
  deductions: number;

  @Prop({ default: 0 })
  loansDeducted: number;

  @Prop({ default: "", trim: true })
  loansNote: string;

  @Prop({ default: 0 })
  leaveImpact: number;

  @Prop({ required: true, default: 0 })
  netSalary: number;

  @Prop({ enum: ["EGP", "SAR", "USD"], default: "EGP" })
  currency: "EGP" | "SAR" | "USD";

  @Prop({ default: true })
  hrApproved: boolean;

  @Prop({
    required: true,
    enum: ["Pending", "Prepared", "Paid", "Failed", "On Hold"],
    default: "Pending",
    index: true,
  })
  disbursementStatus: DisbursementStatus;

  @Prop({ default: false })
  bankComplete: boolean;

  @Prop({ default: "", trim: true })
  bankHolder: string;

  @Prop({ default: "", trim: true })
  bankName: string;

  @Prop({ default: "", trim: true })
  accountMasked: string;

  @Prop({ default: "", uppercase: true, trim: true })
  iban: string;

  @Prop({ default: "", uppercase: true, trim: true })
  swift: string;

  @Prop({ default: "", trim: true })
  paidDate: string;

  @Prop({ default: "", trim: true })
  referenceCode: string;

  @Prop({ default: "", trim: true })
  accountantName: string;
}

export const FinanceTeacherDueSchema =
  SchemaFactory.createForClass(FinanceTeacherDue);
FinanceTeacherDueSchema.index(
  { periodKey: 1, teacherCode: 1 },
  { unique: true },
);
