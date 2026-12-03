import type { BranchId } from "@/domain/branch-currency";
import type { EntityId } from "@/domain/common";
import type {
  AttendanceScanResult,
  GpsReading,
  QrActionType,
  QrTokenDisplay,
} from "@/domain/attendance-qr";

/**
 * Backend-agnostic QR + GPS Attendance Service Port (ADR-001).
 * The server is the final authority for time, geofence, department match,
 * and atomic (tokenId, employeeId) one-time consumption.
 */
export interface QrAttendancePort {
  issueQrToken(input: {
    branchId: BranchId;
    departmentId: EntityId;
    actionType: QrActionType;
  }): Promise<QrTokenDisplay>;

  submitScan(input: {
    tokenId: string;
    employeeId: EntityId;
    gps: GpsReading;
  }): Promise<AttendanceScanResult>;
}
