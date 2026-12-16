"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function PeoplePageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <h1 className="text-xl font-extrabold text-text-primary sm:text-2xl">
          {title}
        </h1>
        <p className="text-sm text-text-secondary">{description}</p>
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
      ) : null}
    </div>
  );
}

export function KpiStatCard({
  label,
  value,
  hint,
  icon,
  tone = "primary",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: ReactNode;
  tone?: "primary" | "secondary" | "success" | "warning" | "danger";
}) {
  const toneClasses: Record<typeof tone, string> = {
    primary: "bg-primary-soft text-primary",
    secondary: "bg-secondary-soft text-secondary",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-danger",
  };

  return (
    <Card className="p-4">
      <CardHeader className="pb-2">
        <span className="text-xs font-semibold text-text-secondary">
          {label}
        </span>
        <div className={`grid size-9 place-items-center rounded-xl ${toneClasses[tone]}`}>
          {icon}
        </div>
      </CardHeader>
      <CardTitle className="text-2xl font-extrabold">{value}</CardTitle>
      {hint ? <CardDescription className="mt-1 text-xs">{hint}</CardDescription> : null}
    </Card>
  );
}

export function ModalDialog({
  open,
  title,
  subtitle,
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-overlay p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="glass-strong flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[color:var(--glass-border)] shadow-[var(--hra-shadow-elevated)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-border-subtle px-5 py-4">
          <div className="min-w-0">
            <h3 className="text-base font-extrabold text-text-primary">{title}</h3>
            {subtitle ? (
              <p className="mt-0.5 text-xs text-text-secondary">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-8 shrink-0 place-items-center rounded-lg text-text-secondary hover:bg-surface-muted hover:text-text-primary"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">{children}</div>

        {footer ? (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border-subtle bg-surface-secondary px-5 py-3.5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
