import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export type HrCardTone =
  | "primary"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "neutral";

const TONE_MAP: Record<
  HrCardTone,
  { bar: string; iconBg: string; value: string }
> = {
  primary: {
    bar: "bg-hr-primary",
    iconBg: "bg-hr-primary-fixed text-hr-primary",
    value: "text-hr-primary",
  },
  secondary: {
    bar: "bg-hr-secondary",
    iconBg: "bg-hr-secondary-fixed/60 text-hr-secondary",
    value: "text-hr-secondary",
  },
  success: {
    bar: "bg-hr-tertiary-container",
    iconBg: "bg-hr-tertiary-fixed/40 text-hr-tertiary-container",
    value: "text-hr-tertiary-container",
  },
  warning: {
    bar: "bg-amber-500",
    iconBg: "bg-amber-100 text-amber-800",
    value: "text-amber-700",
  },
  danger: {
    bar: "bg-hr-error",
    iconBg: "bg-hr-error-container text-hr-error",
    value: "text-hr-error",
  },
  neutral: {
    bar: "bg-border-strong",
    iconBg: "bg-hr-surface-container-low text-hr-on-surface-variant",
    value: "text-hr-on-surface",
  },
};

export function HrStatCard({
  label,
  icon: Icon,
  tone = "primary",
  children,
  footer,
}: {
  label: string;
  icon: LucideIcon;
  tone?: HrCardTone;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const styles = TONE_MAP[tone];

  return (
    <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border-subtle bg-hr-surface-container-lowest p-5 shadow-sm transition-colors">
      <div className={`absolute inset-x-0 top-0 h-1 ${styles.bar}`} />

      <div className="flex items-center justify-between gap-2">
        <span className="text-label-md font-medium text-hr-on-surface-variant">
          {label}
        </span>
        <div
          className={`grid size-9 shrink-0 place-items-center rounded-xl ${styles.iconBg}`}
        >
          <Icon size={18} strokeWidth={1.5} />
        </div>
      </div>

      <div className="mt-4">
        <div className={`tabular-nums ${styles.value}`}>{children}</div>
        {footer ? (
          <div className="mt-2 text-xs text-hr-on-surface-variant">{footer}</div>
        ) : null}
      </div>
    </div>
  );
}
