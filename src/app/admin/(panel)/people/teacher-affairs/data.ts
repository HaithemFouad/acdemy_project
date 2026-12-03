// app/admin/people/dashboard/teachers-hr/data.ts
// Mirrors ERD: teacher, teacher_contract (versioned), teacher_session_event,
// substitute_assignment, teacher_class_entitlement.

export type SalaryModel = "fixed" | "percentage" | "fixed_plus_percentage";
export type EventType = "absent" | "late" | "left_early";
export type PayRole = "original" | "substitute" | "makeup";

// TODO: reuse the CURRENCIES list from the employee form's data.ts if it lives in a shared place
export const CURRENCIES = [
  { id: "EGP", name: "جنيه مصري" },
  { id: "SAR", name: "ريال سعودي" },
  { id: "USD", name: "دولار أمريكي" },
];

export const MODELS: Record<SalaryModel, string> = {
  fixed: "ثابت",
  percentage: "نسبة",
  fixed_plus_percentage: "ثابت + نسبة",
};
export const EVENT_TYPES: Record<EventType, string> = {
  absent: "غياب",
  late: "تأخر",
  left_early: "مغادرة مبكرة",
};
export const ROLES: Record<PayRole, string> = {
  original: "أصلي",
  substitute: "بديل",
  makeup: "تعويضية",
};

export interface Teacher {
  id: string;
  name: string;
  code: string;
  specialty: string;
  status: "active" | "inactive";
}
export interface Contract {
  id: string;
  teacherId: string;
  model: SalaryModel;
  fixedAmount?: number;
  percentage?: number;
  currency: string;
  effectiveFrom: string;
  effectiveTo: string | null; // null = in force
}
export interface TeacherEvent {
  id: string;
  teacherId: string;
  type: EventType;
  sessionTitle: string;
  scheduledAt: string; // yyyy-mm-ddTHH:mm
  noticeGivenAt: string | null;
  minutesLate?: number;
  classValue: number;
  currency: string; // class_value_amount (HR-defined)
  approvedBy: string | null; // hr_approved_by
}
export interface SubAssignment {
  id: string;
  sessionTitle: string;
  scheduledAt: string;
  originalTeacherId: string;
  substituteTeacherId: string;
  selectedBy: string;
  actualMinutes: number | null;
  hrApprovedBy: string | null;
}
export interface Entitlement {
  id: string;
  teacherId: string;
  role: PayRole;
  minutes: number;
  earned: number;
  deduction: number;
  currency: string;
}

export const TEACHERS: Teacher[] = [
  {
    id: "t1",
    name: "د. أحمد عبد الرؤوف",
    code: "TCH-1082",
    specialty: "الذكاء الاصطناعي وتعلم الآلة",
    status: "active",
  },
  {
    id: "t2",
    name: "أ. سارة القحطاني",
    code: "TCH-2041",
    specialty: "واجهات وتجربة المستخدم",
    status: "active",
  },
  {
    id: "t3",
    name: "م. عمر العلي",
    code: "TCH-3019",
    specialty: "نظم وسحابة DevOps",
    status: "active",
  },
  {
    id: "t4",
    name: "أ. مروان الشريف",
    code: "TCH-4120",
    specialty: "التسويق الرقمي",
    status: "active",
  },
  {
    id: "t5",
    name: "د. ريم المنصوري",
    code: "TCH-5198",
    specialty: "علوم البيانات",
    status: "active",
  },
  {
    id: "t6",
    name: "م. طارق المحمودي",
    code: "TCH-6007",
    specialty: "نظم وسحابة DevOps",
    status: "active",
  },
];

