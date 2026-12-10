import type { CSSProperties, ReactNode } from "react";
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
  { colorVar: string; iconBg: string; value: string }
> = {
  primary: {
    colorVar: "var(--status-purple)",
    iconBg: "bg-hr-primary-fixed text-hr-primary",
    value: "text-hr-primary",
  },
  secondary: {
    colorVar: "var(--status-teal)",
    iconBg: "bg-hr-secondary-fixed/60 text-hr-secondary",
    value: "text-hr-secondary",
  },
  success: {
    colorVar: "var(--status-green)",
    iconBg: "bg-hr-tertiary-fixed/40 text-hr-tertiary-container",
    value: "text-hr-tertiary-container",
  },
  warning: {
    colorVar: "var(--status-amber)",
    iconBg: "bg-warning-soft text-warning",
    value: "text-warning",
  },
  danger: {
    colorVar: "var(--status-red)",
    iconBg: "bg-hr-error-container text-hr-error",
    value: "text-hr-error",
  },
  neutral: {
    colorVar: "var(--status-blue)",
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
    <div
      className="glass-stat flex flex-col justify-between p-5"
      style={{ "--c": styles.colorVar } as CSSProperties}
    >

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
