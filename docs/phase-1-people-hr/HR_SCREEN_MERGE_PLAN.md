# People & HR Screen Merge Plan — Human Raising Academy Admin V2

**Status:** Phase 1 Discovery Proposal (Aligned with `ROUTE_MIGRATION_MAP.md` & `legacy-project-map.json`)  
**Summary:** Consolidates **17 legacy `/admin/hr/*` routes** into **10 cohesive V2 screens/routes** under `/admin/people/*`, preserving 100% of verified legacy workflows and governance boundaries.

---

## 1. Route Consolidation Summary (`17` → `10` V2 Routes)

| # | Proposed V2 Route | Legacy Source Route(s) | Action |
|---|---|---|---|
| 1 | `/admin/people/dashboard` | `/admin/hr` (redirect), `/admin/hr/dashboard` | 1:1 Migrate + index redirect |
| 2 | `/admin/people/employees` | `/admin/hr/employees` | 1:1 Migrate (Directory) |
| 3 | `/admin/people/employees/new` | `/admin/hr/add-employees/new` | Repath into `/employees/new` |
| 4 | `/admin/people/employees/[id]` | `/admin/hr/employees/[id]`, `.../edit`, `.../documents` | **Merge** 3 routes into 1 + modal query params |
| 5 | `/admin/people/attendance` | `/admin/hr/attendance` | 1:1 Migrate |
| 6 | `/admin/people/leaves` | `/admin/hr/leave-requests`, `/admin/hr/leave-policies` | **Merge** into tabbed screen (`requests` + `policies`) |
| 7 | `/admin/people/payroll` | `/admin/hr/payroll`, `/admin/hr/deductions-bonuses` | **Merge** into tabbed screen (`payroll` + `adjustments`) |
| 8 | `/admin/people/performance` | `/admin/hr/employee-evaluations`, `/admin/hr/violations` | **Merge** into tabbed screen (`evaluations` + `violations`) |
| 9 | `/admin/people/tasks-reports` | `/admin/hr/tasks-daily-reports` | 1:1 Migrate |
| 10 | `/admin/people/teacher-affairs` | `/admin/hr/teachers-hr` | 1:1 Migrate |
| 11* | `/admin/people/advances` | `/admin/hr/advance-requests` | 1:1 Migrate |

*(Note: `/admin/people/employees/new` is a dedicated creation sub-route of `employees`; counting `/admin/people/*` primary screens yields 10 top-level modules + `[id]`/`new` sub-routes, matching `admin-nav.ts` and `ROUTE_MIGRATION_MAP.md`.)*

---

## 2. Screen Merge Decisions & Rationale

### 2.1 Merge: Employee 360° Profile + Edit + Documents (`3` → `1`)
- **Legacy:** `/admin/hr/employees/[id]`, `/employees/[id]/edit`, `/employees/[id]/documents`.
- **Reason:** In the legacy codebase, `/edit` and `/documents` already rendered `EmployeeProfileShell` with `initialModal="edit"` or `"documents"`. Keeping them as separate App Router pages duplicates routing boilerplate.
- **V2 Design:** Single `/admin/people/employees/[id]` route supporting `?modal=edit` and `?modal=documents` for deep-linking and legacy redirect compatibility.

### 2.2 Merge: Leave Requests + Leave Policies (`2` → `1`)
- **Legacy:** `/admin/hr/leave-requests` and `/admin/hr/leave-policies`.
- **Reason:** Leave approval decisions depend directly on employee leave balances and versioned salary-effect policies (`annual`, `sick`, `emergency`, `unpaid`). Legacy `leave-policies` even had a broken back-link to `/admin/dashbord/hr/leave-requests`.
- **V2 Design:** `/admin/people/leaves` with tabs `الطلبات` (default) and `السياسات والأرصدة` (`?tab=policies`), gated by granular permissions so policy editing can be restricted separately from request approval.

### 2.3 Merge: Payroll + Deductions & Bonuses (`2` → `1`)
- **Legacy:** `/admin/hr/payroll` and `/admin/hr/deductions-bonuses`.
- **Reason:** `deductions-bonuses` is the adjustment ledger (`hr_action` lines) for a specific `payroll_period`, and locks when that period is approved in `payroll`. Legacy had a sticky bar constantly jumping between the two screens.
- **V2 Design:** `/admin/people/payroll` with tabs `كشف الرواتب` (default) and `الخصومات والمكافآت` (`?tab=adjustments`), sharing the `periodId` + `currency` header context.

### 2.4 Merge: Employee Evaluations + Violations (`2` → `1`)
- **Legacy:** `/admin/hr/employee-evaluations` and `/admin/hr/violations`.
- **Reason:** Discipline (`15%` weight) and unresolved violations (`>= 3` triggers `terminate_remove` recommendation) feed directly into the 4-pillar evaluation engine.
- **V2 Design:** `/admin/people/performance` with tabs `التقييمات الدورية` (default) and `المخالفات ونقاط الانضباط` (`?tab=violations`).

---

## 3. Screens That Must Remain Separate

1. **`/admin/people/employees` vs. `/admin/people/employees/new`:**
   - The 5-section onboarding form (basic/branch, org/team-lead creation, transfer tool, schedule, salary contract, access role) is dense enough to warrant its own focused route `/employees/new` rather than cramping it into a small modal.
2. **`/admin/people/attendance`:**
   - Daily operational time-tracking with URL-driven date switching and check-in logs has a distinct daily cadence from monthly performance evaluations or leave requests.
3. **`/admin/people/tasks-reports`:**
   - Daily reports, task assignments, and overdue governance (`compensatory | violation | deduction`) serve daily operational oversight (and will later feed `/admin/analytics` in Phase 5).
4. **`/admin/people/teacher-affairs`:**
   - Teachers have specialized domain rules (`fixed | percentage | fixed_plus_percentage` contracts, 1h notice / 65m late session events, 120m substitute cap, class entitlements) that must not be diluted into generic employee records.
5. **`/admin/people/advances`:**
   - Has a strict 6-state lifecycle and cross-department lock handoff to Finance (`/admin/finance/employee-advances`), requiring dedicated pre-screening and audit trail UI.

---

## 4. Legacy Redirect Compatibility

All 17 legacy `/admin/hr/*` URLs (plus the broken `/admin/dashbord/hr*` typo paths) should be mapped via Next.js redirects to their V2 `/admin/people/*` destinations per [ROUTE_MIGRATION_MAP.md](file:///d:/human-raising-academy-admin-v2/docs/ROUTE_MIGRATION_MAP.md).
