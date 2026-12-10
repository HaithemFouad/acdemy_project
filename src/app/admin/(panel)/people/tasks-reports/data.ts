// app/admin/(panel)/hr/tasks-daily-reports/data.ts
// Mock data for HR Tasks & Daily Reports (إدارة المهام والتقارير اليومية).

export type ReportStatus = "received" | "review" | "not_sent" | "late";
export type BranchKey = "riyadh" | "remote" | "jeddah";
export type DeptFilterKey = "tech" | "acad" | "marketing" | "cs" | "finance";
export type TaskStatus = "in_progress" | "overdue" | "new" | "completed";
export type AvatarTone = "primary" | "secondary" | "tertiary" | "error";

export interface OverdueAlertTask {
  code: string;
  delayBadge: string;
  delayPeriod: string;
  title: string;
  description: string;
  employeeName: string;
  employeeCode: string;
  employeeInitials: string;
  avatarTone: AvatarTone;
  departmentAndBranch: string;
  departmentOnly: string;
  branchOnly: string;
  dueLabel: string;
  originalDueDetailed: string;
}

export interface DailyReportRow {
  id: string;
  employeeName: string;
  employeeCode: string;
  employeeInitials: string;
  avatarTone: AvatarTone;
  departmentKey: DeptFilterKey;
  departmentLabel: string;
  branchKey: BranchKey;
  branchLabel: string;
  reportDate: string;
  sentTime: string;
  sentTimeTone: "normal" | "error" | "secondary";
  progressPercent: number | null;
  progressTone: "tertiary" | "primary" | "secondary";
  status: ReportStatus;
  statusLabel: string;
  modalTimeLabel: string;
  summary?: string;
  hrAuditNote?: string;
}

export interface StaffTaskRow {
  code: string;
  title: string;
  employeeName: string;
  employeeFullWithCode: string;
  employeeInitials: string;
  avatarTone: AvatarTone;
  deptAndBranch: string;
  departmentFull: string;
  sentDate: string;
  dueDateLabel: string;
  dueDateShort: string;
  dueTone: "normal" | "error" | "tertiary";
  status: TaskStatus;
  statusBadgeLabel: string;
  drawerStatusLabel: string;
  description: string;
  delayPeriod?: string;
}

export interface ComplianceRow {
  employeeDisplay: string;
  employeeNameOnly: string;
  employeeCode: string;
  deptAndBranch: string;
  totalTasks: number;
  onTimeTasks: number;
  lateTasks: number;
  notSubmittedTasks: number;
  complianceLabel: string;
  complianceTone: "tertiary" | "secondary" | "error";
  needsAction: boolean;
  actionTaskCode?: string;
  actionTitle?: string;
  actionDelayLabel?: string;
}

export interface AssignableStaffMember {
  id: string;
  name: string;
  code: string;
  initials: string;
  avatarTone: AvatarTone;
  jobTitle: string;
  teamLabel: string;
  branchLabel: string;
  deptKey: DeptFilterKey;
}

export const DEPARTMENT_TEAMS: Record<
  DeptFilterKey,
  { label: string; teams: string[] }
> = {
  tech: {
    label: "التقنية والحلول الرقمية",
    teams: ["جميع الفرق", "فريق التصميم (UI/UX)", "فريق هندسة البرمجيات والمنصة"],
  },
  marketing: {
    label: "النمو والتسويق",
    teams: ["جميع الفرق", "فريق التسويق الرقمي", "فريق الفعاليات والإعلام"],
  },
  acad: {
    label: "الشؤون الأكاديمية والتدريب",
    teams: ["جميع الفرق", "فريق المناهج والاختبارات", "فريق المتابعة الأكاديمية"],
  },
  cs: {
    label: "خدمة العملاء والطلاب",
    teams: ["جميع الفرق", "فريق دعم الطلاب", "فريق القبول والتسجيل"],
  },
  finance: {
    label: "المالية والحسابات",
    teams: ["جميع الفرق", "فريق الرواتب والتكاليف"],
  },
};

