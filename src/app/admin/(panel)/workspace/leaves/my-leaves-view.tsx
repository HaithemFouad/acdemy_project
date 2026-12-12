"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { Calendar, CheckCircle2, Plane, Send } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { hrApiFetch } from "@/services/hr-api";

type LeaveType =
  | "regular"
  | "casual"
  | "sick"
  | "unpaid"
  | "annual"
  | "emergency";

interface MyLeaveBalance {
  leaveType: LeaveType;
  entitled: number;
  used: number;
  carriedOver?: number;
  remaining: number;
}

interface MyLeaveRequestItem {
  id: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  days: number;
  status: "pending" | "approved" | "rejected" | "cancelled";
  reason?: string;
  decidedBy?: string;
}

const LEAVE_LABELS: Record<LeaveType, string> = {
  regular: "اعتيادية",
  casual: "عارضة",
  sick: "مرضية",
  unpaid: "بدون راتب",
  annual: "سنوية (تاريخي)",
  emergency: "طارئة (تاريخي)",
};

const REQUESTABLE_TYPES: LeaveType[] = ["regular", "casual", "sick", "unpaid"];

const STATUS_META: Record<
  MyLeaveRequestItem["status"],
  { label: string; dotClass: string }
> = {
  pending: { label: "قيد المراجعة", dotClass: "bg-amber-500" },
  approved: { label: "معتمدة", dotClass: "bg-emerald-500" },
  rejected: { label: "مرفوضة", dotClass: "bg-rose-500" },
  cancelled: { label: "ملغاة", dotClass: "bg-slate-400" },
};

function getCairoToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
  }).format(new Date());
}

export function MyLeavesView() {
  const [requests, setRequests] = useState<MyLeaveRequestItem[]>([]);
  const [balances, setBalances] = useState<MyLeaveBalance[]>([]);
  const [loading, setLoading] = useState(true);

  const [leaveType, setLeaveType] = useState<LeaveType>("regular");
  const [startDate, setStartDate] = useState<string>(() => getCairoToday());
  const [endDate, setEndDate] = useState<string>(() => getCairoToday());
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const loadLeaves = useCallback(async () => {
    const res = await hrApiFetch<{
      requests: MyLeaveRequestItem[];
      balances: MyLeaveBalance[];
    }>("/leaves/my");
    setRequests(res.requests ?? []);
    setBalances(res.balances ?? []);
  }, []);

  useEffect(() => {
    let active = true;
    loadLeaves()
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadLeaves]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isPending) return;
    setNotice(null);

    startTransition(async () => {
      try {
        await hrApiFetch("/leaves/my", {
          method: "POST",
          body: JSON.stringify({
            leaveType,
            startDate,
            endDate,
            reason: reason.trim(),
          }),
        });
        await loadLeaves();
        setReason("");
        setNotice("تم إرسال طلب الإجازة بنجاح للموارد البشرية");
      } catch (err) {
        setNotice(
          err instanceof Error ? err.message : "تعذر إرسال طلب الإجازة",
        );
      }
    });
  };

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-56 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-semibold text-text-primary">
          طلبات الإجازة
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          رصيد الإجازات المتاح وتقديم طلبات الإجازة ومتابعة قرار الموارد البشرية
        </p>
      </header>

      {/* Balances */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {balances.map((b) => (
          <div
            key={b.leaveType}
            className="rounded-2xl border border-border-subtle bg-surface p-5"
          >
            <div className="text-xs text-text-muted">
              رصيد الإجازة {LEAVE_LABELS[b.leaveType]}
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-semibold text-text-primary">
                {b.remaining}
              </span>
              <span className="text-xs text-text-secondary">
                متبقي من أصل {b.entitled} يوم
              </span>
            </div>
          </div>
        ))}
      </section>

      {notice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-border-subtle bg-surface-elevated px-4 py-3 text-sm font-medium text-text-primary"
        >
          <CheckCircle2
            size={16}
            strokeWidth={1.5}
            className="shrink-0 text-emerald-600"
          />
          <span>{notice}</span>
        </div>
      ) : null}

      {/* New Leave Request Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-border-subtle bg-surface p-6"
      >
        <div className="flex items-center gap-2 border-b border-border-subtle pb-3">
          <Plane size={18} strokeWidth={1.5} className="text-text-secondary" />
          <h2 className="text-base font-semibold text-text-primary">
            تقديم طلب إجازة جديد
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="space-y-1.5 text-xs font-medium text-text-secondary">
            <span>نوع الإجازة</span>
            <select
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value as LeaveType)}
              className="h-10 w-full rounded-xl border border-border-default bg-surface-elevated px-3 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              {REQUESTABLE_TYPES.map((k) => (
                <option key={k} value={k}>
                  {LEAVE_LABELS[k]}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-xs font-medium text-text-secondary">
            <span className="flex items-center gap-1.5">
              <Calendar size={14} strokeWidth={1.5} />
              <span>من تاريخ</span>
            </span>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-10 w-full rounded-xl border border-border-default bg-surface-elevated px-3 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </label>

          <label className="space-y-1.5 text-xs font-medium text-text-secondary">
            <span className="flex items-center gap-1.5">
              <Calendar size={14} strokeWidth={1.5} />
              <span>إلى تاريخ</span>
            </span>
            <input
              type="date"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-10 w-full rounded-xl border border-border-default bg-surface-elevated px-3 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </label>
        </div>

        <label className="block space-y-1.5 text-xs font-medium text-text-secondary">
          <span>سبب الإجازة</span>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="اذكر سبب الإجازة (اختياري)"
            className="w-full rounded-xl border border-border-default bg-surface-elevated p-3 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-text-on-accent transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <Send size={16} strokeWidth={1.5} />
            <span>{isPending ? "جارٍ الإرسال" : "إرسال طلب الإجازة"}</span>
          </button>
        </div>
      </form>

      {/* Requests History */}
      <section className="rounded-2xl border border-border-subtle bg-surface p-6">
        <h2 className="mb-4 text-base font-semibold text-text-primary">
          سجل طلبات الإجازة ({requests.length})
        </h2>

        {requests.length === 0 ? (
          <p className="py-6 text-center text-sm text-text-secondary">
            لا توجد طلبات إجازة مسجلة حتى الآن
          </p>
        ) : (
          <div className="space-y-3">
            {requests.map((req) => {
              const meta = STATUS_META[req.status];
              return (
                <div
                  key={req.id}
                  className="rounded-xl border border-border-subtle bg-surface-elevated p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-3 text-xs text-text-secondary">
                      <span className="font-semibold text-text-primary">
                        إجازة {LEAVE_LABELS[req.leaveType]}
                      </span>
                      <span className="font-mono">
                        {req.startDate} → {req.endDate}
                      </span>
                      <span>({req.days} يوم)</span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle px-2.5 py-0.5 text-xs font-medium text-text-primary">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`}
                      />
                      <span>{meta.label}</span>
                    </span>
                  </div>
                  {req.reason ? (
                    <p className="mt-2 text-sm text-text-primary">
                      {req.reason}
                    </p>
                  ) : null}
                  {req.decidedBy ? (
                    <div className="mt-2 text-xs text-text-muted">
                      القرار بواسطة: {req.decidedBy}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
