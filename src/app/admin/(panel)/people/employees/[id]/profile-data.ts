// app/admin/(panel)/hr/employees/[id]/profile-data.ts
// Profile data models and API/mock mappers for employee detail page (`[id]`).
import type { ApiEmployeeProfileResponse } from "@/services/hr-api";
import { EMPLOYEES, ROLES, type Employee, type RoleCode } from "../data";

export type AttendanceStatus = "regular" | "late" | "early";

export interface AttendanceRecord {
  date: string;
  checkIn: string;
  checkOut: string;
  delayLabel: string;
  status: AttendanceStatus;
}

export interface ViolationSummary {
  unresolvedCount: number;
  maxBeforePenalty: number;
  percentage: number;
  alertActive: boolean;
  policyNote: string;
  streakCurrent: number;
  streakTarget: number;
  streakPercent: number;
  streakNote: string;
}

export interface DisciplineSummary {
  points: number;
  badgeLabel: string;
  description: string;
  usedForLeave: number;
}

export interface LeaveBalanceItem {
  key: "annual" | "sick" | "emergency";
  label: string;
  remaining: number;
  total: number;
  unitLabel: string;
  percent: number;
}

export interface LeaveSummary {
  cycleYear: number;
  balances: LeaveBalanceItem[];
  lastRequest: {
    typeLabel: string;
    daysLabel: string;
    rangeLabel: string;
    statusLabel: string;
  };
}

export type LedgerTone = "neutral" | "bonus" | "deduction";

export interface LedgerOperation {
  id: string;
  title: string;
  subtitle: string;
  badgeLabel: string;
  tone: LedgerTone;
}

export interface PayrollSnapshot {
  monthLabel: string;
  statusLabel: string;
  gross: string;
  bonuses: string;
  deductions: string;
  leaveImpact: string;
  advanceAmount: string;
  advanceDeductionNote: string;
  net: string;
  currency: string;
}

export interface RoleHistoryEntry {
  title: string;
  statusLabel: string;
  active: boolean;
  meta: string;
}

export interface EmployeeDocument {
  id: string;
  title: string;
  meta: string;
  type: "PDF";
  uploadedAt: string;
  size: string;
}

export interface EmployeeProfileData {
  employee: Employee;
  initials: string;
  departmentDisplay: string;
  teamDisplay: string;
  roleBadgeLabel: string;
  hiredFormatted: string;
  tenureLabel: string;
  accountStatusLabel: string;
  orgPath: [string, string, string];
  teamLead: {
    name: string;
    initials: string;
    roleLabel: string;
  };
  workHoursPerDay: string;
  attendancePolicyNote: string;
  lastAutoSync: string;
  attendanceMonthLabel: string;
  attendanceRecordedDays: number;
  attendanceStats: {
    presentDays: number;
    lateDays: number;
    totalDelayMinutes: number;
  };
  attendanceRows: AttendanceRecord[];
  violations: ViolationSummary;
  discipline: DisciplineSummary;
  leaves: LeaveSummary;
  ledger: LedgerOperation[];
  payroll: PayrollSnapshot;
  roleHistory: RoleHistoryEntry[];
  documents: EmployeeDocument[];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`;
  }
  return name.slice(0, 2);
}

const DEFAULT_ATTENDANCE_ROWS: AttendanceRecord[] = [
  { date: "10 نوفمبر", checkIn: "09:00", checkOut: "17:00", delayLabel: "0 د", status: "regular" },
  { date: "9 نوفمبر", checkIn: "09:22", checkOut: "17:00", delayLabel: "22 د", status: "late" },
  { date: "8 نوفمبر", checkIn: "09:00", checkOut: "17:00", delayLabel: "0 د", status: "regular" },
  { date: "7 نوفمبر", checkIn: "08:55", checkOut: "17:05", delayLabel: "مبكر", status: "early" },
  { date: "6 نوفمبر", checkIn: "09:00", checkOut: "17:00", delayLabel: "0 د", status: "regular" },
];

const DEFAULT_LEDGER: LedgerOperation[] = [
  {
    id: "op-1",
    title: "تسوية عهدة سابقة بدون أثر مالي",
    subtitle: "6 نوفمبر 2026",
    badgeLabel: "أخرى",
    tone: "neutral",
  },
  {
    id: "op-2",
    title: "إنجاز واجهات المنصة التدريبية",
    subtitle: "28 أكتوبر • 850 ر.س",
    badgeLabel: "مكافأة",
    tone: "bonus",
  },
  {
    id: "op-3",
    title: "تأخير متكرر أسبوعي",
    subtitle: "15 أكتوبر • 150 ر.س",
    badgeLabel: "خصم",
    tone: "deduction",
  },
];

const DEFAULT_DOCUMENTS: EmployeeDocument[] = [
  {
    id: "doc-1",
    title: "عقد العمل المعتمد",
    meta: "PDF • تم الرفع 10 مارس 2024",
    type: "PDF",
    uploadedAt: "10 مارس 2024",
    size: "1.4 MB",
  },
  {
    id: "doc-2",
    title: "بطاقة الرقم القومي / الإثبات",
    meta: "PDF • تم الرفع 08 مارس 2024",
    type: "PDF",
    uploadedAt: "08 مارس 2024",
    size: "820 KB",
  },
  {
    id: "doc-3",
    title: "الشهادة الأكاديمية",
    meta: "PDF • تم الرفع 05 مارس 2024",
    type: "PDF",
    uploadedAt: "05 مارس 2024",
    size: "2.1 MB",
  },
];

const ARABIC_MONTHS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

function formatArabicDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${ARABIC_MONTHS[m - 1] ?? ""} ${y}`;
}

