"use client";

import { useEffect, useMemo, useState } from "react";
import { Lock, QrCode, ShieldCheck } from "lucide-react";
import { QR_ROTATION_SECONDS, type QrActionType, type QrTokenDisplay } from "@/domain/attendance-qr";
import {
  buildQrPreviewMatrix,
  isActionWindowOpen,
  issueOpaquePreviewToken,
} from "@/lib/attendance/qr-engine";
import { useBranchesStore, saveBranches } from "@/services/branches-store";
import { useDepartmentsStore } from "@/services/departments-store";
import { hrApiFetch, type ApiBranch } from "@/services/hr-api";
import { Badge } from "@/components/ui/badge";

export function QrDisplayCard({
  branchId,
  onBranchChange,
  departmentId,
  onDepartmentChange,
  actionType,
  onActionTypeChange,
  simulatedMinutes,
  onTokenChange,
  allowedActions = ["CHECK_IN", "CHECK_OUT"],
  lockScopeSelectors = false,
  serverToken = null,
  onRefreshServerToken,
}: {
  branchId: string;
  onBranchChange: (id: string) => void;
  departmentId: string;
  onDepartmentChange: (id: string) => void;
  actionType: QrActionType;
  onActionTypeChange: (action: QrActionType) => void;
  simulatedMinutes?: number;
  onTokenChange?: (token: QrTokenDisplay) => void;
  allowedActions?: QrActionType[];
  lockScopeSelectors?: boolean;
  serverToken?: { tokenId: string; expiresAt: string } | null;
  onRefreshServerToken?: () => void;
}) {
  const [nonce, setNonce] = useState(1);
  const [secondsLeft, setSecondsLeft] = useState<number>(QR_ROTATION_SECONDS);
  const branches = useBranchesStore();
  const departments = useDepartmentsStore();
  useEffect(() => {
    hrApiFetch<{ items: ApiBranch[] }>("/branches")
      .then((res) => {
        if (Array.isArray(res.items)) {
          saveBranches(res.items);
        }
      })
      .catch(() => {});
  }, []);

  const activeDept = departments.find((d) => d.id === departmentId);

  const effectiveMinutes = useMemo(() => {
    if (typeof simulatedMinutes === "number") return simulatedMinutes;
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Cairo",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(new Date());
    const hh = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
    const mm = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
    return hh * 60 + mm;
  }, [simulatedMinutes]);

  const windowCheck = useMemo(
    () =>
      isActionWindowOpen(
        actionType,
        effectiveMinutes,
        activeDept
          ? {
              id: `shift_${activeDept.id}`,
              branchId: activeDept.branchId,
              departmentId: activeDept.id,
              shiftStartHHmm: activeDept.shiftStartHHmm,
              earlyCheckInMinutes: activeDept.earlyCheckInMinutes,
              graceMinutes: activeDept.graceMinutes,
              qrCheckInCutoffMinutes: activeDept.qrCheckInCutoffMinutes,
              shiftEndHHmm: activeDept.shiftEndHHmm,
            }
          : undefined,
      ),
    [actionType, simulatedMinutes, activeDept],
  );

  const token = useMemo(() => {
    if (serverToken) {
      return {
        tokenId: serverToken.tokenId,
        branchId,
        departmentId,
        actionType,
        issuedAt: serverToken.expiresAt,
        expiresAt: serverToken.expiresAt,
      };
    }
    return issueOpaquePreviewToken(branchId, departmentId, actionType, nonce);
  }, [serverToken, branchId, departmentId, actionType, nonce]);

  useEffect(() => {
    onTokenChange?.(token);
  }, [token, onTokenChange]);

  useEffect(() => {
    if (!windowCheck.open) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (onRefreshServerToken) {
            onRefreshServerToken();
          } else {
            setNonce((n) => n + 1);
          }
          return QR_ROTATION_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [windowCheck.open, onRefreshServerToken]);

  const matrix = useMemo(
    () => buildQrPreviewMatrix(token.tokenId),
    [token.tokenId],
  );

  return (
    <div className="space-y-4 rounded-2xl border border-border-default bg-surface p-5 shadow-[var(--hra-shadow-card)]">
      {/* Branch & Department Selector (or bound read-only badges for personal checkout) */}
      {lockScopeSelectors ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border-subtle bg-surface-secondary px-3.5 py-2.5 text-xs text-text-secondary">
          <span>
            الفرع:{" "}
            <strong className="text-text-primary">
              {branches.find((b) => b.id === branchId)?.nameAr ?? branchId}
            </strong>
          </span>
          <span className="text-border-default">•</span>
          <span>
            القسم:{" "}
            <strong className="text-text-primary">
              {departments.find((d) => d.id === departmentId)?.nameAr ??
                departmentId}
            </strong>
          </span>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5 text-xs font-semibold text-text-secondary">
            <span>الفرع</span>
            <select
              value={branchId}
              onChange={(e) => {
                onBranchChange(e.target.value);
                setNonce((n) => n + 1);
                setSecondsLeft(QR_ROTATION_SECONDS);
              }}
              className="h-10 w-full rounded-xl border border-border-default bg-surface-elevated px-3 text-sm text-text-primary"
            >
              <option value="">
                {branches.length === 0 ? "لا توجد فروع مسجلة بعد" : "— اختر الفرع —"}
              </option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.nameAr}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-xs font-semibold text-text-secondary">
            <span>اختر القسم (مربوط بالـ QR على الخادم)</span>
            <select
              value={departmentId}
              onChange={(e) => {
                onDepartmentChange(e.target.value);
                setNonce((n) => n + 1);
                setSecondsLeft(QR_ROTATION_SECONDS);
              }}
              disabled={departments.length === 0}
              className="h-10 w-full rounded-xl border border-border-default bg-surface-elevated px-3 text-sm text-text-primary disabled:opacity-60"
            >
              <option value="">
                {departments.length === 0 ? "لا توجد أقسام مُنشأة بعد" : "— اختر القسم —"}
              </option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nameAr}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {/* Action Type Toggle (shown only when both CHECK_IN and CHECK_OUT are allowed) */}
      {allowedActions.length > 1 ? (
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-surface-secondary p-1">
          <button
            type="button"
            onClick={() => {
              onActionTypeChange("CHECK_IN");
              setNonce((n) => n + 1);
            }}
            className={`rounded-lg py-2 text-xs font-bold transition-colors cursor-pointer ${
              actionType === "CHECK_IN"
                ? "bg-primary text-text-on-accent shadow-xs"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            تسجيل الحضور (10:30 – 11:15)
          </button>
          <button
            type="button"
            onClick={() => {
              onActionTypeChange("CHECK_OUT");
              setNonce((n) => n + 1);
            }}
            className={`rounded-lg py-2 text-xs font-bold transition-colors cursor-pointer ${
              actionType === "CHECK_OUT"
                ? "bg-secondary text-text-on-accent shadow-xs"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            تسجيل الانصراف (من 8:00 م)
          </button>
        </div>
      ) : null}

      {/* QR Code Display or Locked Time Window State */}
      {!branchId || !departmentId ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border-strong bg-surface-secondary p-8 text-center">
          <QrCode size={24} className="text-text-muted" />
          <div className="text-sm font-semibold text-text-primary">
            اختر الفرع والقسم لعرض رمز QR
          </div>
          <p className="text-xs text-text-secondary">
            سيتم إصدار رمز QR مربوط بالفرع والقسم المختارين تلقائياً.
          </p>
        </div>
      ) : windowCheck.open ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-primary-border bg-surface-secondary p-5 text-center">
          <div className="flex w-full items-center justify-between text-xs">
            <Badge variant="primary">
              <ShieldCheck size={12} />
              <span>رمز مشفّر مربوط بالقسم</span>
            </Badge>
            <span className="font-mono text-xs font-bold text-secondary">
              يتجدد خلال {secondsLeft}ث
            </span>
          </div>

          {/* White QR Frame for crisp camera scanning in both Dark & Light mode */}
          <div className="rounded-2xl bg-white p-3.5 shadow-md ring-1 ring-border-default">
            <svg
              width={189}
              height={189}
              viewBox={`0 0 ${matrix.length} ${matrix.length}`}
              role="img"
              aria-label={`QR ${actionType} للقسم المحدد`}
            >
              <rect
                width={matrix.length}
                height={matrix.length}
                fill="#ffffff"
              />
              {matrix.map((row, r) =>
                row.map((on, c) =>
                  on ? (
                    <rect
                      key={`${r}-${c}`}
                      x={c}
                      y={r}
                      width="1"
                      height="1"
                      fill="#151c27"
                    />
                  ) : null,
                ),
              )}
            </svg>
          </div>

          <div className="space-y-1">
            <div className="font-mono text-[11px] text-text-muted" dir="ltr">
              {token.tokenId}
            </div>
            <p className="text-xs text-text-secondary">{windowCheck.reasonAr}</p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border-strong bg-surface-secondary p-8 text-center">
          <div className="grid size-12 place-items-center rounded-2xl bg-warning-soft text-warning">
            <Lock size={22} />
          </div>
          <div className="text-sm font-bold text-text-primary">
            {actionType === "CHECK_OUT"
              ? "رمز الانصراف غير متاح قبل الساعة 8:00 مساءً"
              : "نافذة رمز الحضور مغلقة حالياً"}
          </div>
          <p className="max-w-sm text-xs leading-relaxed text-text-secondary">
            {windowCheck.reasonAr}
          </p>
          <Badge variant="warning">
            <QrCode size={12} />
            <span>محمي بتوقيت الخادم</span>
          </Badge>
        </div>
      )}
    </div>
  );
}
