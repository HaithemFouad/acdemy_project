# Architecture Decisions — Human Raising Academy Admin V2

**Status:** Living Architecture Record  
**Scope:** Admin V2 (`d:\human-raising-academy-admin-v2`)  
**Rule:** Every section strictly separates **Approved Decisions**, **Verified Legacy Rules**, **Proposed Architecture**, and **Unresolved Business Decisions**. No backend technology is selected or assumed, and no proposals are treated as approved decisions.

---

## 1. Decision Summary Matrix

| ID | Topic | Status | Summary |
|---|---|---|---|
| **ADR-001** | Backend Technology & Architecture | **UNDECIDED** | No backend selected. Frontend must remain backend-agnostic behind clean domain/service boundaries. |
| **ADR-002** | Multi-Branch & Multi-Currency | **APPROVED** | First-class support for multiple countries, branches, and currencies with historical FX preservation and branch-scoped access. |
| **ADR-003** | Temporary Payment Approvals | **APPROVED (UX Redesign + Verified Legacy Rules)** | Redesign UX while preserving verified legacy 48h grant, 24h/48h extension, history, and expiration tracking; unverified policies remain unresolved. |
| **ADR-004** | Customizable Roles & Permissions (RBAC) | **APPROVED** | Granular permission-level access + branch scope. Frontend visibility is strictly separated from future backend authorization. |
| **ADR-005** | Analytics & Settings Deferral | **APPROVED** | Defer `/admin/analytics` and `/admin/settings` implementation until the 4 core business modules are established; keep on long-term roadmap. |
| **ADR-006** | Legacy Functional & Governance Preservation | **APPROVED** | Preserve 100% of audited legacy business functions, separation-of-duties rules, and route compatibility via redirects. |

---

## 2. Detailed Decisions

### ADR-001: Backend Technology & Architecture (UNDECIDED)

- **Decision Status:** **UNDECIDED** (Explicitly deferred; do not select or implement a backend).
- **Approved Constraints:**
  - The Admin V2 frontend (`Next.js` App Router) must be **backend-agnostic**.
  - Do not hardcode assumptions about a specific backend framework (e.g., NestJS, Laravel, Django, Supabase, Express) or database engine.
  - Do not invent backend API endpoints, schemas, or auth protocols prematurely.
- **Architectural Proposal (Frontend Isolation):**
  - Organize frontend data access behind **domain-oriented repository/adapter interfaces** (e.g., TypeScript port interfaces in `src/lib/ports/` or `src/services/`), allowing mock/seed adapters during UI & domain modeling and a clean swap once the backend is chosen.
  - Keep domain types, validation schemas (`zod`), and state machines pure and independent of HTTP transport details.
  - Isolate authentication/session reading behind a single session adapter interface so cookie/JWT/session-token mechanics can be wired later without rewriting feature modules.
- **Integration Decisions Deferred to Backend Selection:**
  1. **API Paradigm & Transport:** REST/OpenAPI vs. GraphQL vs. BFF/Server Actions, pagination format, error envelope, and idempotency keys (critical for payments, refunds, and payroll disbursement).
  2. **Authentication & Session Management:** Identity provider, token/cookie strategy (HttpOnly cookies vs. OAuth/OIDC), session refresh, and CSRF protection.
  3. **Authorization Enforcement:** Where and how permission + branch-scope checks are enforced server-side (API gateway, middleware, or service/row-level policies).
  4. **Scheduled / Background Jobs:** Execution engine for 48-hour temporary approval expiration, renewal window transitions (`27th`–`2nd/3rd`), overdue task/report alerts, and callback reminders.
  5. **File & Media Storage:** Receipt images/slips (InstaPay/bank transfers), employee documents, and PDF reports (signed URLs, retention, virus scanning).
  6. **Audit & Compliance Logging:** Immutable append-only audit trail storage for financial actions, role changes, HR payroll freezes, and temporary approvals.
  7. **External Integrations:** Zoom Host pools & Bridges, Google Drive curriculum syncing, WhatsApp/SMS parent notifications, and payment/bank reconciliation feeds.

