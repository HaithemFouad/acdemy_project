// app/admin/people/dashboard/payroll/data.ts
// Mirrors ERD: payroll_period, payroll_snapshot (per period + user + currency), payroll_snapshot_line.
// Amount convention (proposal, confirm): base/class_pay/bonus/deduction are positive numbers;
// leave_effect is SIGNED (negative reduces pay).
// net = gross (base + class_pay) + bonuses - deductions + leave_effect

export type LineType =
  | "base"
  | "class_pay"
  | "leave_effect"
  | "deduction"
  | "bonus";
export type PeriodStatus = "draft" | "approved" | "locked";

export const LINE_TYPES: Record<LineType, string> = {
  base: "راتب أساسي",
  class_pay: "أجر حصص",
  bonus: "مكافأة",
  deduction: "خصم",
  leave_effect: "أثر إجازة",
};
export const SOURCES: Record<string, string> = {
  hr_action: "حركة HR",
  class_entitlement: "استحقاق حصة",
  leave_request: "طلب إجازة",
};

export interface Line {
  type: LineType;
  description: string;
  amount: number;
  source?: keyof typeof SOURCES;
}
export interface Snapshot {
  id: string;
  periodId: string;
  currency: string;
  person: {
    name: string;
    code: string;
    title: string;
    department: string;
    kind: "employee" | "teacher";
  };
  lines: Line[];
}
export interface Period {
  id: string;
  label: string;
  start: string;
  end: string;
  status: PeriodStatus;
  approvedBy?: string;
  approvedAt?: string;
}

export const PERIOD_STATUS: Record<PeriodStatus, string> = {
  draft: "مسودة",
  approved: "معتمدة",
  locked: "مقفلة",
};

const sum = (ls: Line[], ...t: LineType[]) =>
  ls.filter((l) => t.includes(l.type)).reduce((s, l) => s + l.amount, 0);
export const totals = (ls: Line[]) => {
  const gross = sum(ls, "base", "class_pay");
  const bonuses = sum(ls, "bonus");
  const deductions = sum(ls, "deduction");
  const leaveEffect = sum(ls, "leave_effect");
  return {
    gross,
    bonuses,
    deductions,
    leaveEffect,
    net: gross + bonuses - deductions + leaveEffect,
  };
};

export const PERIODS: Period[] = [
  {
    id: "p11",
    label: "نوفمبر 2026",
    start: "2026-11-01",
    end: "2026-11-30",
    status: "draft",
  },
  {
    id: "p10",
    label: "أكتوبر 2026",
    start: "2026-10-01",
    end: "2026-10-31",
    status: "approved",
    approvedBy: "سارة محمود",
    approvedAt: "2026-11-02",
  },
  {
    id: "p09",
    label: "سبتمبر 2026",
    start: "2026-09-01",
    end: "2026-09-30",
    status: "locked",
    approvedBy: "سارة محمود",
    approvedAt: "2026-10-02",
  },
];

const P = {
  ziad: {
    name: "زياد إبراهيم",
    code: "EMP-1087",
    title: "أخصائي تسويق رقمي",
    department: "النمو والإعلام",
    kind: "employee" as const,
  },
  omar: {
    name: "عمر طارق",
    code: "EMP-0881",
    title: "خدمة العملاء",
    department: "خدمة العملاء",
    kind: "employee" as const,
  },
  majed: {
    name: "ماجد فاروق",
    code: "EMP-0518",
    title: "تسويق رقمي",
    department: "النمو والإعلام",
    kind: "employee" as const,
  },
  dalia: {
    name: "داليا مصطفى",
    code: "EMP-1094",
    title: "مصممة تجربة المستخدم",
    department: "تجربة المنصة",
    kind: "employee" as const,
  },
  ahmed: {
    name: "د. أحمد عبد الرؤوف",
    code: "TCH-1082",
    title: "مدرب ذكاء اصطناعي",
    department: "الهيئة التدريسية",
    kind: "teacher" as const,
  },
  sara: {
    name: "أ. سارة القحطاني",
    code: "TCH-2041",
    title: "مدربة تصميم UI/UX",
    department: "الهيئة التدريسية",
    kind: "teacher" as const,
  },
  marwan: {
    name: "أ. مروان الشريف",
    code: "TCH-4120",
    title: "مدرب تسويق رقمي",
    department: "الهيئة التدريسية",
    kind: "teacher" as const,
  },
};
const s = (
  id: string,
  periodId: string,
  person: Snapshot["person"],
  lines: Line[],
): Snapshot => ({ id, periodId, currency: "EGP", person, lines });

