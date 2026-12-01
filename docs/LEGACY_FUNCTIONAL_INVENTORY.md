# Legacy Functional Inventory — Human Raising Academy Admin

**Audit Scope:** Read-only functional audit of the legacy administration system in `d:\human-raising-academy-v2`.
**Total Admin Routes Verified:** 46 total (`45` panel routes under `app/admin/(panel)/` + `1` login route at `app/admin/login/page.tsx`).
**Department Breakdown:**
- Technical / Academics: `8` routes
- Human Resources (HR): `17` routes
- Finance & Accounting: `8` routes
- Customer Service (CS): `12` routes
- Admin Auth: `1` route (`/admin/login`)

---

## 1. Global Architecture & Cross-Cutting Observations

1. **Zero Backend / API / Persistence Layer:**
   - There are **no** `app/api/*` route handlers, no Server Actions, no `fetch()`/`axios` calls, and no database clients (`prisma`, `supabase`, etc.) anywhere in `app/admin/`, `components/admin/`, or `lib/`.
   - Every interactive view is a `"use client"` component (except `attendance-content.tsx` and `violations-content.tsx`, which are Server Components using `connection()` and URL `searchParams`) backed by hardcoded mock arrays in local `data.ts` files and React `useState`.
   - Changes made in one route (e.g., creating a case, approving a payment, adding an employee) do **not** persist across navigation or refresh.

2. **Authentication & RBAC State:**
   - `/admin/login` (`app/admin/login/page.tsx`) performs mock authentication: validates non-empty username/password, sets client cookie `hra_admin_role=admin`, and redirects to `/admin/dashbord/hr` (**broken typo route**; real route is `/admin/hr/dashboard`).
   - `middleware.ts` / `proxy.ts` does **not** exist; routes are completely unguarded.
   - `lib/navigation/roles.ts` defines `ROLES = {}` and `ACTIVE_ROLE = null`, making `can(ACTIVE_ROLE, ...)` return `true` for everything. Only `app/admin/(panel)/hr/employees/[id]/employee-profile-view.tsx` calls `can(ACTIVE_ROLE, "hr.employees", "edit")`.
   - `app/admin/(panel)/layout.tsx` renders `<Sidebar />` and `<Topbar name="سارة محمود" role="إدارة الموارد البشرية" />`. `Topbar` (`components/admin/topbar.tsx`) is static: its search input, notifications bell, activity history button, and profile dropdown have no handlers.

3. **Client-Side CSV Exports & Print:**
   - UTF-8 BOM (`\uFEFF`) CSV downloads via `Blob` + `URL.createObjectURL` exist in:
     - CS: `dashboard`, `follow-up-cases`, `cs-team`, `team-lead`, `qa-evaluation`, `reports-log`
     - Finance: `dashboard`, `payment-management`, `wallet-management`, `salaries-and-dues`
     - HR: `employees`, `advance-requests`, `employee-evaluations`, `tasks-daily-reports`
   - `window.print()` is used in CS `communication-log`, CS `reports-log`, and Finance `refund-requests` (settlement notice).
   - Several export buttons in HR (`leave-requests`, `payroll`, `deductions-bonuses`), Finance (`subscriptions`, `refund-requests`, `employee-loans`), and Technical (`teachers`, `groups`, `schedules`) are UI-only or trigger toasts without generating files.

4. **Static Pagination & Unwired Placeholders:**
   - Most pagination controls (`dashboard`, `follow-up-cases`, `cs-team`, `qa-evaluation`, `reports-log`, Finance `dashboard`, `payment-management`, HR `advance-requests`, Technical `teachers`, `groups`) are static UI or trigger toasts. Real client-side pagination exists in HR `employees` and Finance `subscriptions`, and URL-based pagination in HR `attendance`.

---

## 2. Shared Admin Shell & Auth (`/admin/login`, Layout)

| Route / File | Features, Forms, Actions & Dependencies |
|---|---|
| `/admin/login` (`app/admin/login/page.tsx`) | **Form:** `username` (text), `password` (password + show/hide toggle), `remember` (checkbox, 30d vs 8h cookie), `نسيت كلمة المرور؟` (`#forgot` anchor). **Validation:** non-empty `username` & `password`. **Submit:** sets `hra_admin_role=admin` cookie, clears legacy `role` cookie, navigates to `/admin/dashbord/hr` (broken). **Static data:** `ROLES` list (8 Arabic role labels) unused in submit. |
| `app/admin/(panel)/layout.tsx` | Wraps all 45 panel routes with `Sidebar` (`components/admin/sidebar.tsx`, driven by `NAV_SECTIONS` in `lib/navigation/config.ts`) and `Topbar` (`components/admin/topbar.tsx`). |

---

## 3. Technical / Academics Module (8 Routes)

> **Enrollment Note:** No parent/student self-enrollment flow exists in `app/admin/`. The 6-step enrollment wizard lives in `app/Guardian/dashboard/enroll/page.tsx`. In Technical, student placement ("تسكين") is handled operationally in `/admin/technical/groups/new` (Step 4) and `/admin/technical/waitlists`.

### 3.1 `/admin/technical`
- **File:** `app/admin/(panel)/technical/page.tsx` (`TechnicalRootPage`)
- **Behavior:** Server redirect to `/admin/technical/dashboard`.

