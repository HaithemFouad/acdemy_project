// app/admin/(panel)/hr/employee-evaluations/data.ts
// Comprehensive monthly performance evaluation & HR decision-support dataset.

export type RecommendationCategory =
  | "retain_promote"
  | "retain_stable"
  | "probation_pip"
  | "terminate_remove";

export type EvalDeptKey = "tech" | "marketing" | "acad" | "cs" | "finance";
export type EvalBranchKey = "riyadh" | "remote" | "jeddah";
export type AvatarTone = "primary" | "secondary" | "tertiary" | "error";
export type DecisionStatus = "pending" | "approved_retain" | "approved_pip" | "approved_terminate";

export interface EvaluationWeights {
  attendance: number; // 30%
  reports: number; // 25%
  tasks: number; // 30%
  discipline: number; // 15%
}

export const DEFAULT_WEIGHTS: EvaluationWeights = {
  attendance: 30,
  reports: 25,
  tasks: 30,
  discipline: 15,
};

export const RECOMMENDATION_META: Record<
  RecommendationCategory,
  {
    label: string;
    shortLabel: string;
    badgeTone: "tertiary" | "primary" | "secondary" | "error";
    description: string;
  }
> = {
  retain_promote: {
    label: "توصية بالبقاء والتميز (مكافأة / ترقية)",
    shortLabel: "بقاء ومكافأة تميز",
    badgeTone: "tertiary",
    description:
      "التزام استثنائي بالحضور والتقارير اليومية وإنجاز المهام قبل الموعد بدون مخالفات.",
  },
  retain_stable: {
    label: "توصية بالبقاء والاستقرار الوظيفي",
    shortLabel: "بقاء واستقرار",
    badgeTone: "primary",
    description:
      "أداء جيد ومستقر يلبي معايير الأكاديمية مع ملاحظات طفيفة قابلة للتحسين الذاتي.",
  },
  probation_pip: {
    label: "بقاء مشروط (خطة تحسين أداء PIP / إنذار)",
    shortLabel: "تحت الاختبار (PIP)",
    badgeTone: "secondary",
    description:
      "تراجع ملحوظ في تسليم التقارير أو تأخير المهام يتطلب مهلة تصحيح مشروطة لمدة 30 يوماً.",
  },
  terminate_remove: {
    label: "توصية بالاستبعاد / إنهاء التعاقد",
    shortLabel: "توصية بالاستبعاد",
    badgeTone: "error",
    description:
      "تجاوز الحد الأقصى للمخالفات وتكرار عدم تسليم المهام والتقارير اليومية دون استجابة للتصحيح.",
  },
};

export interface EmployeeEvaluationRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  initials: string;
  avatarTone: AvatarTone;
  jobTitle: string;
  departmentKey: EvalDeptKey;
  departmentLabel: string;
  teamLabel: string;
  branchKey: EvalBranchKey;
  branchLabel: string;
  workModeLabel: "مكتبي" | "عن بُعد";
  hiredAt: string;
  tenureLabel: string;

  // Pillar 1: Attendance & Punctuality (30%)
  attendanceScore: number; // 0..100
  attendedDays: number;
  scheduledDays: number;
  lateDays: number;
  totalLateMinutes: number;
  absentDays: number;

  // Pillar 2: Daily Reports Commitment (25%)
  reportsScore: number; // 0..100
  submittedReports: number;
  requiredReports: number;
  lateReports: number;
  missingReports: number;
  avgDailyCompletionRate: number;

  // Pillar 3: Tasks & Deliverables (30%)
  tasksScore: number; // 0..100
  totalAssignedTasks: number;
  completedOnTimeTasks: number;
  overdueTasks: number;
  notSubmittedTasks: number;
  compensatoryTasksCount: number;

  // Pillar 4: Discipline & Violations (15%)
  disciplineScore: number; // 0..100
  disciplinePoints: number;
  unresolvedViolations: number;
  resolvedViolations: number;
  correctionStreak: number; // out of 4

  // Overall & Trend
  overallScore: number; // 0..100
  previousMonthScore: number;
  trendDelta: number; // e.g., +3.5 or -14.2

  // Recommendation & Analysis
  recommendation: RecommendationCategory;
  decisionStatus: DecisionStatus;
  executiveSummary: string;
  strengths: string[];
  riskFactors: string[];
  suggestedHrDecision: string;
  suggestedFinancialAction: string;
}