export const ASSIGNABLE_STAFF: AssignableStaffMember[] = [
  {
    id: "st-1",
    name: "داليا مصطفى",
    code: "EMP-1094",
    initials: "دم",
    avatarTone: "primary",
    jobTitle: "مصممة تجربة المستخدم",
    teamLabel: "فريق التصميم (UI/UX)",
    branchLabel: "المقر الرئيسي - الرياض",
    deptKey: "tech",
  },
  {
    id: "st-2",
    name: "حسام النجار",
    code: "EMP-0112",
    initials: "حن",
    avatarTone: "secondary",
    jobTitle: "مهندس برمجيات سحابية",
    teamLabel: "فريق هندسة البرمجيات والمنصة",
    branchLabel: "العمل عن بُعد",
    deptKey: "tech",
  },
  {
    id: "st-3",
    name: "زياد إبراهيم",
    code: "EMP-1018",
    initials: "زا",
    avatarTone: "primary",
    jobTitle: "أخصائي تسويق رقمي",
    teamLabel: "فريق التسويق الرقمي",
    branchLabel: "المقر الرئيسي - الرياض",
    deptKey: "marketing",
  },
  {
    id: "st-4",
    name: "ماجد فاروق",
    code: "EMP-0108",
    initials: "مف",
    avatarTone: "tertiary",
    jobTitle: "منسق فعاليات وتسويق ميداني",
    teamLabel: "فريق الفعاليات والإعلام",
    branchLabel: "العمل عن بُعد",
    deptKey: "marketing",
  },
  {
    id: "st-5",
    name: "كريم الشافعي",
    code: "EMP-1042",
    initials: "كش",
    avatarTone: "secondary",
    jobTitle: "مراجع مناهج واختبارات",
    teamLabel: "فريق المناهج والاختبارات",
    branchLabel: "العمل عن بُعد",
    deptKey: "acad",
  },
  {
    id: "st-6",
    name: "مريم الفهد",
    code: "EMP-0103",
    initials: "مف",
    avatarTone: "primary",
    jobTitle: "منسقة البرامج الأكاديمية",
    teamLabel: "فريق المتابعة الأكاديمية",
    branchLabel: "المقر الرئيسي - الرياض",
    deptKey: "acad",
  },
  {
    id: "st-7",
    name: "عمر طارق",
    code: "EMP-1057",
    initials: "عط",
    avatarTone: "secondary",
    jobTitle: "مشرف دعم الطلاب",
    teamLabel: "فريق دعم الطلاب",
    branchLabel: "فرع جدة",
    deptKey: "cs",
  },
  {
    id: "st-8",
    name: "رنا فهد",
    code: "EMP-1088",
    initials: "رف",
    avatarTone: "tertiary",
    jobTitle: "مسؤولة القبول والتسجيل",
    teamLabel: "فريق القبول والتسجيل",
    branchLabel: "فرع جدة",
    deptKey: "cs",
  },
  {
    id: "st-9",
    name: "أحمد الجندي",
    code: "EMP-1031",
    initials: "أج",
    avatarTone: "primary",
    jobTitle: "محاسب مسيرات ومكافآت",
    teamLabel: "فريق الرواتب والتكاليف",
    branchLabel: "المقر الرئيسي - الرياض",
    deptKey: "finance",
  },
];

