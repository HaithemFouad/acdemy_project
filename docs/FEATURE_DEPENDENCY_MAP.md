# Feature Dependency Map — Human Raising Academy Admin

This document maps module relationships, shared domain entities, and cross-department handoffs observed across the 45 legacy admin routes (plus the Guardian/Student portals for context).

---

## 1. Cross-Department Dependency Matrix

```mermaid
flowchart LR
    TECH["Academics & Technical (8 routes)"]
    HR["People & HR (17 routes)"]
    FIN["Finance & Accounting (8 routes)"]
    CS["Customer Service (12 routes)"]
    PORTALS["Guardian & Student Portals (Out of Admin V2 Scope)"]

    HR -- "1. Teacher Contracts & Approved Payroll Snapshots" --> FIN
    HR -- "2. Pre-screened Employee Advances (لدى الحسابات)" --> FIN
    FIN -- "3. Treasury Liquidity Confirmation & Cash Handoff" --> HR
    FIN -- "4. Expired Subscription Escalations (تم التحويل لـ CS)" --> CS
    HR -- "5. Teacher Leave Approvals (Needs Substitute)" --> TECH
    TECH -- "6. Substitute Assignments (substitute_assignment)" --> HR
    TECH -- "7. Session Hours & Class Entitlements" --> HR
    PORTALS -- "8. Enrollments, Payments, Wallet Top-ups, Refunds" --> FIN
    PORTALS -- "9. Waitlist & Schedule Requests" --> TECH
    CS -- "10. Parent Follow-up Outcomes & Callbacks (No Financial Approval)" --> FIN
    CS -- "11. Absence / Reschedule Coordination" --> TECH
```

---

## 2. Detailed Cross-Module Handoffs & Governance Boundaries

### 2.1 HR ↔ Finance & Accounting
1. **Employee Salary Advances (`advance-requests` ↔ `employee-loans`):**
   - **HR (`/admin/hr/advance-requests`):** Pre-screens employee requests against 3 eligibility checks (probation passed, no disciplinary penalties, `<= 50%` net salary cap, max 6 months). Once verified, HR clicks `إرسال للحسابات`, locking HR edits (`status: "accounting"`).
   - **Finance (`/admin/finance/employee-loans`):** Reviews HR-forwarded requests against live treasury balance (`312,450 EGP`). Accountants **cannot edit** the requested amount. On approval, treasury balance decreases and HR is notified to execute physical/cash handover (`received`).
2. **Teacher Payroll & Dues (`payroll`, `teachers-hr`, `deductions-bonuses` ↔ `salaries-and-dues`):**
   - **HR (`/admin/hr/teachers-hr`, `/admin/hr/deductions-bonuses`, `/admin/hr/payroll`):** Owns versioned teacher contracts (`fixed`, `percentage`, `fixed_plus_percentage`), session event deductions (`absent`, `late`, `left_early`), substitute approvals, HR bonuses/deductions (`hr_action`), and leave salary effects (`leave_policy`). HR freezes and approves the monthly `payroll_snapshot`.
   - **Finance (`/admin/finance/salaries-and-dues`):** Consumes HR-approved **Percentage-Only** teacher payroll. Accountants **cannot edit** HR-approved figures (can only trigger `طلب مراجعة من HR`). Finance validates `bankComplete`, generates bank transfer CSV (`Prepared`), and records actual bank disbursement (`Paid`).
3. **Overdue Task Deductions (`tasks-daily-reports` → Finance):**
   - When an employee misses tasks/daily reports, HR's Overdue Governance modal includes a `deduction` proposal option explicitly noted as requiring **both HR and Finance approval**.

### 2.2 HR ↔ Technical / Academics
1. **Teacher Leave & Substitute Assignment (`leave-requests`, `teachers-hr` ↔ `teachers`, `schedules`):**
   - **HR (`/admin/hr/leave-requests`):** Approves/rejects leave requests for `person.kind === "teacher"`.
   - **Technical (`/admin/technical/teachers`, `/admin/technical/schedules`):** Assigns a substitute teacher (`substitute_assignment`) and updates Zoom Bridge assignments.
   - **HR (`/admin/hr/teachers-hr`):** Reviews and approves submitted substitute records (`اعتماد البديل`, capped at `120` minutes) so hours flow into `teacher_class_entitlement` and monthly payroll.
2. **Governance Boundary:** Technical explicitly blocks financial/accounting actions (`العمليات المالية والمحاسبية محظورة تماماً على هذه المنصة`).

