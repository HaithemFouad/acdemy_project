// app/admin/(panel)/finance/employee-loans/data.ts
// Mock data & types for Accountant Employee Loans / Advances (سلفيات الموظفين - قسم الحسابات)

export type LoanStatusKey = "pending" | "approved" | "rejected";

export type LoanDepartmentKey =
  | "academic"
  | "it"
  | "support"
  | "marketing"
  | "hr";

export interface EmployeeLoanRecord {
  id: string;
  orderCode: string;
  employeeName: string;
  employeeCode: string;
  initials: string;
  avatarTone: "primary" | "secondary" | "surface" | "muted";
  departmentKey: LoanDepartmentKey;
  departmentLabel: string;
  jobTitle: string;
  amountEgp: number;
  submittedDate: string;
  sortTimestamp: number;
  hrApprover: string;
  status: LoanStatusKey;
  isHighlighted?: boolean;
}

export const INITIAL_EMPLOYEE_LOANS: EmployeeLoanRecord[] = [];
