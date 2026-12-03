import QRCode from "qrcode";
import {
  DEFAULT_EARLY_CHECKIN_MINUTES,
  ROLE_DASHBOARD_ROUTES,
  type AttendanceScanResult,
  type GpsReading,
  type QrActionType,
  type QrTokenDisplay,
  type ShiftScheduleRule,
} from "@/domain/attendance-qr";
import { INITIAL_EMPLOYEES } from "@/services/people-memory";

/**
 * Default preview shift rule matching the approved illustrative schedule:
 * - Shift start: 11:00 (early check-in allowed 30m prior at 10:30)
 * - Grace end: 11:10
 * - Check-in QR cutoff: 11:15
 * - Shift end / Check-out QR unlock: 20:00 (8:00 PM)
 */
export const DEFAULT_SHIFT_RULE: ShiftScheduleRule = {
  id: "shift_default",
  branchId: "br_cairo",
  departmentId: "hr",
  shiftStartHHmm: "11:00",
  earlyCheckInMinutes: DEFAULT_EARLY_CHECKIN_MINUTES,
  graceMinutes: 10,
  qrCheckInCutoffMinutes: 15,
  shiftEndHHmm: "20:00",
};

export const BRANCH_GEOFENCES: Record<
  string,
  { lat: number; lng: number; radiusMeters: number }
> = {
  br_cairo: { lat: 30.06896, lng: 31.35229, radiusMeters: 150 },
  br_damietta: { lat: 31.4368, lng: 31.667, radiusMeters: 150 },
  br_online: { lat: 30.06896, lng: 31.35229, radiusMeters: 0 },
};

export function parseHHmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function isActionWindowOpen(
  actionType: QrActionType,
  currentMinutes: number,
  rule: ShiftScheduleRule = DEFAULT_SHIFT_RULE,
): { open: boolean; reasonAr: string } {
  const shiftStart = parseHHmmToMinutes(rule.shiftStartHHmm);
  const earlyStart = shiftStart - rule.earlyCheckInMinutes;
  const cutoff = shiftStart + rule.qrCheckInCutoffMinutes;
  const shiftEnd = parseHHmmToMinutes(rule.shiftEndHHmm);

  if (actionType === "CHECK_IN") {
    if (currentMinutes < earlyStart) {
      return {
        open: false,
        reasonAr: `يُفتح رمز الحضور قبل الدوام بـ ${rule.earlyCheckInMinutes} دقيقة (الساعة 10:30 صباحاً).`,
      };
    }
    if (currentMinutes > cutoff) {
      return {
        open: false,
        reasonAr: `أُغلق رمز الحضور بعد الساعة 11:15 صباحاً — يمكنك رفع طلب عذر للموارد البشرية.`,
      };
    }
    return { open: true, reasonAr: "نافذة تسجيل الحضور متاحة الآن." };
  }

  // CHECK_OUT: Locked strictly until shiftEnd (e.g., 20:00 / 8:00 PM)
  if (currentMinutes < shiftEnd) {
    return {
      open: false,
      reasonAr: `لا يظهر رمز الانصراف ولا يُسمح بتسجيل الخروج قبل الساعة ${rule.shiftEndHHmm} (8:00 مساءً).`,
    };
  }
  return { open: true, reasonAr: "نافذة تسجيل الانصراف متاحة الآن." };
}

export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function issueOpaquePreviewToken(
  branchId: string,
  departmentId: string,
  actionType: QrActionType,
  nonce: number,
): QrTokenDisplay {
  // Deterministic timestamps during render for Next.js 16 cacheComponents compatibility
  const baseMs = 1796112000000 + nonce * 30_000;
  // Opaque tokenId bound server-side (never exposes plaintext credentials)
  const tokenId = `hra_${actionType === "CHECK_IN" ? "in" : "out"}_${nonce.toString(36)}_${Math.abs(
    (branchId + departmentId).split("").reduce((s, c) => s * 31 + c.charCodeAt(0), 7),
  ).toString(36)}`;

  return {
    tokenId,
    branchId,
    departmentId,
    actionType,
    issuedAt: new Date(baseMs).toISOString(),
    expiresAt: new Date(baseMs + 30_000).toISOString(),
  };
}

