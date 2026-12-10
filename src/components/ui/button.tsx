import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger";

export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[image:var(--accent)] text-white hover:brightness-105 shadow-[0_8px_24px_-6px_rgba(124,77,255,0.5)] border border-primary-border",
  secondary:
    "bg-secondary-soft text-secondary hover:bg-secondary/25 border border-secondary-border",
  outline:
    "bg-[image:var(--glass-fill)] text-text-primary hover:border-primary-border border border-[color:var(--glass-border)]",
  ghost:
    "bg-transparent text-text-secondary hover:bg-surface-elevated hover:text-text-primary border border-transparent",
  danger:
    "bg-danger-soft text-danger hover:bg-danger/25 border border-danger/35",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3 text-xs rounded-xl gap-1.5",
  md: "min-h-11 px-4 text-sm rounded-[14px] gap-2",
  lg: "min-h-12 px-5 text-base rounded-[14px] gap-2.5",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  className,
  variant = "primary",
  size = "md",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 disabled:pointer-events-none disabled:opacity-45 cursor-pointer",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    />
  );
}
