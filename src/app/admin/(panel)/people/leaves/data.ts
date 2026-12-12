// app/admin/people/leaves/data.ts
// Types mirror the ERD: leave_type, request_status, leave_request, leave_balance.

export type LeaveType =
  | "regular"
  | "casual"
  | "sick"
  | "unpaid"
  | "annual"
  | "emergency";
export type RequestStatus = "pending" | "approved" | "rejected" | "cancelled";

export const LEAVE_TYPES: Record<LeaveType, { label: string; badge: string }> =
  {
    regular: { label: "اعتيادية", badge: "bg-hr-primary/10 text-hr-primary" },
    casual: {
      label: "عارضة",
      badge: "bg-hr-error-container/60 text-hr-error",
    },
    sick: {
      label: "مرضية",
      badge: "bg-hr-secondary-fixed/60 text-hr-secondary",
    },
    unpaid: {
      label: "بدون راتب",
      badge: "bg-hr-surface-container-high text-hr-on-surface-variant",
    },
    annual: {
      label: "سنوية (تاريخي)",
      badge: "bg-hr-primary/10 text-hr-primary",
    },
    emergency: {
      label: "طارئة (تاريخي)",
      badge: "bg-hr-error-container/60 text-hr-error",
    },
  };

export const STATUSES: Record<RequestStatus, { label: string; badge: string }> =
  {
    pending: {
      label: "قيد المراجعة",
      badge: "bg-hr-primary/10 text-hr-primary",
    },
    approved: {
      label: "معتمدة",
      badge: "bg-hr-tertiary-fixed/40 text-hr-tertiary",
    },
    rejected: {
      label: "مرفوضة",
      badge: "bg-hr-error-container/60 text-hr-error",
    },
    cancelled: {
      label: "ملغاة",
      badge: "bg-hr-surface-container-high text-hr-on-surface-variant",
    },
  };

export interface LeaveRequest {
  id: string;
  // user_id in the ERD can be an employee OR a teacher (planned leave)
  person: {
    name: string;
    code: string;
    title: string;
    department: string;
    kind: "employee" | "teacher";
  };
  leaveType: LeaveType;
  startDate: string; // yyyy-mm-dd
  endDate: string;
  days: number; // numeric(5,1) -> half days allowed
  status: RequestStatus;
  balance?: { entitled: number; used: number }; // leave_balance; none for unpaid
  substitute?: string | null; // teachers only; assigned by the Technical Team
  disciplinePointsUsed?: number; // discipline_point.used_in_leave_request_id
  decidedBy?: string;
}

export const TODAY = "2026-11-08";
export const HEADCOUNT = 64;

export const REQUESTS: LeaveRequest[] = [
  {
    id: "r1",
    person: {
      name: "أحمد الشناوي",
      code: "EMP-1048",
      title: "مدرب مسار الويب",
      department: "الهيئة التدريسية",
      kind: "teacher",
    },
    leaveType: "annual",
    startDate: "2026-11-15",
    endDate: "2026-11-18",
    days: 4,
    status: "pending",
    balance: { entitled: 21, used: 7 },
    substitute: null,
    disciplinePointsUsed: 2,
  },
  {
    id: "r2",
    person: {
      name: "مريم الفهد",
      code: "EMP-1022",
      title: "منسقة البرامج",
      department: "الشؤون الأكاديمية",
      kind: "employee",
    },
    leaveType: "sick",
    startDate: "2026-11-09",
    endDate: "2026-11-10",
    days: 2,
    status: "pending",
    balance: { entitled: 15, used: 6 },
  },
  {
    id: "r3",
    person: {
      name: "زياد إبراهيم",
      code: "EMP-1087",
      title: "أخصائي تسويق رقمي",
      department: "النمو والإعلام",
      kind: "employee",
    },
    leaveType: "emergency",
    startDate: "2026-11-08",
    endDate: "2026-11-08",
    days: 1,
    status: "pending",
    balance: { entitled: 5, used: 3 },
  },
  {
    id: "r4",
    person: {
      name: "خالد السعيد",
      code: "EMP-1011",
      title: "كبير مدربي الإنجليزية",
      department: "الهيئة التدريسية",
      kind: "teacher",
    },
    leaveType: "annual",
    startDate: "2026-11-22",
    endDate: "2026-11-26",
    days: 5,
    status: "approved",
    balance: { entitled: 30, used: 12 },
    substitute: null,
    decidedBy: "سارة محمود",
  },
  {
    id: "r5",
    person: {
      name: "داليا مصطفى",
      code: "EMP-1094",
      title: "مصممة تجربة المستخدم",
      department: "تجربة المنصة",
      kind: "employee",
    },
    leaveType: "annual",
    startDate: "2026-11-08",
    endDate: "2026-11-10",
    days: 3,
    status: "approved",
    balance: { entitled: 21, used: 10 },
    decidedBy: "سارة محمود",
  },
  {
    id: "r6",
    person: {
      name: "كريم الشافعي",
      code: "EMP-1033",
      title: "محاسب رواتب أول",
      department: "المالية",
      kind: "employee",
    },
    leaveType: "unpaid",
    startDate: "2026-12-06",
    endDate: "2026-12-17",
    days: 10,
    status: "rejected",
    decidedBy: "سارة محمود",
  },
];
