import type { Branch, BranchId } from "@/domain/branch-currency";
import type {
  AdvanceRequest,
  AttendanceRecord,
  DailyReport,
  Department,
  Employee,
  EvaluationRecord,
  EvaluationWeights,
  LeaveBalance,
  LeavePolicy,
  LeaveRequest,
  PayrollAdjustment,
  PayrollPeriod,
  PayrollSnapshot,
  StaffTask,
  SubstituteAssignment,
  TeacherContract,
  TeacherEntitlement,
  TeacherSessionEvent,
  TeacherSummary,
  Team,
  ViolationRecord,
} from "@/domain/people";

/**
 * Phase 1 UI-Contract Preview Store (Backend-Agnostic).
 *
 * NOTE: Initial entries exist solely to exercise UI workflows, filters,
 * multi-branch scoping, and multi-currency formatting while ADR-001 (Backend)
 * remains undecided. Replace with real backend adapters in Phase 6.
 */

export const SAMPLE_BRANCHES: Branch[] = [
  {
    id: "br_cairo",
    code: "CAI-01",
    name: { ar: "فرع القاهرة (مدينة نصر)", en: "Cairo Nasr City" },
    countryCode: "EG",
    timezone: "Africa/Cairo",
    defaultCurrencyCode: "EGP",
    type: "physical",
    status: "active",
  },
  {
    id: "br_damietta",
    code: "DAM-01",
    name: { ar: "فرع دمياط الجديدة", en: "New Damietta" },
    countryCode: "EG",
    timezone: "Africa/Cairo",
    defaultCurrencyCode: "EGP",
    type: "physical",
    status: "active",
  },
  {
    id: "br_online",
    code: "REM-01",
    name: { ar: "الفرع الافتراضي (عن بُعد)", en: "Virtual / Remote" },
    countryCode: "EG",
    timezone: "Africa/Cairo",
    defaultCurrencyCode: "USD",
    type: "virtual",
    status: "active",
  },
];

export const SAMPLE_DEPARTMENTS: Department[] = [
  { id: "hr", nameAr: "الموارد البشرية" },
  { id: "tech", nameAr: "الشؤون الأكاديمية والتقنية" },
  { id: "finance", nameAr: "المالية والحسابات" },
  { id: "cs", nameAr: "خدمة العملاء" },
  { id: "admin", nameAr: "الإدارة والعمليات" },
];

export const SAMPLE_TEAMS: Team[] = [
  { id: "tm_hr", departmentId: "hr", nameAr: "فريق شؤون الأفراد", leadName: "سارة محمود", subordinatesCount: 3, maxSubordinates: 8 },
  { id: "tm_dev", departmentId: "tech", nameAr: "فريق التطوير التقني", leadName: "زياد إبراهيم", subordinatesCount: 5, maxSubordinates: 10 },
  { id: "tm_cs", departmentId: "cs", nameAr: "فريق دعم أولياء الأمور", leadName: "عمر طارق", subordinatesCount: 6, maxSubordinates: 12 },
  { id: "tm_fin", departmentId: "finance", nameAr: "فريق المحاسبة", leadName: "ياسمين فتحي", subordinatesCount: 3, maxSubordinates: 6 },
];

