# People & HR Functional Inventory — Human Raising Academy Admin V2

**Status:** Phase 1 Discovery (Directly Verified Against Legacy Source)  
**Legacy Scope:** `17` routes (`45` source files) under `d:\human-raising-academy-v2\app\admin\(panel)\hr\`  
**Rule:** Preserves 100% of verified legacy functionality, classifies every feature (`Verified Working` | `Existing but Unwired` | `Proposed for V2` | `Unresolved`), and does not treat unwired UI buttons as confirmed business rules.

---

## 0. 17-Route Direct Source Inspection Matrix

| # | Legacy Route | Inspected Source Files | Verification Status |
|---|---|---|---|
| 1 | `/admin/hr` | `hr/page.tsx` | Verified Directly in Source |
| 2 | `/admin/hr/dashboard` | `hr/dashboard/page.tsx`, `data.ts` | Verified Directly in Source |
| 3 | `/admin/hr/employees` | `hr/employees/Employees-view.tsx`, `page.tsx`, `data.ts` | Verified Directly in Source |
| 4 | `/admin/hr/add-employees/new` | `hr/add-employees/new/data.ts`, `employee-form.tsx`, `page.tsx` | Verified Directly in Source |
| 5 | `/admin/hr/employees/[id]` | `hr/employees/[id]/employee-profile-view.tsx`, `employee-profile-shell.tsx`, `page.tsx`, `profile-data.ts` | Verified Directly in Source |
| 6 | `/admin/hr/employees/[id]/edit` | `hr/employees/[id]/edit/page.tsx` | Verified Directly in Source |
| 7 | `/admin/hr/employees/[id]/documents` | `hr/employees/[id]/documents/page.tsx` | Verified Directly in Source |
| 8 | `/admin/hr/attendance` | `hr/attendance/attendance-content.tsx`, `page.tsx`, `data.ts` | Verified Directly in Source |
| 9 | `/admin/hr/leave-requests` | `hr/leave-requests/leave-requests-view.tsx`, `page.tsx`, `data.ts` | Verified Directly in Source |
| 10 | `/admin/hr/leave-policies` | `hr/leave-policies/data.ts`, `leave-policies-view.tsx`, `page.tsx` | Verified Directly in Source |
| 11 | `/admin/hr/payroll` | `hr/payroll/data.ts`, `payroll-view.tsx`, `page.tsx` | Verified Directly in Source |
| 12 | `/admin/hr/deductions-bonuses` | `hr/deductions-bonuses/deductions-bonuses-view.tsx`, `page.tsx`, `data.ts` | Verified Directly in Source |
| 13 | `/admin/hr/advance-requests` | `hr/advance-requests/advance-requests-view.tsx`, `data.ts`, `page.tsx` | Verified Directly in Source |
| 14 | `/admin/hr/employee-evaluations` | `hr/employee-evaluations/employee-evaluations-view.tsx`, `page.tsx`, `data.ts` | Verified Directly in Source |
| 15 | `/admin/hr/violations` | `hr/violations/data.ts`, `violations-content.tsx`, `page.tsx` | Verified Directly in Source |
| 16 | `/admin/hr/tasks-daily-reports` | `hr/tasks-daily-reports/data.ts`, `tasks-daily-reports-view.tsx`, `page.tsx` | Verified Directly in Source |
| 17 | `/admin/hr/teachers-hr` | `hr/teachers-hr/teachers-hr-view.tsx`, `data.ts`, `page.tsx` | Verified Directly in Source |

---

## 0.1 Functional Status Classification (Legacy vs. V2)

| Classification | Examples Observed in Legacy HR | Treatment in V2 |
|---|---|---|
| **Verified Working** (local/URL state in legacy) | Employees filters/pagination/CSV export/CEO lock; Add Employee 5-section form & transfer tool; Employee `[id]` 5 tabs & Edit/Documents modals; Attendance URL date/filters; Leave Requests single & bulk `اعتماد`/`رفض`; Leave Policies versioned policy & inline balance edit; Payroll period `اعتماد الفترة` freeze; Deductions-Bonuses `ActionDialog` (draft-only); Advances 3-item checklist & `إرسال للحسابات` lock; Evaluations 4-pillar weights/decisions/CSV; Violations threshold/streak display; Tasks & Daily Reports assignment/audit/overdue modal/CSV; Teacher Affairs contracts, session events (`>=60m` notice, `>=65m` late), substitutes (`<=120m`). | Preserve 100% of verified behavior. |
| **Existing but Unwired** (UI placeholder only; **NOT** treated as confirmed business rules) | • `dashboard`: Pending leave Approve/Reject buttons & `إلغاء الخصم` button.<br>• `attendance`: `FilePlus` (`تسجيل عذر`) button.<br>• `leave-requests`: Row `Eye` details button & `تصدير السجل` button.<br>• `payroll`: `تصدير كشف الرواتب` button.<br>• `deductions-bonuses`: `تصدير الكشف` button.<br>• `violations`: `إلغاء الخصم` button (and `اضافه موظف جديد` copy-paste header typo). | Documented as unwired; requires business confirmation in `HR_OPEN_QUESTIONS.md` before wiring. |
| **Proposed for V2** | Consolidating 17 routes into 9 Sidebar screens + 2 sub-pages + 2 modal states; fixing broken `/admin/dashbord/hr*` links; unifying `Branch` & `Money`/`FxSnapshot` across all HR screens; wiring `ServiceRegistry` ports & `<PermissionGate>` visibility. | Subject to Phase 1 approval. |
| **Unresolved** | Canonical branch catalog; `leave-policies` `salaryEffect` defaults (`mode: "unset"`); `payroll` sign convention & fixed-teacher disbursement path; exact deduction amount at `MAX_UNRESOLVED = 3`; required fields/audit notes for unwired buttons. | Must not be invented; tracked in `HR_OPEN_QUESTIONS.md`. |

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
