"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { BrandLogo } from "@/components/admin/brand-logo";
import { ThemeToggle } from "@/components/admin/theme-toggle";
import { QrDisplayCard } from "@/components/attendance/qr-display-card";
import { saveDepartments } from "@/services/departments-store";
import { hrApiFetch, type ApiDepartment } from "@/services/hr-api";

export default function AdminLoginPage() {
  const router = useRouter();

  const [branchId, setBranchId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [serverToken, setServerToken] = useState<{
    tokenId: string;
    expiresAt: string;
  } | null>(null);
  const [webAuthNotice, setWebAuthNotice] = useState<string | null>(null);

  // Auto-resume existing web session (7-day HttpOnly refresh cookie) if tab was closed & reopened
  useEffect(() => {
    let active = true;
    hrApiFetch<{ user?: { fullName?: string; dashboardRoute?: string } }>("/auth/me")
      .then((res) => {
        if (!active || !res?.user) return;
        setWebAuthNotice(
          `مرحباً ${res.user.fullName ?? ""} — جلستك نشطة، جارٍ فتح لوحتك...`,
        );
        const target = res.user.dashboardRoute || "/admin/people/dashboard";
        router.replace(target);
      })
      .catch(() => {
        // Not signed in yet — continue with QR login challenge
      });
    return () => {
      active = false;
    };
  }, [router]);

  // Load real departments from MongoDB on mount (no default selection)
  useEffect(() => {
    hrApiFetch<{ items: ApiDepartment[] }>("/departments")
      .then((res) => {
        if (Array.isArray(res.items)) {
          saveDepartments(res.items);
        }
      })
      .catch(() => {});
  }, []);

  const issueChallenge = useCallback(async (bId: string, dId: string) => {
    if (!bId || !dId) {
      setServerToken(null);
      return;
    }
    try {
      const res = await fetch("/api/backend/auth/qr-challenge/issue", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ branchId: bId, departmentId: dId }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { tokenId: string; expiresAt: string };
      if (data.tokenId) {
        setServerToken(data);
      }
    } catch {
      // Backend offline — preview QR remains active
    }
  }, []);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (active) void issueChallenge(branchId, departmentId);
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [branchId, departmentId, issueChallenge]);

  // Poll sequential exchange endpoint every 2s using HttpOnly browser verifier cookie
  useEffect(() => {
    if (!serverToken?.tokenId) return;
    let cancelled = false;
    let timer: number | undefined;

    const poll = async () => {
      if (cancelled) return;
      try {
        const res = await fetch("/api/backend/auth/qr-challenge/exchange", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tokenId: serverToken.tokenId }),
        });
        const data = (await res.json()) as {
          status?: "pending" | "authorized" | "expired";
          user?: { fullName?: string; dashboardRoute?: string };
        };

        if (cancelled) return;

        if (data.status === "authorized") {
          setWebAuthNotice(
            `مرحباً ${data.user?.fullName ?? ""} — تم تأكيد حضورك وتفويض جلسة الدخول بنجاح.`,
          );
          const target =
            data.user?.dashboardRoute || "/admin/people/dashboard";
          window.setTimeout(() => {
            router.push(target);
          }, 700);
          return;
        }

        if (data.status === "expired") {
          void issueChallenge(branchId, departmentId);
          return;
        }
      } catch {
        // Ignore transient network drops; retry next cycle
      }

      if (!cancelled) {
        timer = window.setTimeout(poll, 2000);
      }
    };

    timer = window.setTimeout(poll, 2000);
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [serverToken?.tokenId, branchId, departmentId, issueChallenge, router]);

  return (
    <div className="min-h-screen bg-canvas text-text-primary">
      {/* Top Bar */}
      <header className="border-b border-border-default bg-surface/90 px-4 py-3 backdrop-blur-md lg:px-8">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <BrandLogo subtitle="بوابة تسجيل الدخول والحضور الذكي" />
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-8 lg:px-8">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary">
            تسجيل الحضور والدخول للنظام
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            اختر الفرع والقسم ليظهر رمز QR الحضور المربوط بهذه الجلسة على
            الخادم، وامسحه بتطبيق Android للتحويل التلقائي إلى لوحة دورك
          </p>
        </div>

        {webAuthNotice ? (
          <div className="flex items-center gap-2.5 rounded-2xl border border-success/40 bg-success-soft p-4 text-sm font-semibold text-success">
            <CheckCircle2 size={18} className="shrink-0" />
            <span>{webAuthNotice}</span>
          </div>
        ) : null}

        <QrDisplayCard
          branchId={branchId}
          onBranchChange={setBranchId}
          departmentId={departmentId}
          onDepartmentChange={setDepartmentId}
          actionType="CHECK_IN"
          onActionTypeChange={() => {}}
          allowedActions={["CHECK_IN"]}
          serverToken={serverToken}
          onRefreshServerToken={() => {
            void issueChallenge(branchId, departmentId);
          }}
        />
      </main>
    </div>
  );
}
