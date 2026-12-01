# People & HR Frontend Data Model Proposal — Human Raising Academy Admin V2

**Status:** Phase 1 Discovery Proposal (Backend-Agnostic Frontend Domain Types Only)  
**Rule:** Uses Phase 0 `BranchId`, `Money`, and `FxSnapshot` contracts (`src/domain/branch-currency.ts`). Does not assume a database engine or backend API schema.

---

## 1. Entity Relationship Overview

```mermaid
erDiagram
    Branch ||--o{ Employee : "primaryBranchId"
    Department ||--o{ Team : "has"
    Team ||--o{ Employee : "assignedTo"
    Employee ||--o{ EmployeeTransferRecord : "transferHistory"
    Employee ||--o{ SalaryContract : "versioned"
    Employee ||--o{ AttendanceRecord : "daily"
    Employee ||--o{ ViolationRecord : "monthly"
    Employee ||--o{ LeaveRequest : "submits"
    Employee ||--o{ LeaveBalance : "annual"
    Employee ||--o{ AdvanceRequest : "requests"
    Employee ||--o{ EvaluationRecord : "cycle"
    Employee ||--o{ StaffTask : "assigned"
    Employee ||--o{ DailyReport : "submits"
    Teacher ||--o{ TeacherContract : "versioned"
    Teacher ||--o{ TeacherSessionEvent : "events"
    Teacher ||--o{ SubstituteAssignment : "covers"
    PayrollPeriod ||--o{ PayrollAdjustment : "hr_action"
    PayrollPeriod ||--o{ PayrollSnapshot : "freezes"
    PayrollSnapshot ||--o{ PayrollSnapshotLine : "lines"
```

---

## 2. Core Proposed Entities

### 2.1 `Employee` & `EmployeeTransferRecord`
- **Identity & Org:** `id`, `code` (`EMP-*`), `fullName`, `nationalId`, `email`, `phone` (`countryCode` + `number`), `hireDate`, `jobTitle`, `branchId` (`BranchId`), `departmentId`, `teamId`, `isTeamLead`, `roleId`, `status` (`active | inactive | unlinked`).
- **Schedule:** `workMode` (`office | remote`), `workStart`, `workEnd`.
- **Compensation:** `currentCompensation: { baseSalary: Money; effectiveDate: string }`.
- **History:** `transferHistory: EmployeeTransferRecord[]` (`fromBranchId`, `toBranchId`, `fromDeptId`, `toDeptId`, `fromTeamId`, `toTeamId`, `effectiveAt`, `reason`).

### 2.2 `AttendanceRecord` & `ViolationRecord`
- **AttendanceRecord:** `id`, `employeeId`, `branchId`, `date`, `status` (`present | late | excused_absent | unexcused_absent | on_leave`), `checkInAt`, `checkOutAt`, `lateMinutes`, `workMode`, `excuseNote?`.
- **ViolationRecord:** `id`, `employeeId`, `branchId`, `monthKey`, `unresolvedCount`, `resolvedCount`, `streakDays` (`0..4`), `deductionStatus` (`none | active | cancelled`), `disciplinePoints`.

### 2.3 `LeaveRequest`, `LeavePolicy`, & `LeaveBalance`
- **LeaveRequest:** `id`, `personId`, `personKind` (`employee | teacher`), `branchId`, `leaveType` (`annual | sick | emergency | unpaid`), `startDate`, `endDate`, `daysCount`, `status` (`pending | approved | rejected | cancelled`), `substituteRequired`, `substituteAssigned`.
- **LeavePolicy (Versioned):** `id`, `leaveType`, `salaryEffect` (`{ mode: "unset" | "none" | "full" } | { mode: "partial"; percent: number }`), `effectiveFrom`, `effectiveTo`.
- **LeaveBalance:** `id`, `employeeId`, `leaveType`, `year`, `entitledDays`, `usedDays`.

### 2.4 `PayrollPeriod`, `PayrollAdjustment`, & `PayrollSnapshot`
- **PayrollPeriod:** `id`, `label`, `startDate`, `endDate`, `status` (`draft | approved | locked`), `approvedBy?`, `approvedAt?`.
- **PayrollAdjustment (`hr_action`):** `id`, `periodId`, `employeeId`, `branchId`, `type` (`bonus | deduction | other`), `amount: Money`, `reason`, `createdAt`, `createdBy`.
- **PayrollSnapshot:** `id`, `periodId`, `branchId`, `personId`, `personKind` (`employee | teacher`), `currencyCode`, `fxSnapshot?: FxSnapshot` (if reporting equivalent is needed), `lines: PayrollSnapshotLine[]` (`base | class_pay | bonus | deduction | leave_effect`).

### 2.5 `AdvanceRequest`
- `id`, `employeeId`, `branchId`, `requestedAmount: Money`, `installmentMonths` (`1..6`), `monthlyInstallment: Money`, `reason`, `status` (`new | review | accounting | approved | rejected | received`), `eligibilityChecks` (`probationPassed`, `noDisciplinaryPenalties`, `withinSalaryCap`), `auditTrail`.

### 2.6 `Teacher`, `TeacherContract`, `TeacherSessionEvent`, & `SubstituteAssignment`
- **Teacher:** `id`, `code` (`TCH-*`), `name`, `specialty`, `branchId`, `status` (`active | inactive`). *(Unified with Academics teacher identity.)*
- **TeacherContract:** `id`, `teacherId`, `model` (`fixed | percentage | fixed_plus_percentage`), `fixedAmount?: Money`, `percentage?: number`, `currencyCode`, `effectiveFrom`, `effectiveTo`.
- **TeacherSessionEvent:** `id`, `teacherId`, `branchId`, `type` (`absent | late | left_early`), `sessionTitle`, `scheduledAt`, `noticeGivenAt`, `minutesLate?`, `classValue: Money`, `approvedBy?`.
- **SubstituteAssignment:** `id`, `branchId`, `sessionTitle`, `scheduledAt`, `originalTeacherId`, `substituteTeacherId`, `selectedBy`, `actualMinutes`, `hrApprovedBy?`.

### 2.7 `EvaluationRecord`, `StaffTask`, & `DailyReport`
- **EvaluationRecord:** `id`, `employeeId`, `branchId`, `cycleId`, `pillarScores` (`attendance`, `dailyReports`, `tasks`, `discipline`), `weightedTotal`, `recommendation` (`retain_reward | retain | probation_pip | terminate_remove`), `decisionStatus`.
- **StaffTask:** `id`, `code`, `title`, `assigneeIds`, `branchId`, `departmentId`, `dueAt`, `status` (`new | in_progress | overdue | completed`), `governanceAction?` (`compensatory | violation | deduction`).
- **DailyReport:** `id`, `employeeId`, `branchId`, `reportDate`, `submittedAt`, `progressPercent`, `status` (`received | late | not_sent | review`), `hrAuditNote?`.
