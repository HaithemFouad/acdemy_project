// app/admin/people/dashboard/employees/data.ts
// Mirrors ERD: employee (+ user.mobile/email/status), department, team, user_role.
// NOTE: the ERD has no full_name / employee_code columns for employees; they are assumed here (see notes).

export type EmployeeStatus = "active" | "inactive" | "unlinked"; // record_status
export type WorkMode = "office" | "remote"; // work_mode
export type RoleCode =
  | "ceo"
  | "admin"
  | "hr"
  | "accountant"
  | "technical"
  | "assist"
  | "cs"
  | "department_head"
  | "team_lead";

export const ROLES: Record<RoleCode, string> = {
  ceo: "الرئيس التنفيذي",
  admin: "المدير الإداري",
  hr: "الموارد البشرية",
  accountant: "المحاسب",
  technical: "الفريق الفني",
  assist: "المساعد",
  cs: "خدمة العملاء",
  department_head: "مسؤول قسم",
  team_lead: "قائد فريق",
};
export const STATUS_LABEL: Record<EmployeeStatus, string> = {
  active: "نشط",
  inactive: "غير نشط",
  unlinked: "غير مرتبط",
};
export const MODE_LABEL: Record<WorkMode, string> = {
  office: "مكتبي",
  remote: "عن بُعد",
};

export interface Employee {
  id: string;
  name: string;
  code: string;
  jobTitle: string;
  department: string;
  team: string | null;
  roles: RoleCode[]; // active user_role rows (valid_to is null)
  workMode: WorkMode;
  workStart: string;
  workEnd: string; // work_start / work_end
  hiredAt: string; // hired_at (yyyy-mm-dd)
  mobile: string;
  email: string;
  status: EmployeeStatus;
  permissions?: string[];
  bankAccount?: {
    accountHolderName: string;
    bankName: string;
    accountNumber: string;
    iban: string;
    swiftCode: string;
    isComplete: boolean;
  };
}

export const TODAY = "2026-11-10";

export const EMPLOYEES: Employee[] = [];
