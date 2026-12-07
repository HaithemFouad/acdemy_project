"use client";

import { useRouter } from "next/navigation";
import { Bell, Building2, LogOut, Menu, Search, ShieldCheck } from "lucide-react";
import { useAccess } from "@/lib/rbac/permission-checker";
import { logoutCeo } from "@/services/ceo-session";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { HeaderCheckoutPill } from "@/components/attendance/header-checkout-pill";
import { BrandLogo } from "./brand-logo";
import { ThemeToggle } from "./theme-toggle";

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

export function Topbar({ onOpenMobileMenu }: TopbarProps) {
  const router = useRouter();
  const access = useAccess();
  const isCeo = access.isAuthenticated && access.roleId === "ceo";

  return (
    <header className="sticky top-0 z-30 flex h-[72px] shrink-0 items-center justify-between gap-4 border-b border-border-default bg-surface/90 px-4 backdrop-blur-md lg:px-6">
      <div className="flex flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="فتح القائمة الجانبية"
          className="grid size-10 shrink-0 place-items-center rounded-xl border border-border-default bg-surface-elevated text-text-primary hover:border-primary-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 lg:hidden"
        >
          <Menu size={18} />
        </button>

        <div className="lg:hidden">
          <BrandLogo compact />
        </div>

        <div className="hidden w-full max-w-xs md:block">
          <Input
            type="search"
            placeholder="بحث سريع (قيد الربط المستقبلي)..."
            disabled
            startIcon={<Search size={15} />}
            aria-label="بحث سريع"
          />
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Live Shift & Check-Out QR Pill (for regular staff, hidden for CEO) */}
        {!isCeo ? <HeaderCheckoutPill variant="header" /> : null}

        {/* Multi-Branch Context Indicator (Backend-Agnostic Slot) */}
        <div
          className="hidden items-center gap-2 rounded-xl border border-secondary-border bg-secondary-soft px-3 py-1.5 text-xs font-semibold text-secondary sm:flex"
          title="نطاق الفروع المصرح به"
        >
          <Building2 size={14} />
          <span>
            {access.branchScope.mode === "all"
              ? "جميع الفروع (نطاق عام)"
              : `الفروع المصرح بها (${access.branchScope.allowedBranchIds.length})`}
          </span>
        </div>

        {/* Theme Switcher (Dark / Light) */}
        <ThemeToggle />

        {/* Notifications Placeholder */}
        <button
          type="button"
          aria-label="الإشعارات"
          title="الإشعارات (مرتبطة بالخلفية مستقبلاً)"
          className="relative grid size-10 shrink-0 place-items-center rounded-xl border border-border-default bg-surface-elevated text-text-secondary transition-colors hover:border-primary-border hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        >
          <Bell size={17} />
        </button>

        {/* User & Access Context Indicator */}
        <div className="flex items-center gap-2.5 rounded-xl border border-border-default bg-surface-elevated px-3 py-1.5">
          <div className="grid size-7 place-items-center rounded-lg bg-primary-soft text-primary">
            <ShieldCheck size={15} />
          </div>
          <div className="hidden text-start leading-tight sm:block">
            <div className="text-xs font-bold text-text-primary">
              {access.displayName}
            </div>
            <div className="text-[11px] text-text-secondary">
              {access.roleLabel}
            </div>
          </div>
          <Badge variant="primary" className="hidden md:inline-flex">
            {isCeo ? "CEO" : "RTL"}
          </Badge>
          {isCeo ? (
            <button
              type="button"
              onClick={() => {
                logoutCeo();
                router.push("/admin/ceo-login");
              }}
              title="تسجيل خروج CEO Academy"
              aria-label="تسجيل خروج CEO Academy"
              className="grid size-7 place-items-center rounded-lg text-text-secondary hover:bg-danger-soft hover:text-danger cursor-pointer"
            >
              <LogOut size={14} />
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
