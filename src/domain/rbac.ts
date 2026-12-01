import type { BranchId } from "./branch-currency";
import type { EntityId } from "./common";

/**
 * Customizable Roles & Permissions (RBAC) domain contracts (ADR-004).
 *
 * IMPORTANT:
 * - Frontend evaluation using these types controls UI visibility ONLY.
 * - Backend authorization enforcement remains a future integration requirement.
 * - Final role-to-permission matrices are intentionally NOT hardcoded here.
 */

export type PermissionKey = `${string}.${string}.${string}` | (string & {});

export type BranchScopeMode = "all" | "assigned" | "primary";

export interface BranchScope {
  mode: BranchScopeMode;
  primaryBranchId: BranchId | null;
  allowedBranchIds: BranchId[];
}

export type DataScopeMode = "all_in_branch" | "team_only" | "self_only";

export interface RoleDefinition {
  id: EntityId;
  name: string;
  labelAr: string;
  isSystemProtected?: boolean;
  permissions: PermissionKey[];
}

export interface AccessContext {
  isAuthenticated: boolean;
  userId: EntityId | null;
  displayName: string;
  roleId: EntityId | null;
  roleLabel: string;
  permissions: ReadonlySet<PermissionKey>;
  branchScope: BranchScope;
  dataScope: DataScopeMode;
}

export interface PermissionCheckOptions {
  branchId?: BranchId | null;
}
