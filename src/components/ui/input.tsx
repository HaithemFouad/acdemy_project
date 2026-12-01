import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  startIcon?: ReactNode;
}

export function Input({ className, startIcon, ...props }: InputProps) {
  return (
    <div className="relative flex items-center">
      {startIcon ? (
        <span className="pointer-events-none absolute start-3 text-text-muted">
          {startIcon}
        </span>
      ) : null}
      <input
        className={cn(
          "h-10 w-full rounded-xl border border-border-default bg-surface-elevated px-3.5 text-sm text-text-primary placeholder:text-text-muted transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25",
          startIcon ? "ps-9" : "",
          className,
        )}
        {...props}
      />
    </div>
  );
}