export const OVERDUE_ALERT_TASKS: OverdueAlertTask[] = [
  {
    code: "TSK-2026-041",
    delayBadge: "متأخرة 24 ساعة",
    delayPeriod: "24 ساعة",
    title: "إعداد تقرير الحملة الإعلانية للربع الرابع",
    description:
      "تحليل عوائد الحملات المدفوعة على منصات جوجل وتيك توك مع مقارنة مؤشرات التحويل والتكلفة.",
    employeeName: "زياد إبراهيم",
    employeeCode: "EMP-1018",
    employeeInitials: "زي",
    avatarTone: "primary",
    departmentAndBranch: "التسويق والنمو • الرياض",
    departmentOnly: "قسم النمو والتسويق",
    branchOnly: "المقر الرئيسي - الرياض",
    dueLabel: "أمس، 17:00",
    originalDueDetailed: "09 نوفمبر 2026 (17:00 مساءً)",
  },
  {
    code: "TSK-2026-057",
    delayBadge: "متأخرة 4 ساعات",
    delayPeriod: "4 ساعات",
    title: "مراجعة استفسارات دورة الذكاء الاصطناعي",
    description:
      "فرز ومعالجة 45 بطاقة دعم فني واستفسار أكاديمي للملتحقين بمسار التوليدي المتقدم.",
    employeeName: "عمر طارق",
    employeeCode: "EMP-1057",
    employeeInitials: "عط",
    avatarTone: "secondary",
    departmentAndBranch: "خدمة العملاء والطلاب • جدة",
    departmentOnly: "قسم خدمة العملاء والطلاب",
    branchOnly: "فرع جدة",
    dueLabel: "اليوم، 12:00 ظهرًا",
    originalDueDetailed: "10 نوفمبر 2026 (12:00 ظهرًا)",
  },
  {
    code: "TSK-2026-033",
    delayBadge: "متأخرة 48 ساعة (حرجة)",
    delayPeriod: "48 ساعة",
    title: "تجهيز تصاميم المعرض التدريبي السنوي",
    description:
      "تسليم ملفات الطباعة للبنرات والكتيب التعريفي وشاشات العرض التفاعلية بمقر الرياض.",
    employeeName: "ماجد فاروق",
    employeeCode: "EMP-0108",
    employeeInitials: "مف",
    avatarTone: "tertiary",
    departmentAndBranch: "النمو والإعلام • العمل عن بُعد",
    departmentOnly: "قسم النمو والتسويق",
    branchOnly: "العمل عن بُعد",
    dueLabel: "قبل يومين، 09:00",
    originalDueDetailed: "08 نوفمبر 2026 (09:00 صباحاً)",
  },
];

export const DAILY_REPORTS: DailyReportRow[] = [
  {
    id: "rep-1",
    employeeName: "داليا مصطفى",
    employeeCode: "EMP-1094",
    employeeInitials: "دم",
    avatarTone: "primary",
    departmentKey: "tech",
    departmentLabel: "التقنية والحلول",
    branchKey: "riyadh",
    branchLabel: "المقر الرئيسي",
    reportDate: "10 نوفمبر 2026",
    sentTime: "16:45",
    sentTimeTone: "normal",
    progressPercent: 100,
    progressTone: "tertiary",
    status: "received",
    statusLabel: "تم الاستلام في الوقت",
    modalTimeLabel: "10 نوفمبر 2026 (16:45)",
  },
  {
    id: "rep-2",
    employeeName: "كريم الشافعي",
    employeeCode: "EMP-1042",
    employeeInitials: "كش",
    avatarTone: "secondary",
    departmentKey: "acad",
    departmentLabel: "الشؤون الأكاديمية",
    branchKey: "remote",
    branchLabel: "العمل عن بُعد",
    reportDate: "10 نوفمبر 2026",
    sentTime: "17:15",
    sentTimeTone: "normal",
    progressPercent: 85,
    progressTone: "primary",
    status: "review",
    statusLabel: "يحتاج إلى مراجعة",
    modalTimeLabel: "10 نوفمبر 2026 (17:15)",
  },
  {
    id: "rep-3",
    employeeName: "زياد إبراهيم",
    employeeCode: "EMP-1018",
    employeeInitials: "زا",
    avatarTone: "error",
    departmentKey: "marketing",
    departmentLabel: "النمو والتسويق",
    branchKey: "riyadh",
    branchLabel: "المقر الرئيسي",
    reportDate: "10 نوفمبر 2026",
    sentTime: "لم يُرسل بعد",
    sentTimeTone: "error",
    progressPercent: null,
    progressTone: "tertiary",
    status: "not_sent",
    statusLabel: "لم يتم الإرسال (متأخر)",
    modalTimeLabel: "10 نوفمبر 2026 (لم يُرسل)",
  },
  {
    id: "rep-4",
    employeeName: "رنا فهد",
    employeeCode: "EMP-1088",
    employeeInitials: "رف",
    avatarTone: "secondary",
    departmentKey: "cs",
    departmentLabel: "خدمة العملاء والقبول",
    branchKey: "jeddah",
    branchLabel: "فرع جدة",
    reportDate: "10 نوفمبر 2026",
    sentTime: "16:30",
    sentTimeTone: "normal",
    progressPercent: 95,
    progressTone: "tertiary",
    status: "received",
    statusLabel: "تم الاستلام في الوقت",
    modalTimeLabel: "10 نوفمبر 2026 (16:30)",
  },
  {
    id: "rep-5",
    employeeName: "أحمد الجندي",
    employeeCode: "EMP-1031",
    employeeInitials: "أج",
    avatarTone: "primary",
    departmentKey: "finance",
    departmentLabel: "المالية والحسابات",
    branchKey: "riyadh",
    branchLabel: "المقر الرئيسي",
    reportDate: "10 نوفمبر 2026",
    sentTime: "18:10 (متأخر)",
    sentTimeTone: "secondary",
    progressPercent: 90,
    progressTone: "secondary",
    status: "late",
    statusLabel: "تم الإرسال بعد الموعد",
    modalTimeLabel: "10 نوفمبر 2026 (18:10)",
  },
];

