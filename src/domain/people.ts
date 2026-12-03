import type { BranchId, CurrencyCode, Money } from "./branch-currency";
import type { EntityId, ISODateTime } from "./common";

/**
 * People & HR Frontend Domain Contracts (Phase 1).
 * Backend-agnostic, multi-branch & multi-currency aware.
 */

export type WorkMode = "office" | "remote";
export type EmployeeStatus = "active" | "inactive" | "unlinked";

export interface Department {
  id: EntityId;
  nameAr: string;
  branchId?: BranchId;
  managerId?: EntityId | null;
  managerName?: string;
  shiftStartHHmm?: string; // e.g., "11:00"
  shiftEndHHmm?: string; // e.g., "20:00"
  earlyCheckInMinutes?: number; // e.g., 30
  graceMinutes?: number; // e.g., 10
  qrCheckInCutoffMinutes?: number; // e.g., 15
  description?: string;
}

export interface Team {
  id: EntityId;
  departmentId: EntityId;
  nameAr: string;
  leadName: string;
  subordinatesCount: number;
  maxSubordinates: number;
}

export interface EmployeeTransferRecord {
  id: EntityId;
  fromBranchId: BranchId;
  toBranchId: BranchId;
  fromDepartmentId: EntityId;
  toDepartmentId: EntityId;
  fromTeamId: EntityId | null;
  toTeamId: EntityId | null;
  effectiveAt: string;
  reason: string;
}

export interface Employee {
  id: EntityId;
  code: string;
  fullName: string;
  nationalId: string;
  email: string;
  countryCode: string;
  phone: string;
  hireDate: string;
  jobTitle: string;
  branchId: BranchId;
  departmentId: EntityId;
  teamId: EntityId | null;
  isTeamLead: boolean;
  roleId: string | null;
  roleLabel: string | null;
  workMode: WorkMode;
  workStart: string;
  workEnd: string;
  baseSalary: Money;
  salaryEffectiveDate: string;
  status: EmployeeStatus;
  transferHistory: EmployeeTransferRecord[];
}

/* ---------------- Attendance & Violations (Independent from Evaluations) ---------------- */

export type AttendanceStatus =
  | "present"
  | "late"
  | "excused_absent"
  | "unexcused_absent"
  | "on_leave";

export interface AttendanceRecord {
  id: EntityId;
  employeeId: EntityId;
  employeeName: string;
  employeeCode: string;
  branchId: BranchId;
  departmentId: EntityId;
  workMode: WorkMode;
  date: string;
  checkInAt: string | null;
  checkOutAt: string | null;
  lateMinutes: number;
  status: AttendanceStatus;
  excuseNote?: string;
}

export const VIOLATION_MAX_UNRESOLVED = 3 as const;
export const VIOLATION_STREAK_DAYS = 4 as const;

export type ViolationDeductionStatus = "none" | "active" | "cancelled";

export interface ViolationRecord {
  id: EntityId;
  employeeId: EntityId;
  employeeName: string;
  jobTitle: string;
  branchId: BranchId;
  departmentId: EntityId;
  monthKey: string;
  unresolvedCount: number;
  resolvedCount: number;
  lastViolationDay?: number;
  lastLateMinutes?: number;
  streakDays: number;
  deductionStatus: ViolationDeductionStatus;
  cancellationReason?: string;
  disciplinePoints: number;
}

/* ---------------- Leaves & Policies ---------------- */

export type LeaveType = "annual" | "sick" | "emergency" | "unpaid";
export type LeaveRequestStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "cancelled";

export interface LeaveRequest {
  id: EntityId;
  personId: EntityId;
  personName: string;
  personCode: string;
  personKind: "employee" | "teacher";
  branchId: BranchId;
  departmentId: EntityId;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  daysCount: number;
  reason: string;
  status: LeaveRequestStatus;
  substituteRequired: boolean;
  substituteAssigned: boolean;
  submittedAt: string;
}

export type LeaveSalaryEffect =
  | { mode: "unset" }
  | { mode: "none" }
  | { mode: "partial"; percent: number }
  | { mode: "full" };

export interface LeavePolicy {
  id: EntityId;
  leaveType: LeaveType;
  salaryEffect: LeaveSalaryEffect;
  effectiveFrom: string;
  effectiveTo: string | null;
}

export interface LeaveBalance {
  id: EntityId;
  employeeId: EntityId;
  personName: string;
  personCode: string;
  branchId: BranchId;
  leaveType: LeaveType;
  year: number;
  entitledDays: number;
  usedDays: number;
}

/* ---------------- Payroll & Adjustments ---------------- */

export type PayrollPeriodStatus = "draft" | "approved" | "locked";
export type PayrollLineType =
  | "base"
  | "class_pay"
  | "bonus"
  | "deduction"
  | "leave_effect";

export interface PayrollPeriod {
  id: EntityId;
  label: string;
  startDate: string;
  endDate: string;
  status: PayrollPeriodStatus;
  approvedBy?: string;
  approvedAt?: ISODateTime;
}

export interface PayrollSnapshotLine {
  type: PayrollLineType;
  description: string;
  amountMinor: number;
  source: "hr_action" | "class_entitlement" | "leave_request" | "base_contract";
}

