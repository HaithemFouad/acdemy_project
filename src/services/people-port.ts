import type { BranchId } from "@/domain/branch-currency";
import type { EntityId } from "@/domain/common";
import type {
  AdvanceRequest,
  AttendanceRecord,
  DailyReport,
  Department,
  Employee,
  EvaluationDecision,
  EvaluationRecord,
  EvaluationWeights,
  LeaveBalance,
  LeavePolicy,
  LeaveRequest,
  LeaveSalaryEffect,
  OverdueGovernanceType,
  PayrollAdjustment,
  PayrollPeriod,
  PayrollSnapshot,
  StaffTask,
  SubstituteAssignment,
  TeacherContract,
  TeacherEntitlement,
  TeacherSessionEvent,
  TeacherSummary,
  Team,
  ViolationRecord,
} from "@/domain/people";

/**
 * Backend-agnostic People & HR service port interfaces (ADR-001).
 * No backend technology, HTTP transport, or API endpoint is assumed.
 */

export interface PeopleDirectoryPort {
  listDepartments(): Promise<Department[]>;
  listTeams(): Promise<Team[]>;
  listEmployees(branchId?: BranchId | null): Promise<Employee[]>;
  getEmployeeById(id: EntityId): Promise<Employee | null>;
  createEmployee(employee: Omit<Employee, "id" | "transferHistory">): Promise<Employee>;
  updateEmployee(id: EntityId, patch: Partial<Employee>): Promise<Employee>;
}

export interface PeopleAttendanceViolationsPort {
  listAttendance(date: string, branchId?: BranchId | null): Promise<AttendanceRecord[]>;
  recordExcuse(attendanceId: EntityId, excuseNote: string): Promise<AttendanceRecord>;
  listViolations(branchId?: BranchId | null): Promise<ViolationRecord[]>;
  reverseViolationDeduction(violationId: EntityId, reason: string): Promise<ViolationRecord>;
}

export interface PeopleLeavesPort {
  listLeaveRequests(branchId?: BranchId | null): Promise<LeaveRequest[]>;
  decideLeaveRequests(ids: EntityId[], decision: "approved" | "rejected"): Promise<void>;
  listLeavePolicies(): Promise<LeavePolicy[]>;
  addLeavePolicyVersion(
    leaveType: LeavePolicy["leaveType"],
    salaryEffect: LeaveSalaryEffect,
    effectiveFrom: string,
  ): Promise<LeavePolicy>;
  listLeaveBalances(branchId?: BranchId | null): Promise<LeaveBalance[]>;
  updateLeaveBalanceEntitled(balanceId: EntityId, entitledDays: number): Promise<LeaveBalance>;
}

export interface PeoplePayrollPort {
  listPeriods(): Promise<PayrollPeriod[]>;
  approvePeriod(periodId: EntityId): Promise<PayrollPeriod>;
  listSnapshots(periodId: EntityId, branchId?: BranchId | null): Promise<PayrollSnapshot[]>;
  listAdjustments(periodId: EntityId, branchId?: BranchId | null): Promise<PayrollAdjustment[]>;
  addAdjustment(input: Omit<PayrollAdjustment, "id" | "createdAt">): Promise<PayrollAdjustment>;
}

export interface PeopleEvaluationsPort {
  getWeights(): Promise<EvaluationWeights>;
  updateWeights(weights: EvaluationWeights): Promise<EvaluationWeights>;
  listEvaluations(branchId?: BranchId | null): Promise<EvaluationRecord[]>;
  applyDecision(id: EntityId, decision: EvaluationDecision, note?: string): Promise<EvaluationRecord>;
}

export interface PeopleTasksReportsPort {
  listDailyReports(branchId?: BranchId | null): Promise<DailyReport[]>;
  auditDailyReport(id: EntityId, status: DailyReport["status"], hrAuditNote: string): Promise<DailyReport>;
  listTasks(branchId?: BranchId | null): Promise<StaffTask[]>;
  assignTask(input: Omit<StaffTask, "id" | "code" | "sentDate" | "status">): Promise<StaffTask>;
  applyOverdueGovernance(taskId: EntityId, action: OverdueGovernanceType): Promise<StaffTask>;
}

export interface PeopleTeacherAffairsPort {
  listTeachers(branchId?: BranchId | null): Promise<TeacherSummary[]>;
  listContracts(): Promise<TeacherContract[]>;
  addContractVersion(input: Omit<TeacherContract, "id">): Promise<TeacherContract>;
  listSessionEvents(branchId?: BranchId | null): Promise<TeacherSessionEvent[]>;
  approveSessionEvent(eventId: EntityId, approver: string): Promise<TeacherSessionEvent>;
  listSubstitutes(branchId?: BranchId | null): Promise<SubstituteAssignment[]>;
  approveSubstitute(subId: EntityId, actualMinutes: number, approver: string): Promise<SubstituteAssignment>;
  listEntitlements(branchId?: BranchId | null): Promise<TeacherEntitlement[]>;
}

export interface PeopleAdvancesPort {
  listAdvances(branchId?: BranchId | null): Promise<AdvanceRequest[]>;
  forwardToFinance(advanceId: EntityId, actor: string): Promise<AdvanceRequest>;
}
