import type { ReactNode } from "react";
import { Inbox } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-surface-secondary/50 px-6 py-10 text-center",
        className,
      )}
    >
      <div className="mb-3 grid size-12 place-items-center rounded-xl bg-primary-soft text-primary">
        {icon ?? <Inbox size={22} />}
      </div>
      <h4 className="text-sm font-bold text-text-primary">{title}</h4>
      {description ? (
        <p className="mt-1 max-w-md text-xs leading-relaxed text-text-secondary">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
