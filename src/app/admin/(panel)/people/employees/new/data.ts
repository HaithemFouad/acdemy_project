// بيانات تجريبية: استبدلها باستعلامات department / team / role / branch من قاعدة البيانات

export interface BranchOption {
  id: "cairo_main" | "damietta";
  name: string;
  city: string;
}

export const BRANCHES: BranchOption[] = [
  { id: "cairo_main", name: "الفرع الرئيسي - القاهرة", city: "القاهرة" },
  { id: "damietta", name: "الفرع الثاني - دمياط", city: "دمياط" },
];

export const DEPARTMENTS = [
  { id: "tech", name: "الفريق الفني (Technical)" },
  { id: "admin", name: "إدارة العمليات (Admin)" },
  { id: "hr", name: "الموارد البشرية (HR)" },
  { id: "accounting", name: "الشؤون المالية (Accountant)" },
  { id: "assist", name: "المساعدون (Assist)" },
  { id: "cs", name: "خدمة العملاء (CS)" },
];

export interface TeamItem {
  id: string;
  departmentId: string;
  name: string;
  lead: string;
  subordinatesCount: number;
  maxSubordinates: number;
}

// team.lead_user_id يحدد قائد الفريق تلقائيًا مع عدد الموظفين التابعين له
export const TEAMS: TeamItem[] = [
  {
    id: "dev",
    departmentId: "tech",
    name: "فريق التطوير البرمجي",
    lead: "زياد إبراهيم الفاسي",
    subordinatesCount: 6,
    maxSubordinates: 10,
  },
  {
    id: "qa",
    departmentId: "tech",
    name: "فريق الجودة (QA)",
    lead: "ليلى حسن",
    subordinatesCount: 4,
    maxSubordinates: 8,
  },
  {
    id: "devops",
    departmentId: "tech",
    name: "فريق البنية التحتية (DevOps)",
    lead: "عمرو سالم",
    subordinatesCount: 3,
    maxSubordinates: 6,
  },
  {
    id: "ops-coord",
    departmentId: "admin",
    name: "فريق التنسيق والمتابعة التشغيلية",
    lead: "رنا فهد العلي",
    subordinatesCount: 5,
    maxSubordinates: 8,
  },
  {
    id: "hr-ops",
    departmentId: "hr",
    name: "فريق شؤون الموظفين والعمليات",
    lead: "سارة محمود",
    subordinatesCount: 4,
    maxSubordinates: 6,
  },
  {
    id: "acc-payroll",
    departmentId: "accounting",
    name: "فريق الرواتب والتكاليف",
    lead: "كريم الشافعي",
    subordinatesCount: 3,
    maxSubordinates: 6,
  },
  {
    id: "assist-acad",
    departmentId: "assist",
    name: "فريق الإشراف الأكاديمي والمساعدين",
    lead: "مريم الفهد",
    subordinatesCount: 7,
    maxSubordinates: 12,
  },
  {
    id: "support",
    departmentId: "cs",
    name: "فريق دعم الطلاب وأولياء الأمور",
    lead: "هدى مصطفى",
    subordinatesCount: 8,
    maxSubordinates: 12,
  },
];

export interface TransferableEmployee {
  id: string;
  name: string;
  code: string;
  jobTitle: string;
  departmentId: string;
  teamId: string;
  branchId: "cairo_main" | "damietta";
}

export const EXISTING_EMPLOYEES: TransferableEmployee[] = [
  {
    id: "emp-1094",
    name: "داليا مصطفى",
    code: "EMP-1094",
    jobTitle: "مصممة تجربة المستخدم",
    departmentId: "tech",
    teamId: "dev",
    branchId: "cairo_main",
  },
  {
    id: "emp-0112",
    name: "حسام النجار",
    code: "EMP-0112",
    jobTitle: "مهندس برمجيات سحابية",
    departmentId: "tech",
    teamId: "devops",
    branchId: "cairo_main",
  },
  {
    id: "emp-1057",
    name: "عمر طارق المهدي",
    code: "EMP-1057",
    jobTitle: "أخصائي دعم الطلاب",
    departmentId: "cs",
    teamId: "support",
    branchId: "damietta",
  },
  {
    id: "emp-0108",
    name: "ماجد فاروق",
    code: "EMP-0108",
    jobTitle: "منسق عمليات وفعاليات",
    departmentId: "admin",
    teamId: "ops-coord",
    branchId: "cairo_main",
  },
  {
    id: "emp-1042",
    name: "كريم الشافعي",
    code: "EMP-1042",
    jobTitle: "محاسب مسيرات ومكافآت",
    departmentId: "accounting",
    teamId: "acc-payroll",
    branchId: "damietta",
  },
  {
    id: "emp-1088",
    name: "رنا فهد",
    code: "EMP-1088",
    jobTitle: "مسؤولة قبول وتسجيل",
    departmentId: "cs",
    teamId: "support",
    branchId: "damietta",
  },
];

// دور CEO غير متاح (واحد فقط ويُعيَّن من الإدارة العليا)
export const ROLES = [
  { id: "hr", name: "الموارد البشرية (HR)" },
  { id: "accountant", name: "المحاسب (Accountant)" },
  { id: "technical", name: "الفريق التقني (Technical)" },
  { id: "assist", name: "المساعدون (Assist)" },
  { id: "cs", name: "خدمة العملاء (CS)" },
  { id: "department_head", name: "مسؤول قسم (Department Head)" },
  { id: "team_lead", name: "قائد فريق / مسار (Team Lead)" },
  { id: "admin", name: "إدارة العمليات (Admin)" },
];

export const COUNTRY_CODES = [
  { code: "+20", label: "مصر +20" },
  { code: "+966", label: "السعودية +966" },
  { code: "+971", label: "الإمارات +971" },
  { code: "+965", label: "الكويت +965" },
];

export const CURRENCIES = [
  { id: "EGP", name: "EGP - جنيه مصري" },
  { id: "SAR", name: "SAR - ريال سعودي" },
  { id: "USD", name: "USD - دولار أمريكي" },
];