export const INITIAL_EMPLOYEES: Employee[] = [
  {
    id: "emp_ceo",
    code: "EMP-0001",
    fullName: "د. طارق المنصور",
    nationalId: "28501011234567",
    email: "ceo@hra.academy",
    countryCode: "+20",
    phone: "1000000001",
    hireDate: "2022-01-01",
    jobTitle: "الرئيس التنفيذي",
    branchId: "br_cairo",
    departmentId: "admin",
    teamId: null,
    isTeamLead: true,
    roleId: "ceo",
    roleLabel: "CEO",
    workMode: "office",
    workStart: "09:00",
    workEnd: "17:00",
    baseSalary: { amountMinor: 0, currencyCode: "EGP" },
    salaryEffectiveDate: "2022-01-01",
    status: "active",
    transferHistory: [],
  },
  {
    id: "emp_1",
    code: "EMP-0102",
    fullName: "سارة محمود حسن",
    nationalId: "29405121234561",
    email: "sara.hr@hra.academy",
    countryCode: "+20",
    phone: "1012345678",
    hireDate: "2023-03-15",
    jobTitle: "أخصائي موارد بشرية",
    branchId: "br_cairo",
    departmentId: "hr",
    teamId: "tm_hr",
    isTeamLead: true,
    roleId: "hr",
    roleLabel: "HR",
    workMode: "office",
    workStart: "09:00",
    workEnd: "17:00",
    baseSalary: { amountMinor: 1200000, currencyCode: "EGP" },
    salaryEffectiveDate: "2025-01-01",
    status: "active",
    transferHistory: [],
  },
  {
    id: "emp_2",
    code: "EMP-0104",
    fullName: "زياد إبراهيم الفاسي",
    nationalId: "29308201234562",
    email: "ziad.tech@hra.academy",
    countryCode: "+966",
    phone: "501234567",
    hireDate: "2023-11-10",
    jobTitle: "قائد فريق تقني",
    branchId: "br_riyadh",
    departmentId: "tech",
    teamId: "tm_dev",
    isTeamLead: true,
    roleId: "team_lead",
    roleLabel: "Team Lead",
    workMode: "remote",
    workStart: "10:00",
    workEnd: "18:00",
    baseSalary: { amountMinor: 950000, currencyCode: "SAR" },
    salaryEffectiveDate: "2025-02-01",
    status: "active",
    transferHistory: [],
  },
  {
    id: "emp_3",
    code: "EMP-0106",
    fullName: "عمر طارق المهدي",
    nationalId: "29611051234563",
    email: "omar.cs@hra.academy",
    countryCode: "+20",
    phone: "1098765432",
    hireDate: "2024-09-01",
    jobTitle: "مشرف خدمة العملاء",
    branchId: "br_cairo",
    departmentId: "cs",
    teamId: "tm_cs",
    isTeamLead: false,
    roleId: "cs",
    roleLabel: "CS",
    workMode: "office",
    workStart: "09:00",
    workEnd: "17:00",
    baseSalary: { amountMinor: 850000, currencyCode: "EGP" },
    salaryEffectiveDate: "2025-01-01",
    status: "active",
    transferHistory: [],
  },
  {
    id: "emp_4",
    code: "EMP-0109",
    fullName: "ليلى حسن عبد الله",
    nationalId: "29704151234564",
    email: "laila.ops@hra.academy",
    countryCode: "+20",
    phone: "1122334455",
    hireDate: "2026-11-15",
    jobTitle: "منسقة عمليات عن بُعد",
    branchId: "br_online",
    departmentId: "admin",
    teamId: null,
    isTeamLead: false,
    roleId: null,
    roleLabel: null,
    workMode: "remote",
    workStart: "11:00",
    workEnd: "19:00",
    baseSalary: { amountMinor: 90000, currencyCode: "USD" },
    salaryEffectiveDate: "2026-11-15",
    status: "unlinked",
    transferHistory: [],
  },
];

export const INITIAL_ATTENDANCE: AttendanceRecord[] = [
  { id: "att_1", employeeId: "emp_1", employeeName: "سارة محمود حسن", employeeCode: "EMP-0102", branchId: "br_cairo", departmentId: "hr", workMode: "office", date: "2026-12-01", checkInAt: "08:54", checkOutAt: "17:02", lateMinutes: 0, status: "present" },
  { id: "att_2", employeeId: "emp_2", employeeName: "زياد إبراهيم الفاسي", employeeCode: "EMP-0104", branchId: "br_riyadh", departmentId: "tech", workMode: "remote", date: "2026-12-01", checkInAt: "10:18", checkOutAt: null, lateMinutes: 18, status: "late" },
  { id: "att_3", employeeId: "emp_3", employeeName: "عمر طارق المهدي", employeeCode: "EMP-0106", branchId: "br_cairo", departmentId: "cs", workMode: "office", date: "2026-12-01", checkInAt: null, checkOutAt: null, lateMinutes: 0, status: "unexcused_absent" },
  { id: "att_4", employeeId: "emp_4", employeeName: "ليلى حسن عبد الله", employeeCode: "EMP-0109", branchId: "br_online", departmentId: "admin", workMode: "remote", date: "2026-12-01", checkInAt: null, checkOutAt: null, lateMinutes: 0, status: "on_leave" },
];

