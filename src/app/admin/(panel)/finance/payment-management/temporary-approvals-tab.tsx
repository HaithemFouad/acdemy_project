"use client";
// app/admin/(panel)/finance/payment-management/temporary-approvals-tab.tsx
// تبويب "الموافقات المؤقتة" داخل صفحة إدارة المدفوعات (Frontend فقط - بيانات تجريبية محلية).
// القواعد: الموافقة المؤقتة مرتبطة بالمدفوعة الأصلية ولا تغيّر حالتها، ولا اعتماد تلقائي عند الانتهاء.

import { useMemo, useState } from "react";
import {
  AlarmClock,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  History,
  Hourglass,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  INITIAL_TEMPORARY_APPROVALS,
  TEMP_APPROVAL_EXTENSION_REASONS,
  TEMP_APPROVAL_GRANT_REASONS,
  type PaymentRecordRow,
  type TemporaryApprovalLogEntry,
  type TemporaryApprovalRecord,
} from "./data";

const HOUR = 3_600_000;
// وقت مرجعي ثابت للبيانات التجريبية (11 نوفمبر 2026 - 19:55)
const NOW_MS = new Date(2026, 10, 11, 19, 55).getTime();
const EXPIRING_SOON_THRESHOLD_HOURS = 6;
const MONTHS = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
];