export interface PayrollSnapshot {
  id: EntityId;
  periodId: EntityId;
  branchId: BranchId;
  currencyCode: CurrencyCode;
  personId: EntityId;
  personName: string;
  personCode: string;
  jobTitle: string;
  departmentId: EntityId;
  personKind: "employee" | "teacher";
  lines: PayrollSnapshotLine[];
}

export type AdjustmentType = "bonus" | "deduction" | "other";

export interface PayrollAdjustment {
  id: EntityId;
  periodId: EntityId;
  branchId: BranchId;
  employeeId: EntityId;
  employeeName: string;
  departmentId: EntityId;
  type: AdjustmentType;
  amount: Money;
  reason: string;
  createdAt: string;
  createdBy: string;
}

/* ---------------- Evaluations (Independent from Violations) ---------------- */

export type EvaluationDecision =
  | "retain_reward"
  | "retain"
  | "probation_pip"
  | "terminate_remove";

export interface EvaluationWeights {
  attendance: number; // default 30
  dailyReports: number; // default 25
  tasks: number; // default 30
  discipline: number; // default 15
}

export interface EvaluationRecord {
  id: EntityId;
  employeeId: EntityId;
  employeeName: string;
  employeeCode: string;
  jobTitle: string;
  branchId: BranchId;
  departmentId: EntityId;
  cycleLabel: string;
  attendanceScore: number;
  dailyReportsScore: number;
  tasksScore: number;
  disciplineScore: number;
  unresolvedViolationsSummary: number;
  recommendation: EvaluationDecision;
  approvedDecision?: EvaluationDecision;
  decisionNote?: string;
}

/* ---------------- Tasks & Daily Reports ---------------- */

export type DailyReportStatus = "received" | "late" | "not_sent" | "review";
export type StaffTaskStatus = "new" | "in_progress" | "overdue" | "completed";
export type OverdueGovernanceType = "compensatory" | "violation" | "deduction";

export interface DailyReport {
  id: EntityId;
  employeeId: EntityId;
  employeeName: string;
  employeeCode: string;
  branchId: BranchId;
  departmentId: EntityId;
  reportDate: string;
  submittedAt: string | null;
  progressPercent: number | null;
  status: DailyReportStatus;
  summary: string;
  hrAuditNote?: string;
}

export interface StaffTask {
  id: EntityId;
  code: string;
  title: string;
  description: string;
  assigneeId: EntityId;
  assigneeName: string;
  branchId: BranchId;
  departmentId: EntityId;
  sentDate: string;
  dueDate: string;
  status: StaffTaskStatus;
  governanceApplied?: OverdueGovernanceType;
}

/* ---------------- Teacher Affairs ---------------- */

export type TeacherSalaryModel =
  | "fixed"
  | "percentage"
  | "fixed_plus_percentage";
export type TeacherEventType = "absent" | "late" | "left_early";
export type TeacherPayRole = "original" | "substitute" | "makeup";

export const TEACHER_NOTICE_MIN_MINUTES = 60 as const;
export const TEACHER_LATE_ABSENCE_MINUTES = 65 as const;
export const TEACHER_SUBSTITUTE_MAX_MINUTES = 120 as const;

export interface TeacherSummary {
  id: EntityId;
  name: string;
  code: string;
  specialty: string;
  branchId: BranchId;
  status: "active" | "inactive";
}

export interface TeacherContract {
  id: EntityId;
  teacherId: EntityId;
  model: TeacherSalaryModel;
  fixedAmount?: Money;
  percentage?: number;
  currencyCode: CurrencyCode;
  effectiveFrom: string;
  effectiveTo: string | null;
}

export interface TeacherSessionEvent {
  id: EntityId;
  teacherId: EntityId;
  branchId: BranchId;
  type: TeacherEventType;
  sessionTitle: string;
  scheduledAt: string;
  noticeGivenAt: string | null;
  minutesLate?: number;
  classValue: Money;
  approvedBy: string | null;
}

export interface SubstituteAssignment {
  id: EntityId;
  branchId: BranchId;
  sessionTitle: string;
  scheduledAt: string;
  originalTeacherId: EntityId;
  substituteTeacherId: EntityId;
  selectedBy: string;
  actualMinutes: number | null;
  hrApprovedBy: string | null;
}

export interface TeacherEntitlement {
  id: EntityId;
  teacherId: EntityId;
  branchId: BranchId;
  role: TeacherPayRole;
  minutes: number;
  earned: Money;
  deduction: Money;
}

/* ---------------- Employee Salary Advances ---------------- */

export type AdvanceStatus =
  | "new"
  | "review"
  | "accounting"
  | "approved"
  | "rejected"
  | "received";

export interface AdvanceAuditEntry {
  id: EntityId;
  actor: string;
  action: string;
  at: string;
}

export interface AdvanceRequest {
  id: EntityId;
  employeeId: EntityId;
  employeeName: string;
  employeeCode: string;
  jobTitle: string;
  branchId: BranchId;
  departmentId: EntityId;
  requestedAmount: Money;
  baseSalary: Money;
  installmentMonths: number;
  reason: string;
  submittedAt: string;
  status: AdvanceStatus;
  eligibility: {
    probationPassed: boolean;
    noDisciplinaryPenalties: boolean;
    withinSalaryCap: boolean;
  };
  auditTrail: AdvanceAuditEntry[];
}