export const INITIAL_VIOLATIONS: ViolationRecord[] = [
  { id: "vio_1", employeeId: "emp_3", employeeName: "عمر طارق المهدي", jobTitle: "مشرف خدمة العملاء", branchId: "br_cairo", departmentId: "cs", monthKey: "2026-11", unresolvedCount: 3, resolvedCount: 0, lastViolationDay: 18, lastLateMinutes: 45, streakDays: 0, deductionStatus: "active", disciplinePoints: 4 },
  { id: "vio_2", employeeId: "emp_2", employeeName: "زياد إبراهيم الفاسي", jobTitle: "قائد فريق تقني", branchId: "br_riyadh", departmentId: "tech", monthKey: "2026-11", unresolvedCount: 1, resolvedCount: 1, lastViolationDay: 12, lastLateMinutes: 20, streakDays: 3, deductionStatus: "none", disciplinePoints: 8 },
  { id: "vio_3", employeeId: "emp_1", employeeName: "سارة محمود حسن", jobTitle: "أخصائي موارد بشرية", branchId: "br_cairo", departmentId: "hr", monthKey: "2026-11", unresolvedCount: 0, resolvedCount: 0, streakDays: 0, deductionStatus: "none", disciplinePoints: 12 },
];

export const INITIAL_LEAVE_REQUESTS: LeaveRequest[] = [
  { id: "lv_1", personId: "emp_3", personName: "عمر طارق المهدي", personCode: "EMP-0106", personKind: "employee", branchId: "br_cairo", departmentId: "cs", leaveType: "annual", startDate: "2026-12-05", endDate: "2026-12-07", daysCount: 3, reason: "إجازة عائلية مجدولة", status: "pending", substituteRequired: false, substituteAssigned: false, submittedAt: "2026-11-29" },
  { id: "lv_2", personId: "t_1", personName: "د. أحمد عبد الرؤوف", personCode: "TCH-1082", personKind: "teacher", branchId: "br_cairo", departmentId: "tech", leaveType: "emergency", startDate: "2026-12-03", endDate: "2026-12-03", daysCount: 1, reason: "ظرف صحي طارئ", status: "pending", substituteRequired: true, substituteAssigned: false, submittedAt: "2026-11-30" },
  { id: "lv_3", personId: "emp_4", personName: "ليلى حسن عبد الله", personCode: "EMP-0109", personKind: "employee", branchId: "br_online", departmentId: "admin", leaveType: "sick", startDate: "2026-12-01", endDate: "2026-12-02", daysCount: 2, reason: "إجازة مرضية معتمدة", status: "approved", substituteRequired: false, substituteAssigned: false, submittedAt: "2026-11-28" },
];

export const INITIAL_LEAVE_POLICIES: LeavePolicy[] = [
  { id: "lp_1", leaveType: "annual", salaryEffect: { mode: "unset" }, effectiveFrom: "2026-01-01", effectiveTo: null },
  { id: "lp_2", leaveType: "sick", salaryEffect: { mode: "unset" }, effectiveFrom: "2026-01-01", effectiveTo: null },
  { id: "lp_3", leaveType: "emergency", salaryEffect: { mode: "unset" }, effectiveFrom: "2026-01-01", effectiveTo: null },
  { id: "lp_4", leaveType: "unpaid", salaryEffect: { mode: "unset" }, effectiveFrom: "2026-01-01", effectiveTo: null },
];

export const INITIAL_LEAVE_BALANCES: LeaveBalance[] = [
  { id: "lb_1", employeeId: "emp_1", personName: "سارة محمود حسن", personCode: "EMP-0102", branchId: "br_cairo", leaveType: "annual", year: 2026, entitledDays: 21, usedDays: 5 },
  { id: "lb_2", employeeId: "emp_2", personName: "زياد إبراهيم الفاسي", personCode: "EMP-0104", branchId: "br_riyadh", leaveType: "annual", year: 2026, entitledDays: 21, usedDays: 8 },
  { id: "lb_3", employeeId: "emp_3", personName: "عمر طارق المهدي", personCode: "EMP-0106", branchId: "br_cairo", leaveType: "emergency", year: 2026, entitledDays: 6, usedDays: 2 },
];

