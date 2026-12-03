import type { BranchId } from "./branch-currency";
import type { EntityId, ISODateTime } from "./common";

/**
 * QR Code + GPS Attendance Domain Contracts (Backend-Agnostic).
 * Aligned with docs/architecture/QR_GPS_ATTENDANCE_SPEC.md.
 */

export type QrActionType = "CHECK_IN" | "CHECK_OUT";

export const QR_ROTATION_SECONDS = 30 as const;
export const DEFAULT_EARLY_CHECKIN_MINUTES = 30 as const;
export const ATTENDANCE_APP_DOWNLOAD_URL =
  process.env.NEXT_PUBLIC_ATTENDANCE_APP_DOWNLOAD_URL ??
  "https://humanraising.com/apps/hra-attendance.apk";

export interface EmployeeOnboardingEmailPayload {
  toEmail: string;
  employeeName: string;
  departmentName: string;
  temporaryPassword: string;
  appDownloadUrl: string;
}

export interface ShiftScheduleRule {
  id: EntityId;
  branchId: BranchId;
  departmentId: EntityId;
  shiftStartHHmm: string; // e.g., "11:00"
  earlyCheckInMinutes: number; // e.g., 30 => "10:30"
  graceMinutes: number; // e.g., 10 => up to "11:10"
  qrCheckInCutoffMinutes: number; // e.g., 15 => "11:15"
  shiftEndHHmm: string; // e.g., "20:00" (Check-out QR unlocks at this time)
}

export interface QrTokenDisplay {
  tokenId: string; // Opaque short-lived token (no plaintext credentials)
  branchId: BranchId;
  departmentId: EntityId;
  actionType: QrActionType;
  issuedAt: ISODateTime;
  expiresAt: ISODateTime;
}

export interface GpsReading {
  lat: number;
  lng: number;
  accuracyMeters: number;
  capturedAt: ISODateTime;
  isMockSuspected?: boolean;
}

export type AttendanceVerificationOutcome =
  | "accepted_on_time"
  | "accepted_late"
  | "pending_hr_review"
  | "rejected_department_mismatch"
  | "rejected_outside_geofence"
  | "rejected_mock_gps"
  | "rejected_outside_time_window"
  | "rejected_token_expired"
  | "rejected_token_reused"
  | "rejected_no_checkin";

export interface AttendanceScanResult {
  ok: boolean;
  outcome: AttendanceVerificationOutcome;
  messageAr: string;
  lateMinutes?: number;
  distanceMeters?: number;
  /** Role-specific dashboard route assigned by HR for post-login redirect */
  redirectRoute?: string;
}

export const ROLE_DASHBOARD_ROUTES: Record<string, string> = {
  ceo: "/admin/overview",
  admin: "/admin/overview",
  hr: "/admin/people/dashboard",
  technical: "/admin/academics/dashboard",
  accountant: "/admin/finance/dashboard",
  cs: "/admin/customer-service/dashboard",
  team_lead: "/admin/customer-service/team",
  assist: "/admin/academics/dashboard",
};
