# People & HR RBAC Requirements — Human Raising Academy Admin V2

**Status:** Phase 1 Discovery (Aligned with `RBAC_DESIGN.md` / ADR-004)  
**Rule:** Defines required capability keys, sensitive operations, and branch-scope rules without inventing final role-to-permission assignments.

---

## 1. Proposed Capability Keys (`people.*`)

| Screen / Domain | Capability Keys | Notes |
|---|---|---|
| Dashboard | `people.dashboard.view` | Branch-scoped KPIs & widgets |
| Employees Directory | `people.employees.view`, `people.employees.create`, `people.employees.edit`, `people.employees.toggle_status`, `people.employees.transfer`, `people.employees.documents.view`, `people.employees.export` | Must respect CEO lock |
| Attendance | `people.attendance.view`, `people.attendance.excuse_absence` | Excuse action was unwired in legacy |
| Leaves & Policies | `people.leaves.view`, `people.leaves.approve`, `people.leaves.reject`, `people.leave_policies.manage`, `people.leave_balances.edit` | Separate request approval from policy/balance editing |
| Payroll & Adjustments | `people.payroll.view`, `people.payroll.approve_period`, `people.payroll.export`, `people.adjustments.create` | Adjustments locked after period approval |
| Evaluations | `people.evaluations.view`, `people.evaluations.edit_weights`, `people.evaluations.decide`, `people.evaluations.export` | Independent from Violations |
| Violations & Discipline | `people.violations.view`, `people.violations.reverse_deduction` | Independent workflow, ledger & permissions from Evaluations |
| Tasks & Daily Reports | `people.tasks_reports.view`, `people.tasks.assign`, `people.reports.audit`, `people.tasks.overdue_governance` | Deduction proposal requires Finance dual approval |
| Teacher Affairs | `people.teacher_affairs.view`, `people.teacher_contracts.manage`, `people.teacher_events.approve`, `people.substitutes.approve` | Contract edits separated from event/sub approvals |
| Advances | `people.advances.view`, `people.advances.screen`, `people.advances.forward_to_finance` | Forwarding locks HR edits |

---

## 2. Mandatory Sensitive Operations & Governance Guards

1. **CEO Lock Protection (Verified Legacy Rule):**
   - No HR permission may allow editing, deactivating, or assigning the `CEO` role (`employees` directory, `[id]` profile, and `employees/new`).
   - Only a system-protected `CEO` (or future designated super-admin invariant) may hold/modify CEO-level access.
2. **Payroll Period Freeze:**
   - `people.payroll.approve_period` freezes the period; once `approved` or `locked`, `people.adjustments.create` is blocked.
3. **Advance Forwarding Lock:**
   - `people.advances.forward_to_finance` transitions status to `accounting` and locks HR amount/installment edits.
4. **Overdue Task Deduction Dual-Control:**
   - Proposing a `deduction` via `people.tasks.overdue_governance` cannot execute standalone; it requires Finance confirmation.
5. **Document & National ID Privacy:**
   - Viewing/downloading employee documents (`people.employees.documents.view`) and national IDs must be explicitly gated and branch-scoped.

---

## 3. Branch Scope Requirements

- Every employee, teacher, attendance log, violation, leave, payroll snapshot, advance, task, and daily report carries a `branchId`.
- Frontend UI filters & branch switcher respect `AccessContext.branchScope` (`all | assigned | primary`).
- **Employee Transfers:** Transferring an employee between branches requires access to the source branch (and target branch visibility per backend policy, to be enforced server-side in Phase 6).
