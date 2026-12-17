import type { PermissionKey } from "@/domain/rbac";

export interface NavItem {
  key: string;
  label: string;
  href: string;
  requiredPermission?: PermissionKey;
  phase?: string;
  disabled?: boolean;
}

export interface NavSection {
  key: string;
  label: string;
  description: string;
  iconName:
    | "layout-dashboard"
    | "graduation-cap"
    | "users"
    | "wallet"
    | "headset"
    | "bar-chart-3"
    | "settings";
  deferred?: boolean;
  items: NavItem[];
}

export const ADMIN_NAV_SECTIONS: NavSection[] = [
  {
    key: "overview",
    label: "نظرة عامة",
    description: "لوحة المتابعة التنفيذية وحالة المرحلة",
    iconName: "layout-dashboard",
    items: [
      {
        key: "overview-main",
        label: "لوحة المتابعة التنفيذية",
        href: "/admin/overview",
        requiredPermission: "overview.view",
      },
    ],
  },
  {
    key: "workspace",
    label: "بوابة الموظف",
    description: "التقرير اليومي والمهام المسندة للموظف",
    iconName: "layout-dashboard",
    items: [
      {
        key: "ws-profile",
        label: "ملفي الشخصي",
        href: "/admin/workspace/profile",
        phase: "P1",
      },
      {
        key: "ws-daily-report",
        label: "التقرير اليومي",
        href: "/admin/workspace/daily-report",
        requiredPermission: "workspace.daily_report.view",
        phase: "P1",
      },
      {
        key: "ws-tasks",
        label: "المهام",
        href: "/admin/workspace/tasks",
        requiredPermission: "workspace.tasks.view",
        phase: "P1",
      },
      {
        key: "ws-advances",
        label: "طلبات السلف",
        href: "/admin/workspace/advances",
        requiredPermission: "workspace.advances.view",
        phase: "P1",
      },
      {
        key: "ws-leaves",
        label: "طلبات الإجازة",
        href: "/admin/workspace/leaves",
        requiredPermission: "workspace.leaves.view",
        phase: "P1",
      },
      {
        key: "ws-late-permissions",
        label: "إذن التأخير الشهري",
        href: "/admin/workspace/late-permissions",
        requiredPermission: "workspace.late_permissions.view",
        phase: "P1",
      },
      {
        key: "ws-branch-assignments",
        label: "تكليفات الفروع المؤقتة",
        href: "/admin/workspace/branch-assignments",
        requiredPermission: "workspace.branch_assignments.view",
        phase: "P1",
      },
    ],
  },
  {
    key: "people",
    label: "الموارد البشرية",
    description: "الموظفون، الحضور، الإجازات، الرواتب، والسلف",
    iconName: "users",
    items: [
      { key: "hr-dash", label: "لوحة الموارد البشرية", href: "/admin/people/dashboard", requiredPermission: "people.dashboard.view", phase: "P1" },
      { key: "hr-branches", label: "الفروع والمواقع", href: "/admin/people/branches", requiredPermission: "people.branches.view", phase: "P1" },
      { key: "hr-depts", label: "الأقسام والمواعيد", href: "/admin/people/departments", requiredPermission: "people.departments.view", phase: "P1" },
      { key: "hr-emp", label: "دليل الموظفين", href: "/admin/people/employees", requiredPermission: "people.employees.view", phase: "P1" },
      { key: "hr-transfers", label: "نقل الموظفين", href: "/admin/people/transfers", requiredPermission: "people.transfers.view", phase: "P1" },
      { key: "hr-att", label: "الحضور والانصراف", href: "/admin/people/attendance", requiredPermission: "people.attendance.view", phase: "P1" },
      { key: "hr-leaves", label: "الإجازات والسياسات", href: "/admin/people/leaves", requiredPermission: "people.leaves.view", phase: "P1" },
      { key: "hr-payroll", label: "الرواتب والتعديلات", href: "/admin/people/payroll", requiredPermission: "people.payroll.view", phase: "P1" },
      { key: "hr-perf", label: "التقييم والمخالفات", href: "/admin/people/performance", requiredPermission: "people.performance.view", phase: "P1" },
      { key: "hr-tasks", label: "المهام والتقارير اليومية", href: "/admin/people/tasks-reports", requiredPermission: "people.tasks_reports.view", phase: "P1" },
      { key: "hr-teachers", label: "شؤون المعلمين", href: "/admin/people/teacher-affairs", requiredPermission: "people.teacher_affairs.view", phase: "P1" },
      { key: "hr-adv", label: "السلف الوظيفية", href: "/admin/people/advances", requiredPermission: "people.advances.view", phase: "P1" },
      { key: "hr-after-hours", label: "الدخول بعد الدوام", href: "/admin/people/after-hours", requiredPermission: "people.after_hours.view", phase: "P1" },
      { key: "hr-late-permissions", label: "إعدادات إذن التأخير", href: "/admin/people/late-permissions", requiredPermission: "people.late_permissions.view", phase: "P1" },
    ],
  },
  {
    key: "academics",
    label: "الأكاديمية والتقنية",
    description: "المناهج، المعلمون، المجموعات، والجداول",
    iconName: "graduation-cap",
    items: [
      { key: "acad-dash", label: "لوحة العمليات", href: "/admin/academics/dashboard", requiredPermission: "academics.dashboard.view", phase: "P2" },
      { key: "acad-courses", label: "المناهج والمسارات", href: "/admin/academics/courses", requiredPermission: "academics.courses.view", phase: "P2" },
      { key: "acad-teachers", label: "المعلمون والبدائل", href: "/admin/academics/teachers", requiredPermission: "academics.teachers.view", phase: "P2" },
      { key: "acad-groups", label: "المجموعات", href: "/admin/academics/groups", requiredPermission: "academics.groups.view", phase: "P2" },
      { key: "acad-schedules", label: "الجداول والحصص", href: "/admin/academics/schedules", requiredPermission: "academics.schedules.view", phase: "P2" },
      { key: "acad-waitlists", label: "قوائم الانتظار", href: "/admin/academics/waitlists", requiredPermission: "academics.waitlists.view", phase: "P2" },
    ],
  },
  {
    key: "educational",
    label: "الإدارة التربوية",
    description: "الحالات، التأهيل، المقاييس، الاستشارات، الورش، وStations",
    iconName: "graduation-cap",
    items: [
      { key: "edu-dash", label: "لوحة المتابعة", href: "/admin/educational/dashboard", requiredPermission: "educational.dashboard.view", phase: "P2" },
      { key: "edu-cases", label: "ملفات الحالات والتقارير", href: "/admin/educational/cases", requiredPermission: "educational.cases.view", phase: "P2" },
      { key: "edu-spec-meet", label: "اجتماعات الأخصائيين", href: "/admin/educational/specialist-meetings", requiredPermission: "educational.specialist_meetings.view", phase: "P2" },
      { key: "edu-teach-meet", label: "اجتماعات المعلمين", href: "/admin/educational/teacher-meetings", requiredPermission: "educational.teacher_meetings.view", phase: "P2" },
      { key: "edu-train", label: "تدريب المعلمين الجدد", href: "/admin/educational/teacher-training", requiredPermission: "educational.teacher_training.view", phase: "P2" },
      { key: "edu-rehab", label: "الجلسات التأهيلية والعلاجية", href: "/admin/educational/rehab-sessions", requiredPermission: "educational.rehab_sessions.view", phase: "P2" },
      { key: "edu-assess", label: "المقاييس والتقييمات", href: "/admin/educational/assessments", requiredPermission: "educational.assessments.view", phase: "P2" },
      { key: "edu-work", label: "إدارة ورش العمل", href: "/admin/educational/workshops", requiredPermission: "educational.workshops.view", phase: "P2" },
      { key: "edu-cons", label: "إدارة الاستشارات", href: "/admin/educational/consultations", requiredPermission: "educational.consultations.view", phase: "P2" },
      { key: "edu-summer", label: "الكورسات الصيفية", href: "/admin/educational/summer-courses", requiredPermission: "educational.summer_courses.view", phase: "P2" },
      { key: "edu-stations", label: "الملاحظون وتقارير Stations", href: "/admin/educational/stations", requiredPermission: "educational.stations.view", phase: "P2" },
    ],
  },
  {
    key: "finance",
    label: "المالية والحسابات",
    description: "الاشتراكات، المدفوعات، الموافقات المؤقتة، والمحافظ",
    iconName: "wallet",
    items: [
      { key: "fin-dash", label: "لوحة المالية", href: "/admin/finance/dashboard", requiredPermission: "finance.dashboard.view", phase: "P3" },
      { key: "fin-subs", label: "الاشتراكات والتجديد", href: "/admin/finance/subscriptions", requiredPermission: "finance.subscriptions.view", phase: "P3" },
      { key: "fin-pay", label: "المدفوعات والموافقات المؤقتة", href: "/admin/finance/payment-management", requiredPermission: "finance.payments.view", phase: "P3" },
      { key: "fin-wal", label: "المحافظ العائلية", href: "/admin/finance/wallet-management", requiredPermission: "finance.wallets.view", phase: "P3" },
      { key: "fin-ref", label: "طلبات الاسترداد والسحب", href: "/admin/finance/refund-requests", requiredPermission: "finance.refunds.view", phase: "P3" },
      { key: "fin-adv", label: "صرف السلف", href: "/admin/finance/employee-loans", requiredPermission: "finance.employee_advances.view", phase: "P3" },
      { key: "fin-dues", label: "مستحقات المعلمين", href: "/admin/finance/salaries-and-dues", requiredPermission: "finance.payroll_dues.view", phase: "P3" },
    ],
  },
  {
    key: "cs",
    label: "خدمة العملاء",
    description: "المتابعة، المكالمات، توزيع الحالات، والجودة",
    iconName: "headset",
    items: [
      { key: "cs-dash", label: "لوحة خدمة العملاء", href: "/admin/customer-service/dashboard", requiredPermission: "cs.dashboard.view", phase: "P4" },
      { key: "cs-work", label: "مساحة العمل والمهام", href: "/admin/customer-service/workspace", requiredPermission: "cs.workspace.view", phase: "P4" },
      { key: "cs-cases", label: "حالات المتابعة والمكالمات", href: "/admin/customer-service/cases", requiredPermission: "cs.cases.view", phase: "P4" },
      { key: "cs-dist", label: "توزيع الحالات", href: "/admin/customer-service/distribution", requiredPermission: "cs.distribution.view", phase: "P4" },
      { key: "cs-team", label: "الفريق وقيادة الوردية", href: "/admin/customer-service/team", requiredPermission: "cs.team.view", phase: "P4" },
      { key: "cs-qa", label: "تقييم الجودة (QA)", href: "/admin/customer-service/qa", requiredPermission: "cs.qa.view", phase: "P4" },
      { key: "cs-comm", label: "سجل التواصل", href: "/admin/customer-service/communications", requiredPermission: "cs.communications.view", phase: "P4" },
      { key: "cs-rep", label: "سجل التقارير", href: "/admin/customer-service/reports", requiredPermission: "cs.reports.view", phase: "P4" },
    ],
  },
  {
    key: "analytics",
    label: "التحليلات (مؤجل)",
    description: "التقارير التنفيذية المجمعة — المرحلة 5",
    iconName: "bar-chart-3",
    deferred: true,
    items: [
      { key: "ana-exec", label: "التقارير التنفيذية", href: "/admin/analytics", requiredPermission: "analytics.executive_reports.view", phase: "P5", disabled: true },
    ],
  },
  {
    key: "settings",
    label: "الإعدادات (مؤجل)",
    description: "الفروع، العملات، الصلاحيات، وسجل التدقيق — المرحلة 5",
    iconName: "settings",
    deferred: true,
    items: [
      { key: "set-sys", label: "الفروع والعملات والصلاحيات", href: "/admin/settings", requiredPermission: "settings.roles.view", phase: "P5", disabled: true },
    ],
  },
];

export interface BreadcrumbSegment {
  label: string;
  href?: string;
}

export function getBreadcrumbs(pathname: string): BreadcrumbSegment[] {
  const crumbs: BreadcrumbSegment[] = [
    { label: "الإدارة", href: "/admin/overview" },
  ];

  for (const section of ADMIN_NAV_SECTIONS) {
    for (const item of section.items) {
      if (pathname === item.href || pathname.startsWith(`${item.href}/`)) {
        if (section.key !== "overview") {
          crumbs.push({ label: section.label });
        }
        crumbs.push({ label: item.label, href: item.href });
        return crumbs;
      }
    }
  }

  return crumbs;
}
