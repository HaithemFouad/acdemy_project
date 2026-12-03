import { useSyncExternalStore } from "react";
import type { ApiBranch } from "./hr-api";

const STORAGE_KEY = "hra_v2_branches";

const DEFAULT_BRANCHES: ApiBranch[] = [];

let cachedRaw: string | null = null;
let cachedSnapshot: ApiBranch[] = DEFAULT_BRANCHES;
const listeners = new Set<() => void>();

function notify() {
  for (const l of listeners) l();
}

export function getBranchesSnapshot(): ApiBranch[] {
  if (typeof window === "undefined") return DEFAULT_BRANCHES;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw === cachedRaw) return cachedSnapshot;
  cachedRaw = raw;
  if (!raw) {
    cachedSnapshot = DEFAULT_BRANCHES;
    return cachedSnapshot;
  }
  try {
    const parsed = JSON.parse(raw) as ApiBranch[];
    cachedSnapshot = Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_BRANCHES;
  } catch {
    cachedSnapshot = DEFAULT_BRANCHES;
  }
  return cachedSnapshot;
}

export function saveBranches(items: ApiBranch[]) {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify(items);
  cachedRaw = serialized;
  cachedSnapshot = items;
  window.localStorage.setItem(STORAGE_KEY, serialized);
  notify();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) cb();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(cb);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

export function useBranchesStore(): ApiBranch[] {
  return useSyncExternalStore(
    subscribe,
    getBranchesSnapshot,
    () => DEFAULT_BRANCHES,
  );
}
