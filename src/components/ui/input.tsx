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
          "field-glass",
          startIcon ? "ps-10" : "",
          className,
        )}
        {...props}
      />
    </div>
  );
}
