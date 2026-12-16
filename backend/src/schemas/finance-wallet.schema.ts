import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type FinanceWalletDocument = HydratedDocument<FinanceWallet>;
export type FinanceWalletLedgerDocument = HydratedDocument<FinanceWalletLedger>;

export interface WalletStudentRef {
  name: string;
  gradeAndGroup: string;
  studentCode: string;
}

@Schema({ timestamps: true, collection: "finance_wallets" })
export class FinanceWallet {
  @Prop({ required: true, unique: true, trim: true })
  walletId: string;

  @Prop({ required: true, trim: true })
  parentName: string;

  @Prop({ required: true, trim: true, index: true })
  phone: string;

  @Prop({ default: "", trim: true, index: true })
  parentCode: string;

  @Prop({ required: true, default: 0, min: 0 })
  balance: number;

  @Prop({ default: 0, min: 0 })
  totalCredit: number;

  @Prop({ default: 0, min: 0 })
  totalDebit: number;

  @Prop({
    required: true,
    enum: ["active", "disabled"],
    default: "active",
    index: true,
  })
  status: "active" | "disabled";

  @Prop({ type: [Object], default: [] })
  students: WalletStudentRef[];

  @Prop({ default: "", trim: true })
  lastTxTitle: string;

  @Prop({ default: "", trim: true })
  lastTxDate: string;

  @Prop({ default: "", trim: true })
  disabledReason: string;
}

export const FinanceWalletSchema = SchemaFactory.createForClass(FinanceWallet);

@Schema({ timestamps: true, collection: "finance_wallet_ledger" })
export class FinanceWalletLedger {
  @Prop({ required: true, index: true, trim: true })
  walletId: string;

  @Prop({
    required: true,
    enum: ["credit", "debit", "withdrawal", "reversal"],
    index: true,
  })
  type: "credit" | "debit" | "withdrawal" | "reversal";

  @Prop({ required: true })
  amount: number;

  @Prop({ required: true, min: 0 })
  balanceAfter: number;

  @Prop({ required: true, trim: true })
  badgeText: string;

  @Prop({ required: true, trim: true })
  description: string;

  @Prop({ default: "", trim: true })
  referenceMeta: string;

  @Prop({ default: "", trim: true })
  actorName: string;
}

export const FinanceWalletLedgerSchema =
  SchemaFactory.createForClass(FinanceWalletLedger);
FinanceWalletLedgerSchema.index({ walletId: 1, createdAt: -1 });
