# Open Questions, Risks & Gaps — Human Raising Academy Admin V2

This document lists missing information, unverified functionality, backend dependencies, legacy bugs, and migration risks discovered during the audit of `d:\human-raising-academy-v2`.

---

## 1. Backend, API & Authentication Gaps

> **Architecture Status:** Per [ARCHITECTURE_DECISIONS.md](file:///d:/human-raising-academy-admin-v2/docs/architecture/ARCHITECTURE_DECISIONS.md) (ADR-001), backend technology and architecture remain **UNDECIDED**. Frontend V2 is built backend-agnostic; the items below are deferred integration decisions.

1. **No Backend Contracts Exist in the Repository:**
   - There are **zero** `app/api/` endpoints, Server Actions, database schemas, or `.env` API base URLs in the project.
   - **Remaining Decision:** Choose backend stack/architecture (e.g., NestJS, Laravel, Django, Supabase, or BFF) and define API/OpenAPI contracts, file storage, and background job execution.
2. **Authentication & RBAC Enforcement:**
   - `/admin/login` sets a hardcoded client cookie `hra_admin_role=admin` and redirects to `/admin/dashbord/hr` (a broken typo URL).
   - `lib/navigation/roles.ts` has `ROLES = {}` and `ACTIVE_ROLE = null`, and there is no `middleware.ts` or server-side session check.
   - **Approved Direction (ADR-004):** V2 uses a new customizable permission-level + branch-scope RBAC model ([RBAC_DESIGN.md](file:///d:/human-raising-academy-admin-v2/docs/architecture/RBAC_DESIGN.md)), separating frontend visibility from backend authorization.
   - **Remaining Questions:** Confirm exact default permission assignments for the 8 legacy role templates, multi-role vs. single-role per user, and maker-checker rules for high-value disbursements.
3. **Topbar Global Search, Notifications & Activity Log:**
   - `components/admin/topbar.tsx` renders a static user (`سارة محمود` / `إدارة الموارد البشرية`) and non-functional search, notifications bell, activity history, and profile menu buttons.
   - **Question:** What entities should global search query, and what notification/activity-log events are required in V2?

---

## 2. Unwired, Incomplete, or Hidden Legacy Features

1. **Unmounted `TemporaryApprovalsTab` in Finance (`payment-management`):**
   - `app/admin/(panel)/finance/payment-management/temporary-approvals-tab.tsx` and `lib/finance/temp-approval-reasons.ts` implement a full 48-hour temporary approval grant & 24h/48h extension workflow, **but `payment-management-view.tsx` never imports or renders it**.
   - **Approved Decision (ADR-003):** Restoring Temporary Approvals in `/admin/finance/payments` with a redesigned UX, 48-hour validity rule, 24h/48h extensions, approval history, and expiration tracking is **APPROVED**.
   - **Remaining Unverified Business Rules:** Confirm max extension count, auto-expiration behavior (auto-suspend vs. CS escalation), eligibility scope (`<30%` partial / proxy payments), grantor/extender role permissions, and retroactive settlement linking.
2. **Broken Internal Links (`dashbord` typo):**
   - `app/admin/login/page.tsx` redirects to `/admin/dashbord/hr`.
   - `app/admin/(panel)/hr/leave-policies/leave-policies-view.tsx` and `teachers-hr-view.tsx` link to `/admin/dashbord/hr/leave-requests`.
3. **Unwired Action Buttons (UI Placeholders Only):**
   - **HR Dashboard:** Pending leave Approve/Reject buttons and `إلغاء الخصم` button have no `onClick` handlers.
   - **HR Attendance:** `تسجيل عذر (يعتمده HR)` (`FilePlus`) button on unexcused absences has no handler.
   - **HR Violations:** `إلغاء الخصم` button has no handler (and sidebar header on line 496 has a copy-paste title `اضافه موظف جديد`).
   - **HR Leave Requests / Payroll / Deductions-Bonuses:** Export buttons and row `Eye` details button (in `leave-requests`) have no handlers.
   - **Technical Courses / Teachers / Groups / Schedules:** Several row action icons (`Eye`, `Pencil`, `CalendarDays`, `MoreVertical`) and `+ إنشاء حصة جديدة` modal submission (in `schedules`, does not append to table) are UI-only.
   - **Finance Payment Management Batch Bar:** `اعتماد وتفعيل الاشتراكات` / `رفض المحدد` currently pass only `selectedPaymentRows[0]` to the single-item modal rather than processing all selected rows.
   - **CS QA Evaluation:** `mainTab` state changes tab styling, but all sections render unconditionally on the page.
   - **CS My Tasks:** `إنهاء المهمة وإرسال التقرير` marks the task `completed` immediately without opening a report form, despite UI copy saying a report is required.
4. **UI-Only Filter Controls:**
   - Several date-range and period selectors (e.g., CS `follow-up-cases` `dateRange`, `callbacks` `filterPeriod`, `communication-log` `selectedStudent`/`selectedAgent`/`selectedRange`, `reports-log` `dateRange`/`pageSize`, Finance `salaries-and-dues` `periodFilter`/`hrStatusFilter`/`currencyFilter`, Finance `payment-management` `dateFilter`/`rowsPerPage`) do not actually filter the displayed data.

---

## 3. Data & Business Rule Ambiguities

1. **Inconsistent Branches & Currencies Across HR:**
   - `add-employees/new/data.ts` uses Egyptian branches (`cairo_main` القاهرة, `damietta` دمياط), whereas `tasks-daily-reports/data.ts` and `employee-evaluations/data.ts` use Saudi branches (`riyadh` الرياض, `jeddah` جدة, `remote`).
   - `payroll`, `deductions-bonuses`, and `teachers-hr` support multi-currency (`EGP`, `SAR`, `USD`) without conversion, while `advance-requests`, `employee-evaluations`, and `tasks-daily-reports` hardcode `ر.س` (SAR), and Finance `dashboard`/`payments`/`wallets`/`refunds` hardcode `EGP`.
   - **Approved Direction (ADR-002):** Multi-branch and multi-currency with historical FX preservation and branch-scoped access is **APPROVED** ([MULTI_BRANCH_CURRENCY.md](file:///d:/human-raising-academy-admin-v2/docs/architecture/MULTI_BRANCH_CURRENCY.md)).
   - **Remaining Questions:** Confirm canonical active branch catalog, base reporting currency, family wallet currency model (single vs. multi-currency), and FX rate source.
2. **HR Payroll vs. Finance Salaries & Dues Scope:**
   - HR `/admin/hr/payroll` includes both employees and teachers (`fixed`, `percentage`, `fixed_plus_percentage`), whereas Finance `/admin/finance/salaries-and-dues` states it covers **Percentage-Only** teachers (`نظام النسبة فقط`).
   - **Question:** How are fixed-salary employees and fixed+percentage teachers disbursed in Finance—are they also paid through `salaries-and-dues` or a separate payroll run?
3. **External Integrations (Zoom, Google Drive, WhatsApp, SMS, InstaPay/Bank):**
   - Technical references Zoom Host pools, Zoom Bridges, and Google Drive folder syncing; CS references WhatsApp (`wa.me`) and `tel:` links; Finance references InstaPay Egypt slips, bank statement matching, and IBAN payouts.
   - **Question:** Which of these integrations will be automated via APIs/webhooks in V2 versus remaining manual operational workflows?
4. **Consolidated Analytics (`/admin/analytics`) & Settings (`/admin/settings`):**
   - Both sections are proposed in `legacy-project-map.json` (`analytics` recomposed from HR daily reports & CS reports log; `settings` for admin users, roles, permissions, academy settings, audit trail) with no dedicated legacy pages.
   - **Approved Decision (ADR-005):** Implementation of `/admin/analytics` and `/admin/settings` is **DEFERRED** until the four primary business modules are established, while remaining on the long-term roadmap ([IMPLEMENTATION_ROADMAP.md](file:///d:/human-raising-academy-admin-v2/docs/migration/IMPLEMENTATION_ROADMAP.md)).
   - **Remaining Question:** Confirm the exact scope and MVP requirements for `/admin/analytics` and `/admin/settings` prior to Phase 5.

---

## 4. Migration Risks

1. **Disjointed Mock State:** Because all 45 legacy pages maintain isolated in-memory state, there is no single source of truth for entity relationships (e.g., `Teacher` IDs in HR vs. Technical vs. Finance use different formats and names). V2 must establish a unified domain model and shared API types before building department pages.
2. **Financial & Governance Regression Risk:** Merging screens carelessly could violate separation of duties (e.g., CS accidentally gaining payment approval, Finance editing HR-approved salaries, or proxy overpayments crediting the beneficiary instead of the payer wallet).
3. **Route Bookmark Compatibility:** Legacy URLs (including `/admin/technical/*`, `/admin/hr/*`, `/admin/customer-service/*`, and `/admin/finance/payment-management`) should be preserved via Next.js redirects to their V2 destinations.
4. **RTL & Print Layouts:** Reports (`reports-log`, `communication-log`, `refund-requests` settlement notice) rely on `window.print()`; print stylesheets and RTL layout must be tested in V2.