### 3.2 `/admin/technical/dashboard`
- **Files:** `page.tsx`, `technical-dashboard-view.tsx`, `data.ts`
- **Role Toggle:** Interactive `roleView: "lead" | "assist"` banner; hides secondary row action (`ArrowLeftRight`/`MoreVertical`) when `assist`. Explicitly blocks financial/accounting ops.
- **KPIs (8):** Active Courses (`38`), Available Teachers (`46`), Active Groups (`84`), Today's Sessions (`28`), Pending Makeups (`7`), Forming Groups (`5`), Operational Alerts (`2`), Zoom Pool (`12/14`).
- **Filters & Search:** `searchQuery` (`title`, `teacherName`, `zoomAccount`, `supervisorName`), status tabs (`all`, `live`, `soon`, `completed`).
- **Tables & Panels:**
  - *Live Sessions Datagrid* (`LIVE_SESSIONS_ROWS`): Group/Course, Teacher (status tone), Time/Duration, Zoom Account & Capacity bar, Google Drive sync state, Assist Supervisor, Status, Actions (toast-only: `بدء وتثبيت`, `إرسال تذكير`, `فحص الموارد`, `دخول غرفة المشرف`, lead-only `ArrowLeftRight`). Static pagination (`1 of 6`).
  - *Activity Feed* (`ACTIVITY_FEED_ROWS`) & *Zoom Pool* (`ZOOM_POOL_NODES`, 8 nodes + `1.4 TB / 5.0 TB` storage bar).
- **Buttons & Modal:** `تحديث البيانات المباشرة` (450ms sync), `+ جدولة حصة تعويض عاجلة` modal (`makeupStudent` required, `makeupTeacher` select -> prepends `MK-URGENT` row).

### 3.3 `/admin/technical/courses`
- **Files:** `page.tsx`, `technical-courses-view.tsx`, `data.ts`
- **KPIs (4):** Approved Courses (`38+`), Tracks (`6`), Linked Groups (`84`), Enrolled Students (`896`).
- **Filters:** Track tabs (`all`, `programming`, `ai`, `robotics`, `math`, `design`), `searchQuery`, `levelFilter`, `ageFilter`, `statusFilter`, view toggle (`grid` | `list`).
- **Cards/List (`COURSES_DATA`):** Track, code, status, description, age/duration/specs, occupancy bar, Drive path, coordinator, groups count. Card footer buttons (`المجموعات`, `تعديل المنهج`, `MoreVertical`) have no handlers.
- **Governance & Modals:** `GOVERNANCE_METRICS` (4 progress bars) + PDF/Drive sync notice buttons; Quality Standards Drawer (`QUALITY_CHECKLIST`, 4 items); `+ إضافة كورس جديد` modal (9 fields, requires `newTitle`, prepends `CourseItem`).

### 3.4 `/admin/technical/teachers`
- **Files:** `page.tsx`, `technical-teachers-view.tsx`, `data.ts`
- **KPIs (5):** Total Teachers (`46+`), Available Reserve (`18`), Today's Sessions (`28`), Substitution Requests (`3`), Schedule Compliance (`98.2%`).
- **Urgent Substitution Card:** Hardcoded `Group PY-08` (`أ. سارة القحطاني` -> `م. فادي العلي`, `Bridge-04`), buttons `اعتماد الإنابة وتحديث Zoom فوراً` (updates local state) and `تعديل المرشح` (notice).
- **Filters & Table (`TEACHERS_ROSTER`):** Track tabs, `searchQuery`, `statusFilter` (`all | active | reserve | leave`), `contractFilter` (`all | full-time | part-time | guest`), reset. Table shows Teacher/Code, Track/Courses, Groups/Sessions, Weekly Workload %, Zoom Bridge status, Quick Actions (`CalendarDays`, `MoreVertical` unwired).
- **Modal:** `+ إضافة مدرس جديد` (6 fields, requires `newName`, prepends `TeacherRosterItem`).

### 3.5 `/admin/technical/groups`
- **Files:** `page.tsx`, `technical-groups-view.tsx`, `data.ts`
- **KPIs (4):** Total Groups (`84`), Active (`68`), Forming (`11`), Attention Needed (`5+2`).
- **Filters & Table/Grid (`STUDY_GROUPS_DATA`):** `searchQuery`, `viewMode` (`table` | `grid`), `courseFilter`, `teacherFilter`, `levelFilter`, `statusFilter`, reset. Row actions: `معالجة` (notice for over-capacity `grp-wb-401`), `Eye`/`Pencil`/`MoreVertical` (unwired), `UserPlus` link to `/admin/technical/groups/new`.
- **Header & Footer:** Export notice, `طلبات التحويل والانتظار` (sets `attention` filter), `+ إنشاء مجموعة جديدة` link, 3 bottom diagnostics cards (Zoom Bridge distribution, recordings sync, coordinator notification).

