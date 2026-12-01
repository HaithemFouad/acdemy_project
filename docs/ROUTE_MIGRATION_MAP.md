# Route Migration Map — Human Raising Academy Admin V2

**Policy:** Preserve 100% of legacy business functions while merging duplicate/overlapping screens into a cohesive Information Architecture (IA). Keep legacy route compatibility via Next.js redirects where applicable.

---

## 1. Auth & Root Entry

| Legacy Route | Proposed V2 Route | Action / Merge Destination | Redirect Requirement | Features That Must Be Preserved |
|---|---|---|---|---|
| `/admin/login` | `/admin/login` | Keep (rebuild with real auth) | None | Username/email + password login, show/hide password, remember-me duration, forgot-password flow, role-aware post-login redirect (fix legacy `/admin/dashbord/hr` typo). |
| *(New)* | `/admin/overview` | New Executive Overview | Default landing for Executive/Admin roles | Academy-wide KPIs, cross-department alerts, pending approvals summary (per `legacy-project-map.json`). |

---

## 2. Technical / Academics (`8` Legacy Routes → `6` V2 Routes)

| Legacy Route | Proposed V2 Route | Merge / Status | Redirect Requirement | Features That Must Be Preserved |
|---|---|---|---|---|
| `/admin/technical` | `/admin/academics` | Index redirect | Redirect `/admin/technical` → `/admin/academics/dashboard` | Entry point redirect. |
| `/admin/technical/dashboard` | `/admin/academics/dashboard` | 1:1 Migrate | Permanent redirect `/admin/technical/dashboard` → `/admin/academics/dashboard` | 8 operational KPIs, Technical Lead vs Assist role-scope view, Live Sessions datagrid, Zoom Pool nodes & storage monitor, Activity feed, live sync, urgent makeup session scheduling modal. |
| `/admin/technical/courses` | `/admin/academics/courses` | 1:1 Migrate | Permanent redirect `/admin/technical/courses` → `/admin/academics/courses` | 4 KPIs, track tabs, level/age/status filters, grid/list toggle, course spec cards, Google Drive sync/governance metrics, Quality Standards checklist drawer, Add Course modal. |
| `/admin/technical/teachers` | `/admin/academics/teachers` | 1:1 Migrate | Permanent redirect `/admin/technical/teachers` → `/admin/academics/teachers` | 5 KPIs, urgent substitution dispatch card (`Approve & Update Zoom` / `Change Candidate`), track/status/contract filters, workload & Zoom bridge table, Add Teacher modal, readiness export. |
| `/admin/technical/groups` | `/admin/academics/groups` | 1:1 Migrate | Permanent redirect `/admin/technical/groups` → `/admin/academics/groups` | 4 KPIs, table/grid toggle, course/teacher/level/status filters, capacity & over-capacity alert handling, Zoom/Drive diagnostics, export. |
| `/admin/technical/groups/new` | `/admin/academics/groups/new` | Keep as dedicated sub-route (or wizard route) | Permanent redirect `/admin/technical/groups/new` → `/admin/academics/groups/new` | 6-step Cohort Creation & Placement Wizard: (1) Course/Level/Term, (2) Teacher + substitute toggle, (3) Capacity/Schedule/Zoom, (4) Single & Bulk Student Placement from waitlist/transfer/placement, (5) Curriculum Units & Drive, (6) Review & Launch. |
| `/admin/technical/schedules` | `/admin/academics/schedules` | 1:1 Migrate | Permanent redirect `/admin/technical/schedules` → `/admin/academics/schedules` | 5 KPIs, teacher/Zoom conflict detection banner, weekly calendar matrix (Sat–Fri), track/teacher/search/status filters, Upcoming Sessions table, Notification Audit log & CSV export, Create New Session modal. |
| `/admin/technical/waitlists` | `/admin/academics/waitlists` | 1:1 Migrate (`/admin/academics/waitlists` or `registrations`) | Permanent redirect `/admin/technical/waitlists` → `/admin/academics/waitlists` | 6 KPIs, AI Smart Clusters grid (sortable, student pills), 6-step Group Proposal Wizard, Parent Confirmation tracker (WhatsApp/Email), Waitlist Roster table + Student Inspection Drawer, New Waitlist Request modal. |

---