export const STAFF_TASKS: StaffTaskRow[] = [
  {
    code: "TSK-2026-089",
    title: "تحديث بوابة التسجيل الإلكتروني للدورات",
    employeeName: "داليا مصطفى",
    employeeFullWithCode: "داليا مصطفى (EMP-1094)",
    employeeInitials: "دم",
    avatarTone: "primary",
    deptAndBranch: "التقنية • المقر الرئيسي",
    departmentFull: "التقنية والحلول",
    sentDate: "08 نوفمبر 2026",
    dueDateLabel: "12 نوفمبر 2026 (16:00)",
    dueDateShort: "12 نوفمبر 2026",
    dueTone: "normal",
    status: "in_progress",
    statusBadgeLabel: "قيد التنفيذ",
    drawerStatusLabel: "قيد التنفيذ (إنجاز 75%)",
    description:
      "إعادة تصميم صفحات تدفق الدفع وبوابات سداد وربط الحسابات مع ميسر وفواتير تمارا",
  },
  {
    code: "TSK-2026-041",
    title: "إعداد تقرير الحملة الإعلانية للربع الرابع",
    employeeName: "زياد إبراهيم",
    employeeFullWithCode: "زياد إبراهيم (EMP-1018)",
    employeeInitials: "زا",
    avatarTone: "error",
    deptAndBranch: "التسويق • الرياض",
    departmentFull: "النمو والتسويق",
    sentDate: "05 نوفمبر 2026",
    dueDateLabel: "09 نوفمبر 2026 (17:00)",
    dueDateShort: "09 نوفمبر 2026",
    dueTone: "error",
    status: "overdue",
    statusBadgeLabel: "متأخرة 24 ساعة",
    drawerStatusLabel: "متأخرة 24 ساعة",
    description:
      "إعداد التحليلات المتقدمة للإنفاق الرقمي وتحويلات العملاء المحتملين لدورات دبلوم البرمجة والذكاء الاصطناعي",
    delayPeriod: "24 ساعة",
  },
  {
    code: "TSK-2026-092",
    title: "مراجعة اختبارات شهادة الأمن السيبراني",
    employeeName: "كريم الشافعي",
    employeeFullWithCode: "كريم الشافعي (EMP-1042)",
    employeeInitials: "كش",
    avatarTone: "secondary",
    deptAndBranch: "الأكاديمية • عن بُعد",
    departmentFull: "الشؤون الأكاديمية",
    sentDate: "09 نوفمبر 2026",
    dueDateLabel: "14 نوفمبر 2026 (12:00)",
    dueDateShort: "14 نوفمبر 2026",
    dueTone: "normal",
    status: "new",
    statusBadgeLabel: "جديدة",
    drawerStatusLabel: "جديدة (بانتظار البدء)",
    description:
      "تدقيق بنك الأسئلة المكون من 120 سؤالاً برمجياً واختبار اختراق تمهيدي لدورة الدفاع السيبراني",
  },
  {
    code: "TSK-2026-074",
    title: "إصدار مسيرات رواتب المدربين الخارجيين",
    employeeName: "أحمد الجندي",
    employeeFullWithCode: "أحمد الجندي (EMP-1031)",
    employeeInitials: "أج",
    avatarTone: "primary",
    deptAndBranch: "المالية • المقر الرئيسي",
    departmentFull: "المالية والحسابات",
    sentDate: "03 نوفمبر 2026",
    dueDateLabel: "تم التسليم (07 نوفمبر)",
    dueDateShort: "07 نوفمبر 2026",
    dueTone: "tertiary",
    status: "completed",
    statusBadgeLabel: "تم التسليم والاعتماد",
    drawerStatusLabel: "مكتملة ومعتمدة",
    description:
      "إعداد ومطابقة مسيرات المكافآت لعدد 18 مدرباً معتمداً للفصل التدريبي الخريفي",
  },
];

