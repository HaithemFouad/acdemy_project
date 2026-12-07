import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type AdvanceRequestDocument = HydratedDocument<AdvanceRequest>;
export type AdvanceStatus =
  | "new"
  | "review"
  | "accounting"
  | "approved"
  | "rejected"
  | "received";

@Schema({ timestamps: true, collection: "advance_requests" })
export class AdvanceRequest {
  @Prop({ required: true, unique: true })
  requestCode: string;

  @Prop({ required: true, index: true })
  employeeId: string;

  @Prop({ required: true })
  employeeName: string;

  @Prop({ required: true })
  employeeCode: string;

  @Prop({ default: "" })
  jobTitle: string;

  @Prop({ required: true })
  departmentId: string;

  @Prop({ required: true })
  departmentName: string;

  @Prop({ type: Number, default: 0 })
  baseSalarySnapshot: number;

  @Prop({ required: true, min: 1 })
  amount: number;

  @Prop({ required: true, min: 1, default: 5 })
  installmentMonths: number;

  @Prop({ required: true, min: 1 })
  monthlyInstallment: number;

  @Prop({ default: "" })
  reason: string;

  @Prop({
    required: true,
    enum: ["new", "review", "accounting", "approved", "rejected", "received"],
    default: "new",
    index: true,
  })
  status: AdvanceStatus;

  @Prop({ type: String, default: null })
  decidedBy: string | null;

  @Prop({ type: Date, default: null })
  decidedAt: Date | null;

  @Prop({ default: "" })
  decisionNote: string;
}

export const AdvanceRequestSchema =
  SchemaFactory.createForClass(AdvanceRequest);
