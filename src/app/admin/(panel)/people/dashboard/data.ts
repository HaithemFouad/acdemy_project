// بيانات فارغة جاهزة للربط بالاستعلامات الحقيقية من MongoDB
export const attendance = {
  present: 0,
  late: 0,
  onLeave: 0,
  absent: 0,
  absentExcused: 0,
  absentUnexcused: 0,
  avgLateMinutes: 0,
  maxLateMinutes: 0,
  office: { total: 0, attended: 0 },
  remote: { total: 0, attended: 0 },
};

export type LeaveType = "annual" | "sick" | "emergency" | "unpaid";
export const LEAVE_LABEL: Record<LeaveType, string> = {
  annual: "سنوية",
  sick: "مرضية",
  emergency: "طارئة",
  unpaid: "غير مدفوعة",
};
export const pendingLeaveCount = 0;
export const leavesStartingNextWeek = 0;
export const leaveRequests: {
  id: string;
  name: string;
  role: string;
  type: LeaveType;
  dates: string;
  days: number;
}[] = [];

export const VIOLATION_THRESHOLD = 3;
export const violations: {
  id: string;
  name: string;
  dept: string;
  count: number;
}[] = [];

export const payroll = {
  status: "draft" as "draft" | "approved" | "locked",
  totals: [] as { currency: string; symbol: string; amount: number }[],
};
