// app/admin/(panel)/finance/dashboard/data.ts
// Mock data for the Financial Dashboard (لوحة التحكم المالية - بوابة الشؤون المالية والحسابات).

export type TransactionTypeKey =
  | "course_payment"
  | "bank_transfer"
  | "wallet_recharge"
  | "refund_request"
  | "bank_withdrawal";

export type TransactionStatusKey =
  | "approved"
  | "under_review"
  | "rejected";

export type DatePresetKey = "today" | "week" | "month" | "custom";
export type ChartGranularity = "daily" | "weekly" | "monthly";

export interface FinancialTransactionRow {
  id: string;
  code: string;
  typeKey: TransactionTypeKey;
  typeBadgeLabel: string;
  typeBadgeTone: "primary" | "secondary" | "tertiary" | "neutral" | "error";
  parentName: string;
  parentPhone: string;
  studentOrTargetLabel: string;
  studentNameOnly: string;
  studentGradeAndCode: string;
  serviceDescription: string;
  amount: number;
  currency: string;
  channelLabel: string;
  channelIconType: "card" | "bank" | "wallet" | "history";
  bankReferenceCode: string;
  targetBankAccount: string;
  dateLabel: string;
  timeLabel: string;
  statusKey: TransactionStatusKey;
  statusBadgeLabel: string;
  statusTone: "tertiary" | "error" | "secondary" | "neutral";
  actionType: "review_cta" | "view_icon" | "more_icon";
}

export interface UrgentAccountantItem {
  id: string;
  title: string;
  badgeText: string;
  badgeTone: "primary" | "error" | "neutral" | "secondary";
  metaText?: string;
  studentOrParentLabel: string;
  secondaryDetailLabel: string;
  amountLabel: string;
  amountValue: number;
  amountTone: "primary" | "error" | "normal";
  iconType: "receipt" | "refund" | "bank";
  linkedTransactionCode: string;
}

export const URGENT_ACCOUNTANT_ITEMS: UrgentAccountantItem[] = [];
export const FINANCIAL_TRANSACTIONS: FinancialTransactionRow[] = [];
