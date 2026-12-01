"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { BranchId } from "@/domain/branch-currency";
import type {
  AccessContext,
  BranchScope,
  PermissionCheckOptions,
  PermissionKey,
} from "@/domain/rbac";

/**
 * Pure UI-visibility helpers (ADR-004).
 *
 * SECURITY NOTE:
 * Frontend permission & branch-scope checks govern UI visibility ONLY.
 * Real authorization enforcement must occur on the future backend.
 */

export function isBranchAccessible(
  branchScope: BranchScope,
  targetBranchId?: BranchId | null,
): boolean {
  if (!targetBranchId) return true;
  if (branchScope.mode === "all") return true;
  if (branchScope.mode === "primary") {
    return branchScope.primaryBranchId === targetBranchId;
  }
  return branchScope.allowedBranchIds.includes(targetBranchId);
}

export function hasPermission(
  access: AccessContext,
  permission: PermissionKey,
  options?: PermissionCheckOptions,
): boolean {
  if (!access.isAuthenticated) return false;
  const hasCapability =
    access.permissions.has("*") || access.permissions.has(permission);
  if (!hasCapability) return false;
  return isBranchAccessible(access.branchScope, options?.branchId);
}

/**
 * Neutral Phase 0 shell context (no real auth or final role permissions invented).
 */
export const DEFAULT_SHELL_ACCESS_CONTEXT: AccessContext = {
  isAuthenticated: false,
  userId: null,
  displayName: "مستخدم الإدارة (معاينة)",
  roleId: null,
  roleLabel: "لم يتم تفعيل المصادقة بعد",
  permissions: new Set<PermissionKey>(),
  branchScope: {
    mode: "all",
    primaryBranchId: null,
    allowedBranchIds: [],
  },
  dataScope: "all_in_branch",
};

const AccessReactContext = createContext<AccessContext>(
  DEFAULT_SHELL_ACCESS_CONTEXT,
);

export function AccessProvider({
  value,
  children,
}: {
  value: AccessContext;
  children: ReactNode;
}) {
  return (
    <AccessReactContext.Provider value={value}>
      {children}
    </AccessReactContext.Provider>
  );
}

export function useAccess(): AccessContext {
  return useContext(AccessReactContext);
}

export function useCanView(
  permission: PermissionKey,
  options?: PermissionCheckOptions,
): boolean {
  const access = useAccess();
  return hasPermission(access, permission, options);
}

export function PermissionGate({
  permission,
  branchId,
  fallback = null,
  children,
}: {
  permission: PermissionKey;
  branchId?: BranchId | null;
  fallback?: ReactNode;
  children: ReactNode;
}) {
  const allowed = useCanView(permission, { branchId });
  return allowed ? <>{children}</> : <>{fallback}</>;
}
