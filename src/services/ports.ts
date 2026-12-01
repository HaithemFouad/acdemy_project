import type { Branch, BranchId, CurrencyCode, FxSnapshot } from "../domain/branch-currency";
import type { EntityId, PaginatedResult, PaginationParams } from "../domain/common";
import type { AccessContext } from "../domain/rbac";
import type {
  TempApprovalExtensionHours,
  TemporaryApprovalRecord,
} from "../domain/temporary-approval";

/**
 * Backend-agnostic service port interfaces (ADR-001).
 *
 * No backend technology, HTTP transport, or API endpoint is assumed here.
 * Adapters implementing these ports will be wired once backend decisions are finalized.
 */

export interface BranchDirectoryPort {
  listAuthorizedBranches(): Promise<Branch[]>;
  getBranchById(branchId: BranchId): Promise<Branch | null>;
}

export interface CurrencyFxPort {
  listSupportedCurrencies(): Promise<CurrencyCode[]>;
  getHistoricalSnapshot(snapshotId: EntityId): Promise<FxSnapshot | null>;
}

export interface SessionAccessPort {
  getCurrentAccessContext(): Promise<AccessContext>;
}

export interface TemporaryApprovalPort {
  listApprovals(
    params: PaginationParams & { branchId?: BranchId },
  ): Promise<PaginatedResult<TemporaryApprovalRecord>>;
  grantTemporaryApproval(input: {
    paymentId: EntityId;
    reason: string;
    notes?: string;
  }): Promise<TemporaryApprovalRecord>;
  extendTemporaryApproval(input: {
    approvalId: EntityId;
    hours: TempApprovalExtensionHours;
    reason: string;
    notes?: string;
  }): Promise<TemporaryApprovalRecord>;
}

export interface ServiceRegistry {
  branches: BranchDirectoryPort;
  currencyFx: CurrencyFxPort;
  sessionAccess: SessionAccessPort;
  temporaryApprovals: TemporaryApprovalPort;
}
