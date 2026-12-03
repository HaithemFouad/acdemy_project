// بيانات تجريبية: استبدلها باستعلام على attendance_violation + attendance_correction_streak + discipline_point
export const MAX_UNRESOLVED = 3; // 3 مخالفات غير محلولة في الشهر = خصم (حسب سياسة HR)
export const STREAK_DAYS = 4; // 4 أيام متتالية بالحضور قبل الموعد بساعة

export type Row = {
  id: string;
  name: string;
  job: string;
  departmentId: string;
  unresolved: number; // مخالفات الشهر غير المحلولة
  resolvedThisMonth: number;
  lastDay?: number;
  lastLateMinutes?: number; // آخر مخالفة (من employee_attendance)
  streak: number; // streak_days للمخالفة الجاري تصحيحها (مخالفة واحدة في كل مرة)
  deduction: "active" | "cancelled" | "none"; // الخصم تلقائي ويمكن لـ HR إلغاؤه
  points: number; // رصيد نقاط الانضباط المتراكم (لا يقل عن صفر)
};

export const rows: Row[] = [
  {
    id: "1",
    name: "عمر طارق المهدي",
    job: "خدمة العملاء",
    departmentId: "cs",
    unresolved: 3,
    resolvedThisMonth: 0,
    lastDay: 18,
    lastLateMinutes: 45,
    streak: 0,
    deduction: "active",
    points: 4,
  },
  {
    id: "2",
    name: "هدى مصطفى",
    job: "دعم الطلاب وأولياء الأمور",
    departmentId: "cs",
    unresolved: 3,
    resolvedThisMonth: 1,
    lastDay: 12,
    lastLateMinutes: 31,
    streak: 0,
    deduction: "cancelled",
    points: 1,
  },
  {
    id: "3",
    name: "رنا فهد العلي",
    job: "منسقة برامج تعليمية",
    departmentId: "admin",
    unresolved: 2,
    resolvedThisMonth: 0,
    lastDay: 14,
    lastLateMinutes: 18,
    streak: 3,
    deduction: "none",
    points: 2,
  },
  {
    id: "4",
    name: "ماجد فاروق سليم",
    job: "أخصائي تسويق رقمي",
    departmentId: "admin",
    unresolved: 1,
    resolvedThisMonth: 0,
    lastDay: 19,
    lastLateMinutes: 25,
    streak: 1,
    deduction: "none",
    points: 5,
  },
  {
    id: "5",
    name: "عمرو حسن الشاذلي",
    job: "مهندس برمجيات",
    departmentId: "tech",
    unresolved: 1,
    resolvedThisMonth: 0,
    lastDay: 16,
    lastLateMinutes: 22,
    streak: 2,
    deduction: "none",
    points: 8,
  },
  {
    id: "6",
    name: "سامح توفيق البشير",
    job: "مطور واجهات",
    departmentId: "tech",
    unresolved: 1,
    resolvedThisMonth: 0,
    lastDay: 9,
    lastLateMinutes: 20,
    streak: 4,
    deduction: "none",
    points: 3,
  },
  {
    id: "7",
    name: "ياسمين فتحي النمر",
    job: "محاسبة",
    departmentId: "accounting",
    unresolved: 1,
    resolvedThisMonth: 0,
    lastDay: 11,
    lastLateMinutes: 15,
    streak: 3,
    deduction: "none",
    points: 6,
  },
  {
    id: "8",
    name: "ياسر القاسمي",
    job: "مستشار جودة المناهج",
    departmentId: "admin",
    unresolved: 0,
    resolvedThisMonth: 2,
    streak: 0,
    deduction: "none",
    points: 10,
  },
];

export const topPoints = [
  { name: "خالد إبراهيم منصور", job: "محلل نظم", points: 14 },
  { name: "زياد إبراهيم النجار", job: "الفريق الفني", points: 12 },
  { name: "نور السعيد خليل", job: "المناهج والامتحانات", points: 11 },
];
export const lastMonthPointsAwarded = 68; // نقطة واحدة لكل موظف التزم (لم يغب وحضر في الموعد)
