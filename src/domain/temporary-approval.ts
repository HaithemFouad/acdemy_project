import type { BranchId } from "./branch-currency";
import type { EntityId, ISODateTime } from "./common";

/**
 * Temporary Payment Approvals domain contracts (ADR-003).
 *
 * Verified Legacy Rules (from temporary-approvals-tab.tsx):
 * - Initial temporary approval duration is 48 hours.
 * - Extension durations in legacy UI are 24 or 48 hours.
 * - Expiring-soon threshold is 6 hours.
 *
 * Unresolved Business Decisions (do NOT hardcode policies here):
 * - Maximum allowed extension count.
 * - Auto-expiration actions (suspension vs. CS escalation vs. manual review).
 * - Eligibility across partial (<30%) or proxy payments.
 */

export const LEGACY_BASE_TEMP_APPROVAL_HOURS = 48 as const;
export const LEGACY_EXPIRING_SOON_THRESHOLD_HOURS = 6 as const;

export type TempApprovalExtensionHours = 24 | 48;
export type TempApprovalStatus = "active" | "expiring_soon" | "expired" | "settled";

export interface TempApprovalActionRecord {
  id: EntityId;
  actionType: "grant" | "extend" | "settle";
  durationAddedHours?: number;
  reason: string;
  notes?: string;
  performedByUserId: EntityId;
  performedByName: string;
  performedAt: ISODateTime;
  resultingExpiresAt: ISODateTime;
}

export interface TemporaryApprovalRecord {
  id: EntityId;
  paymentId: EntityId;
  subscriptionId: EntityId;
  branchId: BranchId;
  baseDurationHours: number;
  totalGrantedHours: number;
  grantedAt: ISODateTime;
  expiresAt: ISODateTime;
  status: TempApprovalStatus;
  history: TempApprovalActionRecord[];
}