const pad = (n: number) => String(n).padStart(2, "0");
const formatDateTime = (ms: number) => {
  const d = new Date(ms);
  return `${pad(d.getDate())} ${MONTHS[d.getMonth()]} ${d.getFullYear()} - ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const formatRemaining = (hours: number) => {
  if (hours <= 0) return "انتهت المهلة";
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (h === 0) return `متبقي ${m} دقيقة`;
  return m > 0 ? `متبقي ${h} ساعة و ${m} دقيقة` : `متبقي ${h} ساعة`;
};

type Row = TemporaryApprovalRecord & { expiresAtMs: number };
type FilterKey = "all" | "active" | "expiring_soon" | "expired";

const statusOf = (r: Row) => {
  const remaining = (r.expiresAtMs - NOW_MS) / HOUR;
  if (remaining <= 0) return "expired" as const;
  if (remaining <= EXPIRING_SOON_THRESHOLD_HOURS) return "expiring_soon" as const;
  return "active" as const;
};

const ACCOUNTANT = "أ. كريم الشافعي";

export { statusOf as temporaryApprovalStatusOf, formatDateTime as formatTemporaryDateTime };
export type TemporaryApprovalRow = Row;

/** حالة الموافقات المؤقتة (مرفوعة للصفحة الأب حتى يستخدمها الفورم الموحد وتبويب الموافقات معاً) */
export function useTemporaryApprovals() {
  const [rows, setRows] = useState<Row[]>(() =>
    INITIAL_TEMPORARY_APPROVALS.map((r) => ({
      ...r,
      expiresAtMs: NOW_MS + r.remainingHours * HOUR,
    })),
  );
  const [globalLog, setGlobalLog] = useState<
    (TemporaryApprovalLogEntry & { approvalCode: string; paymentCode: string })[]
  >(() =>
    INITIAL_TEMPORARY_APPROVALS.flatMap((r) =>
      r.history.map((h) => ({ ...h, approvalCode: r.code, paymentCode: r.paymentCode })),
    ).reverse(),
  );

  const grant = (pay: PaymentRecordRow, reason: string) => {
    const expiresAtMs = NOW_MS + 48 * HOUR;
    const code = `TMP-2026-${400 + rows.length + 1}`;
    const entry: TemporaryApprovalLogEntry = {
      id: `log-${Date.now()}`,
      actionType: "grant",
      actionTitle: "منح موافقة مؤقتة أساسية (48 ساعة)",
      durationAddedHours: 48,
      timestampLabel: formatDateTime(NOW_MS),
      accountantName: ACCOUNTANT,
      reason,
      newExpiresAtLabel: formatDateTime(expiresAtMs),
    };
    const rec: Row = {
      id: `tmp-${Date.now()}`,
      code,
      paymentId: pay.id,
      paymentCode: pay.code,
      studentName: pay.studentName,
      studentCodeAndGrade: pay.studentCodeAndGrade,
      parentName: pay.parentName,
      parentPhone: pay.parentFullPhone,
      subscriptionCode: pay.subscriptionCode,
      subscriptionTitle: pay.subscriptionTitle,
      requiredAmount: pay.requiredAmount,
      paidAmount: pay.paidAmount,
      currency: pay.currency,
      baseDurationHours: 48,
      totalGrantedHours: 48,
      extensionsCount: 0,
      grantedAtLabel: formatDateTime(NOW_MS),
      expiresAtLabel: formatDateTime(expiresAtMs),
      remainingHours: 48,
      remainingText: formatRemaining(48),
      tempStatus: "active",
      grantedBy: ACCOUNTANT,
      grantReason: reason,
      history: [entry],
      expiresAtMs,
    };
    setRows((prev) => [rec, ...prev]);
    setGlobalLog((prev) => [{ ...entry, approvalCode: code, paymentCode: pay.code }, ...prev]);
  };

  const extend = (target: Row, hours: 24 | 48, reason: string) => {
    const base = Math.max(target.expiresAtMs, NOW_MS);
    const newExpires = base + hours * HOUR;
    const entry: TemporaryApprovalLogEntry = {
      id: `log-${Date.now()}`,
      actionType: "extend",
      actionTitle: `تمديد الموافقة المؤقتة (+${hours} ساعة)`,
      durationAddedHours: hours,
      timestampLabel: formatDateTime(NOW_MS),
      accountantName: ACCOUNTANT,
      reason,
      newExpiresAtLabel: formatDateTime(newExpires),
    };
    setRows((prev) =>
      prev.map((r) =>
        r.id === target.id
          ? {
              ...r,
              expiresAtMs: newExpires,
              expiresAtLabel: formatDateTime(newExpires),
              totalGrantedHours: r.totalGrantedHours + hours,
              extensionsCount: r.extensionsCount + 1,
              latestExtensionReason: reason,
              history: [...r.history, entry],
            }
          : r,
      ),
    );
    setGlobalLog((prev) => [{ ...entry, approvalCode: target.code, paymentCode: target.paymentCode }, ...prev]);
  };

  return { rows, globalLog, grant, extend };
}

export function TemporaryApprovalsTab({
  payments,
  store,
  onViewPayment,
  showToast,
}: {
  payments: PaymentRecordRow[];
  store: ReturnType<typeof useTemporaryApprovals>;
  onViewPayment: (paymentId: string) => void;
  showToast: (msg: string) => void;
}) {
  const { rows, globalLog } = store;

  const [filter, setFilter] = useState<FilterKey>("all");
  const [query, setQuery] = useState("");

  // Grant modal
  const [grantOpen, setGrantOpen] = useState(false);
  const [grantPaymentId, setGrantPaymentId] = useState("");
  const [grantReason, setGrantReason] = useState<string>(TEMP_APPROVAL_GRANT_REASONS[0]);
  const [grantNotes, setGrantNotes] = useState("");

  // Extend modal
  const [extendTarget, setExtendTarget] = useState<Row | null>(null);
  const [extendHours, setExtendHours] = useState<24 | 48>(24);
  const [extendReason, setExtendReason] = useState("");
  const [extendNotes, setExtendNotes] = useState("");
  const [extendError, setExtendError] = useState(false);

  // History modal
  const [historyTarget, setHistoryTarget] = useState<Row | null>(null);

  // المدفوعات المناسبة للمنح: بانتظار المراجعة وليس لها موافقة سارية
  const eligiblePayments = useMemo(
    () =>
      payments.filter(
        (p) =>
          p.status === "pending" &&
          !rows.some((r) => r.paymentId === p.id && statusOf(r) !== "expired"),
      ),
    [payments, rows],
  );

  const counts = useMemo(() => {
    const c = { active: 0, expiring_soon: 0, expired: 0, extensions: 0 };
    rows.forEach((r) => {
      c[statusOf(r)] += 1;
      c.extensions += r.extensionsCount;
    });
    return c;
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter !== "all" && statusOf(r) !== filter) return false;
      if (q) {
        const hay = `${r.code} ${r.paymentCode} ${r.studentName} ${r.parentName} ${r.subscriptionCode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, filter, query]);

  const expiringRows = rows.filter((r) => statusOf(r) === "expiring_soon");

  const openGrant = () => {
    setGrantPaymentId(eligiblePayments[0]?.id ?? "");
    setGrantReason(TEMP_APPROVAL_GRANT_REASONS[0]);
    setGrantNotes("");
    setGrantOpen(true);
  };

  const handleGrant = () => {
    const pay = payments.find((p) => p.id === grantPaymentId);
    if (!pay) return;
    const reason = grantNotes.trim() ? `${grantReason} - ${grantNotes.trim()}` : grantReason;
    store.grant(pay, reason);
    setGrantOpen(false);
    showToast(`تم منح موافقة مؤقتة (48 ساعة) للمدفوعة ${pay.code} — المدفوعة ما زالت بانتظار الاعتماد النهائي`);
  };
  const openExtend = (r: Row) => {
    setExtendTarget(r);
    setExtendHours(24);
    setExtendReason("");
    setExtendNotes("");
    setExtendError(false);
  };

  const handleExtend = () => {
    if (!extendTarget) return;
    if (!extendReason) {
      setExtendError(true);
      return;
    }
    const reason = extendNotes.trim() ? `${extendReason} - ${extendNotes.trim()}` : extendReason;
    store.extend(extendTarget, extendHours, reason);
    showToast(`تم تمديد الموافقة ${extendTarget.code} لمدة ${extendHours} ساعة وتوثيق السبب في السجل`);
    setExtendTarget(null);
  };
  const badge = (r: Row) => {
    const s = statusOf(r);
    if (s === "active")
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-hr-tertiary-fixed/40 px-3 py-1 text-label-sm font-semibold text-hr-tertiary">
          <CheckCircle2 size={14} /> سارية
        </span>
      );
    if (s === "expiring_soon")
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-3 py-1 text-label-sm font-semibold text-warning">
          <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" /> تنتهي قريباً
        </span>
      );
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-hr-error-container px-3 py-1 text-label-sm font-semibold text-hr-error">
        <AlertTriangle size={14} /> منتهية
      </span>
    );
  };

  const selectedGrantPayment = payments.find((p) => p.id === grantPaymentId);
  const filterPills: { key: FilterKey; label: string; count: number }[] = [
    { key: "all", label: "جميع الموافقات", count: rows.length },
    { key: "active", label: "سارية", count: counts.active },
    { key: "expiring_soon", label: "تنتهي قريباً", count: counts.expiring_soon },
    { key: "expired", label: "منتهية", count: counts.expired },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Rules banner */}
      <div className="flex items-start gap-3 rounded-2xl bg-hr-surface-container-low p-4 shadow-xs">
        <ShieldCheck size={20} className="mt-0.5 shrink-0 text-hr-primary" />
        <p className="text-body-sm text-hr-on-surface-variant">
          الموافقة المؤقتة مرتبطة بالمدفوعة الأصلية، ومدتها الأساسية <strong className="text-hr-on-surface">48 ساعة</strong>.
          منحها <strong className="text-hr-on-surface">لا يعني اعتماد المدفوعة نهائياً</strong> ولا تتغير حالة المدفوعة،
          كما <strong className="text-hr-on-surface">لا يتم الاعتماد تلقائياً</strong> عند انتهاء المدة.
        </p>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "موافقات سارية", value: counts.active, icon: <CheckCircle2 size={22} />, box: "bg-hr-tertiary-fixed/30 text-hr-tertiary", val: "text-hr-tertiary" },
          { label: "تنتهي خلال 6 ساعات", value: counts.expiring_soon, icon: <AlarmClock size={22} />, box: "bg-warning-soft text-warning", val: "text-warning" },
          { label: "موافقات منتهية", value: counts.expired, icon: <Hourglass size={22} />, box: "bg-hr-error-container/40 text-hr-error", val: "text-hr-error" },
          { label: "إجمالي التمديدات", value: counts.extensions, icon: <RefreshCw size={22} />, box: "bg-hr-surface-container text-hr-primary", val: "text-hr-on-surface" },
        ].map((k) => (
          <div key={k.label} className="flex items-center justify-between rounded-2xl bg-hr-surface-container-lowest p-6 shadow-xs">
            <div className="flex flex-col">
              <span className="text-label-md text-hr-on-surface-variant">{k.label}</span>
              <span className={`text-display-xl font-bold ${k.val}`}>{k.value}</span>
            </div>
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${k.box}`}>{k.icon}</div>
          </div>
        ))}
      </div>

      {/* Expiring soon alert */}
      {expiringRows.length > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl border border-amber-200 bg-warning-soft p-4">
          <span className="flex items-center gap-1.5 text-label-lg font-bold text-warning">
            <AlarmClock size={18} /> موافقات اقترب موعد انتهائها ({expiringRows.length})
          </span>
          <div className="flex flex-col gap-2">
            {expiringRows.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-hr-surface-container-low/70 px-3 py-2">
                <span className="text-body-sm text-hr-on-surface">
                  <strong>{r.studentName}</strong> • {r.paymentCode} • ينتهي {r.expiresAtLabel}{" "}
                  <span className="font-semibold text-warning">({formatRemaining((r.expiresAtMs - NOW_MS) / HOUR)})</span>
                </span>
                <button
                  type="button"
                  onClick={() => openExtend(r)}
                  className="flex items-center gap-1 rounded-lg bg-hr-secondary-fixed px-3 py-1 text-label-sm font-semibold text-hr-secondary hover:bg-hr-secondary-fixed/70"
                >
                  <RefreshCw size={14} /> تمديد
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-col gap-4 rounded-2xl bg-hr-surface-container-lowest p-4 shadow-xs">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div className="flex flex-1 items-center rounded-xl bg-hr-surface-container-low px-4 py-2">
            <Search size={20} className="ml-2 text-hr-outline" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث برقم الموافقة (TMP-...)، رقم المدفوعة، الطالب أو ولي الأمر..."
              className="w-full bg-transparent text-body-md text-hr-on-surface placeholder:text-hr-outline focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={openGrant}
            disabled={eligiblePayments.length === 0}
            title={eligiblePayments.length === 0 ? "لا توجد مدفوعات بانتظار المراجعة مناسبة للمنح" : undefined}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-hr-primary px-4 py-2 text-label-lg font-semibold text-hr-on-primary shadow-xs transition-all hover:bg-hr-primary-container disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={18} /> منح موافقة مؤقتة
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {filterPills.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setFilter(p.key)}
              className={`flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-label-md transition-colors ${
                filter === p.key
                  ? "bg-hr-primary text-hr-on-primary shadow-xs"
                  : "bg-hr-surface-container-low text-hr-on-surface hover:bg-hr-surface-container"
              }`}
            >
              <span>{p.label}</span>
              <span className={`rounded-md px-1.5 py-0.5 text-label-sm ${filter === p.key ? "bg-hr-surface-container-low/20" : "bg-hr-surface-container text-hr-on-surface-variant"}`}>
                {p.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl bg-hr-surface-container-lowest shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-right">
            <thead>
              <tr className="select-none bg-hr-surface-container-low text-label-md text-hr-on-surface-variant">
                {["رقم الموافقة", "المدفوعة الأصلية", "الطالب", "ولي الأمر", "المبلغ", "تاريخ المنح", "وقت الانتهاء", "المتبقي", "التمديدات", "الحالة", "الإجراءات"].map((h) => (
                  <th key={h} className="px-4 py-4 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-hr-surface-container-high/60 text-body-sm">
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={11} className="px-4 py-10 text-center text-hr-on-surface-variant">لا توجد موافقات مؤقتة مطابقة</td>
                </tr>
              )}
              {filtered.map((r) => {
                const s = statusOf(r);
                const linked = payments.find((p) => p.id === r.paymentId);
                return (
                  <tr key={r.id} className={s === "expiring_soon" ? "bg-warning-soft/40" : s === "expired" ? "bg-hr-error-container/10" : ""}>
                    <td className="px-4 py-4 text-label-md font-semibold text-hr-primary">{r.code}</td>
                    <td className="px-4 py-4">
                      <div className="flex flex-col">
                        <span className="text-label-md font-semibold text-hr-on-surface">{r.paymentCode}</span>
                        <span className="text-label-sm text-hr-on-surface-variant">
                          {linked
                            ? linked.status === "pending" ? "بانتظار المراجعة" : linked.status === "approved" ? "معتمدة" : "مرفوضة"
                            : "غير ظاهرة في الصفحة الحالية"}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-col">
                        <span className="text-label-md font-semibold text-hr-on-surface">{r.studentName}</span>
                        <span className="text-label-sm text-hr-on-surface-variant">{r.studentCodeAndGrade}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 font-medium text-hr-on-surface">{r.parentName}</td>
                    <td className="px-4 py-4">
                      <div className="flex flex-col">
                        <span className="font-medium text-hr-on-surface">{r.paidAmount.toLocaleString("en-US")} / {r.requiredAmount.toLocaleString("en-US")} {r.currency}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-label-sm text-hr-on-surface-variant">{r.grantedAtLabel}</td>
                    <td className="px-4 py-4 font-medium text-hr-on-surface">
                      <span className="flex items-center gap-1"><Clock size={14} className="text-hr-outline" />{formatDateTime(r.expiresAtMs)}</span>
                    </td>
                    <td className={`px-4 py-4 text-label-md font-semibold ${s === "expired" ? "text-hr-error" : s === "expiring_soon" ? "text-warning" : "text-hr-tertiary"}`}>
                      {formatRemaining((r.expiresAtMs - NOW_MS) / HOUR)}
                    </td>
                    <td className="px-4 py-4 text-center font-semibold text-hr-on-surface">{r.extensionsCount}</td>
                    <td className="px-4 py-4">{badge(r)}</td>
                    <td className="px-4 py-4">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => openExtend(r)}
                          className="flex items-center gap-1 rounded-lg bg-hr-secondary-fixed px-2.5 py-1 text-label-sm font-semibold text-hr-secondary transition-colors hover:bg-hr-secondary-fixed/70"
                        >
                          <RefreshCw size={14} /> تمديد
                        </button>
                        <button
                          type="button"
                          onClick={() => setHistoryTarget(r)}
                          title="سجل الموافقة والتمديدات"
                          className="rounded-lg p-1.5 text-hr-on-surface-variant transition-colors hover:bg-hr-surface-container hover:text-hr-primary"
                        >
                          <History size={18} />
                        </button>
                        <button
                          type="button"
                          disabled={!linked}
                          onClick={() => onViewPayment(r.paymentId)}
                          title="عرض المدفوعة الأصلية"
                          className="rounded-lg p-1.5 text-hr-on-surface-variant transition-colors hover:bg-hr-surface-container hover:text-hr-primary disabled:opacity-40"
                        >
                          <Eye size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Global log */}
      <div className="rounded-2xl bg-hr-surface-container-lowest p-6 shadow-xs">
        <h3 className="mb-4 flex items-center gap-2 text-headline-sm font-semibold text-hr-on-surface">
          <History size={20} className="text-hr-primary" /> سجل الموافقات والتمديدات
        </h3>
        <ol className="flex flex-col gap-3">
          {globalLog.map((e) => (
            <li key={e.id} className="flex gap-3 rounded-xl bg-hr-surface-container-low p-3">
              <span
                className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                  e.actionType === "grant" ? "bg-hr-tertiary" : e.actionType === "extend" ? "bg-hr-secondary" : "bg-hr-error"
                }`}
              />
              <div className="flex flex-1 flex-col gap-0.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-label-md font-bold text-hr-on-surface">
                    {e.actionTitle} • {e.approvalCode} ({e.paymentCode})
                  </span>
                  <span className="text-label-sm text-hr-on-surface-variant">{e.timestampLabel}</span>
                </div>
                <span className="text-body-sm text-hr-on-surface-variant">بواسطة: {e.accountantName}</span>
                <span className="text-body-sm text-hr-on-surface">السبب: {e.reason}</span>
                {e.actionType !== "expire" && (
                  <span className="text-label-sm text-hr-on-surface-variant">وقت الانتهاء الجديد: {e.newExpiresAtLabel}</span>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>

      {/* Grant modal */}
      {grantOpen && (
        <div role="dialog" aria-modal="true" onClick={() => setGrantOpen(false)} className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
          <div onClick={(e) => e.stopPropagation()} className="flex w-full max-w-lg flex-col gap-4 rounded-3xl border border-hr-surface-container-high bg-hr-surface-container-lowest p-8 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-hr-primary-fixed text-hr-primary"><Hourglass size={26} /></div>
              <button type="button" onClick={() => setGrantOpen(false)} className="rounded-lg p-1 text-hr-on-surface-variant hover:text-hr-on-surface"><X size={20} /></button>
            </div>
            <div>
              <h3 className="text-headline-sm font-bold text-hr-on-surface">منح موافقة مؤقتة (48 ساعة)</h3>
              <p className="mt-1 text-body-md text-hr-on-surface-variant">لا يؤدي المنح إلى اعتماد المدفوعة؛ تبقى بانتظار قرارك النهائي.</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-label-md font-semibold text-hr-on-surface">المدفوعة الأصلية*</label>
              <select value={grantPaymentId} onChange={(e) => setGrantPaymentId(e.target.value)} className="w-full rounded-xl bg-hr-surface-container-low px-4 py-2.5 text-body-md focus:outline-none focus:ring-2 focus:ring-hr-primary/30">
                {eligiblePayments.map((p) => (
                  <option key={p.id} value={p.id}>{p.code} — {p.studentName} ({p.requiredAmount.toLocaleString("en-US")} {p.currency})</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-label-md font-semibold text-hr-on-surface">سبب المنح*</label>
              <select value={grantReason} onChange={(e) => setGrantReason(e.target.value)} className="w-full rounded-xl bg-hr-surface-container-low px-4 py-2.5 text-body-md focus:outline-none focus:ring-2 focus:ring-hr-primary/30">
                {TEMP_APPROVAL_GRANT_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              <textarea rows={2} value={grantNotes} onChange={(e) => setGrantNotes(e.target.value)} placeholder="ملاحظات إضافية (اختياري)..." className="w-full resize-none rounded-xl bg-hr-surface-container-low p-3 text-body-md focus:outline-none focus:ring-2 focus:ring-hr-primary/30" />
            </div>
            <div className="space-y-1.5 rounded-2xl bg-hr-surface-container-low p-4 text-body-sm">
              <div className="flex justify-between"><span className="text-hr-on-surface-variant">المدة الأساسية:</span><span className="font-bold text-hr-on-surface">48 ساعة</span></div>
              <div className="flex justify-between"><span className="text-hr-on-surface-variant">وقت انتهاء الموافقة:</span><span className="font-bold text-hr-on-surface">{formatDateTime(NOW_MS + 48 * HOUR)}</span></div>
              {selectedGrantPayment && (
                <div className="flex justify-between"><span className="text-hr-on-surface-variant">حالة المدفوعة بعد المنح:</span><span className="font-bold text-warning">بانتظار المراجعة (دون تغيير)</span></div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setGrantOpen(false)} className="flex-1 rounded-xl bg-hr-surface-container py-2.5 text-label-lg font-semibold text-hr-on-surface hover:bg-hr-surface-container-high">إلغاء</button>
              <button type="button" onClick={handleGrant} disabled={!grantPaymentId} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-hr-primary py-2.5 text-label-lg font-bold text-hr-on-primary shadow-md hover:bg-hr-primary-container disabled:opacity-50">
                <Plus size={18} /> تأكيد المنح
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Extend modal */}
      {extendTarget && (
        <div role="dialog" aria-modal="true" onClick={() => setExtendTarget(null)} className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
          <div onClick={(e) => e.stopPropagation()} className="flex w-full max-w-lg flex-col gap-4 rounded-3xl border border-hr-surface-container-high bg-hr-surface-container-lowest p-8 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-hr-secondary-fixed text-hr-secondary"><RefreshCw size={26} /></div>
              <button type="button" onClick={() => setExtendTarget(null)} className="rounded-lg p-1 text-hr-on-surface-variant hover:text-hr-on-surface"><X size={20} /></button>
            </div>
            <div>
              <h3 className="text-headline-sm font-bold text-hr-on-surface">تمديد الموافقة المؤقتة ({extendTarget.code})</h3>
              <p className="mt-1 text-body-md text-hr-on-surface-variant">{extendTarget.studentName} • {extendTarget.paymentCode} • ينتهي حالياً {formatDateTime(extendTarget.expiresAtMs)}</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-label-md font-semibold text-hr-on-surface">مدة التمديد*</label>
              <div className="grid grid-cols-2 gap-2">
                {([24, 48] as const).map((h) => (
                  <button key={h} type="button" onClick={() => setExtendHours(h)} className={`rounded-xl py-2.5 text-label-lg font-bold transition-colors ${extendHours === h ? "bg-hr-primary text-hr-on-primary shadow-xs" : "bg-hr-surface-container-low text-hr-on-surface hover:bg-hr-surface-container"}`}>
                    {h} ساعة
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-label-md font-semibold text-hr-on-surface">سبب التمديد (إلزامي)*</label>
              <select
                value={extendReason}
                onChange={(e) => { setExtendReason(e.target.value); setExtendError(false); }}
                className={`w-full rounded-xl bg-hr-surface-container-low px-4 py-2.5 text-body-md focus:outline-none focus:ring-2 ${extendError ? "ring-2 ring-hr-error" : "focus:ring-hr-primary/30"}`}
              >
                <option value="">— اختر سبب التمديد —</option>
                {TEMP_APPROVAL_EXTENSION_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              {extendError && <span className="text-label-sm font-semibold text-hr-error">يجب تسجيل سبب التمديد قبل المتابعة.</span>}
              <textarea rows={2} value={extendNotes} onChange={(e) => setExtendNotes(e.target.value)} placeholder="ملاحظات إضافية (اختياري)..." className="w-full resize-none rounded-xl bg-hr-surface-container-low p-3 text-body-md focus:outline-none focus:ring-2 focus:ring-hr-primary/30" />
            </div>
            <div className="rounded-2xl bg-hr-surface-container-low p-4 text-body-sm">
              <div className="flex justify-between"><span className="text-hr-on-surface-variant">وقت الانتهاء الجديد:</span><span className="font-bold text-hr-on-surface">{formatDateTime(Math.max(extendTarget.expiresAtMs, NOW_MS) + extendHours * HOUR)}</span></div>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setExtendTarget(null)} className="flex-1 rounded-xl bg-hr-surface-container py-2.5 text-label-lg font-semibold text-hr-on-surface hover:bg-hr-surface-container-high">إلغاء</button>
              <button type="button" onClick={handleExtend} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-hr-primary py-2.5 text-label-lg font-bold text-hr-on-primary shadow-md hover:bg-hr-primary-container">
                <RefreshCw size={18} /> تأكيد التمديد
              </button>
            </div>
          </div>
        </div>
      )}

      {/* History modal */}
      {historyTarget && (
        <div role="dialog" aria-modal="true" onClick={() => setHistoryTarget(null)} className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
          <div onClick={(e) => e.stopPropagation()} className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-hr-surface-container-high bg-hr-surface-container-lowest shadow-2xl">
            <div className="flex items-center justify-between bg-hr-surface-container-low px-6 py-4">
              <h3 className="flex items-center gap-2 text-headline-sm font-bold text-hr-on-surface"><History size={20} className="text-hr-primary" />سجل {historyTarget.code}</h3>
              <button type="button" onClick={() => setHistoryTarget(null)} className="rounded-lg p-1 text-hr-on-surface-variant hover:text-hr-on-surface"><X size={20} /></button>
            </div>
            <div className="flex flex-col gap-3 overflow-y-auto p-6">
              {rows.find((r) => r.id === historyTarget.id)!.history.map((e) => (
                <div key={e.id} className="rounded-xl bg-hr-surface-container-low p-3 text-body-sm">
                  <div className="flex justify-between gap-2"><span className="font-bold text-hr-on-surface">{e.actionTitle}</span><span className="text-label-sm text-hr-on-surface-variant">{e.timestampLabel}</span></div>
                  <div className="text-hr-on-surface-variant">بواسطة: {e.accountantName}</div>
                  <div className="text-hr-on-surface">السبب: {e.reason}</div>
                  {e.actionType !== "expire" && <div className="text-label-sm text-hr-on-surface-variant">وقت الانتهاء الجديد: {e.newExpiresAtLabel}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