function computeTenure(iso: string): string {
  const hired = new Date(iso);
  const ref = new Date("2026-11-10");
  let years = ref.getFullYear() - hired.getFullYear();
  let months = ref.getMonth() - hired.getMonth();
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years <= 0 && months <= 0) return "أقل من شهر";
  if (years <= 0) return `منذ ${months} أشهر`;
  if (months === 0) return `منذ ${years} سنة`;
  return `منذ ${years} سنة و${months} أشهر`;
}

export function findEmployeeById(rawId: string): Employee | undefined {
  const decoded = (() => {
    try {
      return decodeURIComponent(rawId);
    } catch {
      return rawId;
    }
  })();
  return (
    EMPLOYEES.find((e) => e.id.toLowerCase() === decoded.toLowerCase()) ??
    EMPLOYEES.find((e) => e.code.toLowerCase() === decoded.toLowerCase())
  );
}

export function buildEmployeeProfile(employee: Employee): EmployeeProfileData {
  const isDalia = employee.id === "e0" || employee.code === "EMP-1094";
  const primaryRoleCode = employee.roles[0];
  const roleBadgeLabel = primaryRoleCode ? ROLES[primaryRoleCode] : "بدون دور";

  const deptLabel = isDalia
    ? "قسم تجربة المنصة"
    : employee.department.startsWith("قسم")
      ? employee.department
      : `قسم ${employee.department}`;

  const teamLabel = employee.team ?? "بدون فريق";

  return {
    employee,
    initials: isDalia ? "دم" : getInitials(employee.name),
    departmentDisplay: deptLabel,
    teamDisplay: teamLabel,
    roleBadgeLabel,
    hiredFormatted: isDalia ? "10 مارس 2024" : formatArabicDate(employee.hiredAt),
    tenureLabel: isDalia ? "منذ 2 سنة و8 أشهر" : computeTenure(employee.hiredAt),
    accountStatusLabel:
      employee.status === "active"
        ? "نشط ومفعل"
        : employee.status === "inactive"
          ? "موقوف مؤقتًا"
          : "غير مرتبط بحساب",
    orgPath: [
      "أكاديمية هيومان ريزينج",
      employee.department,
      teamLabel,
    ],
    teamLead: {
      name: "ياسر عادل",
      initials: "يا",
      roleLabel: "قائد",
    },
    workHoursPerDay: "8 ساعات يوميًا",
    attendancePolicyNote: "يتم تسجيل الحضور عبر البصمة المركزية أو التحقق المباشر من البوابة.",
    lastAutoSync: "آخر تحديث تلقائي اليوم 08:30",
    attendanceMonthLabel: "حضور الشهر (نوفمبر 2026)",
    attendanceRecordedDays: 5,
    attendanceStats: {
      presentDays: 5,
      lateDays: 1,
      totalDelayMinutes: 22,
    },
    attendanceRows: DEFAULT_ATTENDANCE_ROWS,
    violations: {
      unresolvedCount: 2,
      maxBeforePenalty: 3,
      percentage: 66,
      alertActive: true,
      policyNote: "عند 3 مخالفات يُطبَّق خصم حسب سياسة HR",
      streakCurrent: 2,
      streakTarget: 4,
      streakPercent: 50,
      streakNote: "يوم 2 من 4 متتالية بالحضور قبل الموعد بساعة",
    },
    discipline: {
      points: 7,
      badgeLabel: "سجل امتياز",
      description: "نقطة واحدة لكل شهر دون غياب ومع الالتزام التام بالمواعيد المحددة للدوام.",
      usedForLeave: 2,
    },
    leaves: {
      cycleYear: 2026,
      balances: [
        { key: "annual", label: "سنوية", remaining: 11, total: 21, unitLabel: "يوم", percent: 52 },
        { key: "sick", label: "مرضية", remaining: 9, total: 15, unitLabel: "يوم", percent: 60 },
        { key: "emergency", label: "طارئة", remaining: 2, total: 5, unitLabel: "أيام", percent: 40 },
      ],
      lastRequest: {
        typeLabel: "سنوية",
        daysLabel: "3 أيام",
        rangeLabel: "8 - 10 نوفمبر",
        statusLabel: "معتمدة ✓",
      },
    },
    ledger: DEFAULT_LEDGER,
    payroll: {
      monthLabel: "لقطة رواتب نوفمبر 2026",
      statusLabel: "مسودة",
      gross: "9,200",
      bonuses: "0",
      deductions: "0",
      leaveImpact: "0",
      advanceAmount: "1,500",
      advanceDeductionNote: "تُخصم من راتب الشهر القادم (ديسمبر 2026)",
      net: "9,200",
      currency: "EGP",
    },
    roleHistory: [
      {
        title: isDalia ? "مصممة واجهات وتجربة" : employee.jobTitle,
        statusLabel: "ساري",
        active: true,
        meta: `${roleBadgeLabel} • منحت بواسطة: سارة محمود`,
      },
      {
        title: isDalia ? "متدربة واجهات مستخدم" : "فترة تهيئة وتجربة",
        statusLabel: "انتهت 01-09-2024",
        active: false,
        meta: "تدريب صيفي • منحت بواسطة: سارة محمود",
      },
    ],
    documents: DEFAULT_DOCUMENTS,
  };
}

