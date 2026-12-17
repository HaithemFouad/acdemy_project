const API_BASE = "/api/backend";

async function tryRefreshAccessToken(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const res = await fetch(`${API_BASE}/auth/refresh`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  return res.ok;
}

export async function hrApiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }

  let res = await fetch(`${API_BASE}${path}`, {
    ...init,
    cache: init.cache ?? "no-store",
    credentials: "include",
    headers,
  });

  if (res.status === 401) {
    const refreshed = await tryRefreshAccessToken();
    if (refreshed) {
      res = await fetch(`${API_BASE}${path}`, {
        ...init,
        cache: init.cache ?? "no-store",
        credentials: "include",
        headers,
      });
    }
  }

  const json = (await res.json().catch(() => ({}))) as T & {
    message?: string | string[];
  };

  if (!res.ok) {
    if (res.status === 401) {
      if (typeof window !== "undefined" && path !== "/auth/me") {
        window.localStorage.removeItem("hra_v2_ceo_session");
        const p = window.location.pathname;
        if (!p.startsWith("/admin/login") && !p.startsWith("/admin/ceo-login")) {
          window.location.href = "/admin/ceo-login";
        }
      }
      throw new Error(
        "انتهت الجلسة أو لم يتم تسجيل الدخول — جارٍ تحويلك لصفحة تسجيل الدخول.",
      );
    }
    const msg = Array.isArray(json.message)
      ? json.message.join("، ")
      : json.message ?? `HTTP ${res.status}`;
    throw new Error(msg);
  }

  return json;
}

export interface ApiBranch {
  id: string;
  branchId: string;
  nameAr: string;
  type: "physical" | "virtual";
  lat: number;
  lng: number;
  radiusMeters: number;
  timezone: string;
  allowedIps?: string[];
  departmentsCount?: number;
  employeesCount?: number;
}

export interface ApiDepartment {
  id: string;
  nameAr: string;
  nameEn?: string;
  branchId: string;
  managerId: string | null;
  managerName: string;
  shiftStartHHmm: string;
  shiftEndHHmm: string;
  earlyCheckInMinutes: number;
  graceMinutes: number;
  qrCheckInCutoffMinutes: number;
  employeesCount?: number;
}

export interface ApiEmployee {
  id: string;
  code: string;
  fullName: string;
  email: string;
  phone?: string;
  jobTitle?: string;
  team?: string | null;
  hiredAt?: string;
  baseSalary?: number;
  roleId: string;
  branchId: string;
  departmentId: string;
  departmentName: string;
  workMode: "office" | "remote";
  workStart: string;
  workEnd: string;
  status: "active" | "inactive";
  attendanceRequired?: boolean;
  permissions?: string[];
  bankAccount?: {
    accountHolderName: string;
    bankName: string;
    accountNumber: string;
    iban: string;
    swiftCode: string;
    isComplete: boolean;
  };
}

export interface ApiEmployeeProfileResponse {
  employee: ApiEmployee;
  branch: {
    branchId: string;
    nameAr: string;
    type: "physical" | "virtual";
    timezone: string;
  } | null;
  department: {
    departmentId: string;
    nameAr: string;
    managerName: string;
    shiftStartHHmm: string;
    shiftEndHHmm: string;
    graceMinutes: number;
  } | null;
  attendance: {
    totalDays: number;
    onTimeDays: number;
    lateDays: number;
    totalDelayMinutes: number;
    logs: Array<{
      id: string;
      dateKey: string;
      checkInAt: string | null;
      checkOutAt: string | null;
      lateMinutes: number;
      outcome: string;
    }>;
  };
  transfers: Array<{
    id: string;
    fromDepartmentName: string;
    toDepartmentName: string;
    toLeadName: string;
    reason: string;
    createdAt: string;
  }>;
}

export interface ApiTransfer {
  _id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  fromDepartmentId: string;
  fromDepartmentName: string;
  toDepartmentId: string;
  toDepartmentName: string;
  toLeadName: string;
  toBranchId: string;
  reason: string;
  createdAt?: string;
}

export interface ApiHrDashboard {
  dateKey: string;
  totalEmployees: number;
  totalDepartments: number;
  attendance: {
    present: number;
    late: number;
    onLeave: number;
    absent: number;
    absentExcused: number;
    absentUnexcused: number;
    avgLateMinutes: number;
    maxLateMinutes: number;
    office: { total: number; attended: number };
    remote: { total: number; attended: number };
  };
}

export interface ApiAttendanceLogItem {
  _id: string;
  employeeId: string;
  employeeName: string;
  dateKey: string;
  branchId: string;
  departmentId: string;
  checkInAt: string | null;
  checkOutAt: string | null;
  lateMinutes: number;
  outcome: string;
}

export interface ApiMyProfile {
  id: string;
  code: string;
  fullName: string;
  firstNameEn: string;
  secondNameEn: string;
  thirdNameEn: string;
  email: string;
  phone: string;
  jobTitle: string;
  roleId: string;
  workMode: "office" | "remote";
  branchId: string;
  branchName: string;
  primaryBranchId: string;
  primaryBranchName: string;
  isTemporaryBranch: boolean;
  temporaryAssignmentEndsAt: string | null;
  departmentId: string;
  departmentName: string;
  shiftStartHHmm: string;
  shiftEndHHmm: string;
  graceMinutes: number;
  bankAccount: {
    accountHolderName?: string;
    bankName?: string;
    accountNumber?: string;
    iban?: string;
    swiftCode?: string;
  } | null;
  mustChangePassword: boolean;
  createdAt: string | null;
}

export interface ApiMyAttendanceSummary {
  month: string;
  attendedDays: number;
  onTimeDays: number;
  lateDays: number;
  totalLateMinutes: number;
  totalRawLateMinutes: number;
  totalExcusedLateMinutes: number;
  records: Array<{
    id: string;
    dateKey: string;
    checkInAt: string | null;
    checkOutAt: string | null;
    lateMinutes: number;
    rawLateMinutes: number;
    excusedLateMinutes: number;
    outcome: string;
    branchId: string;
    branchName: string;
  }>;
}

export function getMyProfile(): Promise<ApiMyProfile> {
  return hrApiFetch<ApiMyProfile>("/auth/my-profile");
}

export function changeMyPassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ ok: boolean; messageAr: string }> {
  return hrApiFetch<{ ok: boolean; messageAr: string }>(
    "/auth/change-password",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export function getMyAttendanceSummary(
  month?: string,
): Promise<ApiMyAttendanceSummary> {
  const qs = month ? `?month=${encodeURIComponent(month)}` : "";
  return hrApiFetch<ApiMyAttendanceSummary>(`/attendance/my-summary${qs}`);
}