### 3.6 `/admin/technical/groups/new`
- **Files:** `page.tsx`, `create-group-wizard-view.tsx`, `data.ts`
- **6-Step Interactive Wizard:**
  1. *Course & Level:* `WIZARD_COURSES` (5 cards, auto-fills name/code), `WIZARD_LEVELS`, `selectedTerm`.
  2. *Assign Teacher:* `WIZARD_TEACHERS` (4 cards; `tch-120` disabled at 100% workload), `allowSubstitute` checkbox.
  3. *Group Setup:* `groupName`, `groupCode`, `maxCapacity` slider (`8..25`), `minThreshold` (`4..maxCapacity`), `selectedDays`, `startTime`, `sessionDuration`, `zoomBridge`.
  4. *Student Placement:* Capacity bar + dual-pane transfer between `ELIGIBLE_STUDENTS` (filtered by `all | waitlist | transfer | placement`, single & bulk enroll) and `INITIAL_ENROLLED_STUDENTS` (remove). Enforces `maxCapacity`.
  5. *Curriculum & Drive:* `CURRICULUM_UNITS` checkboxes, `driveFolderPath`, `autoSyncRecordings`, `includeQuizBank`.
  6. *Review & Launch:* Summary cards + `اعتماد وإطلاق الفوج الدراسي الآن` (shows launched confirmation screen).
- **Draft/Preview:** `حفظ وخروج مؤقت` / `حفظ كمسودة` (toasts), Step 6 preview modal.

### 3.7 `/admin/technical/schedules`
- **Files:** `page.tsx`, `technical-schedules-view.tsx`, `data.ts`
- **KPIs (5):** Today's Sessions (`32`), Live (`8`), Next 3 Hours (`10`), Postponed (`3`), Needs Technical Follow-up (`4`).
- **Conflict Banner:** Double-booking alert for `أ. حسام الدين سعيد` + `Zoom Host #03`; buttons `معالجة التعارض وتكليف بديل الآن` (toast) and `تفاصيل التعارض` (filters to `conflict`).
- **Calendar & Bottom Tabs:** Weekly static matrix (Sat–Fri x 4 time slots) + toolbar (`day | week | month` visual toggle, `trackFilter`, `teacherFilter`, `groupSearch`, `statusChip`). Bottom tabs: `upcoming` (`UPCOMING_SESSIONS` table) and `audit` (`NOTIFICATION_AUDIT_ROWS` table + CSV toast).
- **Modal (`+ إنشاء حصة جديدة`):** Uncontrolled form (Track, Group, Teacher, Type, Date, Time, Duration, Zoom allocation radio); submit closes with toast without mutating `UPCOMING_SESSIONS`.

### 3.8 `/admin/technical/waitlists`
- **Files:** `page.tsx`, `technical-waitlists-view.tsx`, `data.ts`
- **KPIs (6):** Total Waiting (`68`), New 24h (`14`), Suggested Groups (`5`), Awaiting Parent Approval (`3`), Confirmed (`19`), Needs Follow-up (`6`).
- **Tabs (`WAITLIST_TABS`):** `all`, `clusters` (default), `proposals`, `confirmations`, `ready`, `archive`.
- **4 Sections:**
  1. *Smart Clusters (`SMART_CLUSTERS`):* Sortable (`fill | newest | priority`), clickable student pills -> opens Student Drawer.
  2. *6-Step Proposal Wizard:* Students -> Track/Age -> Schedule/Zoom/Date -> Teacher -> Capacity/Price/Deadline -> Send via WhatsApp & Email (toast).
  3. *Parent Confirmations (`PARENT_CONFIRMATION_CARDS`):* Stacked progress bar + Handoff to Groups / Resend Reminder (toasts).
  4. *Waitlist Roster Table (`WAITLIST_ROSTER`):* Filters (`searchQuery`, `trackFilter`, `statusFilter`), row click -> Student Inspection Drawer.
- **Modal:** `+ طلب انتظار جديد` (`newStudentName` required, `newParentPhone`, `newTrack`, `newTimePref`, `newNotes` -> prepends `WaitlistStudentRow`).

---

## 4. Human Resources (HR) Module (17 Routes)

### 4.1 `/admin/hr`
- **File:** `app/admin/(panel)/hr/page.tsx` -> server `redirect("/admin/hr/dashboard")`.

### 4.2 `/admin/hr/dashboard`
- **Files:** `page.tsx`, `data.ts`
- **KPIs (5):** Present (`142`, 94%), Absent (`4`, 3 excused / 1 unexcused), Late (`6`, avg 18m), Pending Leaves (`7`), Open Violations (`5`, `1` breached threshold `VIOLATION_THRESHOLD = 3`).
- **Widgets:** Attendance Donut (office 74 vs remote 83), Payroll Status (`مسودة`, `312,400 ج.م` & `113,400 ر.س`, link to `/admin/hr/payroll`), Pending Leaves table (3 rows; approve/reject buttons have no handlers), Open Violations list (`إلغاء الخصم` button has no handler).

### 4.3 `/admin/hr/employees`
- **Files:** `page.tsx`, `Employees-view.tsx`, `data.ts`
- **KPIs (4) + Side Panels (3):** Total (`11`), Active, Work Mode split, Recent Hires (30d); Dept breakdown, Recent hires, Incomplete data alerts (`noTeam`, `noRole`, `unlinked` with `مراجعة` quick-filter).
- **Filters & Table (`EMPLOYEES`):** Tabs (`all`, `active`, `inactive`, `unlinked`), `q`, `dept`, `team`, `role`, `mode`, reset, real pagination (`8, 15, 30, 50`). Row actions: View (`/admin/hr/employees/[id]`), Edit (`.../edit`, hidden for `ceo`), Documents (`.../documents`), Toggle Active/Inactive (locked for `ceo`). CSV export (`employees.csv`), link to `/admin/hr/add-employees/new`.

