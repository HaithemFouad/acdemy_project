# People & HR Functional Inventory — Human Raising Academy Admin V2

**Status:** Phase 1 Discovery (Verified against Legacy Source & Audit Docs)  
**Legacy Scope:** `17` routes (`45` source files) under `d:\human-raising-academy-v2\app\admin\(panel)\hr\`  
**Rule:** Preserves 100% of verified legacy functionality, separates verified rules from unverified/ambiguous rules, and records all legacy bugs/unwired handlers.

---

## 1. Complete 17-Route Inventory

### 1.1 `/admin/hr` (Entry Redirect)
- **Files:** `hr/page.tsx`
- **Behavior:** Server-side `redirect("/admin/hr/dashboard")`.

### 1.2 `/admin/hr/dashboard`
- **Files:** `hr/dashboard/page.tsx`, `hr/dashboard/data.ts`
- **KPIs (5):** Present, Absent (excused/unexcused split), Late (with avg minutes), Pending Leaves, Open Violations (noting `VIOLATION_THRESHOLD = 3`).
- **Widgets & Tables:**
  - Attendance Donut (office vs. remote split).
  - Payroll Status card (`draft` / `مسودة`, multi-currency totals, link to `/admin/hr/payroll`).
  - Pending Leaves quick-action table (Approve/Reject buttons).
  - Open Violations list (`إلغاء الخصم` action button).
- **Legacy Bugs / Gaps:** Pending leave Approve/Reject buttons and `إلغاء الخصم` button have **no `onClick` handlers** (UI placeholders only).

### 1.3 `/admin/hr/employees`
- **Files:** `hr/employees/page.tsx`, `hr/employees/Employees-view.tsx`, `hr/employees/data.ts`
- **KPIs (4) & Side Panels (3):** Total, Active, Work Mode split, Recent Hires (30d); Dept breakdown, Recent hires, Incomplete Data Alerts (`noTeam`, `noRole`, `unlinked` with `مراجعة` quick-filter).
- **Filters & Table:** Tabs (`all | active | inactive | unlinked`), search `q`, `dept`, `team`, `role`, `mode`, reset, pagination (`8, 15, 30, 50`).
- **Row Actions:** View (`/admin/hr/employees/[id]`), Edit (`.../edit`, hidden for `ceo`), Documents (`.../documents`), Toggle Active/Inactive (locked for `ceo`; `"unlinked"` is not a manual HR choice).
- **Exports & Links:** CSV export (`employees.csv`), link to `/admin/hr/add-employees/new`.

### 1.4 `/admin/hr/add-employees/new`
- **Files:** `hr/add-employees/new/page.tsx`, `hr/add-employees/new/employee-form.tsx`, `hr/add-employees/new/data.ts`
- **5-Section Onboarding Form:**
  1. *Basic & Branch:* `fullName` (>=2 words), `nationalId` (14 digits), `branchId` (`cairo_main | damietta` in legacy), `countryCode` + `phone` (7–12 digits), `hireDate`, `jobTitle`, `email`.
  2. *Org & Transfers:* `departmentId`, `teamId`, computed `lead` (`team.lead_user_id`), inline **Create New Team Lead** box, `isTeamLead` subordinate assignment (`maxSubordinates`), inline **Employee Department/Branch Transfer Tool** maintaining `transferHistory`.
  3. *Schedule:* `workMode` (`office | remote`), `workStart`, `workEnd` (`hours > 0`).
  4. *Salary & Contract:* `baseSalary` (`> 0`), `currency` (`EGP | SAR | USD`), `effectiveDate`.
  5. *Access:* `role` (`ROLES` excluding `ceo`), `status` (`active | inactive`).

### 1.5 `/admin/hr/employees/[id]` (+ `/edit` and `/documents`) — 3 Routes
- **Files:** `[id]/page.tsx`, `[id]/employee-profile-shell.tsx`, `[id]/employee-profile-view.tsx`, `[id]/profile-data.ts`, `[id]/edit/page.tsx`, `[id]/documents/page.tsx`
- **Alias Routes:** `/edit` and `/documents` render `EmployeeProfileShell` with `initialModal="edit"` or `initialModal="documents"`.
- **RBAC Call Observed:** `can(ACTIVE_ROLE, "hr.employees", "edit")` (legacy stub returned `true` due to `ACTIVE_ROLE = null`).
- **5 Tabs & 6 Summary Cards:** `overview`, `attendance`, `violations`, `leaves`, `finance` covering Monthly Attendance, Violations Recovery (`2/3`), Discipline Points, Leave Balances (`annual`, `sick`, `emergency`), HR Ledger Operations, and Payroll Snapshot (linked to `/admin/hr/payroll`).
- **Modals:** Documents modal (document list + download trigger) and Edit Profile modal (9 editable fields).

### 1.6 `/admin/hr/attendance`
- **Files:** `hr/attendance/page.tsx`, `hr/attendance/attendance-content.tsx` (Server Component), `hr/attendance/data.ts`
- **KPIs (5):** Actual Attendance, Late, On Leave, Absent, Remote/Office split.
- **URL `searchParams` Filters:** Date switcher (`?date=YYYY-MM-DD`), GET form (`q`, `dept`, `mode`), status chips, URL pagination (`page`).
- **Table & Side Widget:** 8-column attendance log + 5 most recent check-ins widget.
- **Legacy Bugs / Gaps:** `FilePlus` (`تسجيل عذر`) button on unexcused absences has **no handler**.

### 1.7 `/admin/hr/leave-requests`
- **Files:** `hr/leave-requests/page.tsx`, `hr/leave-requests/leave-requests-view.tsx`, `hr/leave-requests/data.ts`
- **KPIs (5):** Pending, Approved Month, On Leave Today, Teachers Without Substitute, Rejected/Cancelled.
- **Filters & Table:** Status tabs (`all | pending | approved | rejected | cancelled`), `q`, `type` (`annual | sick | emergency | unpaid`), `dept`, reset.
- **Actions:** Bulk selection bar (`اعتماد المحدد`, `رفض المحدد`), row `اعتماد`/`رفض`, teacher substitute indicator, link to `/admin/hr/leave-policies`.
- **Legacy Bugs / Gaps:** Row `Eye` details button and `تصدير السجل` button have **no handlers**.

### 1.8 `/admin/hr/leave-policies`
- **Files:** `hr/leave-policies/page.tsx`, `hr/leave-policies/leave-policies-view.tsx`, `hr/leave-policies/data.ts`
- **Tabs (2):**
  1. *Policies:* 4 `PolicyCard`s (`annual`, `sick`, `emergency`, `unpaid`) with version history (`effectiveFrom`, `effectiveTo`) and `+ نسخة جديدة` inline form (`mode: unset | none | partial | full`, `percent`, `from > current.effectiveFrom`).
  2. *Balances:* Filters (`q`, `type`, `year`), table with inline editable `entitled` number input (`min={b.used}`).
- **Legacy Bugs / Gaps:** Back link points to `/admin/dashbord/hr/leave-requests` (broken `dashbord` typo).

### 1.9 `/admin/hr/payroll`
- **Files:** `hr/payroll/page.tsx`, `hr/payroll/payroll-view.tsx`, `hr/payroll/data.ts`
- **Header Controls:** `periodId` (`draft | approved | locked`), `cur` (`EGP | SAR | USD`, no cross-currency conversion), `اعتماد الفترة` (confirmation modal freezes period).
- **KPIs (5) & Table:** Gross (`base + class_pay`), Bonuses, Deductions, Leave Effect (signed), Net (`gross + bonuses - deductions + leaveEffect`). Tabs (`all | employee | teacher`), `q`, `dept`. Expandable rows show `payroll_snapshot_line` items (`hr_action`, `class_entitlement`, `leave_request`). Side alert for `net <= 0`.
- **Legacy Bugs / Gaps:** `تصدير كشف الرواتب` button has **no handler**.

### 1.10 `/admin/hr/deductions-bonuses`
- **Files:** `hr/deductions-bonuses/page.tsx`, `hr/deductions-bonuses/deductions-bonuses-view.tsx`, `hr/deductions-bonuses/data.ts`
- **KPIs (4):** Total Bonuses, Total Deductions, Net Impact, Payroll Period status.
- **Filters & Table:** `periodId`, `cur`, tabs (`all | bonus | deduction | other`), `q`, `dept`. Sticky bar links to `/admin/hr/payroll`.
- **Modal (`ActionDialog`):** `type`, `userId`, `amount`, `currency`, `reason` (min 3 chars) — locked once payroll period is approved/locked.
- **Legacy Bugs / Gaps:** `تصدير الكشف` button has **no handler**.

### 1.11 `/admin/hr/advance-requests`
- **Files:** `hr/advance-requests/page.tsx`, `hr/advance-requests/advance-requests-view.tsx`, `hr/advance-requests/data.ts`
- **KPIs (6):** Total, New, Under Review, At Accounting, Approved, Rejected.
- **Filters & Table:** `searchQuery`, `statusFilter` (`new | review | accounting | approved | rejected | received`), `deptFilter`, `sortMode`, quick tabs (`all | hr-action | accounting | approved`), CSV export (`advance-requests.csv`).
- **Drawer & Modals:** Slide-over drawer with 3-item HR eligibility checklist (probation passed, no disciplinary penalties, `<= 50%` net salary cap, max 6 months) + audit trail; Confirmation modal (`إرسال للحسابات` sets `status: "accounting"` and locks HR edits); Policy Guide modal.
- **Legacy Bugs / Gaps:** Currency hardcoded to `ر.س` (SAR) instead of multi-currency.

### 1.12 `/admin/hr/employee-evaluations`
- **Files:** `hr/employee-evaluations/page.tsx`, `hr/employee-evaluations/employee-evaluations-view.tsx`, `hr/employee-evaluations/data.ts`
- **4-Pillar Engine:** Attendance (`30%`), Daily Reports (`25%`), Tasks (`30%`), Discipline (`15%`) — customizable via **Weights Modal** (4 sliders with normalization).
- **KPIs (6) & Tabs (3):** `matrix` (Evaluation table + filters), `departments` (Department comparison), `policy` (scoring thresholds).
- **Modals & Drawer:** Decision Modal (`retain_reward`, `probation_pip`, `terminate_remove`), 360° Scorecard Drawer, Weights Modal, Batch Approve Recommendations, CSV export.
- **Legacy Bugs / Gaps:** Uses `riyadh`/`jeddah`/`remote` branches and hardcoded `ر.س`.

### 1.13 `/admin/hr/violations`
- **Files:** `hr/violations/page.tsx`, `hr/violations/violations-content.tsx` (Server Component), `hr/violations/data.ts`
- **Verified Rules:** `MAX_UNRESOLVED = 3` (triggers automatic deduction); `STREAK_DAYS = 4` (4 consecutive days arriving 1 hour early resolves 1 violation).
- **KPIs (5) & URL Filters:** Unresolved, At Threshold, Active Streaks, Resolved, Last Month Points (`+1` point per compliant employee). Tabs (`"" | threshold | streak | resolved`), GET form (`q`, `dept`, `month`).
- **Table & Sidebars:** 7-column table, Correction Streak guide, Top 3 Discipline Points.
- **Legacy Bugs / Gaps:** `إلغاء الخصم` button has **no handler**; sidebar header contains copy-paste typo `اضافه موظف جديد`.

### 1.14 `/admin/hr/tasks-daily-reports`
- **Files:** `hr/tasks-daily-reports/page.tsx`, `hr/tasks-daily-reports/tasks-daily-reports-view.tsx`, `hr/tasks-daily-reports/data.ts`
- **KPIs (6) & Tabs (3):** `reports` (Daily Reports table + filters), `tasks` (Staff Tasks table + status tabs `new | in_progress | overdue | completed`), `compliance` (Compliance table). Overdue Alert cards.
- **Modals & Drawer:** Assign New Task (dept/team/multi-staff), View Daily Report (`hrAuditNote`, approve/clarify), Overdue Governance (`compensatory` task | `violation` points | `deduction` proposal requiring both HR + Finance), Task Drawer, CSV export.
- **Legacy Bugs / Gaps:** Uses `riyadh`/`jeddah`/`remote` branches and hardcoded `ر.س`.

### 1.15 `/admin/hr/teachers-hr`
- **Files:** `hr/teachers-hr/page.tsx`, `hr/teachers-hr/teachers-hr-view.tsx`, `hr/teachers-hr/data.ts`
- **KPIs (4) & Tabs (4):**
  1. `teachers`: Versioned contracts (`fixed | percentage | fixed_plus_percentage`) + `ContractDialog`.
  2. `events`: Session events (`absent | late | left_early`). Verified rules: notice `>= 60` min => `0` deduction, else full `classValue`; `late >= 65` min => treated as absence (triggers substitute); `<= 64` min may continue.
  3. `subs`: Substitute approvals (`actualMinutes`, capped at `120` min).
  4. `pay`: Teacher class entitlements by currency (`EGP | SAR | USD`).
- **Legacy Bugs / Gaps:** Link `إجازات المدرسين المخططة` points to `/admin/dashbord/hr/leave-requests` (broken `dashbord` typo).