### 2.3 Finance ↔ Customer Service
1. **Expired Subscription Renewals (`subscriptions` → `follow-up-cases` / `callbacks`):**
   - **Finance (`/admin/finance/subscriptions`):** Tracks the monthly renewal window (`27th` to `2nd`/`3rd`). When `status === "expired"`, Finance clicks `إرسال إلى خدمة العملاء` (`sentToCs: true`, `"تم التحويل لـ CS"`).
   - **Customer Service (`dashboard`, `follow-up-cases`, `team-lead`, `workspace`):** Handles friendly parent follow-up (`payment`, `overdue_payment`) and logs outcomes.
2. **Strict Separation of Duties (Governance):**
   - Every CS route (`dashboard`, `workspace`, `my-tasks`, `follow-up-cases`, `callbacks`, `team-lead`, `communication-log`, `reports-log`) explicitly states CS **cannot** approve bank transfers, confirm payments, process refunds, or modify subscription permissions—those belong exclusively to Finance.

### 2.4 Guardian & Student Portals ↔ Admin Modules (External Boundary)
- **Guardian Enrollment (`app/Guardian/dashboard/enroll`):** Produces new student registrations, course/schedule selections, and initial payment submissions.
- **Guardian Payments & Wallet (`app/Guardian/dashboard/(portal)/payments`, `wallet`):** Feeds Finance's `payment-management` (including proxy payments & receipts), `wallet-management` (Family Shared Balance), and `refund-requests`.
- **Technical Waitlists & Groups (`waitlists`, `groups/new`):** Operational placement ("تسكين") of enrolled/waitlisted students into active cohorts.

---

## 3. Shared Domain Entities

| Entity | Primary Owner | Consuming Modules | Key Identifiers / Fields Observed in Code |
|---|---|---|---|
| **Employee / Staff** | HR (`employees`, `add-employees/new`) | HR (all), CS (`cs-team`, `team-lead`, `case-distribution`), Finance (`employee-loans`), Technical (`dashboard` supervisors) | `id`, `code`, `fullName`, `nationalId`, `branchId`, `departmentId`, `teamId`, `role` (`RoleCode`), `workMode`, `status` |
| **Teacher** | Shared: HR (`teachers-hr`) & Technical (`teachers`) | HR (`leave-requests`, `payroll`), Technical (`groups`, `schedules`, `dashboard`), Finance (`salaries-and-dues`) | `code`, `name`, `track`, `contractModel` (`fixed \| percentage \| fixed_plus_percentage`), `workloadHours`, `zoomBridge`, `bankComplete` |
| **Student** | Academics / Guardian Portal | Technical (`groups/new`, `waitlists`), Finance (`subscriptions`, `payment-management`, `refund-requests`, `wallet-management`), CS (`follow-up-cases`, `communication-log`, `my-tasks`) | `studentCode` (`STU-*`), `name`, `grade`, `courseLevel`, `enrolledGroup` |
| **Guardian / Parent** | Guardian Portal | Finance (`payment-management`, `wallet-management`, `refund-requests`, `subscriptions`), CS (all case/task/callback/log screens), Technical (`waitlists`) | `parentName`, `parentPhone`, `parentCode` (`PRC-**-**31` masked), `walletId` (`WAL-*`) |
| **Course / Track & Group** | Technical (`courses`, `groups`) | Technical (`schedules`, `waitlists`, `dashboard`), Finance (`subscriptions`, `refund-requests`) | `courseCode`, `trackKey`, `groupCode` (`GRP-*`), `capacity`, `enrolled`, `zoomBridge`, `drivePath` |
| **Subscription** | Finance (`subscriptions`) | Finance (`payment-management`, `refund-requests`), CS (`follow-up-cases`, `my-tasks`) | `subscriptionId`, `trackTitle`, `cycleStart`, `renewalWindow`, `windowStatus`, `sentToCs` |
| **Payment & Receipt** | Finance (`payment-management`) | Finance (`dashboard`, `wallet-management`, `refund-requests`), CS (`reports-log`, `communication-log` read-only refs) | `paymentCode`, `method`, `requiredAmount`, `paidAmount`, `overpayment`, `bankReferenceCode`, `status`, `tempApproval` |
| **Follow-up Case & Task** | CS (`follow-up-cases`, `team-lead`) | CS (`dashboard`, `case-distribution`, `workspace`, `my-tasks`, `callbacks`, `qa-evaluation`, `reports-log`) | `caseId` (`CS-#*`), `taskId` (`TSK-*`), `callbackId` (`CB-*`), `category`, `status`, `agentName`, `timeline` |
| **Payroll Period & Snapshot** | HR (`payroll`) | HR (`deductions-bonuses`, `teachers-hr`), Finance (`salaries-and-dues`) | `periodId`, `status` (`draft \| approved \| locked`), `currency` (`EGP \| SAR \| USD`), `lines` |
