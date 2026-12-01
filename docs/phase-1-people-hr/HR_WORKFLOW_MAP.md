# People & HR Workflow Map — Human Raising Academy Admin V2

**Status:** Phase 1 Discovery (Verified against Legacy Source & `FEATURE_DEPENDENCY_MAP.md`)

---

## 1. Cross-Module & Cross-Department Dependency Diagram

```mermaid
flowchart LR
    ATT["Attendance & Violations"] --> EVAL["Performance Evaluations"]
    ATT --> PAY["Payroll & Adjustments"]
    LEAVE["Leaves & Policies"] --> PAY
    LEAVE -- "Teacher Leave Approved" --> ACAD["Academics (Phase 2): Assign Substitute"]
    ACAD -- "Substitute Assignment" --> TCH["Teacher Affairs"]
    TCH -- "Approved Subs & Session Events" --> PAY
    TASKS["Tasks & Daily Reports"] -- "Overdue Deduction Proposal" --> FIN_DUAL["Finance + HR Dual Approval (Phase 3)"]
    ADV["Employee Advances (HR)"] -- "Forward to Accounting (locks HR edits)" --> FIN_ADV["Finance Employee Advances (Phase 3)"]
    FIN_ADV -- "Treasury Approved / Cash Handover" --> ADV
    PAY -- "Approved Payroll Snapshot (Percentage Teachers)" --> FIN_PAY["Finance Payroll Dues (Phase 3)"]
```

---

## 2. Core HR Workflows & State Transitions

### 2.1 Employee Onboarding, Transfer & Status Lifecycle
- **Screens:** `/admin/people/employees`, `/employees/new`, `/employees/[id]`
- **States:** `active` ↔ `inactive` (manual HR toggle, **blocked for `ceo`**); `unlinked` (system-flagged incomplete account, not a manual HR choice).
- **Transfer Workflow:** Updating `branchId`, `departmentId`, or `teamId` appends an immutable entry to `transferHistory`.

### 2.2 Attendance → Violations → Correction Streak → Payroll
- **Screens:** `/admin/people/attendance`, `/admin/people/performance?tab=violations`, `/admin/people/payroll`
- **Verified Legacy Flow:**
  1. Late/absent check-ins appear in Attendance (HR can record an excused absence via `تسجيل عذر` — currently unwired in legacy).
  2. Unresolved attendance violations accumulate per month.
  3. **Threshold Rule:** `unresolved >= 3` (`MAX_UNRESOLVED = 3`) triggers an automatic salary deduction (`deduction: "active"`). HR may reverse it (`deduction: "cancelled"` via `إلغاء الخصم`).
  4. **Correction Streak Rule:** `4` consecutive days arriving `1` hour early (`STREAK_DAYS = 4`) resolves `1` violation.
  5. Compliant employees earn `+1` discipline point per month.

### 2.3 Leave Requests & Policy Effect
- **Screens:** `/admin/people/leaves` (`requests` + `policies`)
- **States:** `pending` → `approved` | `rejected` | `cancelled`.
- **Cross-Module Impact:**
  - Approved leave updates `leave_balance.used` and generates a signed `leave_effect` line in `payroll` according to the active versioned `leave_policy` (`unset | none | partial | full`).
  - If `person.kind === "teacher"`, approved leave flags **Academics** (`Needs Substitute`).

### 2.4 Teacher Affairs (Contracts, Session Events, Substitutes)
- **Screens:** `/admin/people/teacher-affairs` ↔ Academics ↔ `/admin/people/payroll` ↔ Finance
- **Verified Legacy Rules:**
  - **Contracts:** Versioned (`effectiveFrom`, `effectiveTo: null` = active) with model `fixed | percentage | fixed_plus_percentage`.
  - **Session Events (`absent | late | left_early`):**
    - Notice `>= 60` minutes before `scheduledAt` → `0` deduction; otherwise full `classValue` deduction upon HR approval (`approvedBy`).
    - `late >= 65` minutes → treated as absence (triggers substitute); `<= 64` minutes → teacher may continue.
  - **Substitutes:** Assigned in Academics (`selectedBy`), approved by HR (`hrApprovedBy`), `actualMinutes` capped at `120` minutes.
  - Approved events & substitutes feed `teacher_class_entitlement` and monthly `payroll_snapshot`.

### 2.5 Monthly Payroll Period & Adjustments
- **Screens:** `/admin/people/payroll` (`payroll` + `adjustments`) → Finance (`/admin/finance/payroll-dues`)
- **States:** `draft` → `approved` → `locked`.
- **Rules:**
  - Adjustments (`bonus | deduction | other`) can only be added while `period.status === "draft"`.
  - `net = gross (base + class_pay) + bonuses - deductions + leave_effect` (where `leave_effect` is signed).
  - Freezing/approving locks edits and produces immutable `payroll_snapshot` lines per `(period, person, currency)` without cross-currency conversion.

### 2.6 Employee Salary Advances (HR ↔ Finance Handoff)
- **Screens:** `/admin/people/advances` → Finance `/admin/finance/employee-advances`
- **States:** `new` → `review` → `accounting` (forwarded to Finance; **locks HR edits**) → `approved` | `rejected` → `received` (cash handed over).
- **Verified Pre-Screening Rules:** Probation passed, no active disciplinary penalties, requested amount `<= 50%` of net/base salary, max `6` months installments.

### 2.7 Tasks, Daily Reports & Overdue Governance
- **Screens:** `/admin/people/tasks-reports`
- **Task States:** `new` → `in_progress` → `overdue` | `completed`.
- **Report States:** `received` | `late` | `not_sent` | `review` (HR adds `hrAuditNote` to approve or request clarification).
- **Overdue Governance Actions:** `compensatory` (assign makeup task) | `violation` (discipline points) | `deduction` (proposal explicitly requiring **both HR and Finance approval**).