---

### ADR-002: Multi-Branch and Multi-Currency Support (APPROVED)

- **Decision Status:** **APPROVED**
- **Approved Requirements:**
  - Design the application to support **multiple countries, branches, and currencies** from the ground up.
  - Preserve **transaction currency** and **historical exchange-rate (FX) information** on financial and payroll records.
  - Support **branch-level data access and permissions** across all modules.
  - Do **not** assume a single country, branch, or currency (resolving legacy inconsistencies where HR used `cairo_main`/`damietta` in some screens, `riyadh`/`jeddah`/`remote` in others, and hardcoded `EGP` or `SAR`).
- **Reference Specification:** See [MULTI_BRANCH_CURRENCY.md](file:///d:/human-raising-academy-admin-v2/docs/architecture/MULTI_BRANCH_CURRENCY.md).

---

### ADR-003: Temporary Payment Approvals

- **Approved Decisions:**
  - **Restore & Redesign UX:** Surface Temporary Approvals as a first-class workflow in `/admin/finance/payments` with a redesigned, clear operational UX.
  - **Preserve Verified Legacy Rules:** Preserve the legacy 48-hour validity rule, extension functionality, approval history, and expiration tracking.
  - **No Invented Policies:** Do not invent expiration, suspension, escalation, or extension-cap policies beyond what is verified in the legacy source.
- **Verified Legacy Rules** *(Observed in `d:\human-raising-academy-v2\app\admin\(panel)\finance\payment-management\temporary-approvals-tab.tsx` and `lib\finance\temp-approval-reasons.ts`; note that `TemporaryApprovalsTab` was unmounted in `payment-management-view.tsx`)*:
  - Initial grant sets a **48-hour** validity window (`baseDurationHours: 48`, `expiresAtMs = NOW_MS + 48 * HOUR`).
  - Extension action accepts **`24 | 48` hours** (`extend(target, hours: 24 | 48, reason)`), computing `Math.max(target.expiresAtMs, NOW_MS) + hours * HOUR` and incrementing `totalGrantedHours`.
  - Expiring-soon threshold is **6 hours** (`EXPIRING_SOON_THRESHOLD_HOURS = 6`), with status filters `all | active | expiring_soon | expired`.
  - Structured reason catalogs (`TEMP_APPROVAL_GRANT_REASONS`, `TEMP_APPROVAL_EXTENSION_REASONS`) and per-record + global action history logs are maintained.
- **Proposed Architecture (Not Yet Approved as Final UX/Contract):**
  - Expose Temporary Approvals via a dedicated tab/view inside `/admin/finance/payments` backed by a backend-agnostic `TemporaryApprovalService` port.
  - Display live remaining-time indicators, status badges, and audit timeline drawers.
- **Unresolved Business Decisions (Do Not Invent):**
  1. **Maximum Extensions:** Whether there is a cap on how many extensions a single payment/subscription can receive.
  2. **Auto-Expiration Behavior:** What happens automatically when the validity window expires without settled payment (e.g., auto-suspend student access, auto-escalate to Customer Service, or manual Finance review).
  3. **Eligibility & Scope:** Whether temporary approvals apply to all pending payments, renewals only, `<30%` partial payments, or proxy payments.
  4. **Grantor / Extender Authority:** Which specific RBAC permissions/roles may grant vs. extend temporary approvals (preserving the verified rule that Customer Service cannot perform financial approvals).
  5. **Retroactive Settlement:** How a confirmed payment closes or reconciles an active/expired temporary approval record.

---

### ADR-004: Customizable Roles & Permissions (APPROVED)

- **Decision Status:** **APPROVED**
- **Approved Requirements:**
  - Design a **new customizable Roles & Permissions (RBAC) architecture** replacing the legacy empty `ROLES = {}` / `ACTIVE_ROLE = null` stub.
  - Support **permission-level access** (granular capability keys, not just coarse role names) combined with **branch scope**.
  - Strictly **separate frontend visibility from backend authorization**:
    - Frontend checks control navigation, tabs, and action button visibility/disabled states for UX clarity.
    - Backend authorization (enforcing permissions and branch scope on every read/write) remains a **future backend integration requirement** and is the sole security boundary.
  - Preserve legacy governance & separation-of-duties rules (e.g., CEO lock protection, CS blocked from financial approvals, Technical blocked from accounting, Finance blocked from editing HR-approved payroll/advance amounts).
- **Reference Specification:** See [RBAC_DESIGN.md](file:///d:/human-raising-academy-admin-v2/docs/architecture/RBAC_DESIGN.md).

---

### ADR-005: Analytics and Settings Deferral (APPROVED)

- **Decision Status:** **APPROVED**
- **Approved Requirements:**
  - **Defer implementation** of `/admin/analytics` and `/admin/settings` until the four primary business modules are established:
    1. Academics & Technical (`/admin/academics/*`)
    2. People & HR (`/admin/people/*`)
    3. Finance & Accounting (`/admin/finance/*`)
    4. Customer Service (`/admin/customer-service/*`)
  - **Do not remove** Analytics or Settings from the long-term roadmap or Information Architecture.
- **Architectural Implication:**
  - While `/admin/settings` UI is deferred, the **data contracts and domain concepts** for Branches, Currencies, and RBAC must be modeled cleanly now so the four primary modules consume them without rework when Settings is built in a later phase.
  - Similarly, `/admin/hr/tasks-daily-reports` and `/admin/customer-service/reports-log` must remain functional in their respective modules until `/admin/analytics` is built.

---

### ADR-006: Legacy Functional & Governance Preservation (APPROVED)

- **Decision Status:** **APPROVED**
- **Approved Requirements:**
  - Preserve 100% of audited legacy business functions documented in [LEGACY_FUNCTIONAL_INVENTORY.md](file:///d:/human-raising-academy-admin-v2/docs/LEGACY_FUNCTIONAL_INVENTORY.md) and [FEATURE_DEPENDENCY_MAP.md](file:///d:/human-raising-academy-admin-v2/docs/FEATURE_DEPENDENCY_MAP.md).
  - Preserve distinct financial domain screens (do not collapse subscriptions, payments, proxy payments, temporary approvals, wallets, refunds, withdrawals, employee advances, and payroll dues into a single generic ledger).
  - Maintain legacy route compatibility via Next.js redirects as mapped in [ROUTE_MIGRATION_MAP.md](file:///d:/human-raising-academy-admin-v2/docs/ROUTE_MIGRATION_MAP.md).

---

## 3. Classification Summary

- **Approved Decisions (Binding):** ADR-001 (backend undecided/agnostic), ADR-002 (multi-branch/multi-currency + historical FX), ADR-003 (UX redesign + preserving verified legacy rules without inventing policies), ADR-004 (customizable RBAC + branch scope + frontend/backend split), ADR-005 (defer Analytics & Settings), ADR-006 (preserve legacy functions & governance).
- **Verified Legacy Rules:** Documented per ADR (e.g., 48h grant, 24h/48h extend, 6h expiring-soon threshold in `temporary-approvals-tab.tsx`; separation-of-duties boundaries in `FEATURE_DEPENDENCY_MAP.md`).
- **Proposed Architecture (Subject to Approval):** Port/adapter abstraction pattern, exact permission key taxonomy in [RBAC_DESIGN.md](file:///d:/human-raising-academy-admin-v2/docs/architecture/RBAC_DESIGN.md), and `Money` + `FxSnapshot` schema in [MULTI_BRANCH_CURRENCY.md](file:///d:/human-raising-academy-admin-v2/docs/architecture/MULTI_BRANCH_CURRENCY.md).
- **Unresolved Business Decisions:** Tracked in [OPEN_QUESTIONS.md](file:///d:/human-raising-academy-admin-v2/docs/OPEN_QUESTIONS.md) and in the dedicated unresolved sections of each architecture document.
