export type DisbursementStatus =
  | "Pending"
  | "Prepared"
  | "Paid"
  | "Failed"
  | "On Hold";

export interface TeacherPayrollRow {
  code: string;
  name: string;
  subject: string;
  sessionsCount: number;
  baseDues: number;
  bonuses: number;
  deductions: number;
  loansDeducted: number;
  loansNote?: string;
  leaveImpact: number;
  netSalary: number;
  currency: "EGP" | "SAR" | "USD";
  hrApproved: boolean;
  disbursementStatus: DisbursementStatus;
  bankComplete: boolean;
  bankHolder: string;
  bankName: string;
  accountMasked: string;
  iban: string;
  swift: string;
}

export interface DisbursementHistoryRow {
  id: string;
  teacherName: string;
  period: string;
  netSalary: number;
  currency: string;
  paidDate: string;
  bankName: string;
  referenceCode: string;
  accountant: string;
  status: "Paid";
}

export interface FinanceAuditItem {
  id: string;
  icon: "download" | "paid" | "review";
  title: string;
  subtitle: string;
  timestamp: string;
}

export const INITIAL_TEACHER_PAYROLL: TeacherPayrollRow[] = [];
export const INITIAL_DISBURSEMENT_HISTORY: DisbursementHistoryRow[] = [];
export const INITIAL_FINANCE_AUDIT: FinanceAuditItem[] = [];