## 3. People & HR (`17` Legacy Routes → `10` V2 Routes)

| Legacy Route | Proposed V2 Route | Merge / Status | Redirect Requirement | Features That Must Be Preserved |
|---|---|---|---|---|
| `/admin/hr` | `/admin/people` | Index redirect | Redirect `/admin/hr` → `/admin/people/dashboard` | Entry point redirect. |
| `/admin/hr/dashboard` | `/admin/people/dashboard` | 1:1 Migrate | Permanent redirect `/admin/hr/dashboard` → `/admin/people/dashboard` | 5 KPIs, Today's Attendance Donut (office vs remote), Payroll status & multi-currency totals, Pending Leave Requests quick-action table, Open Violations threshold monitor. |
| `/admin/hr/employees` | `/admin/people/employees` | **Merge** with `add-employees/new` (or keep `/new` sub-route) | Permanent redirect `/admin/hr/employees` → `/admin/people/employees` | 4 KPIs, dept breakdown, recent hires, incomplete-data alerts (`noTeam`, `noRole`, `unlinked`), status tabs, multi-filter, pagination, CEO lock protection, active/inactive toggle, CSV export. |
| `/admin/hr/add-employees/new` | `/admin/people/employees/new` (or drawer/tab in `employees`) | **Merge** into People Directory | Permanent redirect `/admin/hr/add-employees/new` → `/admin/people/employees/new` | 5-section onboarding form (Basic/Branch, Org/Team Lead creation & Employee Transfer tool, Schedule, Versioned Salary/Contract, Access Role excluding CEO). |
| `/admin/hr/employees/[id]` | `/admin/people/employees/[id]` | **Merge** `[id]`, `[id]/edit`, `[id]/documents` | Permanent redirect `/admin/hr/employees/[id]` → `/admin/people/employees/[id]` | 360° Employee Profile: 5 tabs (`overview`, `attendance`, `violations`, `leaves`, `finance`), 6 summary cards, contact/org/schedule/role-history sidebars, status toggle, Edit modal, Documents modal. |
| `/admin/hr/employees/[id]/edit` | `/admin/people/employees/[id]?modal=edit` | **Merged** into `[id]` | Redirect `/admin/hr/employees/[id]/edit` → `/admin/people/employees/[id]?modal=edit` | Inline Edit Profile form (9 fields) on employee profile. |
| `/admin/hr/employees/[id]/documents` | `/admin/people/employees/[id]?modal=documents` | **Merged** into `[id]` | Redirect `/admin/hr/employees/[id]/documents` → `/admin/people/employees/[id]?modal=documents` | Employee documents list & download modal on employee profile. |
| `/admin/hr/attendance` | `/admin/people/attendance` | 1:1 Migrate | Permanent redirect `/admin/hr/attendance` → `/admin/people/attendance` | 5 KPIs, URL-driven date switcher, search/dept/mode/status filters, attendance log table, HR Excused Absence action (`تسجيل عذر`), recent check-ins widget. |
| `/admin/hr/leave-requests` | `/admin/people/leaves` | **Merge** `leave-requests` + `leave-policies` (tabs) | Permanent redirect `/admin/hr/leave-requests` → `/admin/people/leaves` | 5 KPIs, status tabs, search/type/dept filters, bulk & single approve/reject, teacher substitute indicator, weekly leave strip, policy workflow guide, export. |
| `/admin/hr/leave-policies` | `/admin/people/leaves?tab=policies` | **Merged** into `leaves` | Redirect `/admin/hr/leave-policies` → `/admin/people/leaves?tab=policies` | Versioned salary-effect policies (`annual`, `sick`, `emergency`, `unpaid`; `none | partial | full`) + inline editable employee leave balances. |
| `/admin/hr/payroll` | `/admin/people/payroll` | **Merge** `payroll` + `deductions-bonuses` (tabs) | Permanent redirect `/admin/hr/payroll` → `/admin/people/payroll` | Period & currency selector (no cross-currency conversion), 5 KPIs, employee/teacher tabs, expandable `payroll_snapshot_line` breakdown, `net <= 0` alerts, Freeze/Approve period modal, export. |
| `/admin/hr/deductions-bonuses` | `/admin/people/payroll?tab=adjustments` | **Merged** into `payroll` | Redirect `/admin/hr/deductions-bonuses` → `/admin/people/payroll?tab=adjustments` | 4 KPIs, bonus/deduction/other ledger table, dept breakdown chart, Add Bonus/Deduction dialog (locked after period approval). |
| `/admin/hr/employee-evaluations` | `/admin/people/performance` | **Merge** `employee-evaluations` + `violations` (tabs) | Permanent redirect `/admin/hr/employee-evaluations` → `/admin/people/performance` | 4-pillar weighted engine (30/25/30/15) + live Weights Editor, 6 KPIs, Smart Recommendations spotlight, Evaluation Matrix, Dept Comparison, Policy tab, Decision Modal (Retain/PIP/Terminate), 360° Scorecard Drawer, batch approve, CSV export. |
| `/admin/hr/violations` | `/admin/people/performance?tab=violations` | **Merged** into `performance` | Redirect `/admin/hr/violations` → `/admin/people/performance?tab=violations` | 5 KPIs, `MAX_UNRESOLVED = 3` auto-deduction tracking, 4-day early-arrival correction streak (`StreakBar`), HR `إلغاء الخصم` reversal action, Discipline Points leaderboard. |
| `/admin/hr/tasks-daily-reports` | `/admin/people/tasks-reports` | 1:1 Migrate (report analytics also linked in `/admin/analytics`) | Permanent redirect `/admin/hr/tasks-daily-reports` → `/admin/people/tasks-reports` | 6 KPIs, Overdue Alert cards, 3 tabs (`reports`, `tasks`, `compliance`), Assign New Task modal (dept/team/multi-staff), View Daily Report modal, Overdue Governance modal (compensatory task / violation / deduction proposal), Task Drawer, CSV export. |
| `/admin/hr/teachers-hr` | `/admin/people/teacher-affairs` | 1:1 Migrate | Permanent redirect `/admin/hr/teachers-hr` → `/admin/people/teacher-affairs` | 4 KPIs, 4 tabs: Contracts (`fixed | percentage | fixed_plus_percentage` versioned dialog), Session Events (1h notice & 65m late=absence rules + approve deduction), Substitute Approvals (max 120m), Monthly Teacher Entitlements by currency. |
| `/admin/hr/advance-requests` | `/admin/people/advances` | 1:1 Migrate | Permanent redirect `/admin/hr/advance-requests` → `/admin/people/advances` | 6 KPIs, HR pre-screening checklist (probation, penalties, <=50% salary cap), Audit Trail drawer, Forward to Accounting (`accounting` lock), Policy Guide modal, CSV export. |

