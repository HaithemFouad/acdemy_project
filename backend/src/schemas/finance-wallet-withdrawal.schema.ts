import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type FinanceWalletWithdrawalDocument =
  HydratedDocument<FinanceWalletWithdrawal>;

export type WithdrawalVerificationStatus =
  | "verified"
  | "rejected_corporate_iban"
  | "scheduled"
  | "executed";

@Schema({ timestamps: true, collection: "finance_wallet_withdrawals" })
export class FinanceWalletWithdrawal {
  @Prop({ required: true, unique: true, trim: true })
  withdrawalNumber: string;

  @Prop({ required: true, index: true, trim: true })
  walletId: string;

  @Prop({ required: true, trim: true })
  guardianName: string;

  @Prop({ default: "", trim: true })
  phone: string;

  @Prop({ required: true, min: 0 })
  availableBalanceEgp: number;

  @Prop({ required: true, min: 1 })
  requestedAmountEgp: number;

  @Prop({ required: true, trim: true })
  bankAccountHolderName: string;

  @Prop({ default: true })
  isHolderMatched: boolean;

  @Prop({ required: true, trim: true })
  ibanMasked: string;

  @Prop({ default: "", uppercase: true, trim: true })
  ibanFull: string;

  @Prop({
    required: true,
    enum: ["verified", "rejected_corporate_iban", "scheduled", "executed"],
    default: "verified",
    index: true,
  })
  verificationStatus: WithdrawalVerificationStatus;

  @Prop({ default: "", trim: true })
  bankArnRef: string;

  @Prop({ type: Date, default: null })
  executedAt: Date | null;

  @Prop({ default: "", trim: true })
  accountantName: string;

  @Prop({ default: "", trim: true })
  rejectionReason: string;
}

export const FinanceWalletWithdrawalSchema = SchemaFactory.createForClass(
  FinanceWalletWithdrawal,
);