export const INITIAL_PAYROLL_PERIODS: PayrollPeriod[] = [
  { id: "per_2026_11", label: "نوفمبر 2026", startDate: "2026-11-01", endDate: "2026-11-30", status: "draft" },
  { id: "per_2026_10", label: "أكتوبر 2026", startDate: "2026-10-01", endDate: "2026-10-31", status: "approved", approvedBy: "سارة محمود حسن", approvedAt: "2026-11-02T10:00:00Z" },
];

export const INITIAL_PAYROLL_SNAPSHOTS: PayrollSnapshot[] = [
  {
    id: "snap_1",
    periodId: "per_2026_11",
    branchId: "br_cairo",
    currencyCode: "EGP",
    personId: "emp_1",
    personName: "سارة محمود حسن",
    personCode: "EMP-0102",
    jobTitle: "أخصائي موارد بشرية",
    departmentId: "hr",
    personKind: "employee",
    lines: [
      { type: "base", description: "الراتب الأساسي الشهري", amountMinor: 1200000, source: "base_contract" },
      { type: "bonus", description: "مكافأة التزام وانضباط", amountMinor: 100000, source: "hr_action" },
    ],
  },
  {
    id: "snap_2",
    periodId: "per_2026_11",
    branchId: "br_riyadh",
    currencyCode: "SAR",
    personId: "emp_2",
    personName: "زياد إبراهيم الفاسي",
    personCode: "EMP-0104",
    jobTitle: "قائد فريق تقني",
    departmentId: "tech",
    personKind: "employee",
    lines: [
      { type: "base", description: "الراتب الأساسي الشهري", amountMinor: 950000, source: "base_contract" },
      { type: "deduction", description: "تأخير متكرر", amountMinor: 30000, source: "hr_action" },
    ],
  },
  {
    id: "snap_3",
    periodId: "per_2026_11",
    branchId: "br_cairo",
    currencyCode: "EGP",
    personId: "t_2",
    personName: "أ. سارة القحطاني",
    personCode: "TCH-2041",
    jobTitle: "معلمة واجهات وتجربة المستخدم",
    departmentId: "tech",
    personKind: "teacher",
    lines: [
      { type: "class_pay", description: "استحقاق الحصص (نظام النسبة)", amountMinor: 840000, source: "class_entitlement" },
    ],
  },
];

export const INITIAL_PAYROLL_ADJUSTMENTS: PayrollAdjustment[] = [
  { id: "adj_1", periodId: "per_2026_11", branchId: "br_cairo", employeeId: "emp_1", employeeName: "سارة محمود حسن", departmentId: "hr", type: "bonus", amount: { amountMinor: 100000, currencyCode: "EGP" }, reason: "مكافأة إغلاق تقييمات الشهر", createdAt: "2026-11-25", createdBy: "إدارة الموارد البشرية" },
  { id: "adj_2", periodId: "per_2026_11", branchId: "br_riyadh", employeeId: "emp_2", employeeName: "زياد إبراهيم الفاسي", departmentId: "tech", type: "deduction", amount: { amountMinor: 30000, currencyCode: "SAR" }, reason: "خصم إداري", createdAt: "2026-11-26", createdBy: "إدارة الموارد البشرية" },
];

export const INITIAL_EVALUATION_WEIGHTS: EvaluationWeights = {
  attendance: 30,
  dailyReports: 25,
  tasks: 30,
  discipline: 15,
};

export const INITIAL_EVALUATIONS: EvaluationRecord[] = [
  { id: "ev_1", employeeId: "emp_1", employeeName: "سارة محمود حسن", employeeCode: "EMP-0102", jobTitle: "أخصائي موارد بشرية", branchId: "br_cairo", departmentId: "hr", cycleLabel: "نوفمبر 2026", attendanceScore: 96, dailyReportsScore: 94, tasksScore: 92, disciplineScore: 100, unresolvedViolationsSummary: 0, recommendation: "retain_reward" },
  { id: "ev_2", employeeId: "emp_2", employeeName: "زياد إبراهيم الفاسي", employeeCode: "EMP-0104", jobTitle: "قائد فريق تقني", branchId: "br_riyadh", departmentId: "tech", cycleLabel: "نوفمبر 2026", attendanceScore: 84, dailyReportsScore: 86, tasksScore: 88, disciplineScore: 82, unresolvedViolationsSummary: 1, recommendation: "retain" },
  { id: "ev_3", employeeId: "emp_3", employeeName: "عمر طارق المهدي", employeeCode: "EMP-0106", jobTitle: "مشرف خدمة العملاء", branchId: "br_cairo", departmentId: "cs", cycleLabel: "نوفمبر 2026", attendanceScore: 62, dailyReportsScore: 68, tasksScore: 65, disciplineScore: 48, unresolvedViolationsSummary: 3, recommendation: "terminate_remove" },
];