### 4.4 `/admin/hr/add-employees/new`
- **Files:** `page.tsx`, `employee-form.tsx`, `data.ts`
- **5-Section Form:**
  1. *Basic & Branch:* `fullName` (>=2 words), `nationalId` (14 digits), `branchId` (`cairo_main` | `damietta`), `countryCode` + `phone` (7–12 digits), `hireDate`, `jobTitle`, `email`.
  2. *Org & Transfers:* `departmentId`, `teamId`, computed `lead`; inline **Create New Team Lead** box; `isTeamLead` subordinate assignment; inline **Employee Department/Branch Transfer Tool** with `transferHistory`.
  3. *Schedule:* `workMode` (`office` | `remote`), `workStart`, `workEnd` (`hours > 0`).
  4. *Salary & Contract:* `baseSalary` (`> 0`), `currency` (`EGP | SAR | USD`), `effectiveDate`.
  5. *Access:* `role` (`ROLES` excluding `ceo`), `status` (`active` | `inactive`).

### 4.5 `/admin/hr/employees/[id]` (+ `/edit` and `/documents`)
- **Files:** `[id]/page.tsx`, `employee-profile-shell.tsx`, `employee-profile-view.tsx`, `profile-data.ts`, `[id]/edit/page.tsx`, `[id]/documents/page.tsx`
- **Alias Routes:** `/edit` and `/documents` render `EmployeeProfileShell` with `initialModal="edit"` or `"documents"`.
- **RBAC:** Uses `can(ACTIVE_ROLE, "hr.employees", "edit")`.
- **5 Tabs & 6 Cards:** `overview`, `attendance`, `violations`, `leaves`, `finance` covering Monthly Attendance, Violations Recovery (`2/3`), Discipline Points (`7`), Leave Balances (`annual`, `sick`, `emergency`), HR Ledger Operations, and Payroll Snapshot (with link to `/admin/hr/payroll`).
- **Modals:** Documents modal (download toasts) and Edit Profile modal (9 fields, updates local `profile` state).

### 4.6 `/admin/hr/attendance`
- **Files:** `page.tsx`, `attendance-content.tsx` (Server Component), `data.ts`
- **KPIs (5):** Actual Attendance (`148/157`), Late (`6`), On Leave (`5`), Absent (`4`), Remote/Office split (`76/72`).
- **URL `searchParams` Filters:** Date switcher (`?date=YYYY-MM-DD`), GET form (`q`, `dept`, `mode`), Status chips, URL pagination (`page`).
- **Table:** 8 columns; `FilePlus` (`تسجيل عذر`) button on unexcused absences has no handler. Side widget: 5 most recent check-ins.

### 4.7 `/admin/hr/leave-requests`
- **Files:** `page.tsx`, `leave-requests-view.tsx`, `data.ts`
- **KPIs (5):** Pending, Approved Month, On Leave Today, Teachers Without Substitute, Rejected/Cancelled.
- **Filters & Table (`REQUESTS`):** Tabs (`all`, `pending`, `approved`, `rejected`, `cancelled`), `q`, `type` (`annual | sick | emergency | unpaid`), `dept`, reset. Bulk selection bar (`اعتماد المحدد`, `رفض المحدد`), row `اعتماد`/`رفض`, `Eye` button (no handler). `تصدير السجل` button has no handler. Link to `/admin/hr/leave-policies`.

### 4.8 `/admin/hr/leave-policies`
- **Files:** `page.tsx`, `leave-policies-view.tsx`, `data.ts`
- **Broken Back Link:** Points to `/admin/dashbord/hr/leave-requests` (typo `dashbord`).
- **Tabs (2):**
  1. *Policies:* 4 `PolicyCard`s (`annual`, `sick`, `emergency`, `unpaid`) with version history and `+ نسخة جديدة` inline form (`mode: none | partial | full`, `percent`, `from > current.effectiveFrom`).
  2. *Balances:* Filters (`q`, `type`, `year`), table with inline editable `entitled` number input (`min={b.used}`).

### 4.9 `/admin/hr/payroll`
- **Files:** `page.tsx`, `payroll-view.tsx`, `data.ts`
- **Header:** `periodId` (`draft | approved | locked`), `cur` (`EGP | SAR | USD`, no cross-currency conversion), `تصدير كشف الرواتب` (no handler), `اعتماد الفترة` (opens confirmation modal, freezes period locally).
- **KPIs (5) & Table (`SNAPSHOTS`):** Gross, Bonuses, Deductions, Leave Effect, Net. Tabs (`all | employee | teacher`), `q`, `dept`. Expandable rows show `payroll_snapshot_line` items (`base`, `class_pay`, `bonus`, `deduction`, `leave_effect`). Side alert for `net <= 0`.