export const SNAPSHOTS: Snapshot[] = [
  s("n1", "p11", P.ziad, [
    { type: "base", description: "الراتب الأساسي", amount: 14000 },
    {
      type: "bonus",
      description: "أتمتة تقارير الحضور وتقليل وقت الإعداد",
      amount: 3500,
      source: "hr_action",
    },
  ]),
  s("n2", "p11", P.omar, [
    { type: "base", description: "الراتب الأساسي", amount: 6500 },
    {
      type: "deduction",
      description: "ثلاث مخالفات حضور غير محلولة خلال الشهر",
      amount: 450,
      source: "hr_action",
    },
    {
      type: "leave_effect",
      description: "إجازة بدون راتب (يوم)",
      amount: -300,
      source: "leave_request",
    },
  ]),
  s("n3", "p11", P.majed, [
    { type: "base", description: "الراتب الأساسي", amount: 8000 },
    {
      type: "deduction",
      description: "إتلاف معدات تصوير مستلمة كعهدة",
      amount: 350,
      source: "hr_action",
    },
  ]),
  s("n4", "p11", P.dalia, [
    { type: "base", description: "الراتب الأساسي", amount: 9200 },
  ]),
  s("n5", "p11", P.ahmed, [
    {
      type: "class_pay",
      description: "أجر الحصص (38 ساعة)",
      amount: 13300,
      source: "class_entitlement",
    },
    {
      type: "deduction",
      description: "مغادرة مبكرة بدون إشعار: قيمة الحصة كاملة",
      amount: 700,
      source: "class_entitlement",
    },
  ]),
  s("n6", "p11", P.sara, [
    {
      type: "class_pay",
      description: "أجر الحصص (26 ساعة)",
      amount: 11700,
      source: "class_entitlement",
    },
    {
      type: "deduction",
      description: "تأخر بدون إشعار كافٍ: قيمة الحصة كاملة",
      amount: 500,
      source: "class_entitlement",
    },
    {
      type: "bonus",
      description: "تميز في التدريب خلال المعسكر الفصلي",
      amount: 1500,
      source: "hr_action",
    },
  ]),
  s("n7", "p11", P.marwan, [
    {
      type: "class_pay",
      description: "أجر الحصص (32 ساعة)",
      amount: 10500,
      source: "class_entitlement",
    },
    {
      type: "deduction",
      description: "تأخر 70 دقيقة بدون إشعار",
      amount: 450,
      source: "class_entitlement",
    },
  ]),
  s("o1", "p10", P.ziad, [
    { type: "base", description: "الراتب الأساسي", amount: 14000 },
  ]),
  s("o2", "p10", P.ahmed, [
    {
      type: "class_pay",
      description: "أجر الحصص (36 ساعة)",
      amount: 12600,
      source: "class_entitlement",
    },
    {
      type: "bonus",
      description: "مكافأة تغطية مكثفة خلال أسبوع الامتحانات",
      amount: 2800,
      source: "hr_action",
    },
  ]),
  s("o3", "p10", P.omar, [
    { type: "base", description: "الراتب الأساسي", amount: 6500 },
    {
      type: "deduction",
      description: "غياب يوم عمل بدون عذر",
      amount: 620,
      source: "hr_action",
    },
  ]),
  s("q1", "p09", P.ziad, [
    { type: "base", description: "الراتب الأساسي", amount: 14000 },
  ]),
  s("q2", "p09", P.sara, [
    {
      type: "class_pay",
      description: "أجر الحصص (24 ساعة)",
      amount: 10800,
      source: "class_entitlement",
    },
  ]),
];
