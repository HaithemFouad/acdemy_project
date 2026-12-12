export const ROLE_DASHBOARDS: Record<string, string> = {
  ceo: "/admin/overview",
  admin: "/admin/overview",
  hr: "/admin/people/dashboard",
  department_head: "/admin/overview",
  team_lead: "/admin/overview",
  technical: "/admin/academics/dashboard",
  accountant: "/admin/finance/dashboard",
  cs: "/admin/customer-service/dashboard",
  assist: "/admin/workspace/daily-report",
};

export const HR_ALL_PERMISSIONS: string[] = [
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
  "people.after_hours.view",
  "people.after_hours.manage",
  "people.late_permissions.view",
  "people.late_permissions.manage",
  "people.leaves.approve",
  "people.leaves.manage_policies",
];

export const ACADEMICS_ALL_PERMISSIONS: string[] = [
  "academics.dashboard.view",
  "academics.courses.view",
  "academics.teachers.view",
  "academics.groups.view",
  "academics.schedules.view",
  "academics.waitlists.view",
];

export const FINANCE_ALL_PERMISSIONS: string[] = [
  "finance.dashboard.view",
  "finance.subscriptions.view",
  "finance.payments.view",
  "finance.wallets.view",
  "finance.refunds.view",
  "finance.employee_advances.view",
  "finance.payroll_dues.view",
];

export const CS_ALL_PERMISSIONS: string[] = [
  "cs.dashboard.view",
  "cs.workspace.view",
  "cs.cases.view",
  "cs.distribution.view",
  "cs.team.view",
  "cs.qa.view",
  "cs.communications.view",
  "cs.reports.view",
];

export const WORKSPACE_DEFAULT_PERMISSIONS: string[] = [
  "workspace.daily_report.view",
  "workspace.tasks.view",
  "workspace.advances.view",
  "workspace.leaves.view",
  "workspace.late_permissions.view",
  "workspace.branch_assignments.view",
];

export function getDepartmentLeadPermissions(departmentId?: string | null): string[] {
  switch (departmentId) {
    case "hr":
      return [...HR_ALL_PERMISSIONS, ...WORKSPACE_DEFAULT_PERMISSIONS];
    case "tech":
    case "academics":
      return [...ACADEMICS_ALL_PERMISSIONS, ...WORKSPACE_DEFAULT_PERMISSIONS];
    case "finance":
      return [...FINANCE_ALL_PERMISSIONS, ...WORKSPACE_DEFAULT_PERMISSIONS];
    case "cs":
      return [...CS_ALL_PERMISSIONS, ...WORKSPACE_DEFAULT_PERMISSIONS];
    case "admin":
      return ["overview.view", ...HR_ALL_PERMISSIONS, ...WORKSPACE_DEFAULT_PERMISSIONS];
    default:
      return [...WORKSPACE_DEFAULT_PERMISSIONS];
  }
}

export const ROLE_DEFAULT_PERMISSIONS: Record<string, string[]> = {
  ceo: ["*"],
  admin: ["*"],
  hr: [...HR_ALL_PERMISSIONS, ...WORKSPACE_DEFAULT_PERMISSIONS],
  technical: [...ACADEMICS_ALL_PERMISSIONS, ...WORKSPACE_DEFAULT_PERMISSIONS],
  accountant: [...FINANCE_ALL_PERMISSIONS, ...WORKSPACE_DEFAULT_PERMISSIONS],
  cs: [...CS_ALL_PERMISSIONS, ...WORKSPACE_DEFAULT_PERMISSIONS],
  department_head: [...WORKSPACE_DEFAULT_PERMISSIONS],
  team_lead: [...WORKSPACE_DEFAULT_PERMISSIONS],
  assist: ["people.attendance.view", ...WORKSPACE_DEFAULT_PERMISSIONS],
};

const PERMISSION_TO_ROUTE: Array<[string, string]> = [
  ["overview.view", "/admin/overview"],
  ["people.dashboard.view", "/admin/people/dashboard"],
  ["people.branches.view", "/admin/people/branches"],
  ["people.departments.view", "/admin/people/departments"],
  ["people.employees.view", "/admin/people/employees"],
  ["people.transfers.view", "/admin/people/transfers"],
  ["people.attendance.view", "/admin/people/attendance"],
  ["people.leaves.view", "/admin/people/leaves"],
  ["people.payroll.view", "/admin/people/payroll"],
  ["people.performance.view", "/admin/people/performance"],
  ["people.tasks_reports.view", "/admin/people/tasks-reports"],
  ["people.teacher_affairs.view", "/admin/people/teacher-affairs"],
  ["people.advances.view", "/admin/people/advances"],
  ["academics.dashboard.view", "/admin/academics/dashboard"],
  ["finance.dashboard.view", "/admin/finance/dashboard"],
  ["cs.dashboard.view", "/admin/customer-service/dashboard"],
  ["workspace.daily_report.view", "/admin/workspace/daily-report"],
  ["workspace.tasks.view", "/admin/workspace/tasks"],
  ["workspace.advances.view", "/admin/workspace/advances"],
  ["workspace.leaves.view", "/admin/workspace/leaves"],
];

export function resolveDashboardRoute(
  roleId: string,
  permissions: string[],
): string {
  if (permissions.includes("*") || roleId === "ceo" || roleId === "admin") {
    return "/admin/overview";
  }
  for (const [perm, route] of PERMISSION_TO_ROUTE) {
    if (permissions.includes(perm)) {
      return route;
    }
  }
  return ROLE_DASHBOARDS[roleId] ?? "/admin/workspace/daily-report";
}
