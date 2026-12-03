// app/admin/people/dashboard/deductions-bonuses/data.ts
// Mirrors ERD: hr_action (user, type, amount, currency, reason, created_by, created_at)
// and payroll_period (start, end, status draft | approved | locked).

export type ActionType = "bonus" | "deduction" | "other";
export type PeriodStatus = "draft" | "approved" | "locked";

export const ACTION_TYPES: Record<
  ActionType,
  { label: string; badge: string }
> = {
  bonus: { label: "مكافأة", badge: "bg-hr-tertiary-fixed/50 text-hr-tertiary" },
  deduction: { label: "خصم", badge: "bg-hr-error-container text-hr-error" },
  other: {
    label: "أخرى",
    badge: "bg-hr-surface-container-high text-hr-on-surface-variant",
  },
};
export const PERIOD_STATUS: Record<PeriodStatus, string> = {
  draft: "مسودة",
  approved: "معتمدة",
  locked: "مقفلة",
};

export interface Person {
  id: string;
  name: string;
  code: string;
  title: string;
  department: string;
  kind: "employee" | "teacher";
}
export interface HrAction {
  id: string;
  userId: string;
  type: ActionType;
  amount: number | null;
  currency: string | null; // "other" may carry no amount
  reason: string;
  createdBy: string;
  createdAt: string; // yyyy-mm-ddTHH:mm
}
export interface Period {
  id: string;
  label: string;
  start: string;
  end: string;
  status: PeriodStatus;
}

// TODO: reuse the shared CURRENCIES list if it already lives outside the employee form
export const CURRENCIES = [
  { id: "EGP", name: "جنيه مصري" },
  { id: "SAR", name: "ريال سعودي" },
  { id: "USD", name: "دولار أمريكي" },
];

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
  },
  {
    id: "p09",
    label: "سبتمبر 2026",
    start: "2026-09-01",
    end: "2026-09-30",
    status: "locked",
  },
];

export const PEOPLE: Person[] = [
  {
    id: "u1",
    name: "زياد إبراهيم",
    code: "EMP-1087",
    title: "أخصائي تسويق رقمي",
    department: "النمو والإعلام",
    kind: "employee",
  },
  {
    id: "u2",
    name: "د. أحمد عبد الرؤوف",
    code: "TCH-1082",
    title: "مدرب ذكاء اصطناعي",
    department: "الهيئة التدريسية",
    kind: "teacher",
  },
  {
    id: "u3",
    name: "عمر طارق",
    code: "EMP-0881",
    title: "خدمة العملاء",
    department: "خدمة العملاء",
    kind: "employee",
  },
  {
    id: "u4",
    name: "أ. سارة القحطاني",
    code: "TCH-2041",
    title: "مدربة تصميم UI/UX",
    department: "الهيئة التدريسية",
    kind: "teacher",
  },
  {
    id: "u5",
    name: "داليا مصطفى",
    code: "EMP-1094",
    title: "مصممة تجربة المستخدم",
    department: "تجربة المنصة",
    kind: "employee",
  },
  {
    id: "u6",
    name: "ماجد فاروق",
    code: "EMP-0518",
    title: "تسويق رقمي",
    department: "النمو والإعلام",
    kind: "employee",
  },
];

export const ACTIONS: HrAction[] = [
  {
    id: "a1",
    userId: "u1",
    type: "bonus",
    amount: 3500,
    currency: "EGP",
    reason: "أتمتة تقارير الحضور وتقليل وقت الإعداد",
    createdBy: "سارة محمود",
    createdAt: "2026-11-03T10:00",
  },
  {
    id: "a2",
    userId: "u4",
    type: "bonus",
    amount: 1500,
    currency: "EGP",
    reason: "تميز في التدريب خلال المعسكر الفصلي",
    createdBy: "سارة محمود",
    createdAt: "2026-11-04T12:30",
  },
  {
    id: "a3",
    userId: "u3",
    type: "deduction",
    amount: 450,
    currency: "EGP",
    reason: "ثلاث مخالفات حضور غير محلولة خلال الشهر (حسب سياسة HR)",
    createdBy: "سارة محمود",
    createdAt: "2026-11-05T09:15",
  },
  {
    id: "a4",
    userId: "u6",
    type: "deduction",
    amount: 350,
    currency: "EGP",
    reason: "إتلاف معدات تصوير مستلمة كعهدة",
    createdBy: "سارة محمود",
    createdAt: "2026-11-06T14:00",
  },
  {
    id: "a5",
    userId: "u5",
    type: "other",
    amount: null,
    currency: null,
    reason: "تسوية عهدة سابقة بدون أثر مالي",
    createdBy: "سارة محمود",
    createdAt: "2026-11-06T15:40",
  },
  {
    id: "a6",
    userId: "u2",
    type: "bonus",
    amount: 2800,
    currency: "EGP",
    reason: "مكافأة تغطية مكثفة خلال أسبوع الامتحانات",
    createdBy: "سارة محمود",
    createdAt: "2026-10-12T11:00",
  },
  {
    id: "a7",
    userId: "u3",
    type: "deduction",
    amount: 620,
    currency: "EGP",
    reason: "غياب يوم عمل بدون عذر",
    createdBy: "سارة محمود",
    createdAt: "2026-10-18T09:00",
  },
];
