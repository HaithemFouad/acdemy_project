"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

export function RefreshButton() {
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <button
      type="button"
      onClick={() => start(() => router.refresh())}
      className="flex items-center gap-1.5 rounded-xl border border-border-default bg-hr-surface-container-lowest px-3.5 py-2 text-label-md text-hr-on-surface shadow-sm transition-all hover:bg-hr-surface-container cursor-pointer"
    >
      <RefreshCw
        size={18}
        className={`text-hr-primary ${pending ? "animate-spin" : ""}`}
      />
      <span>تحديث فوري</span>
    </button>
  );
}