export interface DepartmentEvalSummary {
  deptKey: EvalDeptKey;
  deptLabel: string;
  headcount: number;
  avgOverallScore: number;
  avgAttendanceScore: number;
  avgReportsScore: number;
  avgTasksScore: number;
  retainCount: number;
  pipCount: number;
  removeCount: number;
  topPerformerName: string;
}

export const EVALUATION_CYCLES = [
  { id: "2026-11", label: "دورة نوفمبر 2026 (الجارية)", status: "تقييم نشط" },
  { id: "2026-10", label: "دورة أكتوبر 2026 (معتمدة)", status: "مؤرشف" },
  { id: "2026-09", label: "دورة سبتمبر 2026 (معتمدة)", status: "مؤرشف" },
] as const;

export const EMPLOYEE_EVALUATIONS: EmployeeEvaluationRecord[] = [
  {
    id: "eval-1",
    employeeId: "e0",
    employeeName: "داليا مصطفى",
    employeeCode: "EMP-1094",
    initials: "دم",
    avatarTone: "primary",
    jobTitle: "مصممة تجربة المستخدم (UI/UX)",
    departmentKey: "tech",
    departmentLabel: "التقنية والحلول الرقمية",
    teamLabel: "فريق التصميم",
    branchKey: "riyadh",
    branchLabel: "المقر الرئيسي - الرياض",
    workModeLabel: "مكتبي",
    hiredAt: "2024-03-10",
    tenureLabel: "سنتان و8 أشهر",
    attendanceScore: 95,
    attendedDays: 21,
    scheduledDays: 22,
    lateDays: 1,
    totalLateMinutes: 22,
    absentDays: 0,
    reportsScore: 100,
    submittedReports: 22,
    requiredReports: 22,
    lateReports: 0,
    missingReports: 0,
    avgDailyCompletionRate: 98,
    tasksScore: 96,
    totalAssignedTasks: 15,
    completedOnTimeTasks: 14,
    overdueTasks: 1,
    notSubmittedTasks: 0,
    compensatoryTasksCount: 0,
    disciplineScore: 90,
    disciplinePoints: 7,
    unresolvedViolations: 1,
    resolvedViolations: 2,
    correctionStreak: 3,
    overallScore: 96,
    previousMonthScore: 92,
    trendDelta: 4.0,
    recommendation: "retain_promote",
    decisionStatus: "pending",
    executiveSummary:
      "تُعد من أعلى الكفاءات التزاماً في قسم التقنية؛ نسبة تسليم التقارير اليومية 100% في الوقت المحدد مع جودة مخرجات عالية جداً في تصميم واجهات المنصة.",
    strengths: [
      "التزام كامل بإرسال التقارير اليومية (22/22 تقرير في الموعد)",
      "إنجاز 14 من أصل 15 مهمة رئيسية قبل الموعد النهائي",
      "رصيد نقاط انضباط مرتفع (7 نقاط) واستجابة سريعة في سلسلة التصحيح",
    ],
    riskFactors: [
      "تأخر صباحي وحيد لمدة 22 دقيقة يوم 9 نوفمبر وجارٍ تصحيحه تلقائياً",
    ],
    suggestedHrDecision:
      "تثبيت واستمرار وظيفي مع ترشيح لدرجة «مصمم أول Senior UI/UX» في الربع القادم.",
    suggestedFinancialAction: "صرف مكافأة إجادة شهرية مقترحة (850 ر.س)",
  },
  {
    id: "eval-2",
    employeeId: "e8",
    employeeName: "حسام النجار",
    employeeCode: "EMP-0112",
    initials: "حن",
    avatarTone: "secondary",
    jobTitle: "مهندس برمجيات سحابية",
    departmentKey: "tech",
    departmentLabel: "التقنية والحلول الرقمية",
    teamLabel: "فريق هندسة البرمجيات والمنصة",
    branchKey: "remote",
    branchLabel: "العمل عن بُعد",
    workModeLabel: "عن بُعد",
    hiredAt: "2023-06-15",
    tenureLabel: "3 سنوات و5 أشهر",
    attendanceScore: 98,
    attendedDays: 22,
    scheduledDays: 22,
    lateDays: 0,
    totalLateMinutes: 0,
    absentDays: 0,
    reportsScore: 95,
    submittedReports: 21,
    requiredReports: 22,
    lateReports: 1,
    missingReports: 0,
    avgDailyCompletionRate: 96,
    tasksScore: 98,
    totalAssignedTasks: 19,
    completedOnTimeTasks: 19,
    overdueTasks: 0,
    notSubmittedTasks: 0,
    compensatoryTasksCount: 0,
    disciplineScore: 95,
    disciplinePoints: 9,
    unresolvedViolations: 0,
    resolvedViolations: 0,
    correctionStreak: 4,
    overallScore: 97,
    previousMonthScore: 95,
    trendDelta: 2.0,
    recommendation: "retain_promote",
    decisionStatus: "approved_retain",
    executiveSummary:
      "أداء قياسي في إنجاز المهام البرمجية الحرجة (19/19 مهمة في الموعد) مع سجل خالٍ تماماً من المخالفات الإدارية أو الغياب.",
    strengths: [
      "إنجاز 100% من المهام المسندة في الموعد المحدد دون أي تأخير",
      "سجل انضباط نظيف تماماً (0 مخالفات غير محلولة و9 نقاط انضباط)",
      "حضور كامل عبر بوابة الدوام عن بُعد (22/22 يوم عمل)",
    ],
    riskFactors: ["لا توجد مؤشرات خطر؛ استقرار وظيفي وأداء متميز"],
    suggestedHrDecision:
      "الاحتفاظ بالموظف كركيزة أساسية في الفريق التقني وتجديد عقده بامتيازات إضافية.",
    suggestedFinancialAction: "مكافأة تميز تقني مقترحة (1,000 ر.س)",
  },
  {
    id: "eval-3",
    employeeId: "e4",
    employeeName: "عمر طارق المهدي",
    employeeCode: "EMP-1057",
    initials: "عط",
    avatarTone: "error",
    jobTitle: "مشرف دعم الطلاب",
    departmentKey: "cs",
    departmentLabel: "خدمة العملاء والطلاب",
    teamLabel: "فريق دعم الطلاب",
    branchKey: "jeddah",
    branchLabel: "فرع جدة",
    workModeLabel: "مكتبي",
    hiredAt: "2025-02-01",
    tenureLabel: "سنة و9 أشهر",
    attendanceScore: 48,
    attendedDays: 16,
    scheduledDays: 22,
    lateDays: 7,
    totalLateMinutes: 215,
    absentDays: 3,
    reportsScore: 42,
    submittedReports: 11,
    requiredReports: 22,
    lateReports: 5,
    missingReports: 6,
    avgDailyCompletionRate: 54,
    tasksScore: 45,
    totalAssignedTasks: 14,
    completedOnTimeTasks: 6,
    overdueTasks: 5,
    notSubmittedTasks: 3,
    compensatoryTasksCount: 3,
    disciplineScore: 30,
    disciplinePoints: 1,
    unresolvedViolations: 3,
    resolvedViolations: 0,
    correctionStreak: 0,
    overallScore: 43,
    previousMonthScore: 58,
    trendDelta: -15.0,
    recommendation: "terminate_remove",
    decisionStatus: "pending",
    executiveSummary:
      "تراجع حاد ومستمر للشهر الثاني على التوالي؛ تجاوز الحد الأقصى للمخالفات غير المحلولة (3/3) مع غياب 3 أيام بدون عذر وعدم تسليم 6 تقارير يومية و3 مهام أساسية.",
    strengths: [
      "معرفة جيدة بنظام التذاكر، لكن ضعف الالتزام أثر سلباً على زمن استجابة الفريق",
    ],
    riskFactors: [
      "بلوغ الحد الأقصى للمخالفات (3 مخالفات غير محلولة) وتفعيل الخصم التلقائي",
      "عدم إرسال 6 تقارير يومية إلزامية وتأخر 5 تقارير أخرى",
      "تراكم 3 مهام بحالة «لم يتم التسليم» رغم إسناد مهام تعويضية",
      "سلسلة تصحيح الالتزام متوقفة عند (0 من 4 أيام)",
    ],
    suggestedHrDecision:
      "توصية بإنهاء التعاقد / استبعاد الموظف من رئاسة نوبة الدعم وتكليف بديل، ورفع مذكرة تصفية مستحقات للإدارة العليا.",
    suggestedFinancialAction:
      "تثبيت خصم المخالفات وتوقيف الحافز الشهري لحين البت في قرار الاستبعاد",
  },
  {
    id: "eval-4",
    employeeId: "e5",
    employeeName: "زياد إبراهيم",
    employeeCode: "EMP-1018",
    initials: "زي",
    avatarTone: "error",
    jobTitle: "أخصائي تسويق رقمي",
    departmentKey: "marketing",
    departmentLabel: "النمو والتسويق",
    teamLabel: "فريق التسويق الرقمي",
    branchKey: "riyadh",
    branchLabel: "المقر الرئيسي - الرياض",
    workModeLabel: "مكتبي",
    hiredAt: "2025-05-10",
    tenureLabel: "سنة و6 أشهر",
    attendanceScore: 54,
    attendedDays: 18,
    scheduledDays: 22,
    lateDays: 6,
    totalLateMinutes: 165,
    absentDays: 2,
    reportsScore: 45,
    submittedReports: 12,
    requiredReports: 22,
    lateReports: 4,
    missingReports: 6,
    avgDailyCompletionRate: 60,
    tasksScore: 48,
    totalAssignedTasks: 12,
    completedOnTimeTasks: 6,
    overdueTasks: 4,
    notSubmittedTasks: 2,
    compensatoryTasksCount: 2,
    disciplineScore: 45,
    disciplinePoints: 2,
    unresolvedViolations: 3,
    resolvedViolations: 0,
    correctionStreak: 0,
    overallScore: 49,
    previousMonthScore: 63,
    trendDelta: -14.0,
    recommendation: "terminate_remove",
    decisionStatus: "pending",
    executiveSummary:
      "نسبة الالتزام بالمهام والتقارير انخفضت إلى 49% خلال نوفمبر؛ لم يرسل التقرير اليومي في 6 أيام عمل، ولديه مهمتان لم يتم تسليمهما نهائياً من ضمنها تقرير الحملة الإعلانية للربع الرابع.",
    strengths: [
      "خبرة فنية مقبولة في إدارة الإعلانات المدفوعة عند المتابعة المباشرة",
    ],
    riskFactors: [
      "تجاوز الموعد النهائي لمهمة «تقرير الحملة الإعلانية للربع الرابع» بأكثر من 24 ساعة",
      "انقطاع متكرر في إرسال التقارير اليومية (6 تقارير مفقودة)",
      "تراجع المؤشر العام بمقدار 14% مقارنة بشهر أكتوبر",
    ],
    suggestedHrDecision:
      "توصية باستبعاد الموظف في نهاية الشهر الحالي أو عدم تجديد فترة التعاقد، مع نقل صلاحيات الحملات الإعلانية لمدير الفريق.",
    suggestedFinancialAction: "رفع مقترح خصم يوم عمل كامل لمسير نوفمبر 2026",
  },
  {
    id: "eval-5",
    employeeId: "e6",
    employeeName: "ماجد فاروق",
    employeeCode: "EMP-0108",
    initials: "مف",
    avatarTone: "secondary",
    jobTitle: "منسق فعاليات وتسويق ميداني",
    departmentKey: "marketing",
    departmentLabel: "النمو والتسويق",
    teamLabel: "فريق الفعاليات والإعلام",
    branchKey: "remote",
    branchLabel: "العمل عن بُعد",
    workModeLabel: "عن بُعد",
    hiredAt: "2024-09-01",
    tenureLabel: "سنتان وشهران",
    attendanceScore: 76,
    attendedDays: 20,
    scheduledDays: 22,
    lateDays: 3,
    totalLateMinutes: 75,
    absentDays: 0,
    reportsScore: 68,
    submittedReports: 17,
    requiredReports: 22,
    lateReports: 3,
    missingReports: 2,
    avgDailyCompletionRate: 72,
    tasksScore: 55,
    totalAssignedTasks: 9,
    completedOnTimeTasks: 5,
    overdueTasks: 2,
    notSubmittedTasks: 2,
    compensatoryTasksCount: 1,
    disciplineScore: 65,
    disciplinePoints: 5,
    unresolvedViolations: 2,
    resolvedViolations: 1,
    correctionStreak: 1,
    overallScore: 66,
    previousMonthScore: 74,
    trendDelta: -8.0,
    recommendation: "probation_pip",
    decisionStatus: "pending",
    executiveSummary:
      "أداء متوسط في الحضور لكنه يعاني من تأخيرات حرجة في تسليم مهام الفعاليات (مثل تصاميم المعرض التدريبي المتأخرة 48 ساعة). يحتاج خطة تحسين أداء مشروطة قبل اتخاذ قرار الاستبعاد.",
    strengths: [
      "تعاون جيد في التنسيق الميداني مع الموردين",
      "بدأ في سلسلة تصحيح المخالفات (يوم 1 من 4)",
    ],
    riskFactors: [
      "تأخير حرج (48 ساعة) في مهمة «تجهيز تصاميم المعرض التدريبي السنوي»",
      "انخفاض نسبة إنجاز المهام في الوقت إلى 55%",
    ],
    suggestedHrDecision:
      "بقاء مشروط بوضع الموظف في خطة تحسين أداء (PIP) لمدة 30 يوماً مع مراجعة أسبوعية لمخرجاته.",
    suggestedFinancialAction:
      "ربط صرف حافز الربع الرابع بإتمام المهام التعويضية المسندة",
  },
  {
    id: "eval-6",
    employeeId: "e7",
    employeeName: "هدى مصطفى",
    employeeCode: "EMP-1063",
    initials: "هم",
    avatarTone: "secondary",
    jobTitle: "مسؤولة دعم الطلاب وأولياء الأمور",
    departmentKey: "cs",
    departmentLabel: "خدمة العملاء والطلاب",
    teamLabel: "فريق دعم الطلاب",
    branchKey: "riyadh",
    branchLabel: "المقر الرئيسي - الرياض",
    workModeLabel: "مكتبي",
    hiredAt: "2024-11-01",
    tenureLabel: "سنتان",
    attendanceScore: 64,
    attendedDays: 19,
    scheduledDays: 22,
    lateDays: 5,
    totalLateMinutes: 118,
    absentDays: 1,
    reportsScore: 72,
    submittedReports: 18,
    requiredReports: 22,
    lateReports: 2,
    missingReports: 2,
    avgDailyCompletionRate: 78,
    tasksScore: 70,
    totalAssignedTasks: 13,
    completedOnTimeTasks: 9,
    overdueTasks: 3,
    notSubmittedTasks: 1,
    compensatoryTasksCount: 1,
    disciplineScore: 55,
    disciplinePoints: 2,
    unresolvedViolations: 2,
    resolvedViolations: 1,
    correctionStreak: 2,
    overallScore: 67,
    previousMonthScore: 71,
    trendDelta: -4.0,
    recommendation: "probation_pip",
    decisionStatus: "pending",
    executiveSummary:
      "جودة تواصلها مع أولياء الأمور جيدة، لكن تكرار التأخر الصباحي وتأخر تسليم 3 مهام خفّض تقييمها الشهري إلى 67%.",
    strengths: [
      "رضا مرتفع من أولياء الأمور في تقييمات المكالمات",
      "صححت مخالفة سابقة هذا الشهر ومستمرة في سلسلة التصحيح (2/4)",
    ],
    riskFactors: [
      "5 أيام تأخر صباحي بإجمالي 118 دقيقة خلال الشهر",
      "تأخر في تسليم 3 مهام متابعة طلابية",
    ],
    suggestedHrDecision:
      "توجيه إنذار تنظيمي لتحسين الانضباط الصباحي مع الإبقاء عليها في الفريق ومتابعتها الشهر القادم.",
    suggestedFinancialAction: "لا توجد مكافأة إضافية هذا الشهر (راتب أساسي فقط)",
  },
  {
    id: "eval-7",
    employeeId: "e3",
    employeeName: "كريم الشافعي",
    employeeCode: "EMP-1042",
    initials: "كش",
    avatarTone: "primary",
    jobTitle: "مراجع مناهج واختبارات",
    departmentKey: "acad",
    departmentLabel: "الشؤون الأكاديمية والتدريب",
    teamLabel: "فريق المناهج والاختبارات",
    branchKey: "remote",
    branchLabel: "العمل عن بُعد",
    workModeLabel: "عن بُعد",
    hiredAt: "2023-09-12",
    tenureLabel: "3 سنوات وشهران",
    attendanceScore: 90,
    attendedDays: 21,
    scheduledDays: 22,
    lateDays: 1,
    totalLateMinutes: 15,
    absentDays: 0,
    reportsScore: 86,
    submittedReports: 20,
    requiredReports: 22,
    lateReports: 2,
    missingReports: 0,
    avgDailyCompletionRate: 85,
    tasksScore: 88,
    totalAssignedTasks: 18,
    completedOnTimeTasks: 16,
    overdueTasks: 2,
    notSubmittedTasks: 0,
    compensatoryTasksCount: 0,
    disciplineScore: 88,
    disciplinePoints: 6,
    unresolvedViolations: 0,
    resolvedViolations: 1,
    correctionStreak: 4,
    overallScore: 88,
    previousMonthScore: 85,
    trendDelta: 3.0,
    recommendation: "retain_stable",
    decisionStatus: "approved_retain",
    executiveSummary:
      "أداء مستقر وموثوق في تدقيق المناهج؛ سلّم كافة التقارير المطلوبة بدون أي غياب مع تحسن بنسبة 3% عن الشهر الماضي.",
    strengths: [
      "دقة عالية في مراجعة الحقائب التدريبية والاختبارات",
      "إتمام سلسلة تصحيح الالتزام بالكامل (4/4 أيام)",
    ],
    riskFactors: [
      "إرسال تقريرين يوميين بعد الساعة 17:00 بسبب ضغط جلسات المراجعة",
    ],
    suggestedHrDecision:
      "توصية بالبقاء والاستقرار الوظيفي مع إشادة بأدائه الأكاديمي.",
    suggestedFinancialAction: "اعتماد الراتب الكامل مع حافز الأداء القياسي",
  },
  {
    id: "eval-8",
    employeeId: "e9",
    employeeName: "رنا فهد العلي",
    employeeCode: "EMP-1088",
    initials: "رف",
    avatarTone: "tertiary",
    jobTitle: "مسؤولة القبول والتسجيل",
    departmentKey: "cs",
    departmentLabel: "خدمة العملاء والطلاب",
    teamLabel: "فريق القبول والتسجيل",
    branchKey: "jeddah",
    branchLabel: "فرع جدة",
    workModeLabel: "مكتبي",
    hiredAt: "2023-11-20",
    tenureLabel: "3 سنوات",
    attendanceScore: 92,
    attendedDays: 21,
    scheduledDays: 22,
    lateDays: 1,
    totalLateMinutes: 18,
    absentDays: 0,
    reportsScore: 94,
    submittedReports: 21,
    requiredReports: 22,
    lateReports: 0,
    missingReports: 0,
    avgDailyCompletionRate: 95,
    tasksScore: 91,
    totalAssignedTasks: 16,
    completedOnTimeTasks: 15,
    overdueTasks: 1,
    notSubmittedTasks: 0,
    compensatoryTasksCount: 0,
    disciplineScore: 86,
    disciplinePoints: 6,
    unresolvedViolations: 1,
    resolvedViolations: 1,
    correctionStreak: 3,
    overallScore: 91,
    previousMonthScore: 89,
    trendDelta: 2.0,
    recommendation: "retain_promote",
    decisionStatus: "pending",
    executiveSummary:
      "تُظهر التزاماً عالياً في فرع جدة مع معدل إنجاز يومي 95% وتسليم 15 من 16 مهمة في الوقت المحدد.",
    strengths: [
      "سرعة إغلاق طلبات القبول والتسجيل للطلاب الجدد",
      "انتظام مستمر في إرسال التقارير اليومية قبل نهاية الدوام",
    ],
    riskFactors: ["مهمة واحدة فقط تأخرت لساعتين وتم تسليمها في نفس اليوم"],
    suggestedHrDecision:
      "توصية بالبقاء والترشيح لقيادة فريق القبول في فرع جدة.",
    suggestedFinancialAction: "مكافأة إجادة مقترحة (500 ر.س)",
  },
  {
    id: "eval-9",
    employeeId: "e10",
    employeeName: "أحمد الجندي",
    employeeCode: "EMP-1031",
    initials: "أج",
    avatarTone: "primary",
    jobTitle: "محاسب مسيرات ومكافآت",
    departmentKey: "finance",
    departmentLabel: "المالية والحسابات",
    teamLabel: "فريق الرواتب والتكاليف",
    branchKey: "riyadh",
    branchLabel: "المقر الرئيسي - الرياض",
    workModeLabel: "مكتبي",
    hiredAt: "2022-08-01",
    tenureLabel: "4 سنوات و3 أشهر",
    attendanceScore: 89,
    attendedDays: 21,
    scheduledDays: 22,
    lateDays: 2,
    totalLateMinutes: 29,
    absentDays: 0,
    reportsScore: 84,
    submittedReports: 20,
    requiredReports: 22,
    lateReports: 2,
    missingReports: 0,
    avgDailyCompletionRate: 90,
    tasksScore: 87,
    totalAssignedTasks: 14,
    completedOnTimeTasks: 12,
    overdueTasks: 2,
    notSubmittedTasks: 0,
    compensatoryTasksCount: 0,
    disciplineScore: 90,
    disciplinePoints: 7,
    unresolvedViolations: 0,
    resolvedViolations: 1,
    correctionStreak: 4,
    overallScore: 87,
    previousMonthScore: 86,
    trendDelta: 1.0,
    recommendation: "retain_stable",
    decisionStatus: "approved_retain",
    executiveSummary:
      "أداء مستقر ومنضبط في إعداد مسيرات الرواتب ومراجعة السلف؛ يلتزم بمعايير الحوكمة المالية بدقة.",
    strengths: [
      "دقة عالية في مطابقة مسيرات الرواتب والخصومات",
      "رصيد انضباط متميز (7 نقاط) وعدم وجود مخالفات مفتوحة",
    ],
    riskFactors: [
      "تأخر طفيف في إرسال تقريرين يوميين إلى ما بعد الساعة 18:00",
    ],
    suggestedHrDecision: "بقاء واستقرار وظيفي في قسم المالية والحسابات.",
    suggestedFinancialAction: "اعتماد الراتب الكامل بدون ملاحظات",
  },
];

