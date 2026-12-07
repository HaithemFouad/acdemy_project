"use client";
// app/admin/people/dashboard/payroll/payroll-view.tsx
// Page content only. Sidebar + header live in the HR layout.
import { Fragment, useEffect, useState } from "react";
import {
  ChevronDown,
  CircleAlert,
  Download,
  FilterX,
  Lock,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { hrApiFetch } from "@/services/hr-api";
import {
  LINE_TYPES,
  PERIOD_STATUS,
  SOURCES,
  totals,
  type Period,
  type Snapshot,
} from "./data";

const num = "ar-EG-u-nu-latn";
const n = (v: number) => v.toLocaleString(num, { maximumFractionDigits: 2 });
const signed = (v: number) => (v > 0 ? "+" : v < 0 ? "-" : "") + n(Math.abs(v));
const fmtD = (d: string) =>
  new Intl.DateTimeFormat(num, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(d));
const TODAY = "2026-11-08";

const card =
  "rounded-2xl bg-hr-surface-container-lowest shadow-[0_4px_20px_-2px_rgba(109,58,240,0.06)]";
const field =
  "h-11 w-full rounded-xl bg-hr-surface-container-low px-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20";
const TABS = [
  ["all", "الكل"],
  ["employee", "الموظفين"],
  ["teacher", "المدرسون"],
] as const;

export function PayrollView({
  initialPeriods,
  snapshots,
}: {
  initialPeriods: Period[];
  snapshots: Snapshot[];
}) {
  const [periods, setPeriods] = useState(initialPeriods);
  const [periodId, setPeriodId] = useState(periods[0]?.id ?? "");
  const currencies = [...new Set(snapshots.map((s) => s.currency))];
  const [cur, setCur] = useState(currencies[0] ?? "EGP");
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("all");
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    setPeriods(initialPeriods);
    if (initialPeriods[0]?.id && !periodId) {
      setPeriodId(initialPeriods[0].id);
    }
  }, [initialPeriods, periodId]);

  const period = periods.find((p) => p.id === periodId) ?? periods[0];
  if (!period) {
    return (
      <div className="p-8 text-body-md text-hr-on-surface-variant">
        لا توجد فترات رواتب متاحة حالياً.
      </div>
    );
  }
  const inPeriod = snapshots
    .filter((s) => s.periodId === periodId && s.currency === cur)
    .map((s) => ({ s, t: totals(s.lines) }));
  const departments = [
    ...new Set(inPeriod.map(({ s }) => s.person.department)),
  ];
  const visible = inPeriod
    .filter(
      ({ s }) =>
        (tab === "all" || s.person.kind === tab) &&
        (!dept || s.person.department === dept),
    )
    .filter(
      ({ s }) =>
        !q ||
        s.person.name.includes(q) ||
        s.person.code.toLowerCase().includes(q.toLowerCase()),
    );

  const sumOf = (
    k: "gross" | "bonuses" | "deductions" | "leaveEffect" | "net",
  ) => inPeriod.reduce((a, { t }) => a + t[k], 0);
  const teachersGross = inPeriod
    .filter(({ s }) => s.person.kind === "teacher")
    .reduce((a, { t }) => a + t.gross, 0);
  const negative = inPeriod.filter(({ t }) => t.net <= 0);
  const draft = period.status === "draft";

  const approve = async () => {
    try {
      const res = await hrApiFetch<{ period: Period }>(
        `/payroll/periods/${encodeURIComponent(period.id)}/approve`,
        { method: "PATCH", body: JSON.stringify({}) },
      );
      if (res.period) {
        setPeriods((ps) =>
          ps.map((p) => (p.id === period.id ? res.period : p)),
        );
      }
      setConfirm(false);
    } catch {
      setConfirm(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 p-8">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-headline-lg text-hr-on-surface">المرتبات</h1>
            <select
              aria-label="فترة الرواتب"
              value={periodId}
              onChange={(e) => {
                setPeriodId(e.target.value);
                setOpen(null);
              }}
              className="h-9 rounded-full bg-hr-primary-fixed px-4 text-label-md font-bold text-hr-on-primary-fixed focus:outline-none"
            >
              {periods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <span
              className={`rounded-full px-3 py-1 text-label-sm font-bold ${draft ? "bg-hr-surface-container text-hr-on-surface-variant" : "bg-hr-tertiary-fixed text-hr-on-tertiary-fixed"}`}
            >
              {PERIOD_STATUS[period.status]}
            </span>
            {currencies.length > 1 && (
              <select
                aria-label="العملة"
                value={cur}
                onChange={(e) => setCur(e.target.value)}
                className="h-9 rounded-full bg-hr-surface-container px-4 text-label-md font-bold focus:outline-none"
              >
                {currencies.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            )}
          </div>
          <p className="mt-1 max-w-3xl text-body-md text-hr-on-surface-variant">
            مراجعة لقطة الرواتب لكل موظف ومدرس عن الفترة من {fmtD(period.start)}{" "}
            إلى {fmtD(period.end)}، ثم اعتمادها. الفترة المعتمدة لا تتغير ولا
            يُعاد حسابها.
          </p>
          {!draft && period.approvedBy && (
            <p className="mt-1 flex items-center gap-1.5 text-label-md text-hr-tertiary">
              <Lock size={14} /> اعتمدها {period.approvedBy} في{" "}
              {fmtD(period.approvedAt!)}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          <button className="flex h-11 items-center gap-2 rounded-xl bg-hr-surface-container-low px-4 text-label-lg hover:bg-hr-surface-container">
            <Download size={18} className="text-hr-secondary" /> تصدير كشف
            الرواتب
          </button>
          <button
            disabled={!draft}
            onClick={() => setConfirm(true)}
            className="flex h-11 items-center gap-2 rounded-xl bg-hr-primary px-6 text-label-lg font-semibold text-hr-on-primary shadow-sm transition-colors hover:bg-hr-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ShieldCheck size={18} strokeWidth={1.5} /> اعتماد الفترة
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Kpi
          title="إجمالي الرواتب والأجور"
          value={sumOf("gross")}
          note={`منها ${n(teachersGross)} أجر حصص للمدرسين`}
        />
        <Kpi
          title="المكافآت"
          value={sumOf("bonuses")}
          color="text-hr-tertiary"
          note="من حركات HR"
        />
        <Kpi
          title="الخصومات"
          value={sumOf("deductions")}
          color="text-hr-error"
          note="حركات HR وخصومات الحصص"
        />
        <Kpi
          title="أثر الإجازات"
          value={sumOf("leaveEffect")}
          color="text-hr-on-surface"
          signed
          note="حسب سياسة كل نوع إجازة"
        />
        <Kpi
          title="الصافي"
          value={sumOf("net")}
          color="text-hr-primary"
          note={`${inPeriod.length} لقطة راتب`}
          cur={cur}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <div className="flex flex-col gap-4 xl:col-span-8">
          <div className={`${card} flex flex-col gap-4 p-4`}>
            <div className="flex gap-2">
              {TABS.map(([k, l]) => (
                <button
                  key={k}
                  onClick={() => setTab(k)}
                  className={`rounded-lg px-4 py-2 text-label-lg transition-all ${tab === k ? "bg-hr-primary-container font-bold text-hr-on-primary shadow-sm" : "text-hr-on-surface-variant hover:bg-hr-surface-container"}`}
                >
                  {l}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-12">
              <div className="relative md:col-span-6">
                <Search
                  size={18}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-hr-on-surface-variant"
                />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="بحث بالاسم أو الرقم الوظيفي"
                  className={`${field} pr-10`}
                />
              </div>
              <select
                value={dept}
                onChange={(e) => setDept(e.target.value)}
                className={`${field} md:col-span-5`}
              >
                <option value="">القسم: الكل</option>
                {departments.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
              <button
                aria-label="إعادة ضبط"
                onClick={() => {
                  setQ("");
                  setDept("");
                  setTab("all");
                }}
                className="flex h-11 items-center justify-center rounded-xl bg-hr-surface-container-low hover:bg-hr-surface-container md:col-span-1"
              >
                <FilterX size={18} />
              </button>
            </div>
          </div>

          <div className={`${card} overflow-hidden`}>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-right">
                <thead>
                  <tr className="bg-hr-surface-container-low text-label-md text-hr-on-surface-variant">
                    <th className="w-10 px-3" />
                    {[
                      "الموظف أو المدرس",
                      "الإجمالي",
                      "المكافآت",
                      "الخصومات",
                      "أثر الإجازة",
                      "الصافي",
                    ].map((h) => (
                      <th key={h} className="px-4 py-3.5 font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visible.map(({ s, t }) => (
                    <Fragment key={s.id}>
                      <tr className="border-t border-hr-surface-container hover:bg-hr-surface-container-low/60">
                        <td className="px-3 py-4">
                          <button
                            aria-label="تفاصيل البنود"
                            aria-expanded={open === s.id}
                            onClick={() => setOpen(open === s.id ? null : s.id)}
                            className="rounded-lg p-1 hover:bg-hr-surface-container"
                          >
                            <ChevronDown
                              size={18}
                              className={`transition-transform ${open === s.id ? "rotate-180" : ""}`}
                            />
                          </button>
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-label-lg font-bold text-hr-on-surface">
                            {s.person.name}
                          </div>
                          <div className="text-label-sm text-hr-on-surface-variant">
                            {s.person.kind === "teacher" ? "مدرس" : "موظف"} •{" "}
                            {s.person.department} • #{s.person.code}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-body-md font-semibold">
                          {n(t.gross)}
                        </td>
                        <td className="px-4 py-4 text-body-md text-hr-tertiary">
                          {t.bonuses ? `+${n(t.bonuses)}` : "—"}
                        </td>
                        <td className="px-4 py-4 text-body-md text-hr-error">
                          {t.deductions ? `-${n(t.deductions)}` : "—"}
                        </td>
                        <td className="px-4 py-4 text-body-md">
                          {t.leaveEffect ? signed(t.leaveEffect) : "—"}
                        </td>
                        <td
                          className={`px-4 py-4 text-headline-sm ${t.net <= 0 ? "text-hr-error" : "text-hr-primary"}`}
                        >
                          {n(t.net)}{" "}
                          <span className="text-label-sm font-normal text-hr-on-surface-variant">
                            {s.currency}
                          </span>
                        </td>
                      </tr>
                      {open === s.id && (
                        <tr className="bg-hr-surface-container-low/50">
                          <td />
                          <td colSpan={6} className="px-4 py-3">
                            <ul className="divide-y divide-hr-surface-container text-body-sm">
                              {s.lines.map((l, i) => (
                                <li
                                  key={i}
                                  className="flex items-center justify-between gap-4 py-2"
                                >
                                  <span>
                                    <b className="text-hr-on-surface">
                                      {LINE_TYPES[l.type]}
                                    </b>{" "}
                                    <span className="text-hr-on-surface-variant">
                                      • {l.description}
                                      {l.source
                                        ? ` (${SOURCES[l.source]})`
                                        : ""}
                                    </span>
                                  </span>
                                  <span
                                    className={
                                      l.type === "deduction" ||
                                      (l.type === "leave_effect" &&
                                        l.amount < 0)
                                        ? "text-hr-error"
                                        : "text-hr-on-surface"
                                    }
                                  >
                                    {l.type === "deduction"
                                      ? "-"
                                      : l.type === "bonus"
                                        ? "+"
                                        : l.type === "leave_effect"
                                          ? l.amount < 0
                                            ? "-"
                                            : "+"
                                          : ""}
                                    {n(Math.abs(l.amount))}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                  {!visible.length && (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-12 text-center text-body-md text-hr-on-surface-variant"
                      >
                        لا توجد لقطات رواتب مطابقة.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="border-t border-hr-surface-container bg-hr-surface-container-low/50 p-4 text-label-md text-hr-on-surface-variant">
              عرض <b className="text-hr-on-surface">{visible.length}</b> من أصل{" "}
              <b className="text-hr-on-surface">{inPeriod.length}</b> لقطة في{" "}
              {period.label}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 xl:col-span-4">
          <div className={`${card} p-6`}>
            <h3 className="mb-3 text-headline-sm text-hr-on-surface">
              تنبيهات قبل الاعتماد
            </h3>
            {negative.length ? (
              <ul className="space-y-2">
                {negative.map(({ s, t }) => (
                  <li
                    key={s.id}
                    className="flex items-start gap-2 rounded-lg bg-hr-error-container/30 p-3 text-body-sm text-hr-on-error-container"
                  >
                    <CircleAlert size={16} className="mt-0.5 shrink-0" /> صافي{" "}
                    {s.person.name} صفر أو أقل ({n(t.net)} {s.currency}). راجع
                    البنود قبل الاعتماد.
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-lg bg-hr-surface-container-low p-3 text-body-sm text-hr-on-surface-variant">
                لا توجد تنبيهات في هذه الفترة.
              </p>
            )}
          </div>

        </div>
      </div>

      {confirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4"
          onClick={() => setConfirm(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-hr-surface-container-lowest p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-headline-sm text-hr-on-surface">
                اعتماد رواتب {period.label}
              </h3>
              <button
                aria-label="إغلاق"
                onClick={() => setConfirm(false)}
                className="rounded-lg p-1.5 hover:bg-hr-surface-container"
              >
                <X size={18} />
              </button>
            </div>
            <p className="rounded-lg bg-hr-surface-container-low p-3 text-body-md">
              صافي {inPeriod.length} لقطة:{" "}
              <b className="text-hr-primary">
                {n(sumOf("net"))} {cur}
              </b>
            </p>
            <p className="mt-3 flex items-start gap-2 text-label-md text-hr-on-surface-variant">
              <Lock size={16} className="mt-0.5 shrink-0" /> بعد الاعتماد تتجمد
              اللقطات ولا تُضاف حركات للفترة ولا يُعاد الحساب.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setConfirm(false)}
                className="h-11 rounded-xl px-5 text-label-lg text-hr-on-surface-variant hover:bg-hr-surface-container"
              >
                إلغاء
              </button>
              <button
                onClick={approve}
                className="flex h-11 items-center gap-2 rounded-xl bg-hr-primary-container px-6 text-label-lg font-bold text-hr-on-primary"
              >
                <ShieldCheck size={18} /> تأكيد الاعتماد
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Kpi({
  title,
  value,
  note,
  color = "text-hr-on-surface",
  signed: sg,
  cur,
}: {
  title: string;
  value: number;
  note: string;
  color?: string;
  signed?: boolean;
  cur?: string;
}) {
  const barCls = color.includes("error")
    ? "bg-hr-error"
    : color.includes("tertiary")
      ? "bg-hr-tertiary-container"
      : color.includes("secondary")
        ? "bg-hr-secondary"
        : "bg-hr-primary";

  return (
    <div className="relative flex flex-col gap-3 overflow-hidden rounded-2xl border border-border-subtle bg-hr-surface-container-lowest p-5 shadow-sm transition-colors">
      <div className={`absolute inset-x-0 top-0 h-1 ${barCls}`} />
      <span className="text-label-md font-medium text-hr-on-surface-variant">{title}</span>
      <div className={`text-headline-lg font-semibold tabular-nums ${color}`}>
        {sg ? signed(value) : n(value)}
        {cur && (
          <span className="ms-1 text-label-md font-normal text-hr-on-surface-variant">
            {cur}
          </span>
        )}
      </div>
      <span className="text-xs text-hr-on-surface-variant">{note}</span>
    </div>
  );
}
