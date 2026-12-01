# Roles & Permissions (RBAC) Architecture — Human Raising Academy Admin V2

**Status:** Approved Decision (ADR-004) + Proposed Authorization Model  
**Scope:** All Admin V2 routes, UI actions, and future backend authorization boundaries.

---

## 1. Approved Decisions

1. **Customizable Roles & Permissions:**
   - Replace the legacy empty stub (`ROLES = {}`, `ACTIVE_ROLE = null` in `lib/navigation/roles.ts`) with a customizable Role-Based Access Control (RBAC) architecture where roles are composed of granular **permissions** rather than hardcoded role-name checks.
2. **Permission-Level Access + Branch Scope:**
   - Access is evaluated on two dimensions:
     1. **Capability Permission:** What the user can do (`module.resource.action`).
     2. **Branch Scope:** Which branches' data the user can access (`all_branches`, `assigned_branches`, `primary_branch`).
3. **Strict Separation of Frontend Visibility vs. Backend Authorization:**
   - **Frontend Visibility (UX Layer):** Controls sidebar navigation, route guards, tab visibility, and action button rendering/disabling. Frontend checks **must never** be treated as a security control.
   - **Backend Authorization (Security Boundary — Future Integration):** Every API/data request must independently verify the authenticated user's session, capability permissions, branch scope, and separation-of-duties rules on the server.
4. **Preserve Legacy Separation of Duties:**
   - All audited governance boundaries from [FEATURE_DEPENDENCY_MAP.md](file:///d:/human-raising-academy-admin-v2/docs/FEATURE_DEPENDENCY_MAP.md) remain mandatory.

---

## 2. Proposed Authorization Model

### 2.1 User Access Context (Frontend Session Shape)

Rather than a single cookie string (`hra_admin_role=admin`), the frontend session adapter should expose a backend-agnostic `AccessContext`:

- `userId`: string
- `roleId` / `roleName`: string (display & audit label; **not** used for hardcoded `if (role === ...)` logic)
- `permissions`: `Set<PermissionKey>` (resolved permissions granted to the user's role(s))
- `branchScope`:
  - `mode`: `"all" | "assigned" | "primary"`
  - `primaryBranchId`: `string`
  - `allowedBranchIds`: `string[]`
- `dataScope` (optional sub-branch scoping for operational roles): `"all_in_branch" | "team_only" | "self_only"`

### 2.2 Granular Permission Taxonomy (Proposal)

Permissions follow a `module.resource.action` convention:

| Module | Resource Examples | Action Examples |
|---|---|---|
| `academics` | `dashboard`, `courses`, `teachers`, `groups`, `schedules`, `waitlists` | `view`, `create`, `edit`, `assign_substitute`, `manage_zoom`, `export` |
| `people` | `employees`, `attendance`, `leaves`, `leave_policies`, `payroll`, `adjustments`, `performance`, `violations`, `tasks_reports`, `teacher_affairs`, `advances` | `view`, `create`, `edit`, `approve`, `freeze_payroll`, `reverse_deduction`, `forward_to_finance`, `export` |
| `finance` | `dashboard`, `subscriptions`, `payments`, `proxy_payments`, `temp_approvals`, `wallets`, `refunds`, `withdrawals`, `employee_advances`, `payroll_dues` | `view`, `approve`, `reject`, `grant_temp_approval`, `extend_temp_approval`, `disable_wallet`, `execute_refund`, `disburse`, `export` |
| `cs` | `dashboard`, `workspace`, `tasks`, `cases`, `callbacks`, `distribution`, `team`, `qa`, `communications`, `reports` | `view`, `create`, `assign`, `reassign`, `log_contact`, `evaluate_qa`, `export` |
| `analytics` *(Deferred)* | `executive_reports` | `view`, `export` |
| `settings` *(Deferred)* | `users`, `roles`, `branches`, `currencies`, `audit_log` | `view`, `manage` |

### 2.3 Branch Scope Evaluation

Every branch-scoped record carries a `branchId`. Access is granted only if **both** checks pass:
1. `hasPermission(user, "finance.payments.approve")`
2. `isBranchAllowed(user.branchScope, record.branchId)`

> **Note:** In the frontend, `isBranchAllowed` filters/scopes UI views and populates the Topbar branch switcher. In the future backend, the same rule must be enforced at the query/row level so unauthorized branch records are never returned.

---

## 3. Mandatory Governance & Separation-of-Duties Rules

These legacy rules must be enforced both in default role templates and as backend invariants:

1. **CEO Lock Protection (HR):**
   - HR roles cannot edit, deactivate, or assign the `CEO` role (`employees` & `add-employees/new`).
2. **CS Financial Isolation:**
   - Customer Service roles **cannot** hold `finance.payments.approve`, `finance.temp_approvals.grant`, `finance.temp_approvals.extend`, `finance.refunds.execute`, or `finance.subscriptions.modify` permissions.
3. **Academics/Technical Financial Isolation:**
   - Academics/Technical roles **cannot** perform financial or accounting operations.
4. **HR ↔ Finance Immutability:**
   - Finance roles **cannot** edit HR-approved `employee_advances` amounts or HR-approved `payroll_dues` figures (Finance can only approve/reject liquidity or request HR review).
   - Overdue task deduction proposals require **dual approval** (HR + Finance).
5. **Wallet Balance Integrity:**
   - Guardian wallet balances are ledger-derived and read-only in UI; no role may manually overwrite raw wallet balances.

---

## 4. Seed Role Templates (Legacy Alignment)

To preserve continuity with the 8 roles listed in legacy `/admin/login` (`CEO`, `Admin`, `HR`, `Accountant`, `Technical`, `CS`, `Team Lead`, `Assist`), V2 will map them to **default editable role templates** rather than rigid code branches:

- **CEO / Super Admin:** All permissions, `all` branch scope (protected from modification by non-CEO roles).
- **Admin:** Configurable operational/management permissions across assigned or all branches.
- **HR:** `people.*` permissions (excluding CEO modification), branch-scoped or multi-branch.
- **Accountant (Finance):** `finance.*` permissions, branch-scoped or multi-branch.
- **Technical / Academics:** `academics.*` permissions (with `Lead` vs `Assist` capabilities differentiated via granular permissions rather than a UI-only toggle).
- **CS / Team Lead / Assist:** `cs.*` permissions, differentiated by `distribution`, `team`, `qa`, and `team_only` vs `self_only` data scope.

---

## 5. Frontend Integration Pattern (Backend-Agnostic)

- Provide a single UI capability helper (`usePermission(permissionKey, branchId?)` / `<PermissionGate>`) backed by the current `AccessContext`.
- Centralize route-to-permission metadata in a navigation config so sidebar items and route-level empty/unauthorized states stay in sync.
- **Do not** embed backend token validation, JWT parsing secrets, or database role queries inside Next.js client components.

---

## 6. Unresolved Questions

1. **Multi-Role Assignment:** Can a single admin user hold multiple roles simultaneously (e.g., `Technical Lead` + `HR Reviewer`), or is it strictly one role per user with custom overrides?
2. **Temporary Approval Authority:** Which specific roles/permissions may grant vs. extend 48-hour temporary payment approvals?
3. **Branch-Specific Role Overrides:** Can a user have Role A in Branch 1 and Role B in Branch 2, or is a user's role global across their `allowedBranchIds`?
4. **Dual-Control / Maker-Checker:** Beyond HR+Finance deduction approval, do high-value refunds, wallet withdrawals, or payroll disbursements require two-person approval?
