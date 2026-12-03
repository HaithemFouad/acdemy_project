"use client";

import { Suspense, type ReactNode, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AccessProvider,
  DEFAULT_SHELL_ACCESS_CONTEXT,
} from "@/lib/rbac/permission-checker";
import type { AccessContext, PermissionKey } from "@/domain/rbac";
import { CEO_FULL_ACCESS_CONTEXT, useCeoSession } from "@/services/ceo-session";
import { hrApiFetch } from "@/services/hr-api";
import { Breadcrumbs } from "./breadcrumbs";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

export function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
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
        setServerAccess({
          isAuthenticated: true,
          userId: u.userId ?? u.id ?? "u",
          displayName: u.fullName ?? "مستخدم",
          roleId: u.roleId ?? "staff",
          roleLabel: isCeo ? "المدير التنفيذي (CEO)" : (u.roleId ?? "موظف"),
          branchScope: isCeo
            ? { mode: "all", primaryBranchId: null, allowedBranchIds: [] }
            : {
                mode: "primary",
                primaryBranchId: u.branchId ?? null,
                allowedBranchIds: u.branchId ? [u.branchId] : [],
              },
          dataScope: isCeo || u.roleId === "hr" ? "all_in_branch" : "self_only",
          permissions: new Set((u.permissions ?? []) as PermissionKey[]),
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

  return (
    <AccessProvider value={accessValue}>
      <div className="flex min-h-screen w-full bg-canvas text-text-primary">
        <Suspense fallback={<div className="hidden w-[228px] shrink-0 lg:block" />}>
          <Sidebar
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />
        </Suspense>

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

          <main className="flex-1 px-4 py-6 lg:px-8">
            <div className="mx-auto w-full max-w-7xl space-y-6">
              <Suspense fallback={<div className="h-4" />}>
                <Breadcrumbs />
              </Suspense>
              {children}
            </div>
          </main>
        </div>
      </div>
    </AccessProvider>
  );
}
