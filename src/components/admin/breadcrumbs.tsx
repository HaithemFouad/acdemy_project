"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { getBreadcrumbs } from "@/lib/navigation/admin-nav";

export function Breadcrumbs() {
  const pathname = usePathname();
  const segments = getBreadcrumbs(pathname);

  return (
    <nav
      aria-label="مسار التنقل"
      className="flex flex-wrap items-center gap-1.5 text-xs text-text-secondary"
    >
      {segments.map((segment, index) => {
        const isLast = index === segments.length - 1;
        return (
          <span key={`${segment.label}-${index}`} className="flex items-center gap-1.5">
            {index > 0 ? (
              <ChevronLeft size={14} className="text-text-muted" />
            ) : null}
            {segment.href && !isLast ? (
              <Link
                href={segment.href}
                className="font-medium text-text-secondary transition-colors hover:text-secondary"
              >
                {segment.label}
              </Link>
            ) : (
              <span
                className={
                  isLast ? "font-bold text-text-primary" : "text-text-secondary"
                }
              >
                {segment.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
