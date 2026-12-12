"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, Building2, LogOut, Menu, Search, ShieldCheck } from "lucide-react";
import { useAccess } from "@/lib/rbac/permission-checker";
import { hrApiFetch } from "@/services/hr-api";
import { logoutCeo } from "@/services/ceo-session";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { BrandLogo } from "./brand-logo";
import { ThemeToggle } from "./theme-toggle";

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

export function Topbar({ onOpenMobileMenu }: TopbarProps) {
  const router = useRouter();
  const access = useAccess();
  const isCeo = access.isAuthenticated && access.roleId === "ceo";
  const [checkOutUnlocked, setCheckOutUnlocked] = useState(false);
  const [afterHoursSession, setAfterHoursSession] = useState(false);
  const [shiftEndHHmm, setShiftEndHHmm] = useState<string>("20:00");
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  useEffect(() => {
    if (!access.isAuthenticated || isCeo) return;
    let active = true;

    const loadStatus = () => {
      hrApiFetch<{ user?: { afterHoursSession?: boolean } }>("/auth/me")
        .then((res) => {
          if (active && res?.user?.afterHoursSession) {
            setAfterHoursSession(true);
            setCheckOutUnlocked(true);
          }
        })
        .catch(() => {});

      hrApiFetch<{
        checkOutUnlocked?: boolean;
        schedule?: { shiftEndHHmm?: string };
      }>("/attendance/status")
        .then((res) => {
          if (!active) return;
          if (res.checkOutUnlocked) setCheckOutUnlocked(true);
          if (res.schedule?.shiftEndHHmm) {
            setShiftEndHHmm(res.schedule.shiftEndHHmm);
          }
        })
        .catch(() => {});
    };

    loadStatus();
    const timer = window.setInterval(loadStatus, 30_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [access.isAuthenticated, isCeo]);

  const handleEmployeeLogout = async () => {
    if (!checkOutUnlocked || loggingOut) return;
    setLoggingOut(true);
    setLogoutError(null);
    try {
      await hrApiFetch("/auth/logout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    } catch (err) {
      setLogoutError(
        err instanceof Error ? err.message : "تعذر تسجيل الخروج.",
      );
      setLoggingOut(false);
    }
  };

  return (
    <header className="glass sticky top-0 z-30 flex min-h-[72px] shrink-0 flex-wrap items-center justify-between gap-3 rounded-none px-4 py-2 lg:mx-6 lg:mt-4 lg:flex-nowrap lg:rounded-[20px] lg:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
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

        <div className="hidden w-full max-w-[200px] md:block xl:max-w-xs">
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
        {/* Multi-Branch Context Indicator (Backend-Agnostic Slot) */}
        <div
          className="tag-teal hidden py-1.5 sm:inline-flex"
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
        <div className="glass flex items-center gap-2.5 rounded-2xl px-3 py-1.5">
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
          <Badge variant={afterHoursSession ? "secondary" : "primary"} className="hidden md:inline-flex">
            {isCeo ? "CEO" : afterHoursSession ? "بعد الدوام" : "RTL"}
          </Badge>
          {isCeo ? (
            <button
              type="button"
              onClick={async () => {
                logoutCeo();
                await fetch("/api/backend/auth/logout", {
                  method: "POST",
                  credentials: "include",
                }).catch(() => {});
                router.push("/admin/ceo-login");
              }}
              title="تسجيل خروج CEO Academy"
              aria-label="تسجيل خروج CEO Academy"
              className="grid size-7 place-items-center rounded-lg text-text-secondary hover:bg-danger-soft hover:text-danger cursor-pointer"
            >
              <LogOut size={14} />
            </button>
          ) : access.isAuthenticated ? (
            <button
              type="button"
              disabled={!checkOutUnlocked || loggingOut}
              onClick={handleEmployeeLogout}
              title={
                logoutError ??
                (checkOutUnlocked
                  ? "تسجيل الخروج (انتهى وقت الشفت)"
                  : `تسجيل الخروج مغلق حتى انتهاء الشفت (${shiftEndHHmm})`)
              }
              aria-label={
                checkOutUnlocked
                  ? "تسجيل الخروج"
                  : `تسجيل الخروج مغلق حتى ${shiftEndHHmm}`
              }
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                checkOutUnlocked
                  ? "bg-danger-soft text-danger hover:bg-danger/20 cursor-pointer"
                  : "cursor-not-allowed bg-surface-muted text-text-muted opacity-65"
              }`}
            >
              <LogOut size={13} />
              <span className="hidden lg:inline">
                {checkOutUnlocked ? "خروج" : shiftEndHHmm}
              </span>
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
