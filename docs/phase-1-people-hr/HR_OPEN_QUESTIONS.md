# People & HR Open Questions — Human Raising Academy Admin V2

**Status:** Unresolved Business & Technical Decisions Requiring Approval Before Phase 1 Implementation

---

## 1. Branch & Currency Unification Questions (ADR-002)

1. **Canonical Branch Catalog:**
   - Legacy `add-employees/new` uses `cairo_main` / `damietta`, while `tasks-daily-reports` and `employee-evaluations` use `riyadh` / `jeddah` / `remote`.
   - **Decision Needed:** Provide the canonical list of active branches, countries, timezones, and default currencies for Phase 1.
2. **Multi-Currency Scope for Advances & Evaluations:**
   - `payroll`, `deductions-bonuses`, and `teachers-hr` support `EGP | SAR | USD`, whereas `advance-requests`, `employee-evaluations`, and `tasks-daily-reports` hardcode `SAR`.
   - **Decision Needed:** Confirm that employee advances and evaluation bonus recommendations use the employee's contract/branch currency (`Money`).

---

## 2. Unresolved HR Business Rules

3. **Leave Policy Default Salary Effects (`leave-policies/data.ts`):**
   - Legacy source explicitly marks all 4 leave policies (`annual`, `sick`, `emergency`, `unpaid`) as `salaryEffect: { mode: "unset" }` with a comment noting the `jsonb` shape is a proposal.
   - **Decision Needed:** Confirm the `SalaryEffect` structure (`none | partial(%) | full`) and initial policy rules per leave type.
4. **Payroll Snapshot Amount Sign Convention (`payroll/data.ts`):**
   - Legacy source comments: `// Amount convention (proposal, confirm): base/class_pay/bonus/deduction are positive; leave_effect is SIGNED`.
   - **Decision Needed:** Confirm this calculation convention (`net = gross + bonuses - deductions + leave_effect`).
5. **Fixed & Fixed+Percentage Teacher Disbursement (`payroll` vs. Finance `salaries-and-dues`):**
   - Finance `salaries-and-dues` only covers `percentage`-only teachers.
   - **Decision Needed:** How are `fixed` employees and `fixed_plus_percentage` teachers disbursed after HR approves the monthly payroll period?
6. **Attendance Violation Threshold & Streak Edge Cases (`violations/data.ts`):**
   - Confirm whether `MAX_UNRESOLVED = 3` and `STREAK_DAYS = 4` (1 hour early arrival) are fixed academy-wide or configurable per branch/policy, and what exact deduction amount/percentage is triggered at `3` violations.
7. **Evaluation Weights & Termination Thresholds (`employee-evaluations`):**
   - Confirm whether the `30/25/30/15` weights can be edited live by HR or only per cycle, and whether `>= 3` violations automatically forces `terminate_remove` or is advisory only.
8. **Unwired Legacy Actions Scope:**
   - Confirm expected behavior for legacy UI-only buttons before wiring them in Phase 1:
     - Dashboard pending leave quick Approve/Reject & `إلغاء الخصم`.
     - Attendance `تسجيل عذر` (`FilePlus`) modal/form fields.
     - Leave Requests row `Eye` details drawer & CSV export columns.
     - Payroll & Deductions-Bonuses CSV/Excel export formats.
     - Violations `إلغاء الخصم` (require reason/audit note?).
9. **Employee `"unlinked"` Status:**
   - Confirm the exact workflow for linking an `"unlinked"` employee record to a system user account (manual invite vs. Settings user creation in Phase 5).
