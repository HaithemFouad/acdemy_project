import { useSyncExternalStore } from "react";
import type { Department } from "@/domain/people";

export interface ManagedDepartment extends Department {
  nameEn?: string;
  branchId: string;
  managerId: string | null;
  managerName: string;
  shiftStartHHmm: string;
  shiftEndHHmm: string;
  earlyCheckInMinutes: number;
  graceMinutes: number;
  qrCheckInCutoffMinutes: number;
  description?: string;
}

const STORAGE_KEY = "hra_v2_departments";

export const DEFAULT_MANAGED_DEPARTMENTS: ManagedDepartment[] = [];

let cachedRaw: string | null = null;
let cachedList: ManagedDepartment[] = DEFAULT_MANAGED_DEPARTMENTS;
const listeners = new Set<() => void>();

function getSnapshot(): ManagedDepartment[] {
  if (typeof window === "undefined") return DEFAULT_MANAGED_DEPARTMENTS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedList;
    cachedRaw = raw;
    if (!raw) {
      cachedList = DEFAULT_MANAGED_DEPARTMENTS;
      return cachedList;
    }
    const parsed = JSON.parse(raw) as ManagedDepartment[];
    cachedList = Array.isArray(parsed) ? parsed : DEFAULT_MANAGED_DEPARTMENTS;
    return cachedList;
  } catch {
    return DEFAULT_MANAGED_DEPARTMENTS;
  }
}

function getServerSnapshot(): ManagedDepartment[] {
  return DEFAULT_MANAGED_DEPARTMENTS;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useDepartmentsStore(): ManagedDepartment[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function saveDepartments(departments: ManagedDepartment[]): void {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.stringify(departments);
    window.localStorage.setItem(STORAGE_KEY, raw);
    cachedRaw = raw;
    cachedList = departments;
    listeners.forEach((l) => l());
  } catch {
    // Ignore storage quota errors
  }
}