export function simulateServerScanVerification(input: {
  token: QrTokenDisplay;
  employeeId: string;
  currentMinutes: number;
  gps: GpsReading;
  consumedTokens: Set<string>;
  checkedInToday: boolean;
  nowMs?: number;
}): AttendanceScanResult {
  const {
    token,
    employeeId,
    currentMinutes,
    gps,
    consumedTokens,
    checkedInToday,
    nowMs,
  } = input;
  const emp = INITIAL_EMPLOYEES.find((e) => e.id === employeeId);
  if (!emp) {
    return {
      ok: false,
      outcome: "rejected_department_mismatch",
      messageAr: "لم يتم العثور على سجل الموظف.",
    };
  }

  // 0. Server-side Token Expiration Check
  const expiresAtMs = Date.parse(token.expiresAt);
  if (typeof nowMs === "number" && Number.isFinite(expiresAtMs) && nowMs > expiresAtMs) {
    return {
      ok: false,
      outcome: "rejected_token_expired",
      messageAr: "انتهت صلاحية رمز QR (30 ثانية) — يرجى مسح الرمز المحدّث.",
    };
  }

  // 1. Atomic one-time consumption per (tokenId, employeeId)
  const consumeKey = `${token.tokenId}:${employeeId}`;
  if (consumedTokens.has(consumeKey)) {
    return {
      ok: false,
      outcome: "rejected_token_reused",
      messageAr: "تم استهلاك هذا الرمز مسبقاً لنفس الموظف.",
    };
  }

  // 2. Hidden Department & Branch Binding Check
  if (emp.departmentId !== token.departmentId || emp.branchId !== token.branchId) {
    return {
      ok: false,
      outcome: "rejected_department_mismatch",
      messageAr:
        "تم الرفض: هذا الرمز مخصص لقسم أو فرع آخر غير المسجل لك في الموارد البشرية.",
    };
  }

  // 3. Time Window Check
  const windowState = isActionWindowOpen(token.actionType, currentMinutes);
  if (!windowState.open) {
    return {
      ok: false,
      outcome: "rejected_outside_time_window",
      messageAr: windowState.reasonAr,
    };
  }

  if (token.actionType === "CHECK_OUT" && !checkedInToday) {
    return {
      ok: false,
      outcome: "rejected_no_checkin",
      messageAr: "لا يمكن تسجيل الانصراف دون وجود عملية حضور صحيحة.",
    };
  }

  // 4. Anti-Spoofing (Mock GPS) & Geofence Check
  if (gps.isMockSuspected) {
    return {
      ok: false,
      outcome: "rejected_mock_gps",
      messageAr:
        "تم رفض العملية: تم رصد اشتباه في تزييف الموقع الجغرافي (Mock GPS).",
    };
  }

  const redirectRoute =
    ROLE_DASHBOARD_ROUTES[emp.roleId ?? "hr"] ?? "/admin/overview";

  let distanceMeters = 0;
  if (emp.workMode === "office") {
    const fence = BRANCH_GEOFENCES[emp.branchId] ?? BRANCH_GEOFENCES.br_cairo;
    distanceMeters = haversineDistanceMeters(gps.lat, gps.lng, fence.lat, fence.lng);

    if (gps.accuracyMeters > 100) {
      // Atomically consume token even on pending_hr_review to prevent replay
      consumedTokens.add(consumeKey);
      return {
        ok: true,
        outcome: "pending_hr_review",
        distanceMeters,
        messageAr: `دقة GPS ضعيفة (${gps.accuracyMeters}م) — تم تسجيل العملية للمراجعة الإدارية من HR.`,
        redirectRoute:
          token.actionType === "CHECK_IN" ? redirectRoute : undefined,
      };
    }

    if (distanceMeters > fence.radiusMeters) {
      return {
        ok: false,
        outcome: "rejected_outside_geofence",
        distanceMeters,
        messageAr: `خارج النطاق الجغرافي للفرع (${distanceMeters}م > المسموح ${fence.radiusMeters}م).`,
      };
    }
  }

  consumedTokens.add(consumeKey);
  const shiftStart = parseHHmmToMinutes(DEFAULT_SHIFT_RULE.shiftStartHHmm);
  const graceEnd = shiftStart + DEFAULT_SHIFT_RULE.graceMinutes;
  const lateMinutes =
    token.actionType === "CHECK_IN" && currentMinutes > graceEnd
      ? currentMinutes - shiftStart
      : 0;

  if (token.actionType === "CHECK_OUT") {
    return {
      ok: true,
      outcome: "accepted_on_time",
      distanceMeters,
      messageAr: "تم تسجيل الانصراف بنجاح وفق توقيت الخادم.",
    };
  }

  return {
    ok: true,
    outcome: lateMinutes > 0 ? "accepted_late" : "accepted_on_time",
    lateMinutes,
    distanceMeters,
    messageAr:
      lateMinutes > 0
        ? `تم تسجيل الحضور مع تأخير ${lateMinutes} دقيقة. جارٍ التحويل للوحة دورك...`
        : "تم تسجيل الحضور في الموعد المحدد. جارٍ التحويل للوحة دورك...",
    redirectRoute,
  };
}

/**
 * Generates a real ISO/IEC 18004 scannable QR matrix from the opaque tokenId
 * so Android ML Kit / standard QR scanners can decode it directly.
 */
export function buildQrPreviewMatrix(tokenId: string): boolean[][] {
  const qr = QRCode.create(tokenId, { errorCorrectionLevel: "M" });
  const size = qr.modules.size;
  const grid: boolean[][] = [];
  for (let r = 0; r < size; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < size; c++) {
      row.push(Boolean(qr.modules.get(r, c)));
    }
    grid.push(row);
  }
  return grid;
}
