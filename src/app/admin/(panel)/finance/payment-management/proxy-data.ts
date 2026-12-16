// app/admin/(panel)/finance/payment-management/proxy-data.ts
// بيانات تجريبية محلية: مدفوعات من ولي أمر آخر (Proxy Payments) - Frontend فقط.

export type ProxyPaymentStatus = "pending" | "approved" | "rejected";

export interface ProxyPaymentRecord {
  id: string;
  code: string;
  // ولي الأمر الدافع
  payerName: string;
  payerPhone: string;
  /** Parent Code المستخدم في الدفع (يُعرض مخفياً جزئياً دائماً) */
  payerParentCode: string;
  payerWalletBalance: number;
  // ولي الأمر المستفيد
  beneficiaryParentName: string;
  beneficiaryPhone: string;
  beneficiaryEmail: string;
  studentName: string;
  studentCode: string;
  subscriptionCode: string;
  subscriptionTitle: string;
  // المبالغ
  requiredAmount: number;
  paidAmount: number;
  currency: string;
  paidAtMs: number;
  paidAtLabel: string;
  paymentMethod: string;
  bankReference: string;
  proofType: "image" | "pdf";
  proofFileName: string;
  // المراجعة
  status: ProxyPaymentStatus;
  reviewerName: string;
  reviewedAtLabel: string;
  rejectionReason?: string;
  /** المبلغ الزائد المحوّل فعلياً لمحفظة الدافع (بعد الاعتماد فقط) */
  walletCredited: boolean;
  /** لتجربة حالة الخطأ: أول محاولة اعتماد تفشل ثم تنجح عند إعادة المحاولة */
  simulateFailOnce?: boolean;
}

export interface ProxyAuditEntry {
  id: string;
  timestampLabel: string;
  accountantName: string;
  action: "approve" | "reject" | "wallet_credit";
  paymentCode: string;
  details: string;
}

const at = (day: number, h: number, m: number) =>
  new Date(2026, 10, day, h, m).getTime();

export const PROXY_REJECTION_REASONS = [
  "الإيصال مكرر وتم استخدامه مسبقاً",
  "صورة الإيصال غير واضحة أو تالفة البيانات",
  "المبلغ في الإيصال غير مطابق للمبلغ المسجل",
  "التحويل لم يظهر في كشف الحساب البنكي",
  "سبب آخر مخصص",
] as const;

export const INITIAL_PROXY_PAYMENTS: ProxyPaymentRecord[] = [];
export const INITIAL_PROXY_AUDIT: ProxyAuditEntry[] = [];
