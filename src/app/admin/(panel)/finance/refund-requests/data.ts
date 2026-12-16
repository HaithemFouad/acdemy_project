// app/admin/(panel)/finance/refund-requests/data.ts
// Mock data & types for Accountant Refunds & Withdrawals (طلبات الاسترداد والسحب - قسم الحسابات)

export type RefundStatusKey = "Calculated" | "Scheduled" | "Executed" | "Requested";

export interface RefundCalculationBreakdown {
  guardianFullName: string;
  guardianPhoneDisplay: string;
  guardianEmail: string;
  linkedWalletLabel: string;
  studentFullName: string;
  programTitle: string;
  subscriptionTypeLabel: string;
  studyStartDate: string;
  originalReceiptId: string;
  originalPaymentMethod: string;
  originalPaymentDate: string;
  totalDurationDays: number;
  dailyRateEgp: number;
  consumedDays: number;
  consumedPeriodNote: string;
  materialsValueEgp: number;
  materialsNote: string;
  payoutWindowRange: string;
}

export interface RefundRequestRecord {
  id: string;
  requestNumber: string;
  guardianName: string;
  guardianPhone: string;
  studentName: string;
  studentCodeAndTrack: string;
  originalPaidEgp: number;
  consumptionEgp: number | null; // null when still "قيد الاحتساب"
  consumptionLabel: string;
  refundAmountEgp: number;
  refundAmountLabel: string;
  isApproximateRefund?: boolean;
  submittedDate: string;
  executionWindowLabel: string;
  isCurrentWindow?: boolean;
  isExecutedWindowText?: boolean;
  status: RefundStatusKey;
  monthGroup: string;
  bankSettlementRef?: string;
  breakdown: RefundCalculationBreakdown;
}

export type WithdrawalVerificationStatus = "verified" | "rejected_corporate_iban" | "scheduled";

export interface WalletWithdrawalRecord {
  id: string;
  withdrawalNumber: string;
  guardianName: string;
  walletCodeAndPhone: string;
  availableBalanceEgp: number;
  requestedAmountEgp: number;
  bankAccountHolderName: string;
  isHolderMatched: boolean;
  ibanMasked: string;
  requestDate: string;
  verificationStatus: WithdrawalVerificationStatus;
  verificationLabel: string;
}

export interface ExecutedSettlementLogItem {
  id: string;
  operationNumber: string;
  typeLabel: "استرداد اشتراك" | "سحب رصيد محفظة" | "رد فوري استثنائي (<30%)";
  beneficiaryName: string;
  refundedAmountEgp: number;
  originalChannelLabel: string;
  bankArnRef: string;
  executedDate: string;
  accountantName: string;
}

export const INITIAL_REFUND_REQUESTS: RefundRequestRecord[] = [];
export const INITIAL_WALLET_WITHDRAWALS: WalletWithdrawalRecord[] = [];
export const INITIAL_EXECUTED_LOG: ExecutedSettlementLogItem[] = [];