const VALID_ROLE_CODES = new Set<RoleCode>([
  "ceo",
  "admin",
  "hr",
  "accountant",
  "technical",
  "assist",
  "cs",
  "team_lead",
]);

function formatCairoTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("en-GB", {
    timeZone: "Africa/Cairo",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function formatArabicShortDate(dateKey: string): string {
  const parsed = new Date(`${dateKey}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return dateKey;
  return parsed.toLocaleDateString("ar-EG", {
    day: "numeric",
    month: "long",
  });
}

export function mapApiProfileToViewData(
  api: ApiEmployeeProfileResponse,
): EmployeeProfileData {
  const e = api.employee;
  const roleCode: RoleCode = VALID_ROLE_CODES.has(e.roleId as RoleCode)
    ? (e.roleId as RoleCode)
    : "hr";
  const roleLabel = ROLES[roleCode] ?? e.roleId;
  const hiredIso = e.hiredAt ? e.hiredAt.slice(0, 10) : "2026-01-01";
  const deptName = api.department?.nameAr ?? e.departmentName;
  const branchName = api.branch?.nameAr ?? e.branchId;
  const teamLabel = e.team?.trim() || "بدون فريق";
  const jobTitle =
    e.jobTitle?.trim() ||
    (e.roleId === "ceo" ? "المدير التنفيذي" : deptName);

  const employee: Employee = {
    id: e.id,
    code: e.code,
    name: e.fullName,
    jobTitle,
    department: deptName,
    team: e.team ?? null,
    roles: [roleCode],
    workMode: e.workMode,
    workStart: api.department?.shiftStartHHmm ?? e.workStart,
    workEnd: api.department?.shiftEndHHmm ?? e.workEnd,
    hiredAt: hiredIso,
    mobile: e.phone?.trim() || "غير مسجل",
    email: e.email,
    status: e.status,
    permissions: e.permissions ?? [],
    bankAccount: e.bankAccount ?? {
      accountHolderName: "",
      bankName: "",
      accountNumber: "",
      iban: "",
      swiftCode: "",
      isComplete: false,
    },
  };

  const deptDisplay = deptName.startsWith("قسم")
    ? deptName
    : `قسم ${deptName}`;

  const attendanceRows: AttendanceRecord[] = api.attendance.logs.map((log) => {
    const late = log.lateMinutes ?? 0;
    return {
      date: formatArabicShortDate(log.dateKey),
      checkIn: formatCairoTime(log.checkInAt),
      checkOut: formatCairoTime(log.checkOutAt),
      delayLabel: late > 0 ? `${late} د` : "0 د",
      status: late > 0 ? "late" : "regular",
    };
  });

  const leadName = api.department?.managerName?.trim() || "غير محدد";
  const baseSalary = e.baseSalary ?? 0;
  const formattedSalary = baseSalary.toLocaleString("en-US");

  const roleHistory: RoleHistoryEntry[] = [
    {
      title: jobTitle,
      statusLabel: "ساري",
      active: true,
      meta: `${roleLabel} • ${deptName}`,
    },
    ...api.transfers.map((t) => ({
      title: `نقل من ${t.fromDepartmentName} إلى ${t.toDepartmentName}`,
      statusLabel: t.createdAt ? formatArabicDate(t.createdAt.slice(0, 10)) : "منفّذ",
      active: false,
      meta: t.reason ? `السبب: ${t.reason}` : `بقيادة: ${t.toLeadName || "—"}`,
    })),
  ];

  const nowMonthLabel = new Date().toLocaleDateString("ar-EG", {
    month: "long",
    year: "numeric",
  });

  return {
    employee,
    initials: getInitials(e.fullName),
    departmentDisplay: deptDisplay,
    teamDisplay: teamLabel,
    roleBadgeLabel: roleLabel,
    hiredFormatted: formatArabicDate(hiredIso),
    tenureLabel: computeTenure(hiredIso),
    accountStatusLabel:
      e.status === "active" ? "نشط ومفعل" : "موقوف مؤقتًا",
    orgPath: [branchName, deptName, teamLabel],
    teamLead: {
      name: leadName,
      initials: getInitials(leadName),
      roleLabel: "قائد القسم",
    },
    workHoursPerDay: "حسب جدول القسم",
    attendancePolicyNote:
      e.workMode === "remote"
        ? "دوام عن بُعد — يتم تسجيل الحضور والانصراف عبر QR وبوابة الموقع."
        : "دوام مكتبي — يتطلب مسح QR داخل النطاق الجغرافي للفرع.",
    lastAutoSync: "متصل بقاعدة البيانات الحية",
    attendanceMonthLabel: `سجل الحضور (${nowMonthLabel})`,
    attendanceRecordedDays: api.attendance.totalDays,
    attendanceStats: {
      presentDays: api.attendance.totalDays,
      lateDays: api.attendance.lateDays,
      totalDelayMinutes: api.attendance.totalDelayMinutes,
    },
    attendanceRows,
    violations: {
      unresolvedCount: 0,
      maxBeforePenalty: 3,
      percentage: 0,
      alertActive: false,
      policyNote: "لا توجد مخالفات مسجلة حتى الآن.",
      streakCurrent: api.attendance.onTimeDays,
      streakTarget: 4,
      streakPercent: Math.min(100, Math.round((api.attendance.onTimeDays / 4) * 100)),
      streakNote: `${api.attendance.onTimeDays} أيام التزام بالحضور في الموعد`,
    },
    discipline: {
      points: api.attendance.onTimeDays,
      badgeLabel: api.attendance.onTimeDays > 0 ? "سجل منتظم" : "قيد المتابعة",
      description: "تُحتسب نقاط الالتزام بناءً على سجلات الحضور الفعلية.",
      usedForLeave: 0,
    },
    leaves: {
      cycleYear: new Date().getFullYear(),
      balances: [
        { key: "annual", label: "سنوية", remaining: 21, total: 21, unitLabel: "يوم", percent: 100 },
        { key: "sick", label: "مرضية", remaining: 15, total: 15, unitLabel: "يوم", percent: 100 },
        { key: "emergency", label: "طارئة", remaining: 5, total: 5, unitLabel: "أيام", percent: 100 },
      ],
      lastRequest: {
        typeLabel: "لا يوجد",
        daysLabel: "0 أيام",
        rangeLabel: "—",
        statusLabel: "لا توجد طلبات",
      },
    },
    ledger: [],
    payroll: {
      monthLabel: `ملخص الراتب (${nowMonthLabel})`,
      statusLabel: "أساسي",
      gross: formattedSalary,
      bonuses: "0",
      deductions: "0",
      leaveImpact: "0",
      advanceAmount: "0",
      advanceDeductionNote: "لا توجد سلف نشطة",
      net: formattedSalary,
      currency: "EGP",
    },
    roleHistory,
    documents: [],
  };
}