### 4.10 `/admin/hr/deductions-bonuses`
- **Files:** `page.tsx`, `deductions-bonuses-view.tsx`, `data.ts`
- **KPIs (4):** Total Bonuses, Total Deductions, Net Impact, Payroll Period status.
- **Filters & Table (`ACTIONS`):** `periodId`, `cur`, tabs (`all | bonus | deduction | other`), `q`, `dept`. `تصدير الكشف` has no handler. Sticky bar links to `/admin/hr/payroll`.
- **Modal (`ActionDialog`):** `type`, `userId`, `amount`, `currency`, `reason` (min 3 chars) -> appends to local `actions` when period is `draft`.

### 4.11 `/admin/hr/advance-requests`
- **Files:** `page.tsx`, `advance-requests-view.tsx`, `data.ts`
- **Purpose:** HR pre-screening of employee salary advances before handoff to Finance/Accounting (`لدى الحسابات`).
- **KPIs (6):** Total (`24 / 86,500 ر.س`), New, Under Review, At Accounting, Approved (`7`), Rejected (`2`).
- **Filters & Table (`ADVANCE_REQUESTS`):** `searchQuery`, `statusFilter` (`new | review | accounting | approved | rejected | received`), `deptFilter`, `sortMode`, quick tabs (`all | hr-action | accounting | approved`). CSV export (`advance-requests.csv`).
- **Drawer & Modals:** Slide-over drawer with interactive 3-item HR eligibility checklist + audit trail; Confirmation modal (`إرسال للحسابات` locks HR edits); Policy Guide modal.

### 4.12 `/admin/hr/employee-evaluations`
- **Files:** `page.tsx`, `employee-evaluations-view.tsx`, `data.ts`
- **4-Pillar Engine:** Attendance (`30%`), Daily Reports (`25%`), Tasks (`30%`), Discipline (`15%`) — customizable via **Weights Modal** (4 sliders with normalization).
- **KPIs (6) & Spotlight:** Avg Score, Retain+Bonus (>=90%), Retain (75–89%), PIP, Terminate (<55% or >=3 violations), Weights.
- **Tabs (3):** `matrix` (`EMPLOYEE_EVALUATIONS` table + filters), `departments` (`DEPARTMENT_EVAL_SUMMARIES`), `policy`.
- **Modals & Drawer:** Decision Modal (`retain_reward`, `probation_pip`, `terminate_remove`), 360° Scorecard Drawer, Weights Modal, Batch Approve Recommendations, CSV export (`hr-employee-evaluations-${cycle}.csv`).

### 4.13 `/admin/hr/violations`
- **Files:** `page.tsx`, `violations-content.tsx` (Server Component), `data.ts`
- **Rules:** `MAX_UNRESOLVED = 3` triggers auto-deduction; `STREAK_DAYS = 4` early-arrival correction streak.
- **KPIs (5) & URL Filters:** Unresolved (`11`), At Threshold (`2`), Active Streaks (`4`), Resolved (`3`), Last Month Points (`+68`). Tabs (`"" | threshold | streak | resolved`), GET form (`q`, `dept`, `month`).
- **Table & Sidebars:** 7-column table (`إلغاء الخصم` button has no handler). Sidebars: Correction Streak explanation (minor UI header typo: `اضافه موظف جديد`), Top 3 Discipline Points.

### 4.14 `/admin/hr/tasks-daily-reports`
- **Files:** `page.tsx`, `tasks-daily-reports-view.tsx`, `data.ts`
- **KPIs (6) & Overdue Mosaic:** Total Tasks (`148`), New (`28`), In Progress (`64`), Submitted (`42`), Overdue (`14`), Daily Reports (`56/64`). 3 Overdue Alert cards.
- **Tabs (3):** `reports` (Daily Reports table + filters), `tasks` (Staff Tasks table + status tabs), `compliance` (Compliance table).
- **Modals & Drawer:** Assign New Task (dept/team/multi-staff), View Daily Report (`hrAuditNote`, approve/clarify), Overdue Governance (`compensatory` task | `violation` points | `deduction` proposal requiring HR+Finance), Task Drawer. CSV export (`daily-reports-tasks.csv`).

### 4.15 `/admin/hr/teachers-hr`
- **Files:** `page.tsx`, `teachers-hr-view.tsx`, `data.ts`
- **Broken Link:** `إجازات المدرسين المخططة` links to `/admin/dashbord/hr/leave-requests`.
- **KPIs (4) & Tabs (4):** Active Teachers (`6`), Month Hours, Pending Events, Pending Substitutes. Tabs: `teachers` (versioned contracts `fixed | percentage | fixed_plus_percentage` + `ContractDialog`), `events` (session deductions with 1h notice & 65m late=absence rules + `اعتماد الخصم`), `subs` (`اعتماد البديل`, max 120m), `pay` (entitlements by currency).

---

## 5. Finance & Accounting Module (8 Routes)

### 5.1 `/admin/finance`
- **File:** `app/admin/(panel)/finance/page.tsx` -> server `redirect("/admin/finance/dashboard")`.

