"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, LogOut, QrCode, ShieldAlert, X } from "lucide-react";
import type { AttendanceScanResult, QrTokenDisplay } from "@/domain/attendance-qr";
import {
  BRANCH_GEOFENCES,
  parseHHmmToMinutes,
  simulateServerScanVerification,
} from "@/lib/attendance/qr-engine";
import { QrDisplayCard } from "@/components/attendance/qr-display-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const CHECKOUT_TIME_PRESETS = [
  { label: "07:45 م (قبل 8:00 م — مقفل)", hhmm: "19:45" },
  { label: "08:05 م (انصراف متاح)", hhmm: "20:05" },
];

export function CheckoutQrModal({
  open,
  onClose,
  employeeId = "emp_1",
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
  const [simTime, setSimTime] = useState("20:05");
  const [gpsMode, setGpsMode] = useState<"inside" | "outside">("inside");
  const [currentToken, setCurrentToken] = useState<QrTokenDisplay | null>(null);
  const [scanResult, setScanResult] = useState<AttendanceScanResult | null>(null);
  const consumedRef = useRef(new Set<string>());

  if (!open) return null;

  const simulatedMinutes = parseHHmmToMinutes(simTime);

  const handleSimulateCheckout = () => {
    if (!currentToken) return;
    const fence = BRANCH_GEOFENCES[branchId] ?? BRANCH_GEOFENCES.br_cairo;
    const gps =
      gpsMode === "inside"
        ? {
            lat: fence.lat,
            lng: fence.lng,
            accuracyMeters: 20,
            capturedAt: new Date().toISOString(),
          }
        : {
            lat: fence.lat + 0.005,
            lng: fence.lng + 0.005,
            accuracyMeters: 25,
            capturedAt: new Date().toISOString(),
          };

    const result = simulateServerScanVerification({
      token: currentToken,
      employeeId,
      currentMinutes: simulatedMinutes,
      gps,
      consumedTokens: consumedRef.current,
      checkedInToday: true,
    });

    setScanResult(result);
    if (result.ok) {
      setTimeout(() => {
        onClose();
        router.push("/admin/login");
      }, 1100);
    }
  };

  return (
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
                امسح الرمز بتطبيق Android لإثبات التواجد وإغلاق وردية اليوم.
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
          <QrDisplayCard
            branchId={branchId}
            onBranchChange={() => {}}
            departmentId={departmentId}
            onDepartmentChange={() => {}}
            actionType="CHECK_OUT"
            onActionTypeChange={() => {}}
            allowedActions={["CHECK_OUT"]}
            lockScopeSelectors
            simulatedMinutes={simulatedMinutes}
            onTokenChange={setCurrentToken}
          />

          {/* Pre-backend time & scan preview */}
          <div className="space-y-3 rounded-xl border border-border-subtle bg-surface-secondary p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-text-primary">
                <Clock size={13} className="text-secondary" />
                <span>معاينة وقت الخادم ومحاكي المسح</span>
              </span>
              <Badge variant="secondary">بدون Backend بعد</Badge>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <select
                value={simTime}
                onChange={(e) => {
                  setSimTime(e.target.value);
                  setScanResult(null);
                }}
                aria-label="توقيت الخادم الافتراضي للانصراف"
                className="h-9 rounded-lg border border-border-default bg-surface-elevated px-2.5 text-xs text-text-primary"
              >
                {CHECKOUT_TIME_PRESETS.map((p) => (
                  <option key={p.hhmm} value={p.hhmm}>
                    {p.label}
                  </option>
                ))}
              </select>

              <select
                value={gpsMode}
                onChange={(e) =>
                  setGpsMode(e.target.value as "inside" | "outside")
                }
                aria-label="حالة GPS للانصراف"
                className="h-9 rounded-lg border border-border-default bg-surface-elevated px-2.5 text-xs text-text-primary"
              >
                <option value="inside">داخل النطاق الجغرافي</option>
                <option value="outside">خارج النطاق الجغرافي</option>
              </select>
            </div>

            <Button
              variant="primary"
              size="sm"
              className="w-full"
              onClick={handleSimulateCheckout}
            >
              <QrCode size={15} />
              <span>محاكاة مسح QR الانصراف الآن</span>
            </Button>

            {scanResult ? (
              <div
                className={`flex items-start gap-2 rounded-xl border p-3 text-xs font-semibold ${
                  scanResult.ok
                    ? "border-success/40 bg-success-soft text-success"
                    : "border-danger/40 bg-danger-soft text-danger"
                }`}
              >
                {scanResult.ok ? (
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
                ) : (
                  <ShieldAlert size={15} className="mt-0.5 shrink-0" />
                )}
                <span>{scanResult.messageAr}</span>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
