"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock, Lock, LogOut } from "lucide-react";
import { isActionWindowOpen } from "@/lib/attendance/qr-engine";
import { useDepartmentsStore } from "@/services/departments-store";
import { CheckoutQrModal } from "./checkout-qr-modal";

export function HeaderCheckoutPill({
  variant = "header",
  departmentId = "hr",
}: {
  variant?: "header" | "button";
  departmentId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [currentMinutes, setCurrentMinutes] = useState<number>(0);
  const departments = useDepartmentsStore();

  useEffect(() => {
    const syncTime = () => {
      const now = new Date();
      setCurrentMinutes(now.getHours() * 60 + now.getMinutes());
    };
    const initTimer = window.setTimeout(syncTime, 0);
    const interval = window.setInterval(syncTime, 30_000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
    };
  }, []);

  const dept = departments.find((d) => d.id === departmentId);
  const checkoutWindow = useMemo(
    () =>
      isActionWindowOpen(
        "CHECK_OUT",
        currentMinutes,
        dept
          ? {
              id: `shift_${dept.id}`,
              branchId: dept.branchId,
              departmentId: dept.id,
              shiftStartHHmm: dept.shiftStartHHmm,
              earlyCheckInMinutes: dept.earlyCheckInMinutes,
              graceMinutes: dept.graceMinutes,
              qrCheckInCutoffMinutes: dept.qrCheckInCutoffMinutes,
              shiftEndHHmm: dept.shiftEndHHmm,
            }
          : undefined,
      ),
    [currentMinutes, dept],
  );

  const shiftEndLabel = dept?.shiftEndHHmm ?? "20:00";
  const isLocked = !checkoutWindow.open;

  return (
    <>
      {variant === "header" ? (
        <button
          type="button"
          disabled={isLocked}
          onClick={() => {
            if (!isLocked) setOpen(true);
          }}
          title={checkoutWindow.reasonAr}
          className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition-colors sm:gap-2 sm:px-3 ${
            isLocked
              ? "cursor-not-allowed border-border-default bg-surface-secondary text-text-muted opacity-80"
              : "cursor-pointer border-primary-border bg-primary-soft text-primary hover:bg-primary hover:text-text-on-accent"
          }`}
        >
          {isLocked ? (
            <>
              <Lock size={13} />
              <span className="hidden md:inline">
                الانصراف مقفل حتى {shiftEndLabel}
              </span>
              <span className="md:hidden">مقفل</span>
            </>
          ) : (
            <>
              <span
                className="size-2 rounded-full bg-success"
                aria-hidden="true"
              />
              <Clock size={13} />
              <span className="hidden md:inline">حاضر • الانصراف (QR)</span>
              <span className="md:hidden">انصراف</span>
            </>
          )}
        </button>
      ) : (
        <button
          type="button"
          disabled={isLocked}
          onClick={() => {
            if (!isLocked) setOpen(true);
          }}
          title={checkoutWindow.reasonAr}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-label-md font-bold shadow-sm transition-opacity ${
            isLocked
              ? "cursor-not-allowed border border-border-default bg-hr-surface-container text-hr-on-surface-variant opacity-80"
              : "cursor-pointer bg-hr-primary text-hr-on-primary hover:opacity-90"
          }`}
        >
          {isLocked ? <Lock size={16} /> : <LogOut size={16} />}
          <span>
            {isLocked
              ? `الانصراف مقفل حتى ${shiftEndLabel}`
              : "تسجيل الانصراف الشخصي (QR)"}
          </span>
        </button>
      )}

      {open && !isLocked ? (
        <CheckoutQrModal
          open={open}
          onClose={() => setOpen(false)}
          departmentId={departmentId}
        />
      ) : null}
    </>
  );
}