### 5.2 `/admin/finance/dashboard`
- **Files:** `page.tsx`, `financial-dashboard-view.tsx`, `data.ts`, `components/admin/finance/payment-review-modal.tsx`
- **KPIs:** Collected (`428,500 EGP`), Under Review (`34,200 EGP`), Refunds (`18,750 EGP`), Wallet Balances (`185,400 EGP`), Bank Withdrawals (`28,600 EGP`).
- **Analytics:** Daily/Weekly/Monthly SVG chart, Liquidity Donut (`428.5K`, `96.2%` compliance), Urgent Accountant Actions (`URGENT_ACCOUNTANT_ITEMS`).
- **Filters & Table (`FINANCIAL_TRANSACTIONS`):** Date presets (`today | week | month | custom`), `searchQuery`, `typeFilter`, `statusFilter`, CSV export (`financial-dashboard-summary.csv`). Row click opens `PaymentReviewModal` (receipt preview, 4-item verification checklist, `accountantNote`, Approve/Reject/Clarify).

### 5.3 `/admin/finance/subscriptions`
- **Files:** `page.tsx`, `subscriptions-view.tsx`, `data.ts`
- **Business Rule:** Monthly renewal window (`27th` to `2nd`/`3rd` of next month).
- **KPIs (4 clickable) & Tabs:** New (`34`), Renewed (`142`), Pending (`28`), Expired (`12`). Filters: `searchQuery`, `trackFilter`, sub-filter pills (`all | in-window | 24h | expired`). Real pagination (6/page).
- **Modals:** CS Transfer Modal (`إرسال إلى خدمة العملاء` sets `sentToCs: true` -> `"تم التحويل لـ CS"`) and Details Modal.

### 5.4 `/admin/finance/payment-management`
- **Files:** `page.tsx`, `payment-management-view.tsx`, `data.ts`, `proxy-data.ts`, `proxy-payments-tab.tsx`, `temporary-approvals-tab.tsx`, `lib/finance/temp-approval-reasons.ts`
- **Tab 1 — All Payments (`payments`):**
  - KPIs (4): Total (`548,200 EGP`), Pending (`48,600 EGP`), Approved (`472,400 EGP`), Rejected (`27,200 EGP`).
  - Filters: `searchQuery`, `dateFilter`, `methodFilter` (`bank | card | storefront | wallet`), `statusTab` (`all | pending | approved | rejected`), bulk checkboxes + sticky batch bar (note: batch buttons currently pass only first selected row to single-item modal).
  - Modals: `PaymentReviewModal`, Approval Confirmation, Rejection Modal (`REJECTION_REASONS` + notes), Receipt Lightbox. CSV export (`payments-statement.csv`).
- **Tab 2 — Proxy Payments (`proxy` via `ProxyPaymentsTab`):**
  - Governance: `Parent Code` masked (`PRC-**-**31`), beneficiary student masked (`ي. ***`); overpayment credited **only to payer parent's wallet**.
  - Filters & Sort: `searchQuery`, `dateFilter`, `sortBy`, `statusFilter`.
  - Edge Case: `prx-5` has `simulateFailOnce: true` for transient error retry testing.
  - Modals: Details, Proof Lightbox, Approve (credits overpayment + logs `auditLogs`), Reject (`PROXY_REJECTION_REASONS`).
- **Unmounted Feature (`temporary-approvals-tab.tsx`):**
  - `TemporaryApprovalsTab` & `useTemporaryApprovals` exist in the folder with 48h grant / 24h-48h extension workflows and `TEMP_APPROVAL_GRANT_REASONS` / `TEMP_APPROVAL_EXTENSION_REASONS`, **but are NOT imported or rendered** in `payment-management-view.tsx`.

### 5.5 `/admin/finance/wallet-management`
- **Files:** `page.tsx`, `wallet-management-view.tsx`, `data.ts`
- **Business Rule:** Family Shared Balance; **no manual balance editing**. Withdrawals allowed only on permanent exit (10th–15th monthly payout window, matching bank holder name).
- **KPIs (4) & Table (`INITIAL_PARENT_WALLETS`):** Total (`156`), Active (`148`), Disabled (`8`), Total Balance (`185,400 EGP`). Filters: `searchQuery`, `statusFilter`, `monthFilter`. CSV export (`parent-wallets-statement.csv`).
- **Drawer & Modals:** Details Drawer (`overview` tab with balance card + children list; `ledger` tab with `DEFAULT_WALLET_LEDGER` filtered by `credit | debit | withdrawal | reversal`), Disable/Reactivate confirmation modals.

### 5.6 `/admin/finance/refund-requests`
- **Files:** `page.tsx`, `refund-requests-view.tsx`, `data.ts`
- **KPIs (5) & `<30%` Exception Banner:** Total Refunds (`28`), In Progress (`6`), Executed (`22`), Wallet Withdrawals (`5`), Withdrawal Total (`24,800 EGP`). Special `<30%` partial payment banner (`PAY-8912`, `600 EGP` of `3,000 EGP`) with `تنفيذ الرد الفوري المباشر`.
- **Tabs (3):**
  1. `refunds` (`INITIAL_REFUND_REQUESTS`): Formula `Paid - ((consumedDays * dailyRateEgp) + materialsValueEgp)`. Transitions `Requested` -> `Calculated` -> `Scheduled` -> `Executed` (`ARN-TX-*`) + Settlement Notice (`window.print()`).
  2. `withdrawals` (`INITIAL_WALLET_WITHDRAWALS`): Verifies bank holder match & IBAN (`verified | rejected_corporate_iban | scheduled`), schedules transfer.
  3. `executed` (`INITIAL_EXECUTED_LOG`): Audit log of all executed refunds/withdrawals.