export const INITIAL_DAILY_REPORTS: DailyReport[] = [
  { id: "rep_1", employeeId: "emp_1", employeeName: "سارة محمود حسن", employeeCode: "EMP-0102", branchId: "br_cairo", departmentId: "hr", reportDate: "2026-11-30", submittedAt: "16:45", progressPercent: 100, status: "received", summary: "مراجعة ملفات التعيينات الجديدة وتحديث أرصدة الإجازات." },
  { id: "rep_2", employeeId: "emp_2", employeeName: "زياد إبراهيم الفاسي", employeeCode: "EMP-0104", branchId: "br_riyadh", departmentId: "tech", reportDate: "2026-11-30", submittedAt: "18:20", progressPercent: 80, status: "late", summary: "متابعة تجهيز بيئة الحصص المباشرة وتوزيع المهام." },
  { id: "rep_3", employeeId: "emp_3", employeeName: "عمر طارق المهدي", employeeCode: "EMP-0106", branchId: "br_cairo", departmentId: "cs", reportDate: "2026-11-30", submittedAt: null, progressPercent: null, status: "not_sent", summary: "لم يتم إرسال التقرير اليومي." },
];

export const INITIAL_STAFF_TASKS: StaffTask[] = [
  { id: "tsk_1", code: "HR-T-101", title: "تحديث عقود المعلمين الجدد", description: "مراجعة وتوثيق العقود السارية قبل إقفال فترة الرواتب.", assigneeId: "emp_1", assigneeName: "سارة محمود حسن", branchId: "br_cairo", departmentId: "hr", sentDate: "2026-11-25", dueDate: "2026-12-02", status: "in_progress" },
  { id: "tsk_2", code: "HR-T-102", title: "إغلاق متابعة الحالات المتأخرة", description: "تسليم ملخص متابعات خدمة العملاء الأسبوعي.", assigneeId: "emp_3", assigneeName: "عمر طارق المهدي", branchId: "br_cairo", departmentId: "cs", sentDate: "2026-11-20", dueDate: "2026-11-28", status: "overdue" },
];

export const INITIAL_TEACHERS: TeacherSummary[] = [
  { id: "t_1", name: "د. أحمد عبد الرؤوف", code: "TCH-1082", specialty: "الذكاء الاصطناعي وتعلم الآلة", branchId: "br_cairo", status: "active" },
  { id: "t_2", name: "أ. سارة القحطاني", code: "TCH-2041", specialty: "واجهات وتجربة المستخدم", branchId: "br_riyadh", status: "active" },
  { id: "t_3", name: "م. عمر العلي", code: "TCH-3019", specialty: "نظم وسحابة DevOps", branchId: "br_online", status: "active" },
];

export const INITIAL_TEACHER_CONTRACTS: TeacherContract[] = [
  { id: "tc_1", teacherId: "t_1", model: "fixed_plus_percentage", fixedAmount: { amountMinor: 400000, currencyCode: "EGP" }, percentage: 30, currencyCode: "EGP", effectiveFrom: "2026-01-01", effectiveTo: null },
  { id: "tc_2", teacherId: "t_2", model: "percentage", percentage: 45, currencyCode: "SAR", effectiveFrom: "2026-03-01", effectiveTo: null },
  { id: "tc_3", teacherId: "t_3", model: "fixed", fixedAmount: { amountMinor: 120000, currencyCode: "USD" }, currencyCode: "USD", effectiveFrom: "2026-01-01", effectiveTo: null },
];