---

## 4. Finance & Accounting (`8` Legacy Routes → `7` V2 Routes)

> **Preservation Rule:** Do **not** merge distinct financial transaction types (`subscriptions`, `payments`, `proxy payments`, `temporary approvals`, `wallets`, `refunds`, `withdrawals`, `employee loans`, `payroll dues`) into a single generic ledger screen. Keep each domain distinct.

| Legacy Route | Proposed V2 Route | Merge / Status | Redirect Requirement | Features That Must Be Preserved |
|---|---|---|---|---|
| `/admin/finance` | `/admin/finance` | Index redirect | Redirect `/admin/finance` → `/admin/finance/dashboard` | Entry point redirect. |
| `/admin/finance/dashboard` | `/admin/finance/dashboard` | 1:1 Migrate | Permanent redirect (same path) | 4 KPI blocks (collected, under review, refunds, wallets, withdrawals), Daily/Weekly/Monthly flow chart, Liquidity Donut, Urgent Accountant Actions, Transactions table + `PaymentReviewModal`, CSV export. |
| `/admin/finance/subscriptions` | `/admin/finance/subscriptions` | 1:1 Migrate | Permanent redirect (same path) | 27th–2nd/3rd renewal window policy, 4 clickable KPIs, `new | renewed | pending | cs` tabs, track & window sub-filters, pagination, CS Transfer modal (`sentToCs`), Details modal. |
| `/admin/finance/payment-management` | `/admin/finance/payments` | 1:1 Migrate (**restore & redesign UX** for `TemporaryApprovalsTab` per ADR-003) | Permanent redirect `/admin/finance/payment-management` → `/admin/finance/payments` | **3 distinct tabs:** (1) *All Payments* (4 KPIs, method/status filters, batch bar, `PaymentReviewModal`, Approve/Reject/Receipt Lightbox, CSV export); (2) *Proxy Payments* (masked `Parent Code` & student initial, overpayment credited **only** to payer wallet, transient retry handling, audit log); (3) *Temporary Approvals* (`TemporaryApprovalsTab`: redesigned UX preserving 48h grant, 24h/48h extend with mandatory reason, history & expiration tracking). |
| `/admin/finance/wallet-management` | `/admin/finance/wallets` | 1:1 Migrate | Permanent redirect `/admin/finance/wallet-management` → `/admin/finance/wallets` | 4 KPIs, Family Shared Balance table (read-only balance, no manual edits), Details Drawer (Overview + Ledger tabs with `credit | debit | withdrawal | reversal`), Disable/Reactivate wallet modals, CSV export. |
| `/admin/finance/refund-requests` | `/admin/finance/refunds` | 1:1 Migrate | Permanent redirect `/admin/finance/refund-requests` → `/admin/finance/refunds` | 5 KPIs, `<30%` partial payment instant-refund exception banner, 3 tabs: *Subscription Refunds* (consumption formula audit, `Requested → Calculated → Scheduled → Executed`, print settlement notice), *Wallet Withdrawals* (permanent-exit & IBAN holder match check, 10–15 payout window), *Executed Log*. |
| `/admin/finance/employee-loans` | `/admin/finance/employee-advances` | 1:1 Migrate | Permanent redirect `/admin/finance/employee-loans` → `/admin/finance/employee-advances` | Live Treasury balance (`312,450 EGP`), 4 KPIs, `pending | approved | rejected` tabs, read-only HR-forwarded amounts, Approve (deducts treasury + notifies HR) / Reject liquidity confirmation modal. |
| `/admin/finance/salaries-and-dues` | `/admin/finance/payroll-dues` | 1:1 Migrate | Permanent redirect `/admin/finance/salaries-and-dues` → `/admin/finance/payroll-dues` | Percentage-only teacher payroll (read-only HR-approved figures + `طلب مراجعة من HR`), 6 KPIs, 14-col table, bank completeness guard (`!bankComplete` excluded), Excel transfer preview & CSV export (`Prepared`), Record Disbursement modal (`Paid`), History & Audit Log. |

