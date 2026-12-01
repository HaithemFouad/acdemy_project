# Implementation Roadmap — Human Raising Academy Admin V2

**Status:** Approved Phasing Strategy  
**Scope:** Sequenced migration from legacy (`45` routes) to V2 Information Architecture, respecting undecided backend and deferred Analytics/Settings.

---

## 1. Guiding Principles

1. **Backend-Agnostic Frontend First:** Build clean domain models, Zod schemas, and repository/port interfaces without coupling to an unapproved backend.
2. **Four Core Modules Before Cross-Cutting Consolidation:** Establish `Academics`, `People & HR`, `Finance & Accounting`, and `Customer Service` before building `/admin/analytics` and `/admin/settings`.
3. **100% Legacy Functional Preservation:** Every audited workflow in [LEGACY_FUNCTIONAL_INVENTORY.md](file:///d:/human-raising-academy-admin-v2/docs/LEGACY_FUNCTIONAL_INVENTORY.md) must be preserved, and legacy unwired buttons/filters/bugs documented in [OPEN_QUESTIONS.md](file:///d:/human-raising-academy-admin-v2/docs/OPEN_QUESTIONS.md) must be resolved.
4. **Multi-Branch, Multi-Currency, & RBAC Built-In:** All 4 core modules must natively use branch context, `Money` + `FxSnapshot` types, and `<PermissionGate>` / `usePermission` visibility guards from Phase 0 onward.

---

## 2. Phased Delivery Plan

### Phase 0: Foundation, Domain Contracts & App Shell
- **Deliverables:**
  - Unified domain types & Zod schemas (`Branch`, `Currency`, `Money`, `FxSnapshot`, `AccessContext`, `PermissionKey`, and shared entities: `Employee`, `Teacher`, `Student`, `Guardian`, `Course`, `Group`, `Subscription`, `Payment`).
  - Backend-agnostic data-access port interfaces + in-memory/mock seed adapters for UI verification.
  - Admin V2 Shell: RTL-first layout, Topbar with **Branch Context Switcher**, user/role badge, global search/notifications slots, and permission-aware Sidebar navigation.
  - Legacy URL redirect configuration (`next.config.ts` / route redirects per [ROUTE_MIGRATION_MAP.md](file:///d:/human-raising-academy-admin-v2/docs/ROUTE_MIGRATION_MAP.md), including fixing the `/admin/dashbord/hr` typo).
  - `/admin/login` UI rebuilt against the session adapter interface (without inventing backend auth endpoints) and `/admin/overview` shell.

### Phase 1: People & HR Module (`/admin/people/*`)
- **Scope:** Consolidate `17` legacy HR routes into `10` V2 routes (`dashboard`, `employees`, `employees/new`, `employees/[id]`, `attendance`, `leaves`, `payroll`, `performance`, `tasks-reports`, `teacher-affairs`, `advances`).
- **Key Fixes & Architecture Alignment:**
  - Unify conflicting legacy branches (`cairo_main`/`damietta` vs. `riyadh`/`jeddah`/`remote`) into the canonical `Branch` model.
  - Eliminate hardcoded `SAR` in `advances`, `performance`, and `tasks-reports`; use `Money` with transaction currency.
  - Wire previously unimplemented handlers (HR dashboard leave actions, `تسجيل عذر`, `إلغاء الخصم`, `leave-requests` details/export) and fix `violations` modal title copy-paste bug.
  - Enforce CEO lock protection via RBAC permissions.

### Phase 2: Academics & Technical Module (`/admin/academics/*`)
- **Scope:** Migrate `8` legacy routes into `6` V2 routes (`dashboard`, `courses`, `teachers`, `groups`, `groups/new`, `schedules`, `waitlists`).
- **Key Fixes & Architecture Alignment:**
  - Scope teachers, groups, schedules, and waitlists by `branchId`.
  - Replace hardcoded `roleView: "lead" | "assist"` toggle with granular `academics.*` permissions.
  - Wire previously UI-only row actions (`Eye`, `Pencil`, `CalendarDays`) and `+ إنشاء حصة جديدة` schedule creation.
  - Preserve 6-step Cohort Creation & Placement Wizard, Zoom Pool/Bridge diagnostics, and HR ↔ Technical substitute handoff.

### Phase 3: Finance & Accounting Module (`/admin/finance/*`)
- **Scope:** Migrate `8` legacy routes into `7` V2 routes (`dashboard`, `subscriptions`, `payments`, `wallets`, `refunds`, `employee-advances`, `payroll-dues`).
- **Key Fixes & Architecture Alignment:**
  - **Temporary Payment Approvals Redesign:** Restore and redesign `TemporaryApprovalsTab` inside `/admin/finance/payments` as a first-class workflow preserving the 48-hour validity rule, 24h/48h extensions with mandatory reasons, approval history, and expiration tracking.
  - **Multi-Currency & Historical FX:** Replace hardcoded `EGP` with `Money` + `FxSnapshot` across `dashboard`, `payments`, `wallets`, `refunds`, and `employee-advances`.
  - Fix Finance batch-bar bug (process all selected rows, not just `selectedPaymentRows[0]`) and wire UI-only date/row-count filters.
  - Preserve distinct financial screens (no collapsing into a generic ledger) and strict CS/HR/Technical boundaries.

### Phase 4: Customer Service Module (`/admin/customer-service/*`)
- **Scope:** Consolidate `12` legacy routes into `8` V2 routes (`dashboard`, `workspace`, `cases`, `distribution`, `team`, `qa`, `communications`, `reports`).
- **Key Fixes & Architecture Alignment:**
  - Scope cases, callbacks, tasks, and team queues by `branchId` and `team_only` / `self_only` data scope.
  - Fix `qa-evaluation` `mainTab` switching bug and `my-tasks` report-submission modal bypass.
  - Wire UI-only date/period filters across `cases`, `callbacks`, `communications`, and `reports`.
  - Enforce CS financial isolation via RBAC permissions.

### Phase 5: Deferred Modules — Analytics & Settings *(Long-Term Roadmap)*
> **Approved Decision (ADR-005):** Implementation of these two sections is **deferred** until Phases 1–4 are established, but they remain on the long-term roadmap.

- **`/admin/analytics`:** Cross-department executive reporting recomposed from HR `tasks-reports`, CS `reports`, and cross-branch financial/academic KPIs (using historical FX snapshots for consolidated totals).
- **`/admin/settings`:** Admin user management, customizable RBAC Roles & Permissions matrix UI, Branch & Country catalog management, Currency & FX rate configuration, and System Audit Trail viewer.

### Phase 6: Backend Integration & Production Hardening *(Pending ADR-001)*
- **Blocked On:** Backend technology & architecture decision (ADR-001).
- **Scope:**
  - Swap mock/seed repository adapters for real backend API/BFF adapters.
  - Enforce server-side authentication, RBAC permission checks, and branch-scoped row filtering.
  - Activate background jobs (48h temporary approval expiration, renewal window `27th`–`2nd/3rd`, overdue task/callback alerts).
  - Connect external integrations (Zoom, Google Drive, WhatsApp/SMS, receipt storage, bank/InstaPay reconciliation).

---

## 3. Remaining Decisions & Open Questions

Before starting **Phase 3 (Finance)** and **Phase 6 (Backend Integration)**, the following decisions must be finalized (tracked in [OPEN_QUESTIONS.md](file:///d:/human-raising-academy-admin-v2/docs/OPEN_QUESTIONS.md)):

1. **Backend Stack & Contracts (ADR-001):** Framework, API style, auth/session transport, file storage, and background job engine.
2. **Temporary Approval Unverified Rules (ADR-003):** Max extension count, auto-expiration behavior, eligibility scope (`<30%` partial / proxy), and grantor/extender roles.
3. **Multi-Branch & Multi-Currency Rules (ADR-002):** Canonical branch list, base reporting currency, wallet currency model (single vs. multi-currency), and FX rate source.
4. **RBAC Edge Cases (ADR-004):** Multi-role assignment, per-branch role overrides, and maker-checker rules for high-value disbursements.
5. **HR vs. Finance Payroll Scope:** How fixed-salary employees and `fixed_plus_percentage` teachers are disbursed relative to `/admin/finance/payroll-dues`.
6. **External Integration Scope:** Automated APIs vs. manual workflows for Zoom, Google Drive, WhatsApp/SMS, and InstaPay/bank slips.
