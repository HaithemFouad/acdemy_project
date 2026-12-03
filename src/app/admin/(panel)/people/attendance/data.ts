// بيانات فارغة جاهزة للربط بسجل الحضور الفعلي من MongoDB
export const summary = {
  total: 0,
  present: 0,
  late: 0,
  onLeave: 0,
  absent: 0,
  absentExcused: 0,
  absentUnexcused: 0,
  avgLateMinutes: 0,
  attendedOffice: 0,
  attendedRemote: 0,
  pages: 1,
};

export type Row = {
  id: string;
  name: string;
  job: string;
  departmentId: string;
  mode: "office" | "remote";
  workStart: string;
  workEnd: string;
  state: "worked" | "leave" | "absent";
  excused?: boolean;
  checkIn?: string;
  checkOut?: string;
};

export const rows: Row[] = [];
