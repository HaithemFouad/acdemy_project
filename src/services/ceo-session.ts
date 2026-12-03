import { useSyncExternalStore } from "react";
import type { AccessContext, PermissionKey } from "@/domain/rbac";

const SESSION_KEY = "hra_v2_ceo_session";

export const CEO_FULL_ACCESS_CONTEXT: AccessContext = {
  isAuthenticated: true,
  userId: "ceo_academy",
  displayName: "CEO Academy",
  roleId: "ceo",
  roleLabel: "المدير التنفيذي — صلاحيات كاملة",
  permissions: new Set<PermissionKey>(["*"]),
  branchScope: {
    mode: "all",
    primaryBranchId: null,
    allowedBranchIds: [],
  },
  dataScope: "all_in_branch",
};

const listeners = new Set<() => void>();

function getSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SESSION_KEY) === "active";
  } catch {
    return false;
  }
}

function getServerSnapshot(): boolean {
  return false;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useCeoSession(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function activateCeoSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SESSION_KEY, "active");
    listeners.forEach((l) => l());
  } catch {
    // Ignore storage errors
  }
}

export function logoutCeo(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SESSION_KEY);
    listeners.forEach((l) => l());
    void fetch("/api/backend/auth/logout", {
      method: "POST",
      credentials: "include",
    });
  } catch {
    // Ignore storage errors
  }
}