### 5.7 `/admin/finance/employee-loans`
- **Files:** `page.tsx`, `employee-loans-view.tsx`, `data.ts`
- **Business Rule:** Reviews HR-forwarded advances (`أ. مروة حسني`) for treasury liquidity (`312,450 EGP`, decrements on approval). **Accountants cannot edit amounts.**
- **KPIs (4) & Tabs:** `pending`, `approved`, `rejected`. Filters: `searchQuery`, `departmentFilter`, `sortOrder`.
- **Modals:** Details Modal (read-only amount, HR note), Liquidity Confirmation Modal (`approve` deducts treasury & notifies HR; `reject`).

### 5.8 `/admin/finance/salaries-and-dues`
- **Files:** `page.tsx`, `salaries-and-dues-view.tsx`, `data.ts`
- **Business Rule:** HR-approved **Percentage-Only** teacher payroll. **Accountants cannot edit HR-approved figures** (can only click `طلب مراجعة من HR`). Incomplete bank accounts (`!bankComplete`) are auto-excluded from transfer.
- **KPIs (6) & Filters:** `periodFilter`, `hrStatusFilter`, `statusFilter` (`Pending | Prepared | Paid | Failed | On Hold`), `currencyFilter` (`EGP | SAR | USD`), `searchQuery`.
- **Table + Bank Panel + Disbursement:** 14-column payroll table + checkboxes -> `معاينة ملف البنك` & `تصدير Excel (XLSX)` (downloads CSV, marks rows `Prepared`). `تسجيل عملية صرف جديدة` modal marks teacher `Paid` and appends to `history` & `auditLog`.

---

## 6. Customer Service (CS) Module (12 Routes)

### 6.1 `/admin/customer-service`
- **File:** `app/admin/(panel)/customer-service/page.tsx` -> server `redirect("/admin/customer-service/dashboard")`.

### 6.2 `/admin/customer-service/dashboard`
- **Files:** `page.tsx`, `customer-service-dashboard-view.tsx`, `data.ts`
- **KPIs (4) & Distribution:** Total (`148+`), Open (`34+`), In Progress (`68+`), Closed (`46+`). `CASE_DISTRIBUTION` bar (`payment 45%`, `absence 35%`, `ops 20%`), `CS_TEAM_MEMBERS` workload list.
- **Filters & Table (`INITIAL_FOLLOW_UP_CASES`):** `searchQuery`, category tabs (`all | payment | overdue_payment | absence | ops`), static pagination.
- **Modals:** Create Manual Ticket (`newParent`, `newStudent` required -> `#CS-*`), Case Details Modal (update status `open | in_progress | closed`). CSV export (`customer-service-daily-report.csv`). Quick action buttons (`تقرير التصنيفات`, `إعادة توزيع`, `إدارة الفريق`) trigger toasts only.

### 6.3 `/admin/customer-service/workspace`
- **Files:** `page.tsx`, `workspace-view.tsx`, `data.ts`
- **Persona:** CS Specialist (`أحمد`, Morning Shift). Live presence toggle (`available | break | in_call`), 5 KPIs, Shift progress (`41%`).
- **Hero Active Task (`TSK-402`):** `tel:` & `wa.me` links, `فتح المهمة وتسجيل التقرير` modal (`reportOutcome`, `reportSummary` required), `إيقاف مؤقت / بانتظار الرد`.
- **Assigned Tasks (`NEW_ASSIGNED_TASKS`):** 3 cards (`TSK-408`, `TSK-409`, `TSK-411`) with `بدء المهمة الآن` (removes from list) and Detail Modal.

### 6.4 `/admin/customer-service/my-tasks`
- **Files:** `page.tsx`, `my-tasks-view.tsx`, `data.ts`
- **KPIs (5) & Filters:** Same 5 counts as `workspace`; status tabs (`all | new | in_progress | waiting | completed | overdue`), `searchQuery`.
- **Table & Execution Drawer (`INITIAL_MY_TASKS`):** Click row -> slide-over drawer with parent/student info, Team Lead directive, 5 status/logging buttons (`بدء المهمة`, `بدء التواصل`, `تسجيل محاولة`, `بانتظار رد`, `إنهاء المهمة وإرسال التقرير` — marks `completed` directly without a form), and timeline.

### 6.5 `/admin/customer-service/follow-up-cases`
- **Files:** `page.tsx`, `follow-up-cases-view.tsx`, `data.ts`
- **Split-View:** 4 KPIs (same `148` baseline as `dashboard`), filters (`searchQuery`, `categoryFilter`, `agentFilter`, `statusFilter`, `dateRange` UI-only), table + inline 5-col Inspector Panel (timeline, add note, reassign agent, close case). Create Case modal, CSV export (`follow-up-cases.csv`), static pagination.

### 6.6 `/admin/customer-service/callbacks`
- **Files:** `page.tsx`, `callbacks-view.tsx`, `data.ts`
- **KPIs (5) + 5 Smart Notification Indicators:** Due Today (`6`), Upcoming (`9`), Overdue (`3`), Done Today (`11`), Uncontacted (`4`).
- **Filters, Table & Daily Timeline:** 7 filter controls (`filterParent`, `filterPhone`, `filterStudent`, `filterStatus`, `filterType`, `filterAgent`, `filterPeriod` UI-only). Right sidebar groups callbacks into Overdue / Due / Upcoming.
- **Drawer & Modal:** Slide-over drawer (`details` tab + `result` tab with outcome, summary, reply, conditional reschedule date/time/reason); Schedule New Callback modal (`CB-*`).

