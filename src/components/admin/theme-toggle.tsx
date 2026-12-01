"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/lib/theme/theme-provider";

const emptySubscribe = () => () => {};

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const isLight = mounted && theme === "light";
  const label = isLight
    ? "الوضع الفاتح — التبديل إلى الوضع الداكن"
    : "الوضع الداكن — التبديل إلى الوضع الفاتح";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      aria-pressed={isLight}
      className="grid size-10 shrink-0 place-items-center rounded-xl border border-border-default bg-surface-elevated text-text-secondary transition-colors hover:border-primary-border hover:bg-primary-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 cursor-pointer"
    >
      {isLight ? (
        <Sun size={18} className="text-warning" aria-hidden="true" />
      ) : (
        <Moon size={18} className="text-secondary" aria-hidden="true" />
      )}
    </button>
  );
}