---

## 5. Customer Service (`12` Legacy Routes → `8` V2 Routes)

| Legacy Route | Proposed V2 Route | Merge / Status | Redirect Requirement | Features That Must Be Preserved |
|---|---|---|---|---|
| `/admin/customer-service` | `/admin/customer-service` | Index redirect | Redirect `/admin/customer-service` → `/admin/customer-service/dashboard` | Entry point redirect. |
| `/admin/customer-service/dashboard` | `/admin/customer-service/dashboard` | 1:1 Migrate | Permanent redirect (same path) | 4 KPIs, `CASE_DISTRIBUTION` breakdown, `CS_TEAM_MEMBERS` workload list, recent cases table, Create Manual Ticket modal, Case Details modal, CSV export. |
| `/admin/customer-service/workspace` | `/admin/customer-service/workspace` | **Merge** `workspace` + `my-tasks` | Permanent redirect (same path) | Agent shift/attendance bar, live presence toggle (`available | break | in_call`), 5 task KPIs, Active Hero Task (`TSK-402`), Report Submission modal, New Assigned Tasks cards. |
| `/admin/customer-service/my-tasks` | `/admin/customer-service/workspace?tab=tasks` | **Merged** into `workspace` | Redirect `/admin/customer-service/my-tasks` → `/admin/customer-service/workspace?tab=tasks` | Full filterable/searchable tasks table, status tabs (`all | new | in_progress | waiting | completed | overdue`), Slide-over Execution Drawer with Team Lead directives, 5 execution/logging buttons, timeline. |
| `/admin/customer-service/follow-up-cases` | `/admin/customer-service/cases` | **Merge** `follow-up-cases` + `callbacks` (or keep `callbacks` as tab) | Permanent redirect `/admin/customer-service/follow-up-cases` → `/admin/customer-service/cases` | 4 KPIs, category/agent/status/date filters, split-view table + Inspector Panel (timeline, add note, reassign agent, close case), Create Case modal, CSV export. |
| `/admin/customer-service/callbacks` | `/admin/customer-service/cases?tab=callbacks` | **Merged** into `cases` | Redirect `/admin/customer-service/callbacks` → `/admin/customer-service/cases?tab=callbacks` | 5 KPIs + 5 smart notification indicators, 7-control filter bar, callbacks table, Daily Timeline sidebar (Overdue/Due/Upcoming), Slide-over Drawer (Details + Log Contact Result & Reschedule), New Callback modal. |
| `/admin/customer-service/case-distribution` | `/admin/customer-service/distribution` | 1:1 Migrate | Permanent redirect `/admin/customer-service/case-distribution` → `/admin/customer-service/distribution` | 4 KPIs, Auto-Distribution toggle & round-robin capacity preview, Manual multi-select assignment, Cases table (`all | unassigned | assigned`), single Reassign modal, Assignment History log. |
| `/admin/customer-service/cs-team` | `/admin/customer-service/team` | **Merge** `cs-team` + `team-lead` (tabs/role-aware) | Permanent redirect `/admin/customer-service/cs-team` → `/admin/customer-service/team` | 4 KPIs, `CAPACITY_BARS`, availability tabs, Team Directory table + Employee Profile Drawer (metrics, capacity gauge, toggle availability), Add Employee modal, CSV export. |
| `/admin/customer-service/team-lead` | `/admin/customer-service/team?tab=command` | **Merged** into `team` | Redirect `/admin/customer-service/team-lead` → `/admin/customer-service/team?tab=command` | 6 Shift Command KPIs, Operational Insights bar, Overdue Payment Follow-ups (4 sub-tabs), Live Team Status Matrix, Active Tasks Board, Create & Assign Task modal, Task Drawer, Completed Task Reports, Shift CSV export. |
| `/admin/customer-service/qa-evaluation` | `/admin/customer-service/qa` | 1:1 Migrate | Permanent redirect `/admin/customer-service/qa-evaluation` → `/admin/customer-service/qa` | 6 KPIs, Queue table + interactive 5-star weighted Rubric Drawer (`20/25/25/20/10%`) + Transcript tab, 3 SVG Analytics Charts, Staff QA Matrix, Appeals & Immutable Audit Log, CSV export. *(Fix legacy bug where `mainTab` didn't switch visible sections.)* |
| `/admin/customer-service/communication-log` | `/admin/customer-service/communications` | 1:1 Migrate | Permanent redirect `/admin/customer-service/communication-log` → `/admin/customer-service/communications` | 360° Parent Timeline, parent search + recent chips, channel tabs, Related Students/Cases/Tasks/Callbacks sidebar, Governance Box (`POL-CS-2024`), Add Internal Note modal, WhatsApp Transcript Drawer, `window.print()`. |
| `/admin/customer-service/reports-log` | `/admin/customer-service/reports` | 1:1 Migrate (cross-linked in `/admin/analytics`) | Permanent redirect `/admin/customer-service/reports-log` → `/admin/customer-service/reports` | 4 KPIs, multi-filter audit table, Audit Drawer (Team Lead instructions, 3 timestamps, employee report + PDF, Legal Notice, 8-event `AUDIT_TIMELINE_EVENTS`), `window.print()`, CSV export. |

---

## 6. Consolidated V2 Sections (Deferred — Phase 5 Roadmap)

> **Approved Decision (ADR-005):** Implementation of `/admin/analytics` and `/admin/settings` is **deferred** until the four primary business modules (`Academics`, `People & HR`, `Finance`, `Customer Service`) are established. They remain on the long-term roadmap ([IMPLEMENTATION_ROADMAP.md](file:///d:/human-raising-academy-admin-v2/docs/migration/IMPLEMENTATION_ROADMAP.md)).

| Proposed V2 Route | Source Legacy Routes | Status | Purpose |
|---|---|---|---|
| `/admin/analytics` | `/admin/hr/tasks-daily-reports`, `/admin/customer-service/reports-log` | **Deferred (Phase 5)** | Cross-department executive reporting (recomposed after the 4 core modules are established and reporting requirements are confirmed). |
| `/admin/settings` | `lib/navigation/roles.ts`, `app/admin/login` | **Deferred (Phase 5)** | Admin users, customizable RBAC roles & permissions matrix, branch & currency configuration, and system audit trail. |
