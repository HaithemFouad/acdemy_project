# Multi-Branch & Multi-Currency Architecture — Human Raising Academy Admin V2

**Status:** Approved Decision (ADR-002) + Proposed Domain Model  
**Scope:** All Admin V2 modules (`Academics`, `People & HR`, `Finance & Accounting`, `Customer Service`, and future `Analytics` / `Settings`).

---

## 1. Approved Requirements

1. **No Single-Country, Single-Branch, or Single-Currency Assumptions:**
   - Every core entity and workflow must support operating across multiple countries, physical/virtual branches, and currencies.
2. **Branch-Level Data Access & Permissions:**
   - Users only see and act on records within their authorized branch scope (see [RBAC_DESIGN.md](file:///d:/human-raising-academy-admin-v2/docs/architecture/RBAC_DESIGN.md)).
3. **Preserve Transaction Currency:**
   - All monetary records (payments, subscriptions, wallets, refunds, employee salaries, advances, teacher entitlements, payroll snapshots) must store their **original transaction currency** (`currencyCode`, ISO 4217 e.g. `EGP`, `SAR`, `USD`, etc.).
4. **Preserve Historical Exchange-Rate (FX) Information:**
   - Any cross-currency conversion or consolidated reporting must reference the **historical exchange rate captured at transaction/snapshot time**—never retroactively recomputing past financial or payroll records using today's rate.

---

## 2. Legacy Audit Findings (Gaps to Resolve)

During the legacy audit ([OPEN_QUESTIONS.md](file:///d:/human-raising-academy-admin-v2/docs/OPEN_QUESTIONS.md)), the following inconsistencies were identified and must be eliminated in V2:

- **Conflicting Branch Lists:**
  - `hr/add-employees/new/data.ts` used Egyptian branches (`cairo_main`, `damietta`).
  - `hr/tasks-daily-reports/data.ts` and `hr/employee-evaluations/data.ts` used Saudi/remote branches (`riyadh`, `jeddah`, `remote`).
  - Technical, Finance, and CS modules lacked explicit branch scoping on most records.
- **Inconsistent Currency Handling:**
  - `hr/payroll`, `hr/deductions-bonuses`, and `hr/teachers-hr` supported `EGP | SAR | USD` without conversion.
  - `hr/advance-requests`, `hr/employee-evaluations`, and `hr/tasks-daily-reports` hardcoded `ر.س` (`SAR`).
  - `finance/dashboard`, `finance/payment-management`, `finance/wallet-management`, and `finance/refund-requests` hardcoded `EGP`.

---

## 3. Proposed Domain Model (Backend-Agnostic)

### 3.1 Branch & Country Model

A **Branch** is a first-class operational unit, not a hardcoded enum:

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique branch identifier (e.g., `br_cairo_main`, `br_riyadh`, `br_online`) |
| `code` | `string` | Short human-readable code (e.g., `CAI-01`, `RUH-01`, `REM-01`) |
| `name` | `LocalizedText` | Display name (Arabic / English) |
| `countryCode` | `string` | ISO 3166-1 alpha-2 (e.g., `EG`, `SA`, `AE`) |
| `timezone` | `string` | IANA timezone (e.g., `Africa/Cairo`, `Asia/Riyadh`) for attendance, schedules, 48h temp approvals |
| `defaultCurrencyCode` | `string` | ISO 4217 default currency for the branch (e.g., `EGP`, `SAR`) |
| `type` | `"physical" \| "virtual"` | Supports physical campuses and remote/online branches |
| `status` | `"active" \| "inactive"` | Operational status |

**Branch Ownership Rules (Proposed):**
- **Employees & Teachers:** Belong to a primary `branchId` (with optional `secondaryBranchIds` for cross-branch teachers or shared supervisors) and retain `transferHistory` on branch transfers.
- **Students, Guardians, Groups & Sessions:** Scoped to a `branchId` (or `online` branch).
- **Financial Records (Payments, Wallets, Refunds, Treasury):** Tagged with `branchId` so branch-level financial visibility and treasury tracking are possible.
- **Global/Cross-Branch Entities:** Course catalog definitions and RBAC role templates may be academy-wide (`branchId: null` / `scope: "global"`), while enrollments and operational instances are branch-scoped.

### 3.2 Currency & Historical FX Model

Every monetary value in the frontend domain should use a structured `Money` + `FxSnapshot` representation rather than bare numbers:

| Concept | Proposed Fields | Purpose |
|---|---|---|
| **Monetary Amount (`Money`)** | `amountMinor: number` (or decimal string), `currencyCode: string` | Avoids floating-point drift; preserves exact transaction currency. |
| **Historical FX Snapshot (`FxSnapshot`)** | `baseCurrencyCode: string`, `quoteCurrencyCode: string`, `rate: number`, `capturedAt: string (ISO)`, `source: string` | Locks the exact exchange rate at the moment of payment, refund, advance, or payroll snapshot approval. |
| **Reporting Equivalent (Optional)** | `reportingAmount`, `reportingCurrencyCode`, `fxSnapshotId` | Allows consolidated executive/treasury totals without mutating the original transaction amount. |

**Key Financial Integrity Rules:**
1. **No Implicit Conversion in Operational Ledgers:**
   - HR Payroll (`/admin/people/payroll`) and Finance Payroll Dues (`/admin/finance/payroll-dues`) must continue displaying and settling each line in its **contract/transaction currency** (`EGP`, `SAR`, `USD`, etc.) without silently converting payouts.
   - Parent Wallets (`/admin/finance/wallets`): Must clarify whether a family wallet is single-currency per wallet or multi-currency sub-ledgers (see Open Questions below).
2. **Immutable FX Snapshots:**
   - Once a payment is confirmed, a refund is calculated, or a payroll period is frozen/approved, its `FxSnapshot` is immutable.
3. **Timezone-Aware Cutoffs:**
   - Renewal windows (`27th`–`2nd/3rd`), attendance check-ins, and 48-hour temporary approvals must evaluate timestamps against the relevant branch's `timezone` (stored in UTC, rendered in branch/user timezone).

---

## 4. UI / UX Guidelines for Multi-Branch & Multi-Currency

1. **Global Branch Context Switcher (Topbar):**
   - Users with access to multiple branches should have a branch selector in the admin shell (`All Authorized Branches` or a specific branch) that filters module views consistently.
   - Users restricted to a single branch see their branch badge without cross-branch switching.
2. **Explicit Currency Formatting:**
   - Never hardcode `EGP` or `ر.س` in shared UI components. Always format using the record's `currencyCode` and locale-aware currency formatting.
3. **Multi-Currency KPIs:**
   - When a user views `"All Branches"` with mixed currencies, KPI cards must either:
     - Group totals by currency (e.g., `120,000 EGP` + `45,000 SAR`), **or**
     - Display a clearly labeled consolidated total using historical FX snapshots (with a tooltip/indicator showing the base reporting currency). Never sum raw numbers across different currencies.

---

## 5. Unresolved Questions (Requires Business & Backend Decisions)

1. **Canonical Branch Catalog:** What is the exact initial list of active branches, countries, and timezones for V2 launch?
2. **Academy Base Reporting Currency:** What single reporting currency (e.g., `USD`, `SAR`, or `EGP`) should be used for consolidated executive totals when mixing currencies?
3. **Family Wallet Currency Model:** Is each Guardian Wallet tied to a single currency (e.g., the guardian's registration/branch currency), or can one family hold balances in multiple currencies?
4. **FX Rate Source & Timing:** Will exchange rates be entered manually by Finance/Settings, fetched from an external FX provider, or locked per accounting period?
5. **Cross-Branch Teachers & Proxy Payments:** Can a teacher in Branch A teach a group in Branch B, and can a proxy payer in one currency/branch pay for a student in another?
