// app/admin/people/dashboard/employees/data.ts
// Mirrors ERD: employee (+ user.mobile/email/status), department, team, user_role.
// NOTE: the ERD has no full_name / employee_code columns for employees; they are assumed here (see notes).

export type EmployeeStatus = "active" | "inactive" | "unlinked"; // record_status
export type WorkMode = "office" | "remote"; // work_mode
export type RoleCode =
  | "ceo"
  | "admin"
  | "hr"
  | "accountant"
  | "technical"
  | "assist"
  | "cs"
  | "team_lead";

export const ROLES: Record<RoleCode, string> = {
  ceo: "الرئيس التنفيذي",
  admin: "المدير الإداري",
  hr: "الموارد البشرية",
  accountant: "المحاسب",
  technical: "الفريق الفني",
  assist: "المساعد",
  cs: "خدمة العملاء",
  team_lead: "قائد فريق",
};
export const STATUS_LABEL: Record<EmployeeStatus, string> = {
  active: "نشط",
  inactive: "غير نشط",
  unlinked: "غير مرتبط",
};
export const MODE_LABEL: Record<WorkMode, string> = {
  office: "مكتبي",
  remote: "عن بُعد",
};

export interface Employee {
  id: string;
  name: string;
  code: string;
  jobTitle: string;
  department: string;
  team: string | null;
  roles: RoleCode[]; // active user_role rows (valid_to is null)
  workMode: WorkMode;
  workStart: string;
  workEnd: string; // work_start / work_end
  hiredAt: string; // hired_at (yyyy-mm-dd)
  mobile: string;
  email: string;
  status: EmployeeStatus;
  permissions?: string[];
}

export const TODAY = "2026-11-10";

export const EMPLOYEES: Employee[] = [
  {
    id: "e0",
    name: "داليا مصطفى",
    code: "EMP-1094",
    jobTitle: "مصممة تجربة المستخدم",
    department: "تجربة المنصة",
    team: "فريق التصميم",
    roles: ["technical"],
    workMode: "office",
    workStart: "09:00",
    workEnd: "17:00",
    hiredAt: "2024-03-10",
    mobile: "01012345678",
    email: "dalia@humanraising.com",
    status: "active",
  },
  {
    id: "e1",
    name: "أحمد الجندي",
    code: "EMP-0101",
    jobTitle: "الرئيس التنفيذي",
    department: "الإدارة العليا",
    team: null,
    roles: ["ceo"],
    workMode: "office",
    workStart: "08:30",
    workEnd: "16:30",
    hiredAt: "2021-01-15",
    mobile: "+20 100 112 3344",
    email: "ahmed.j@academy.com",
    status: "active",
  },
  {
    id: "e2",
    name: "سارة محمود",
    code: "EMP-0102",
    jobTitle: "مديرة الموارد البشرية",
    department: "الموارد البشرية",
    team: "شؤون الموظفين والعمليات",
    roles: ["hr"],
    workMode: "office",
    workStart: "09:00",
    workEnd: "17:00",
    hiredAt: "2022-03-01",
    mobile: "+20 101 223 4455",
    email: "sara.m@academy.com",
    status: "active",
  },
  {
    id: "e3",
    name: "مريم الفهد",
    code: "EMP-0103",
    jobTitle: "منسقة البرامج",
    department: "الشؤون الأكاديمية",
    team: "المتابعة الطلابية",
    roles: ["assist"],
    workMode: "office",
    workStart: "09:00",
    workEnd: "17:00",
    hiredAt: "2023-06-15",
    mobile: "+20 102 334 5566",
    email: "mariam.f@academy.com",
    status: "active",
  },
  {
    id: "e4",
    name: "زياد إبراهيم",
    code: "EMP-0104",
    jobTitle: "أخصائي تسويق رقمي",
    department: "النمو والإعلام",
    team: "التسويق الرقمي",
    roles: ["team_lead"],
    workMode: "office",
    workStart: "09:00",
    workEnd: "17:00",
    hiredAt: "2022-11-10",
    mobile: "+20 111 445 6677",
    email: "zeyad.i@academy.com",
    status: "active",
  },
  {
    id: "e5",
    name: "كريم الشافعي",
    code: "EMP-0105",
    jobTitle: "محاسب رواتب أول",
    department: "المالية",
    team: "إدارة الرواتب والتحصيل",
    roles: ["accountant"],
    workMode: "office",
    workStart: "09:00",
    workEnd: "17:00",
    hiredAt: "2023-01-20",
    mobile: "+20 112 556 7788",
    email: "karim.s@academy.com",
    status: "active",
  },
  {
    id: "e6",
    name: "عمر طارق",
    code: "EMP-0106",
    jobTitle: "موظف خدمة عملاء",
    department: "خدمة العملاء",
    team: "دعم الطلاب والمتدربين",
    roles: ["cs"],
    workMode: "remote",
    workStart: "10:00",
    workEnd: "18:00",
    hiredAt: "2023-09-01",
    mobile: "+20 120 667 8899",
    email: "omar.t@academy.com",
    status: "active",
  },
  {
    id: "e7",
    name: "رنا فهد العلي",
    code: "EMP-0107",
    jobTitle: "منسقة برامج",
    department: "الشؤون الأكاديمية",
    team: null,
    roles: ["assist"],
    workMode: "office",
    workStart: "09:00",
    workEnd: "17:00",
    hiredAt: "2023-04-12",
    mobile: "+20 100 778 9900",
    email: "rana.a@academy.com",
    status: "inactive",
  },
  {
    id: "e8",
    name: "ماجد فاروق",
    code: "EMP-0108",
    jobTitle: "تسويق رقمي",
    department: "النمو والإعلام",
    team: "التسويق الرقمي",
    roles: [],
    workMode: "remote",
    workStart: "09:00",
    workEnd: "17:00",
    hiredAt: "2026-10-29",
    mobile: "+20 101 889 0011",
    email: "majed.f@academy.com",
    status: "unlinked",
  },
  {
    id: "e9",
    name: "هند القاسم",
    code: "EMP-0109",
    jobTitle: "موظفة خدمة عملاء",
    department: "خدمة العملاء",
    team: null,
    roles: ["cs"],
    workMode: "office",
    workStart: "09:00",
    workEnd: "17:00",
    hiredAt: "2026-10-21",
    mobile: "+20 102 990 1122",
    email: "hind.q@academy.com",
    status: "active",
  },
  {
    id: "e10",
    name: "حسام النجار",
    code: "EMP-0110",
    jobTitle: "مطور واجهات",
    department: "التقنية والحلول",
    team: "الواجهات",
    roles: ["technical"],
    workMode: "remote",
    workStart: "10:00",
    workEnd: "18:00",
    hiredAt: "2026-10-14",
    mobile: "+20 111 001 2233",
    email: "hossam.n@academy.com",
    status: "unlinked",
  },
];
