import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

export type BadgeVariant =
  | "default"
  | "primary"
  | "secondary"
  | "success"
  | "warning"
  | "danger";

const BADGE_VARIANTS: Record<BadgeVariant, string> = {
  default: "bg-surface-muted text-text-secondary border-border-default",
  primary: "bg-primary-soft text-primary border-primary-border",
  secondary: "bg-secondary-soft text-secondary border-secondary-border",
  success: "bg-success-soft text-success border-success/35",
  warning: "bg-warning-soft text-warning border-warning/35",
  danger: "bg-danger-soft text-danger border-danger/35",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        BADGE_VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}