export const COMPLIANCE_ROWS: ComplianceRow[] = [
  {
    employeeDisplay: "داليا مصطفى (EMP-1094)",
    employeeNameOnly: "داليا مصطفى",
    employeeCode: "EMP-1094",
    deptAndBranch: "التقنية والحلول • المقر الرئيسي",
    totalTasks: 24,
    onTimeTasks: 23,
    lateTasks: 1,
    notSubmittedTasks: 0,
    complianceLabel: "96% ممتاز",
    complianceTone: "tertiary",
    needsAction: false,
  },
  {
    employeeDisplay: "زياد إبراهيم (EMP-1018)",
    employeeNameOnly: "زياد إبراهيم",
    employeeCode: "EMP-1018",
    deptAndBranch: "التسويق الرقمي • المقر الرئيسي",
    totalTasks: 19,
    onTimeTasks: 11,
    lateTasks: 5,
    notSubmittedTasks: 3,
    complianceLabel: "58% حرجة",
    complianceTone: "error",
    needsAction: true,
    actionTaskCode: "AUDIT-1018",
    actionTitle: "مراجعة دورية للأداء المتأخر",
    actionDelayLabel: "تكرار التأخير",
  },
  {
    employeeDisplay: "كريم الشافعي (EMP-1042)",
    employeeNameOnly: "كريم الشافعي",
    employeeCode: "EMP-1042",
    deptAndBranch: "الشؤون الأكاديمية • عن بُعد",
    totalTasks: 22,
    onTimeTasks: 20,
    lateTasks: 2,
    notSubmittedTasks: 0,
    complianceLabel: "91% جيد جداً",
    complianceTone: "tertiary",
    needsAction: false,
  },
  {
    employeeDisplay: "رنا فهد (EMP-1088)",
    employeeNameOnly: "رنا فهد",
    employeeCode: "EMP-1088",
    deptAndBranch: "خدمة العملاء • فرع جدة",
    totalTasks: 31,
    onTimeTasks: 29,
    lateTasks: 2,
    notSubmittedTasks: 0,
    complianceLabel: "94% ممتاز",
    complianceTone: "tertiary",
    needsAction: false,
  },
  {
    employeeDisplay: "عمر طارق (EMP-1057)",
    employeeNameOnly: "عمر طارق",
    employeeCode: "EMP-1057",
    deptAndBranch: "خدمة العملاء والطلاب • جدة",
    totalTasks: 25,
    onTimeTasks: 18,
    lateTasks: 5,
    notSubmittedTasks: 2,
    complianceLabel: "72% متوسط",
    complianceTone: "secondary",
    needsAction: true,
    actionTaskCode: "AUDIT-1057",
    actionTitle: "متابعة انخفاض تسليم استفسارات الطلاب",
    actionDelayLabel: "متأخر 4 ساعات",
  },
];
