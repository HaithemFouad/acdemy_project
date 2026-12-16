// app/admin/(panel)/finance/wallet-management/data.ts
// Mock data for Wallet Management (إدارة المحافظ - قسم الحسابات) matching the reference HTML design.

export type WalletStatusKey = "active" | "disabled";

export type LastTransactionIconType =
  | "arrow_downward"
  | "payments"
  | "outbox"
  | "arrow_upward"
  | "price_change"
  | "event_repeat";

export type LedgerTxType = "credit" | "debit" | "withdrawal" | "reversal";

export interface WalletChildStudent {
  id: string;
  order: number;
  name: string;
  gradeAndGroup: string;
  studentCode: string;
  badgeTone: "primary" | "secondary";
}

export interface WalletLedgerEntry {
  id: string;
  type: LedgerTxType;
  badgeText: string;
  badgeIcon:
    | "arrow_downward"
    | "arrow_upward"
    | "price_change"
    | "add_card"
    | "outbox"
    | "undo";
  amountFormatted: string;
  amountTone: "tertiary" | "error" | "secondary";
  description: string;
  referenceMeta: string;
  timestampLabel: string;
}

export interface ParentWalletRecord {
  id: string;
  walletId: string;
  parentName: string;
  phone: string;
  childrenCountBadge: string;
  childrenSummaryLabel: string;
  balance: number;
  totalCreditLabel: string;
  totalDebitLabel: string;
  status: WalletStatusKey;
  lastTxTitle: string;
  lastTxDate: string;
  lastTxIcon: LastTransactionIconType;
  lastTxTone: "tertiary" | "secondary" | "error";
  students: WalletChildStudent[];
  ledger: WalletLedgerEntry[];
}

export const DEFAULT_WALLET_LEDGER: WalletLedgerEntry[] = [];
export const INITIAL_PARENT_WALLETS: ParentWalletRecord[] = [];
