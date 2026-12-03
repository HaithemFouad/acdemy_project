# People & HR Screen Merge Plan — Human Raising Academy Admin V2

**Status:** Phase 1 Discovery (Unified with `admin-nav.ts` and `ROUTE_MIGRATION_MAP.md`)  
**Summary:** Consolidates **17 legacy `/admin/hr/*` routes** into:
- **9 Main Sidebar Screens** (listed in `src/lib/navigation/admin-nav.ts`)
- **2 Dedicated Sub-Pages** (not in Sidebar: `/employees/new`, `/employees/[id]`)
- **2 Modal Query States** inside `[id]` (not separate routes: `?modal=edit`, `?modal=documents`)
- **1 Index Redirect** (`/admin/people` → `/admin/people/dashboard`)

---

## 1. Unified Screen & Route Table

| Category | V2 Route / State | In Sidebar? | Legacy Source Route(s) | Merge / Action |
|---|---|---|---|---|
| **Index Redirect** | `/admin/people` → `/admin/people/dashboard` | No | `/admin/hr` | Index redirect |
| **Main Screen 1** | `/admin/people/dashboard` | Yes | `/admin/hr/dashboard` | 1:1 Migrate |
| **Main Screen 2** | `/admin/people/employees` | Yes | `/admin/hr/employees` | 1:1 Migrate (Directory) |
| **Sub-Page A** | `/admin/people/employees/new` | No (linked from Directory) | `/admin/hr/add-employees/new` | Repath sub-page |
| **Sub-Page B** | `/admin/people/employees/[id]` | No (linked from Directory) | `/admin/hr/employees/[id]` | 360° Employee Profile |
| **Modal State 1** | `/admin/people/employees/[id]?modal=edit` | No (Modal) | `/admin/hr/employees/[id]/edit` | Merged into `[id]` modal |
| **Modal State 2** | `/admin/people/employees/[id]?modal=documents` | No (Modal) | `/admin/hr/employees/[id]/documents` | Merged into `[id]` modal |
| **Main Screen 3** | `/admin/people/attendance` | Yes | `/admin/hr/attendance` | 1:1 Migrate |
| **Main Screen 4** | `/admin/people/leaves` | Yes | `/admin/hr/leave-requests`, `/admin/hr/leave-policies` | **Merge** into 2 tabs (`requests` + `policies`) |
| **Main Screen 5** | `/admin/people/payroll` | Yes | `/admin/hr/payroll`, `/admin/hr/deductions-bonuses` | **Merge** into 2 tabs (`payroll` + `adjustments`) |
| **Main Screen 6** | `/admin/people/performance` | Yes | `/admin/hr/employee-evaluations`, `/admin/hr/violations` | **Shared Navigation Container Only** (`?tab=evaluations` \| `?tab=violations`) |
| **Main Screen 7** | `/admin/people/tasks-reports` | Yes | `/admin/hr/tasks-daily-reports` | 1:1 Migrate |
| **Main Screen 8** | `/admin/people/teacher-affairs` | Yes | `/admin/hr/teachers-hr` | 1:1 Migrate |
| **Main Screen 9** | `/admin/people/advances` | Yes | `/admin/hr/advance-requests` | 1:1 Migrate |

**Exact Totals:** `9` Sidebar main screens + `2` sub-pages = **`11` V2 App Router pages** (+ `1` index redirect + `2` modal query states), covering **100% of the 17 legacy routes**.

---

## 2. Screen Merge Decisions & Rationale

### 2.1 Employee Profile + Edit + Documents (`3` legacy routes → `1` Sub-Page + `2` Modals)
- **Legacy:** `/employees/[id]`, `/employees/[id]/edit`, `/employees/[id]/documents`.
- **Verified Legacy Behavior:** `/edit` and `/documents` already rendered `EmployeeProfileShell` with `initialModal="edit"` or `"documents"`.
- **V2 Decision:** Keep `/admin/people/employees/[id]` as the single sub-page and open Edit/Documents via `?modal=edit` and `?modal=documents` (preserving legacy URLs via redirects).

### 2.2 Leave Requests + Leave Policies (`2` → `1` Main Screen with 2 Tabs)
- **Legacy:** `/admin/hr/leave-requests` and `/admin/hr/leave-policies`.
- **Rationale:** Leave approvals depend directly on balances and versioned salary-effect policies (`annual`, `sick`, `emergency`, `unpaid`).
- **V2 Decision:** `/admin/people/leaves` with `الطلبات` (default) and `السياسات والأرصدة` (`?tab=policies`), with separate permissions for approving requests vs. editing policies/balances.

### 2.3 Payroll + Deductions & Bonuses (`2` → `1` Main Screen with 2 Tabs)
- **Legacy:** `/admin/hr/payroll` and `/admin/hr/deductions-bonuses`.
- **Rationale:** Adjustments (`hr_action`) belong to a `payroll_period` and lock when the period is approved.
- **V2 Decision:** `/admin/people/payroll` with `كشف الرواتب` and `الخصومات والمكافآت` (`?tab=adjustments`) sharing the `periodId` + `currency` selector.

### 2.4 Evaluations & Violations (`/admin/people/performance` — Navigation Container Only)
- **Rule:** While grouped under `/admin/people/performance` (`?tab=evaluations` and `?tab=violations`) for sidebar simplicity, **Evaluations and Violations remain strictly independent domains**:
  - **Independent Workflows:** Monthly/quarterly 4-pillar cycle (`retain_reward | probation_pip | terminate_remove`) vs. daily/monthly attendance violation & 4-day correction streak (`MAX_UNRESOLVED = 3`, `STREAK_DAYS = 4`).
  - **Independent Data & Ledgers:** `EvaluationRecord` vs. `ViolationRecord` (only discipline summary points/counts are read by evaluations; records are never merged).
  - **Independent Permissions:** `people.evaluations.*` vs. `people.violations.*`.
  - **Independent States:** Evaluation cycle decision states vs. violation deduction states (`none | active | cancelled`).

---

## 3. Screens That Must Remain Separate

- **`/admin/people/employees` vs. `/admin/people/employees/new`:** 5-section onboarding + Team Lead creation + transfer tool requires its own dedicated sub-page.
- **`/admin/people/attendance`:** Daily URL-driven time-tracking & check-in log.
- **`/admin/people/tasks-reports`:** Operational daily reports, task assignment, and overdue governance.
- **`/admin/people/teacher-affairs`:** Specialized teacher contracts, session events, substitute cap (`120m`), and entitlements.
- **`/admin/people/advances`:** Dedicated 6-state pre-screening workflow and Finance handoff lock.