export const CONTRACTS: Contract[] = [
  {
    id: "c1",
    teacherId: "t1",
    model: "fixed_plus_percentage",
    fixedAmount: 4000,
    percentage: 30,
    currency: "EGP",
    effectiveFrom: "2026-01-01",
    effectiveTo: null,
  },
  {
    id: "c2",
    teacherId: "t2",
    model: "percentage",
    percentage: 45,
    currency: "EGP",
    effectiveFrom: "2026-03-01",
    effectiveTo: null,
  },
  {
    id: "c2o",
    teacherId: "t2",
    model: "percentage",
    percentage: 40,
    currency: "EGP",
    effectiveFrom: "2025-03-01",
    effectiveTo: "2026-02-28",
  },
  {
    id: "c3",
    teacherId: "t3",
    model: "fixed",
    fixedAmount: 9000,
    currency: "EGP",
    effectiveFrom: "2026-01-01",
    effectiveTo: null,
  },
  {
    id: "c4",
    teacherId: "t4",
    model: "fixed_plus_percentage",
    fixedAmount: 3000,
    percentage: 25,
    currency: "EGP",
    effectiveFrom: "2026-02-01",
    effectiveTo: null,
  },
  {
    id: "c5",
    teacherId: "t5",
    model: "percentage",
    percentage: 50,
    currency: "EGP",
    effectiveFrom: "2026-01-01",
    effectiveTo: null,
  },
  {
    id: "c6",
    teacherId: "t6",
    model: "fixed",
    fixedAmount: 8000,
    currency: "EGP",
    effectiveFrom: "2026-05-01",
    effectiveTo: null,
  },
];

export const EVENTS: TeacherEvent[] = [
  {
    id: "e1",
    teacherId: "t3",
    type: "absent",
    sessionTitle: "جلسة الأمان السحابي",
    scheduledAt: "2026-11-12T19:00",
    noticeGivenAt: "2026-11-10T10:00",
    classValue: 600,
    currency: "EGP",
    approvedBy: null,
  },
  {
    id: "e2",
    teacherId: "t4",
    type: "late",
    sessionTitle: "حملات التحويل الرقمي",
    scheduledAt: "2026-11-04T17:00",
    noticeGivenAt: null,
    minutesLate: 70,
    classValue: 450,
    currency: "EGP",
    approvedBy: null,
  },
  {
    id: "e3",
    teacherId: "t2",
    type: "late",
    sessionTitle: "أنظمة التصميم المتقدمة",
    scheduledAt: "2026-11-05T16:00",
    noticeGivenAt: "2026-11-05T15:40",
    minutesLate: 20,
    classValue: 500,
    currency: "EGP",
    approvedBy: null,
  },
  {
    id: "e4",
    teacherId: "t1",
    type: "left_early",
    sessionTitle: "ورشة الرؤية الحاسوبية",
    scheduledAt: "2026-11-02T18:00",
    noticeGivenAt: null,
    classValue: 700,
    currency: "EGP",
    approvedBy: "سارة محمود",
  },
];

export const SUBSTITUTES: SubAssignment[] = [
  {
    id: "s1",
    sessionTitle: "جلسة الأمان السحابي",
    scheduledAt: "2026-11-12T19:00",
    originalTeacherId: "t3",
    substituteTeacherId: "t6",
    selectedBy: "الفريق الفني",
    actualMinutes: null,
    hrApprovedBy: null,
  },
  {
    id: "s2",
    sessionTitle: "حملات التحويل الرقمي",
    scheduledAt: "2026-11-04T17:00",
    originalTeacherId: "t4",
    substituteTeacherId: "t5",
    selectedBy: "الفريق الفني",
    actualMinutes: 90,
    hrApprovedBy: "سارة محمود",
  },
];

export const ENTITLEMENTS: Entitlement[] = [
  {
    id: "n1",
    teacherId: "t1",
    role: "original",
    minutes: 2280,
    earned: 13300,
    deduction: 700,
    currency: "EGP",
  },
  {
    id: "n2",
    teacherId: "t2",
    role: "original",
    minutes: 1560,
    earned: 11700,
    deduction: 500,
    currency: "EGP",
  },
  {
    id: "n3",
    teacherId: "t3",
    role: "original",
    minutes: 1080,
    earned: 9000,
    deduction: 0,
    currency: "EGP",
  },
  {
    id: "n4",
    teacherId: "t4",
    role: "original",
    minutes: 1920,
    earned: 10500,
    deduction: 450,
    currency: "EGP",
  },
  {
    id: "n5",
    teacherId: "t5",
    role: "original",
    minutes: 840,
    earned: 12000,
    deduction: 0,
    currency: "EGP",
  },
  {
    id: "n5s",
    teacherId: "t5",
    role: "substitute",
    minutes: 90,
    earned: 600,
    deduction: 0,
    currency: "EGP",
  },
  {
    id: "n6",
    teacherId: "t6",
    role: "makeup",
    minutes: 120,
    earned: 800,
    deduction: 0,
    currency: "EGP",
  },
];