### 6.7 `/admin/customer-service/case-distribution`
- **Files:** `page.tsx`, `case-distribution-view.tsx`, `data.ts`
- **KPIs (4) & Modes:** Unassigned (`12`), Assigned (`136`), In Progress (`68`), Available Agents (`8`). Auto-Distribution toggle + round-robin preview (`اعتماد وتنفيذ التوزيع المقترح`); Manual multi-select checkboxes + target agent.
- **Tables (2) & Modal:** Cases table (`all | unassigned | assigned`, `searchQuery`, single reassign modal) + Assignment History table (`INITIAL_ASSIGNMENT_HISTORY`).

### 6.8 `/admin/customer-service/cs-team`
- **Files:** `page.tsx`, `cs-team-view.tsx`, `data.ts`
- **KPIs (4) & Capacity Bars:** Total (`12+`), Available (`8`), Unavailable (`4`), Assigned Cases (`148`). `CAPACITY_BARS` (5 agents).
- **Table & Profile Drawer (`INITIAL_CS_EMPLOYEES`):** Status tabs (`all | available | busy | offline`), `searchQuery`, static pagination. Right drawer shows metrics, capacity gauge, conversations, cases, activities, `تغيير حالة التواجد` (cycles status), `إعادة إسناد الحالات` (toast).
- **Modal & Export:** `+ إضافة موظف` modal (`newName`, `newEmail` required); CSV export (`cs-team-report.csv`).

### 6.9 `/admin/customer-service/team-lead`
- **Files:** `page.tsx`, `team-lead-view.tsx`, `data.ts`
- **Shift Command Center:** 6 KPIs (Team `12`, Online `9`, Present `11`, Absent `1`, Working `7`, Idle `2`), Operational Insights bar, Overdue Payment Follow-ups (`OVERDUE_PAYMENT_CARDS`, 4 sub-tabs), Live Team Status Matrix (`LIVE_TEAM_MEMBERS`), Active Tasks Board (`INITIAL_ACTIVE_TASKS`, 4 category tabs), Completed Task Reports (`COMPLETED_REPORTS`).
- **Modals & Drawer:** Create & Assign Task modal (`TSK-*`, prefillable from overdue cards/matrix), Task Details Drawer (`إعادة تكليف`, `إرسال تذكير`), CSV export (`team-lead-shift-report.csv`).

### 6.10 `/admin/customer-service/qa-evaluation`
- **Files:** `page.tsx`, `qa-evaluation-view.tsx`, `data.ts`
- **KPIs (6) & Navigation Tabs:** Total (`348`), Avg (`88.4`), Excellent (`214`), Needs Improvement (`28`), Pending (`42`), Coverage (`12/12`). *(Note: `mainTab` state toggles tab styling, but all sections render unconditionally.)*
- **Queue Table + Rubric Drawer:** Filters (`searchQuery`, `agentFilter`, `channelFilter`, `statusFilter`). Right drawer (`rubric` | `transcript`) with interactive 5-star weighted rubric (`RUBRIC_CRITERIA`: 20%, 25%, 25%, 20%, 10%) calculating live `weightedScore` out of 100.
- **Analytics, Appeals & Audit:** 3 inline SVG charts, `STAFF_QA_MATRIX` table, hardcoded Appeal (`QA-9391`) & Immutable Audit Log, CSV export (`qa-evaluation-report.csv`).

### 6.11 `/admin/customer-service/communication-log`
- **Files:** `page.tsx`, `communication-log-view.tsx`, `data.ts`
- **360° Parent Timeline:** Focused on `د. خالد عبد الرحمن الريس`. Top parent search + `RECENT_PARENT_CHIPS`, channel tabs (`all | whatsapp | call | note | task | callback`), `textQuery` search, secondary selects (UI-only).
- **Timeline + Sidebar:** Chronological `INITIAL_TIMELINE_ITEMS` + Related Students, Active Cases (`#CS-1042`), Tasks (`#TSK-402`), Callbacks, Governance Box (`POL-CS-2024`).
- **Modal & Drawer:** Add Internal Note modal (appends `"note"` item), WhatsApp Transcript Drawer (`#ACT-9042`), `window.print()`.

### 6.12 `/admin/customer-service/reports-log`
- **Files:** `page.tsx`, `reports-log-view.tsx`, `data.ts`
- **KPIs (4) & Filters:** Completed (`142`), Communication (`118`), Attempts (`236`), Waiting Parent (`6`). Filters: `searchQuery`, `dateRange` (UI-only), `categoryFilter`, `approvalFilter`, `outcomeFilter`, `quickFilter` pills.
- **Table & Audit Drawer (`COMPLETED_TASK_LOGS`):** Click `عرض التقرير` -> Audit Drawer with timestamps, contact/student info, employee report + PDF attachment, Legal Governance Notice, `AUDIT_TIMELINE_EVENTS` (8 events), `window.print()`, supervisor alert toast. CSV export (`customer-service-reports-log.csv`).