export const INITIAL_TEACHER_EVENTS: TeacherSessionEvent[] = [
  { id: "te_1", teacherId: "t_1", branchId: "br_cairo", type: "late", sessionTitle: "مقدمة تعلم الآلة - المستوى 2", scheduledAt: "2026-11-28T18:00", noticeGivenAt: "2026-11-28T17:30", minutesLate: 68, classValue: { amountMinor: 35000, currencyCode: "EGP" }, approvedBy: null },
  { id: "te_2", teacherId: "t_2", branchId: "br_riyadh", type: "absent", sessionTitle: "تصميم النظم التفاعلية", scheduledAt: "2026-11-27T19:00", noticeGivenAt: "2026-11-27T17:00", classValue: { amountMinor: 25000, currencyCode: "SAR" }, approvedBy: null },
];

export const INITIAL_SUBSTITUTES: SubstituteAssignment[] = [
  { id: "sub_1", branchId: "br_cairo", sessionTitle: "مقدمة تعلم الآلة - المستوى 2", scheduledAt: "2026-11-28T18:00", originalTeacherId: "t_1", substituteTeacherId: "t_3", selectedBy: "الشؤون الأكاديمية", actualMinutes: 90, hrApprovedBy: null },
];

export const INITIAL_TEACHER_ENTITLEMENTS: TeacherEntitlement[] = [
  { id: "ent_1", teacherId: "t_1", branchId: "br_cairo", role: "original", minutes: 960, earned: { amountMinor: 520000, currencyCode: "EGP" }, deduction: { amountMinor: 35000, currencyCode: "EGP" } },
  { id: "ent_2", teacherId: "t_2", branchId: "br_riyadh", role: "original", minutes: 720, earned: { amountMinor: 420000, currencyCode: "SAR" }, deduction: { amountMinor: 0, currencyCode: "SAR" } },
  { id: "ent_3", teacherId: "t_3", branchId: "br_online", role: "substitute", minutes: 90, earned: { amountMinor: 6000, currencyCode: "USD" }, deduction: { amountMinor: 0, currencyCode: "USD" } },
];

export const INITIAL_ADVANCES: AdvanceRequest[] = [
  {
    id: "ADV-2026-094",
    employeeId: "emp_2",
    employeeName: "زياد إبراهيم الفاسي",
    employeeCode: "EMP-0104",
    jobTitle: "قائد فريق تقني",
    branchId: "br_riyadh",
    departmentId: "tech",
    requestedAmount: { amountMinor: 400000, currencyCode: "SAR" },
    baseSalary: { amountMinor: 950000, currencyCode: "SAR" },
    installmentMonths: 5,
    reason: "مصاريف انتقال وتجهيز مكتب العمل",
    submittedAt: "2026-11-25",
    status: "new",
    eligibility: { probationPassed: true, noDisciplinaryPenalties: true, withinSalaryCap: true },
    auditTrail: [{ id: "aud_1", actor: "النظام", action: "تقديم طلب السلفة", at: "2026-11-25 10:15" }],
  },
  {
    id: "ADV-2026-091",
    employeeId: "emp_1",
    employeeName: "سارة محمود حسن",
    employeeCode: "EMP-0102",
    jobTitle: "أخصائي موارد بشرية",
    branchId: "br_cairo",
    departmentId: "hr",
    requestedAmount: { amountMinor: 500000, currencyCode: "EGP" },
    baseSalary: { amountMinor: 1200000, currencyCode: "EGP" },
    installmentMonths: 5,
    reason: "ظرف عائلي طارئ",
    submittedAt: "2026-11-22",
    status: "accounting",
    eligibility: { probationPassed: true, noDisciplinaryPenalties: true, withinSalaryCap: true },
    auditTrail: [
      { id: "aud_2", actor: "النظام", action: "تقديم طلب السلفة", at: "2026-11-22 09:00" },
      { id: "aud_3", actor: "إدارة الموارد البشرية", action: "إرسال للحسابات (قفل التعديلات في HR)", at: "2026-11-23 14:30" },
    ],
  },
];

export function getBranchLabel(branchId: BranchId): string {
  return SAMPLE_BRANCHES.find((b) => b.id === branchId)?.name.ar ?? branchId;
}

export function getDepartmentLabel(departmentId: string): string {
  return SAMPLE_DEPARTMENTS.find((d) => d.id === departmentId)?.nameAr ?? departmentId;
}
