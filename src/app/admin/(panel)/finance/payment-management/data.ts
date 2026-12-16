// app/admin/(panel)/finance/payment-management/data.ts
// Mock data for Payment Management (إدارة المدفوعات والتحصيل) & Temporary Approvals (الموافقات المؤقتة).

export type PaymentStatusKey = "pending" | "approved" | "rejected";

export type PaymentMethodIconKey =
  | "bank"
  | "card"
  | "storefront"
  | "wallet";

export interface PaymentRecordRow {
  id: string;
  code: string;
  studentName: string;
  studentCodeAndGrade: string;
  parentName: string;
  parentRelationAndPhone: string;
  parentFullPhone: string;
  parentRelationLabel: string;
  subscriptionCode: string;
  subscriptionTitle: string;
  subscriptionFullDescription: string;
  subscriptionSubjectsMeta: string;
  subscriptionFinancialStatusBadge: string;
  requiredAmount: number;
  paidAmount: number;
  currency: string;
  paymentDate: string;
  paymentTime: string;
  paymentFullTimestamp: string;
  paymentMethodTitle: string;
  paymentMethodFullLabel: string;
  paymentMethodSub: string;
  paymentMethodIcon: PaymentMethodIconKey;
  bankReference: string;
  transactionIdOnSlip: string;
  senderNameOnSlip: string;
  beneficiaryNameOnSlip: string;
  targetAcademyIban: string;
  bankShortBadge: string;
  bankSlipHeaderTitle: string;
  bankSlipHeaderSub: string;
  bankSlipStatusBadge: string;
  ocrBadge: boolean;
  ocrConfidenceText: string;
  proofType: "ocr_thumb" | "receipt_verified" | "attachment" | "mismatch_alert";
  status: PaymentStatusKey;
  reviewerName: string;
  reviewerSub: string;
  rejectionReasonNote?: string;
}

export type TemporaryApprovalStatusKey =
  | "active"
  | "expiring_soon"
  | "expired";

export interface TemporaryApprovalLogEntry {
  id: string;
  actionType: "grant" | "extend" | "expire";
  actionTitle: string;
  durationAddedHours: number;
  timestampLabel: string;
  accountantName: string;
  reason: string;
  newExpiresAtLabel: string;
}

export interface TemporaryApprovalRecord {
  id: string;
  code: string;
  paymentId: string;
  paymentCode: string;
  studentName: string;
  studentCodeAndGrade: string;
  parentName: string;
  parentPhone: string;
  subscriptionCode: string;
  subscriptionTitle: string;
  requiredAmount: number;
  paidAmount: number;
  currency: string;
  baseDurationHours: 48;
  totalGrantedHours: number;
  extensionsCount: number;
  grantedAtLabel: string;
  expiresAtLabel: string;
  remainingHours: number;
  remainingText: string;
  tempStatus: TemporaryApprovalStatusKey;
  grantedBy: string;
  grantReason: string;
  latestExtensionReason?: string;
  history: TemporaryApprovalLogEntry[];
}

export const INITIAL_PAYMENTS: PaymentRecordRow[] = [];
export const INITIAL_TEMPORARY_APPROVALS: TemporaryApprovalRecord[] = [];

export const REJECTION_REASONS = [
  "المبلغ المحول في الإيصال غير مطابق للمبلغ المطلوب",
  "صورة الإيصال غير واضحة أو تالفة البيانات",
  "الإيصال مكرر وتم استخدامه مسبقاً",
  "التحويل لم يظهر في كشف الحساب البنكي (معلق طرف البنك)",
  "سبب آخر مخصص",
] as const;

export {
  TEMP_APPROVAL_GRANT_REASONS,
  TEMP_APPROVAL_EXTENSION_REASONS,
} from "@/lib/finance/temp-approval-reasons";

