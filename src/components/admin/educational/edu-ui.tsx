"use client";

import type { ReactNode } from "react";
import { Search, X, type LucideIcon } from "lucide-react";

export type EduTone =
  | "primary"
  | "teal"
  | "success"
  | "warning"
  | "danger"
  | "neutral";

const TONE_BADGE_MAP: Record<EduTone, string> = {
  primary:
    "bg-primary-soft text-[color:var(--accent-text)] border border-[#8b5cf6]/30",
  teal: "bg-secondary-soft text-[color:var(--teal-text)] border border-[#2dd4bf]/30",
  success: "bg-success-soft text-success border border-[#34d399]/30",
  warning: "bg-warning-soft text-warning border border-[#f59e0b]/30",
  danger: "bg-danger-soft text-danger border border-[#f43f5e]/30",
  neutral:
    "bg-hr-surface-container text-text-secondary border border-[color:var(--glass-border)]",
};

const STAT_COLOR_MAP: Record<EduTone, string> = {
  primary: "#8b5cf6",
  teal: "#2dd4bf",
  success: "#34d399",
  warning: "#f59e0b",
  danger: "#f43f5e",
  neutral: "#3b82f6",
};

const STAT_ICON_BG: Record<EduTone, string> = {
  primary: "bg-primary-soft text-[color:var(--accent-text)]",
  teal: "bg-secondary-soft text-[color:var(--teal-text)]",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  neutral: "bg-hr-surface-container text-text-secondary",
};

export function EduBadge({
  tone = "neutral",
  children,
}: {
  tone?: EduTone;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${TONE_BADGE_MAP[tone]}`}
    >
      {children}
    </span>
  );
}

export function EduHeroHeader({
  badge,
  title,
  subtitle,
  actions,
}: {
  badge: string;
  title: string;
  subtitle: string;
  actions?: ReactNode;
}) {
  return (
    <section className="glass relative overflow-hidden p-6">
      <div className="absolute top-0 right-0 left-0 h-1 bg-gradient-to-l from-[#8b5cf6] via-[#7c4dff] to-[#2dd4bf]" />
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="space-y-1.5">
          <span className="tag-teal inline-flex items-center px-3 py-1 text-xs font-bold">
            {badge}
          </span>
          <h1 className="text-2xl font-bold text-text-primary">{title}</h1>
          <p className="text-sm text-text-secondary">{subtitle}</p>
        </div>
        {actions ? (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {actions}
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function EduStatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "primary",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  tone?: EduTone;
}) {
  return (
    <div
      className="glass-stat flex flex-col justify-between p-5"
      style={{ "--c": STAT_COLOR_MAP[tone] } as React.CSSProperties}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-text-secondary">
          {label}
        </span>
        <div
          className={`grid size-9 place-items-center rounded-xl ${STAT_ICON_BG[tone]}`}
        >
          <Icon size={18} />
        </div>
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <span className="text-2xl font-bold text-text-primary">{value}</span>
        {hint ? (
          <span className="text-xs font-semibold text-text-muted">{hint}</span>
        ) : null}
      </div>
    </div>
  );
}

export function EduSearchBar({
  value,
  onChange,
  placeholder,
  extra,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
  extra?: ReactNode;
}) {
  return (
    <div className="glass flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="relative w-full lg:max-w-md">
        <Search
          size={17}
          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-text-muted"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="field-glass w-full pr-10 pl-4 text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
        />
      </div>
      {extra ? (
        <div className="flex flex-wrap items-center gap-2">{extra}</div>
      ) : null}
    </div>
  );
}

export function EduModal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="glass-strong max-h-[88vh] w-full max-w-2xl overflow-y-auto p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-[color:var(--glass-border)] pb-3">
          <div>
            <h2 className="text-lg font-bold text-text-primary">{title}</h2>
            {subtitle ? (
              <p className="mt-0.5 text-xs text-text-secondary">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            aria-label="إغلاق"
            onClick={onClose}
            className="rounded-lg p-1.5 text-text-secondary hover:bg-hr-surface-container hover:text-text-primary"
          >
            <X size={18} />
          </button>
        </div>
        <div className="space-y-4">{children}</div>
        {footer ? (
          <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-[color:var(--glass-border)] pt-4">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function EduToast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="status"
      className="glass-strong fixed bottom-6 left-6 z-50 rounded-xl border border-[color:var(--glass-border)] px-4 py-3 text-sm font-semibold text-text-primary shadow-xl"
    >
      {message}
    </div>
  );
}
