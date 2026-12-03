# Phase 1 Implementation Plan — People & HR

**Status:** Recommended Sequence (Awaiting Explicit Approval — Do Not Start Implementation Yet)  
**Target:** Implement **9 Sidebar screens + 2 sub-pages** (`11` V2 App Router pages + `1` index redirect + `2` modal states) under `/admin/people/*` using Phase 0 Dark/Light theme, Arabic RTL, `ServiceRegistry` ports, `Money` + `Branch` contracts, and `<PermissionGate>` visibility checks.

---

## 1. Recommended Implementation Sequence

### Unit 1.0: HR Domain Types, Ports & Legacy Redirects
- **Scope:** Define TypeScript domain models (`src/domain/people/*`), Zod schemas, `PeopleServicePort` interfaces (`src/services/people/*`), and Next.js redirects from `/admin/hr/*` (and `/admin/dashbord/hr*`) to `/admin/people/*`.
- **Acceptance Criteria:** `tsc --noEmit` passes; zero backend assumptions; branch & currency types used everywhere.

### Unit 1.1: People Directory, Onboarding & 360° Profile
- **Routes:** `/admin/people/employees`, `/admin/people/employees/new`, `/admin/people/employees/[id]` (`?modal=edit|documents`).
- **Dependencies:** Unit 1.0.
- **Acceptance Criteria:**
  - All filters (`tab`, `q`, `dept`, `team`, `role`, `mode`), pagination, and incomplete-data alerts (`noTeam`, `noRole`, `unlinked`) preserved.
  - 5-section onboarding form + Team Lead creation + Department/Branch Transfer tool (`transferHistory`) preserved.
  - CEO lock enforced in UI visibility; CSV export works.

### Unit 1.2: Attendance, Violations & Evaluations *(Independent Domains)*
- **Routes:** `/admin/people/attendance`, `/admin/people/performance` (`?tab=evaluations` | `?tab=violations`).
- **Dependencies:** Unit 1.1 (Employee & Branch directory).
- **Acceptance Criteria:**
  - URL-driven date switcher & filters on Attendance; `تسجيل عذر` behavior confirmed before wiring.
  - Evaluations and Violations maintain **separate** state stores, workflows, and permissions (`people.evaluations.*` vs. `people.violations.*`) inside the shared `/performance` container.
  - Violations `MAX_UNRESOLVED = 3`, `STREAK_DAYS = 4`, and copy-paste modal title fix; Evaluations 4-pillar engine (`30/25/30/15`), Weights Editor, Decision Modal, and 360° Scorecard Drawer preserved.

### Unit 1.3: Leaves & Policies
- **Route:** `/admin/people/leaves` (`?tab=requests|policies`).
- **Dependencies:** Unit 1.1.
- **Acceptance Criteria:**
  - Single & bulk Approve/Reject, teacher substitute indicator, row details drawer (`Eye`), and CSV export wired.
  - Versioned `leave_policy` editor and inline editable `leave_balance` table preserved; broken `dashbord` back-link fixed.

### Unit 1.4: Teacher Affairs (HR)
- **Route:** `/admin/people/teacher-affairs`.
- **Dependencies:** Unit 1.1, Unit 1.3 (linked teacher leaves).
- **Acceptance Criteria:**
  - Versioned contracts (`fixed | percentage | fixed_plus_percentage`), session events (`>= 60m` notice rule, `>= 65m` late=absence rule), substitute approvals (`<= 120m` cap), and multi-currency entitlements preserved; broken `dashbord` link fixed.

### Unit 1.5: Payroll, Adjustments & Employee Advances
- **Routes:** `/admin/people/payroll` (`?tab=payroll|adjustments`), `/admin/people/advances`.
- **Dependencies:** Units 1.1, 1.2, 1.3, 1.4.
- **Acceptance Criteria:**
  - Multi-currency payroll snapshots (`EGP | SAR | USD`, no implicit conversion), period freeze/approve lock, `net <= 0` alert, and export wired.
  - Advances 3-item eligibility checklist, `<= 50%` cap, `<= 6` months, and `accounting` lock preserved using `Money` (removing hardcoded `SAR`).

### Unit 1.6: Tasks & Daily Reports + HR Dashboard
- **Routes:** `/admin/people/tasks-reports`, `/admin/people/dashboard`.
- **Dependencies:** Units 1.1–1.5.
- **Acceptance Criteria:**
  - Daily reports audit, task assignment, and overdue governance (`compensatory | violation | deduction`) preserved.
  - HR Dashboard KPIs, Attendance Donut, Payroll Status card, and quick-action handlers wired cleanly.

---

## 2. Phase 1 Exit Criteria

- All `9` Sidebar screens and `2` sub-pages (`11` V2 pages) verified in **Dark Mode** and **Light Mode** across Desktop (`1440px`), Tablet (`768px`), and Mobile (`390px`).
- All `17` legacy `/admin/hr/*` routes have working redirects.
- `npx.cmd tsc --noEmit`, `npm.cmd run lint`, and `npm.cmd run build` pass with zero errors.
