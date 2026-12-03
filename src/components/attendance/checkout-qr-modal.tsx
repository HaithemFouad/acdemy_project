"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { CheckCircle2, LogOut, X } from "lucide-react";
import { QrDisplayCard } from "@/components/attendance/qr-display-card";
import { hrApiFetch } from "@/services/hr-api";

export function CheckoutQrModal({
  open,
  onClose,
  branchId = "br_cairo",
  departmentId = "hr",
}: {
  open: boolean;
  onClose: () => void;
  employeeId?: string;
  branchId?: string;
  departmentId?: string;
}) {
  const router = useRouter();
  const [serverToken, setServerToken] = useState<{
    tokenId: string;
    expiresAt: string;
  } | null>(null);
  const [checkedOutDone, setCheckedOutDone] = useState(false);

  const issueCheckoutQr = useCallback(async () => {
    try {
      const res = await hrApiFetch<{ tokenId: string; expiresAt: string }>(
        "/attendance/qr/self-checkout",
        { method: "POST", body: JSON.stringify({}) },
      );
      if (res.tokenId) {
        setServerToken(res);
      }
    } catch {
      // Keep preview fallback if offline
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => {
      void issueCheckoutQr();
    }, 0);
    return () => window.clearTimeout(t);
  }, [open, issueCheckoutQr]);

  // Poll attendance status every 2s; when checked_out, revoke web session & close dashboard
  useEffect(() => {
    if (!open || checkedOutDone) return;
    let cancelled = false;
    let timer: number | undefined;

    const pollStatus = async () => {
      if (cancelled) return;
      try {
        const res = await hrApiFetch<{ status?: string }>("/attendance/status");
        if (cancelled) return;
        if (res.status === "checked_out") {
          setCheckedOutDone(true);
          await fetch("/api/backend/auth/logout", {
            method: "POST",
            credentials: "include",
          }).catch(() => {});
          if (typeof window !== "undefined") {
            window.localStorage.removeItem("hra_v2_ceo_session");
          }
          window.setTimeout(() => {
            onClose();
            router.replace("/admin/login");
          }, 900);
          return;
        }
      } catch {
        // Ignore transient poll failures
      }
      if (!cancelled) {
        timer = window.setTimeout(pollStatus, 2000);
      }
    };

    timer = window.setTimeout(pollStatus, 2000);
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [open, checkedOutDone, onClose, router]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="تسجيل الانصراف عبر QR"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border-default bg-surface p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-border-subtle pb-3">
          <div className="flex items-center gap-2.5">
            <div className="grid size-9 place-items-center rounded-xl bg-secondary-soft text-secondary">
              <LogOut size={18} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-text-primary">
                تسجيل الانصراف الشخصي (QR)
              </h2>
              <p className="text-xs text-text-secondary">
                امسح الرمز بتطبيق Android لإثبات التواجد وإغلاق لوحة التحكم تلقائياً.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="grid size-8 place-items-center rounded-lg text-text-secondary hover:bg-surface-secondary hover:text-text-primary cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4">
          {checkedOutDone ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-success/40 bg-success-soft p-4 text-sm font-semibold text-success">
              <CheckCircle2 size={18} className="shrink-0" />
              <span>تم تسجيل انصرافك بنجاح — جارٍ إغلاق لوحة التحكم...</span>
            </div>
          ) : null}

          <QrDisplayCard
            branchId={branchId}
            onBranchChange={() => {}}
            departmentId={departmentId}
            onDepartmentChange={() => {}}
            actionType="CHECK_OUT"
            onActionTypeChange={() => {}}
            allowedActions={["CHECK_OUT"]}
            lockScopeSelectors
            serverToken={serverToken}
            onRefreshServerToken={() => {
              void issueCheckoutQr();
            }}
          />
        </div>
      </div>
    </div>,
    document.body,
  );
}
