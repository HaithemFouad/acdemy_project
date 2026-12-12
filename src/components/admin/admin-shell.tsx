"use client";

import { Suspense, type ReactNode, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { ADMIN_NAV_SECTIONS } from "@/lib/navigation/admin-nav";
import {
  AccessProvider,
  DEFAULT_SHELL_ACCESS_CONTEXT,
  hasPermission,
} from "@/lib/rbac/permission-checker";
import type { AccessContext, PermissionKey } from "@/domain/rbac";
import { CEO_FULL_ACCESS_CONTEXT, useCeoSession } from "@/services/ceo-session";
import { hrApiFetch } from "@/services/hr-api";
import { Breadcrumbs } from "./breadcrumbs";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

const BASIC_WORKSPACE_PERMISSIONS: PermissionKey[] = [
  "workspace.daily_report.view",
  "workspace.tasks.view",
  "workspace.advances.view",
  "workspace.leaves.view",
  "workspace.late_permissions.view",
  "workspace.branch_assignments.view",
];

export function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isCeoLoggedIn = useCeoSession();
  const [serverAccess, setServerAccess] = useState<AccessContext | null>(null);

  useEffect(() => {
    let active = true;
    hrApiFetch<{
      user?: {
        userId?: string;
        id?: string;
        fullName?: string;
        roleId?: string;
        branchId?: string;
        permissions?: string[];
      };
    }>("/auth/me")
      .then((res) => {
        if (!active || !res?.user) return;
        const u = res.user;
        const isCeo = u.roleId === "ceo";
        if (!isCeo && typeof window !== "undefined") {
          window.localStorage.removeItem("hra_v2_ceo_session");
        }
        setServerAccess({
          isAuthenticated: true,
          userId: u.userId ?? u.id ?? "u",
          displayName: u.fullName ?? "مستخدم",
          roleId: u.roleId ?? "staff",
          roleLabel: isCeo
            ? "المدير التنفيذي (CEO)"
            : u.roleId === "department_head"
              ? "مسؤول قسم"
              : u.roleId === "team_lead"
                ? "قائد فريق"
                : (u.roleId ?? "موظف"),
          branchScope: isCeo
            ? { mode: "all", primaryBranchId: null, allowedBranchIds: [] }
            : {
                mode: "primary",
                primaryBranchId: u.branchId ?? null,
                allowedBranchIds: u.branchId ? [u.branchId] : [],
              },
          dataScope:
            isCeo ||
            u.roleId === "hr" ||
            u.roleId === "team_lead" ||
            u.roleId === "department_head"
              ? "all_in_branch"
              : "self_only",
          permissions: new Set([
            ...BASIC_WORKSPACE_PERMISSIONS,
            ...((u.permissions ?? []) as PermissionKey[]),
          ]),
        });
      })
      .catch((err) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "";
        if (msg.includes("انتهت الجلسة") || msg.includes("401")) {
          if (typeof window !== "undefined") {
            window.localStorage.removeItem("hra_v2_ceo_session");
          }
          router.replace("/admin/ceo-login");
        }
      });
    return () => {
      active = false;
    };
  }, [router]);

  const accessValue =
    serverAccess ??
    (isCeoLoggedIn ? CEO_FULL_ACCESS_CONTEXT : DEFAULT_SHELL_ACCESS_CONTEXT);

  const { isAllowedForPath, fallbackHref } = useMemo(() => {
    if (!accessValue.isAuthenticated) {
      return { isAllowedForPath: true, fallbackHref: "/admin/overview" };
    }
    const allItems = ADMIN_NAV_SECTIONS.flatMap((s) => s.items);
    const firstAllowed =
      allItems.find(
        (item) =>
          !item.disabled &&
          (!item.requiredPermission ||
            hasPermission(accessValue, item.requiredPermission)),
      )?.href ?? "/admin/workspace/daily-report";

    const matchedItem = allItems.find(
      (item) =>
        pathname === item.href || pathname.startsWith(`${item.href}/`),
    );
    if (!matchedItem || !matchedItem.requiredPermission) {
      return { isAllowedForPath: true, fallbackHref: firstAllowed };
    }
    return {
      isAllowedForPath: hasPermission(
        accessValue,
        matchedItem.requiredPermission,
      ),
      fallbackHref: firstAllowed,
    };
  }, [accessValue, pathname]);

  return (
    <AccessProvider value={accessValue}>
      <div className="relative flex min-h-screen w-full text-text-primary">
        {/* Fixed Glassmorphism Canvas & Ambient Orbs */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-20"
          style={{ background: "var(--bg)" }}
        />
        <div
          aria-hidden="true"
          className="ambient-orb ambient-orb-purple -top-28 -end-20 size-[440px]"
        />
        <div
          aria-hidden="true"
          className="ambient-orb ambient-orb-teal top-1/3 -start-24 size-[380px]"
        />
        <div
          aria-hidden="true"
          className="ambient-orb ambient-orb-indigo -bottom-24 end-1/4 size-[360px]"
        />

        <Suspense fallback={<div className="hidden w-[228px] shrink-0 lg:block" />}>
          <Sidebar
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />
        </Suspense>

        <div className="flex min-w-0 flex-1 flex-col overflow-x-clip">
          <Topbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

          <main className="flex-1 px-4 py-6 lg:px-8">
            <div className="mx-auto w-full max-w-7xl space-y-6">
              <Suspense fallback={<div className="h-4" />}>
                <Breadcrumbs />
              </Suspense>
              {isAllowedForPath ? (
                children
              ) : (
                <div className="glass p-8 text-center">
                  <div className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-danger-soft text-danger">
                    <ShieldAlert size={24} />
                  </div>
                  <h2 className="text-lg font-bold text-text-primary">
                    غير مصرح لك بالوصول إلى هذه الصفحة
                  </h2>
                  <p className="mt-1 text-sm text-text-secondary">
                    حسابك لا يملك الصلاحية المطلوبة لعرض هذا القسم. تواصل مع
                    الإدارة إذا كنت بحاجة إلى تفعيلها.
                  </p>
                  <Link
                    href={fallbackHref}
                    className="mt-5 inline-flex items-center rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-text-on-accent"
                  >
                    العودة إلى صفحتك الرئيسية
                  </Link>
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </AccessProvider>
  );
}