export const DEPARTMENT_EVAL_SUMMARIES: DepartmentEvalSummary[] = [
  {
    deptKey: "tech",
    deptLabel: "التقنية والحلول الرقمية",
    headcount: 14,
    avgOverallScore: 95.2,
    avgAttendanceScore: 96,
    avgReportsScore: 97,
    avgTasksScore: 96,
    retainCount: 14,
    pipCount: 0,
    removeCount: 0,
    topPerformerName: "حسام النجار (97%)",
  },
  {
    deptKey: "acad",
    deptLabel: "الشؤون الأكاديمية والتدريب",
    headcount: 18,
    avgOverallScore: 88.4,
    avgAttendanceScore: 90,
    avgReportsScore: 87,
    avgTasksScore: 89,
    retainCount: 17,
    pipCount: 1,
    removeCount: 0,
    topPerformerName: "كريم الشافعي (88%)",
  },
  {
    deptKey: "finance",
    deptLabel: "المالية والحسابات",
    headcount: 8,
    avgOverallScore: 86.8,
    avgAttendanceScore: 89,
    avgReportsScore: 85,
    avgTasksScore: 87,
    retainCount: 8,
    pipCount: 0,
    removeCount: 0,
    topPerformerName: "أحمد الجندي (87%)",
  },
  {
    deptKey: "cs",
    deptLabel: "خدمة العملاء والطلاب",
    headcount: 14,
    avgOverallScore: 71.5,
    avgAttendanceScore: 73,
    avgReportsScore: 70,
    avgTasksScore: 72,
    retainCount: 10,
    pipCount: 3,
    removeCount: 1,
    topPerformerName: "رنا فهد العلي (91%)",
  },
  {
    deptKey: "marketing",
    deptLabel: "النمو والتسويق",
    headcount: 10,
    avgOverallScore: 68.2,
    avgAttendanceScore: 72,
    avgReportsScore: 66,
    avgTasksScore: 64,
    retainCount: 7,
    pipCount: 2,
    removeCount: 1,
    topPerformerName: "سلمى الدوسري (84%)",
  },
];
