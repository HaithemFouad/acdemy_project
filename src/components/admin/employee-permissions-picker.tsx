"use client";

import { useMemo } from "react";
import { CheckSquare, ShieldCheck } from "lucide-react";
import { ADMIN_NAV_SECTIONS } from "@/lib/navigation/admin-nav";

const HR_DEFAULT_PERMISSIONS = [
  "people.dashboard.view",
  "people.branches.view",
  "people.departments.view",
  "people.employees.view",
  "people.employees.create",
  "people.employees.edit",
  "people.transfers.view",
  "people.attendance.view",
  "people.leaves.view",
  "people.payroll.view",
  "people.performance.view",
  "people.tasks_reports.view",
  "people.teacher_affairs.view",
  "people.advances.view",
];

const ACADEMICS_DEFAULT_PERMISSIONS = [
  "academics.dashboard.view",
  "academics.courses.view",
  "academics.teachers.view",
  "academics.groups.view",
  "academics.schedules.view",
  "academics.waitlists.view",
];

const FINANCE_DEFAULT_PERMISSIONS = [
  "finance.dashboard.view",
  "finance.subscriptions.view",
  "finance.payments.view",
  "finance.wallets.view",
  "finance.refunds.view",
  "finance.employee_advances.view",
  "finance.payroll_dues.view",
];

const CS_DEFAULT_PERMISSIONS = [
  "cs.dashboard.view",
  "cs.workspace.view",
  "cs.cases.view",
  "cs.distribution.view",
  "cs.team.view",
  "cs.qa.view",
  "cs.communications.view",
  "cs.reports.view",
];

const WORKSPACE_DEFAULT_PERMISSIONS = [
  "workspace.daily_report.view",
  "workspace.tasks.view",
  "workspace.advances.view",
  "workspace.leaves.view",
];

export function getDefaultPermissionsForRole(roleId: string): string[] {
  switch (roleId) {
    case "ceo":
    case "admin":
      return ["*"];
    case "hr":
      return [...HR_DEFAULT_PERMISSIONS, ...WORKSPACE_DEFAULT_PERMISSIONS];
    case "technical":
      return [...ACADEMICS_DEFAULT_PERMISSIONS, ...WORKSPACE_DEFAULT_PERMISSIONS];
    case "accountant":
      return [...FINANCE_DEFAULT_PERMISSIONS, ...WORKSPACE_DEFAULT_PERMISSIONS];
    case "cs":
      return [...CS_DEFAULT_PERMISSIONS, ...WORKSPACE_DEFAULT_PERMISSIONS];
    case "team_lead":
      return [
        "people.dashboard.view",
        "people.tasks_reports.view",
        "people.attendance.view",
        ...WORKSPACE_DEFAULT_PERMISSIONS,
      ];
    default:
      return ["people.attendance.view", ...WORKSPACE_DEFAULT_PERMISSIONS];
  }
}

const ROLE_SECTION_KEYS: Record<string, string[]> = {
  hr: ["people", "workspace"],
  team_lead: ["people", "workspace"],
  assist: ["people", "workspace"],
  technical: ["academics", "workspace"],
  accountant: ["finance", "workspace"],
  cs: ["cs", "workspace"],
};

export function EmployeePermissionsPicker({
  roleId,
  value,
  onChange,
}: {
  roleId: string;
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const sections = useMemo(() => {
    const allowedKeys = ROLE_SECTION_KEYS[roleId];
    return ADMIN_NAV_SECTIONS.filter(
      (s) => !s.deferred && (!allowedKeys || allowedKeys.includes(s.key)),
    );
  }, [roleId]);

  const isAllStar = value.includes("*");

  if (!roleId) {
    return (
      <div className="rounded-2xl border border-dashed border-border-default bg-hr-surface-container-low/40 p-4 text-center text-body-sm text-hr-on-surface-variant">
        اختر الدور داخل النظام أولاً لعرض صفحات القسم وتحديد الصلاحيات الخاصة بالموظف.
      </div>
    );
  }

  if (roleId === "ceo" || roleId === "admin" || isAllStar) {
    return (
      <div className="rounded-2xl border border-hr-primary/20 bg-hr-primary/5 p-4 text-body-sm text-hr-on-surface">
        <div className="flex items-center gap-2 font-bold text-hr-primary">
          <ShieldCheck size={18} />
          <span>صلاحية شاملة (CEO / الإدارة العليا)</span>
        </div>
        <p className="mt-1 text-hr-on-surface-variant">
          يرى جميع الأقسام والصفحات في النظام بالكامل (`*`).
        </p>
      </div>
    );
  }

  const togglePermission = (perm: string) => {
    if (value.includes(perm)) {
      onChange(value.filter((p) => p !== perm));
    } else {
      onChange([...value, perm]);
    }
  };

  const toggleSection = (sectionPerms: string[]) => {
    const allSelected = sectionPerms.every((p) => value.includes(p));
    if (allSelected) {
      onChange(value.filter((p) => !sectionPerms.includes(p)));
    } else {
      const merged = new Set([...value, ...sectionPerms]);
      onChange([...merged]);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-label-lg font-bold text-hr-on-surface">
          <CheckSquare size={18} className="text-hr-primary" />
          <span>الصفحات المسموح للموظف برؤيتها ({value.length})</span>
        </div>
        <button
          type="button"
          onClick={() => onChange(getDefaultPermissionsForRole(roleId))}
          className="rounded-xl bg-hr-surface-container-low px-3 py-1.5 text-xs font-bold text-hr-primary hover:bg-hr-surface-container cursor-pointer"
        >
          تطبيق الصلاحيات الافتراضية للدور
        </button>
      </div>

      <div
        className={
          sections.length === 1
            ? "grid grid-cols-1 gap-4"
            : "grid grid-cols-1 gap-4 md:grid-cols-2"
        }
      >
        {sections.map((sec) => {
          const perms = sec.items
            .map((i) => i.requiredPermission)
            .filter((p): p is string => Boolean(p));
          const allSelected =
            perms.length > 0 && perms.every((p) => value.includes(p));

          return (
            <div
              key={sec.key}
              className="rounded-2xl border border-border-subtle bg-hr-surface-container-low/50 p-4"
            >
              <div className="mb-3 flex items-center justify-between border-b border-border-subtle pb-2">
                <span className="text-sm font-bold text-hr-on-surface">
                  {sec.label}
                </span>
                <button
                  type="button"
                  onClick={() => toggleSection(perms)}
                  className="text-xs font-semibold text-hr-primary hover:underline cursor-pointer"
                >
                  {allSelected ? "إلغاء القسم" : "تحديد القسم"}
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {sec.items.map((item) => {
                  const perm = item.requiredPermission;
                  if (!perm) return null;
                  const checked = value.includes(perm);
                  return (
                    <label
                      key={item.key}
                      className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-xs hover:bg-hr-surface-container"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePermission(perm)}
                        className="h-4 w-4 rounded accent-hr-primary"
                      />
                      <span className="text-hr-on-surface">{item.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
