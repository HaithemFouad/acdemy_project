"use client";
// app/admin/people/dashboard/deductions-bonuses/deductions-bonuses-view.tsx
// Page content only. Sidebar + header live in the HR layout.

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Award,
  CalendarClock,
  CircleAlert,
  Download,
  FilterX,
  Plus,
  ReceiptText,
  Scale,
  Search,
  X,
} from "lucide-react";
import { hrApiFetch } from "@/services/hr-api";
import {
  ACTION_TYPES,
  CURRENCIES,
  PERIOD_STATUS,
  type ActionType,
  type HrAction,
  type Period,
  type Person,
} from "./data";

const num = "ar-EG-u-nu-latn";
const n = (v: number) => v.toLocaleString(num, { maximumFractionDigits: 2 });
const fmtD = (s: string) =>
  new Intl.DateTimeFormat(num, {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(s.slice(0, 10)));
const TODAY = "2026-11-08";

const card =
  "rounded-2xl bg-hr-surface-container-lowest shadow-[0_4px_20px_-2px_rgba(109,58,240,0.06)]";
const field =
  "h-11 w-full rounded-xl bg-hr-surface-container-low px-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20";

const TABS: { key: "all" | ActionType; label: string }[] = [
  { key: "all", label: "الكل" },
  { key: "bonus", label: "المكافآت" },
  { key: "deduction", label: "الخصومات" },
  { key: "other", label: "أخرى" },
];

export function DeductionsBonusesView({
  people,
  periods,
  initialActions,
}: {
  people: Person[];
  periods: Period[];
  initialActions: HrAction[];
}) {
  const [actions, setActions] = useState(initialActions);
  const [periodId, setPeriodId] = useState(periods[0]?.id ?? "");
  const [tab, setTab] = useState<"all" | ActionType>("all");
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setActions(initialActions);
  }, [initialActions]);

  const period = periods.find((p) => p.id === periodId) ?? periods[0];
  const currencies = [
    ...new Set(actions.map((a) => a.currency).filter(Boolean)),
  ] as string[];
  const [cur, setCur] = useState(currencies[0] ?? "EGP");
  const person = (id: string): Person =>
    people.find((p) => p.id === id) ?? {
      id,
      name: "موظف",
      code: "—",
      title: "—",
      department: "—",
      kind: "employee",
    };
  const departments = [...new Set(people.map((p) => p.department))];
  if (!period) {
    return (
      <div className="p-8 text-body-md text-hr-on-surface-variant">
        لا توجد فترات رواتب متاحة حالياً.
      </div>
    );
  }

  // An action belongs to the payroll period containing its created_at.
  const inPeriod = actions.filter(
    (a) =>
      a.createdAt.slice(0, 10) >= period.start &&
      a.createdAt.slice(0, 10) <= period.end &&
      (a.currency === cur || a.currency === null),
  );
  const sum = (rows: HrAction[], t: ActionType) =>
    rows.filter((a) => a.type === t).reduce((s, a) => s + (a.amount ?? 0), 0);
  const bonus = sum(inPeriod, "bonus");
  const ded = sum(inPeriod, "deduction");
  const net = bonus - ded;
  const count = (t: "all" | ActionType) =>
    t === "all" ? inPeriod.length : inPeriod.filter((a) => a.type === t).length;

  const visible = inPeriod
    .filter(
      (a) =>
        (tab === "all" || a.type === tab) &&
        (!dept || person(a.userId).department === dept),
    )
    .filter(
      (a) =>
        !q ||
        person(a.userId).name.includes(q) ||
        person(a.userId).code.toLowerCase().includes(q.toLowerCase()) ||
        a.reason.includes(q),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const byDept = departments
    .map((d) => {
      const rows = inPeriod.filter((a) => person(a.userId).department === d);
      return { d, b: sum(rows, "bonus"), x: sum(rows, "deduction") };
    })
    .filter((r) => r.b + r.x > 0)
    .sort((a, b) => b.b + b.x - (a.b + a.x));
  const volume = byDept.reduce((s, r) => s + r.b + r.x, 0) || 1;

  const daysLeft = Math.max(
    0,
    Math.round(
      (new Date(period.end).getTime() - new Date(TODAY).getTime()) / 86400000,
    ),
  );
  const editable = period.status === "draft";

  const add = async (a: Omit<HrAction, "id" | "createdBy" | "createdAt">) => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const d =
      todayIso < period.start
        ? period.start
        : todayIso > period.end
          ? period.end
          : todayIso;
    try {
      const res = await hrApiFetch<{ action: HrAction }>(
        "/payroll/adjustments",
        {
          method: "POST",
          body: JSON.stringify({
            employeeId: a.userId,
            type: a.type,
            amount: a.amount,
            currency: a.currency,
            reason: a.reason,
            effectiveDate: d,
          }),
        },
      );
      if (res.action) {
        setActions((as) => [res.action, ...as]);
      }
      setOpen(false);
    } catch {
      // Keep modal open on error
    }
  };

  return (
    <div className="flex flex-col gap-6 p-8">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-headline-lg text-hr-on-surface">
              الخصومات والمكافآت
            </h1>
            <select
              aria-label="فترة الرواتب"
              value={periodId}
              onChange={(e) => setPeriodId(e.target.value)}
              className="h-9 rounded-full bg-hr-primary-fixed px-4 text-label-md font-bold text-hr-on-primary-fixed focus:outline-none"
            >
              {periods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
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
            الحركات المالية التي تسجلها الموارد البشرية على الموظفين والمدرسين،
            وتدخل في لقطة الرواتب عند اعتماد الفترة.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button className="flex h-11 items-center gap-2 rounded-xl bg-hr-surface-container-lowest px-4 text-label-lg shadow-sm hover:bg-hr-surface-container">
            <Download size={18} className="text-hr-secondary" /> تصدير الكشف
          </button>
          <button
            disabled={!editable}
            onClick={() => setOpen(true)}
            title={editable ? "" : "الفترة معتمدة ولا تقبل حركات جديدة"}
            className="flex h-11 items-center gap-2 rounded-xl bg-linear-to-l from-hr-primary via-hr-primary-container to-hr-secondary-container px-6 text-label-lg font-bold text-hr-on-primary shadow-md disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={18} /> اضافه خصم او مكافئة


          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          title="إجمالي المكافآت"
          icon={<Award size={20} />}
          tone="bg-hr-tertiary-fixed text-hr-tertiary"
          color="text-hr-tertiary"
          value={`${n(bonus)} ${cur}`}
          note={`${count("bonus")} حركة`}
        />
        <Kpi
          title="إجمالي الخصومات"
          icon={<ReceiptText size={20} />}
          tone="bg-hr-error-container text-hr-error"
          color="text-hr-error"
          value={`${n(ded)} ${cur}`}
          note={`${count("deduction")} حركة`}
        />
        <Kpi
          title="صافي الأثر على الرواتب"
          icon={<Scale size={20} />}
          tone="bg-hr-secondary-fixed text-hr-on-secondary-fixed"
          color="text-hr-primary"
          value={`${net > 0 ? "+" : ""}${n(net)} ${cur}`}
          note="المكافآت ناقص الخصومات"
        />
        <div className="flex flex-col gap-3 rounded-2xl bg-linear-to-br from-hr-primary to-hr-primary-container p-5 text-hr-on-primary shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-hr-on-primary-container">
              فترة الرواتب
            </span>
            <CalendarClock size={20} className="text-hr-secondary-fixed" />
          </div>
          <div className="text-headline-md font-bold">
            {PERIOD_STATUS[period.status]}
          </div>
          <span className="text-label-sm text-hr-on-primary-container">
            {editable
              ? `تنتهي ${fmtD(period.end)} (متبقي ${daysLeft} يوم)`
              : "لا تقبل حركات جديدة"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <div className="flex flex-col gap-4 xl:col-span-8">
          <div className={`${card} flex flex-col gap-4 p-4`}>
            <div className="flex gap-2 overflow-x-auto">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-label-lg transition-all ${tab === t.key ? "bg-hr-primary-container font-bold text-hr-on-primary shadow-sm" : "bg-hr-surface-container-low text-hr-on-surface-variant hover:bg-hr-surface-container"}`}
                >
                  {t.label}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-label-sm ${tab === t.key ? "bg-white/20" : "bg-hr-surface-container-high"}`}
                  >
                    {count(t.key)}
                  </span>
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
                  placeholder="بحث بالاسم أو الكود أو السبب"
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
                    {[
                      "الموظف أو المدرس",
                      "النوع",
                      "السبب",
                      "القيمة",
                      "الحالة",
                    ].map((h) => (
                      <th key={h} className="px-4 py-3.5 font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-hr-surface-container-high">
                  {visible.map((a) => {
                    const p = person(a.userId);
                    const color =
                      a.type === "bonus"
                        ? "text-hr-tertiary"
                        : a.type === "deduction"
                          ? "text-hr-error"
                          : "text-hr-on-surface-variant";
                    return (
                      <tr
                        key={a.id}
                        className="hover:bg-hr-surface-container-low"
                      >
                        <td className="px-4 py-3.5">
                          <div className="text-label-lg font-bold text-hr-on-surface">
                            {p.name}
                          </div>
                          <div className="text-label-sm text-hr-on-surface-variant">
                            {p.kind === "teacher" ? "مدرس" : "موظف"} • {p.title}{" "}
                            • #{p.code}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-1 text-label-sm font-bold ${ACTION_TYPES[a.type].badge}`}
                          >
                            {ACTION_TYPES[a.type].label}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="text-body-md text-hr-on-surface">
                            {a.reason}
                          </div>
                          <div className="text-label-sm text-hr-on-surface-variant">
                            {fmtD(a.createdAt)} • سجلها {a.createdBy}
                          </div>
                        </td>
                        <td className={`px-4 py-3.5 text-headline-sm ${color}`}>
                          {a.amount === null
                            ? "—"
                            : `${a.type === "deduction" ? "-" : "+"}${n(a.amount)}`}
                          {a.currency && (
                            <span className="mr-1 text-label-sm font-semibold">
                              {a.currency}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-1 text-label-sm font-bold ${period.status === "draft" ? "bg-hr-surface-container text-hr-on-surface-variant" : "bg-hr-tertiary-fixed text-hr-on-tertiary-fixed"}`}
                          >
                            {period.status === "draft"
                              ? "مسودة"
                              : "مرحّلة للمسير"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {!visible.length && (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-12 text-center text-body-md text-hr-on-surface-variant"
                      >
                        لا توجد حركات مطابقة في هذه الفترة.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="border-t border-hr-surface-container bg-hr-surface-container-low/50 p-4 text-label-md text-hr-on-surface-variant">
              عرض <b className="text-hr-on-surface">{visible.length}</b> من أصل{" "}
              <b className="text-hr-on-surface">{inPeriod.length}</b> حركة في{" "}
              {period.label}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 xl:col-span-4">
          <div className={`${card} p-6`}>
            <h3 className="mb-4 text-headline-sm text-hr-on-surface">
              المكافآت والخصومات حسب القسم
            </h3>
            <div className="space-y-4">
              {byDept.map((r) => (
                <div key={r.d}>
                  <div className="mb-1 flex justify-between text-label-md">
                    <span className="font-bold text-hr-on-surface">{r.d}</span>
                    <span className="font-bold text-hr-primary">
                      {n(r.b + r.x)} {cur} (
                      {Math.round(((r.b + r.x) / volume) * 100)}%)
                    </span>
                  </div>
                  <div className="flex h-2.5 overflow-hidden rounded-full bg-hr-surface-container-high">
                    <div
                      className="h-full bg-hr-tertiary"
                      style={{ width: `${(r.b / (r.b + r.x)) * 100}%` }}
                    />
                    <div
                      className="h-full bg-hr-error"
                      style={{ width: `${(r.x / (r.b + r.x)) * 100}%` }}
                    />
                  </div>
                  <div className="mt-1 flex justify-between text-label-sm text-hr-on-surface-variant">
                    <span>مكافآت: {n(r.b)}</span>
                    <span className="text-hr-error">خصومات: {n(r.x)}</span>
                  </div>
                </div>
              ))}
              {!byDept.length && (
                <p className="text-label-md text-hr-on-surface-variant">
                  لا توجد حركات مالية في هذه الفترة.
                </p>
              )}
            </div>
          </div>

          <div className={`${card} p-6`}>
            <h3 className="mb-3 text-headline-sm text-hr-on-surface">
              من أين تأتي الخصومات الأخرى؟
            </h3>
            <ul className="space-y-2 text-body-sm text-hr-on-surface-variant">
              <li className="rounded-lg bg-hr-surface-container-low p-2.5">
                ثلاث مخالفات حضور غير محلولة في الشهر: خصم حسب سياسة HR،
                ويُسجَّل هنا كحركة.
              </li>
              <li className="rounded-lg bg-hr-surface-container-low p-2.5">
                خصومات الحصص للمدرسين (غياب أو تأخر بدون إشعار): من صفحة
                المدرسين.
              </li>
              <li className="rounded-lg bg-hr-surface-container-low p-2.5">
                أثر الإجازات على الراتب: من سياسة الإجازة السارية.
              </li>
              <li className="rounded-lg bg-hr-surface-container-low p-2.5">
                بعد اعتماد الفترة لا تُضاف حركات ولا يُعاد الحساب.
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Sticky summary inside the content area (no overlap with the sidebar) */}
      <div className="sticky bottom-4 z-30 flex flex-col items-center justify-between gap-4 rounded-2xl bg-hr-surface-container-lowest/95 p-4 shadow-xl backdrop-blur-xl md:flex-row">
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <div className="text-label-sm text-hr-on-surface-variant">
              صافي أثر حركات {period.label} على الرواتب
            </div>
            <div className="text-headline-lg text-hr-primary">
              {net > 0 ? "+" : ""}
              {n(net)}{" "}
              <span className="text-label-lg text-hr-on-surface-variant">
                {cur}
              </span>
            </div>
          </div>
          <div className="hidden items-center gap-4 rounded-xl bg-hr-surface-container-low px-4 py-2 text-label-md lg:flex">
            <span className="flex items-center gap-1.5">
              <i className="size-2.5 rounded-full bg-hr-tertiary" />
              مكافآت <b>{n(bonus)}</b>
            </span>
            <span className="flex items-center gap-1.5">
              <i className="size-2.5 rounded-full bg-hr-error" />
              خصومات <b>{n(ded)}</b>
            </span>
          </div>
        </div>
        <Link
          href="/admin/people/payroll"
          className="flex h-11 items-center gap-2 rounded-xl bg-hr-surface-container px-5 text-label-lg hover:bg-hr-surface-container-high"
        >
          الانتقال إلى المرتبات لاعتماد الفترة
        </Link>
      </div>

      {open && (
        <ActionDialog
          people={people}
          defaultCurrency={cur}
          onClose={() => setOpen(false)}
          onSave={add}
        />
      )}
    </div>
  );
}

function Kpi({
  title,
  value,
  note,
  icon,
  tone,
  color,
}: {
  title: string;
  value: string;
  note: string;
  icon: React.ReactNode;
  tone: string;
  color: string;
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
      <div className="flex items-center justify-between">
        <span className="text-label-md text-hr-on-surface-variant">
          {title}
        </span>
        <span
          className={`flex size-8 items-center justify-center rounded-lg ${tone}`}
        >
          {icon}
        </span>
      </div>
      <div className={`text-headline-lg ${color}`}>{value}</div>
      <span className="text-label-sm text-hr-on-surface-variant">{note}</span>
    </div>
  );
}

function ActionDialog({
  people,
  defaultCurrency,
  onClose,
  onSave,
}: {
  people: Person[];
  defaultCurrency: string;
  onClose: () => void;
  onSave: (a: Omit<HrAction, "id" | "createdBy" | "createdAt">) => void;
}) {
  const [type, setType] = useState<ActionType>("bonus");
  const [userId, setUserId] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState(defaultCurrency);
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const error = !userId
    ? "اختر الموظف أو المدرس."
    : type !== "other" && !(Number(amount) > 0)
      ? "أدخل مبلغًا أكبر من صفر."
      : reason.trim().length < 3
        ? "  اكتب سبب."
        : "";

  function submit() {
    setSubmitted(true);
    if (error) return;
    const has = amount !== "" && Number(amount) > 0;
    onSave({
      userId,
      type,
      amount: has ? Number(amount) : null,
      currency: has ? currency : null,
      reason: reason.trim(),
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-hr-surface-container-lowest p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-headline-sm text-hr-on-surface">
           اضافه خصم او مكافئة
          </h3>
          <button
            aria-label="إغلاق"
            onClick={onClose}
            className="rounded-lg p-1.5 hover:bg-hr-surface-container"
          >
            <X size={18} />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-2" role="radiogroup">
          {(Object.keys(ACTION_TYPES) as ActionType[]).map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={type === t}
              onClick={() => setType(t)}
              className={`rounded-xl p-3 text-label-lg transition-all ${type === t ? "bg-hr-primary-container font-bold text-hr-on-primary" : "bg-hr-surface-container-low text-hr-on-surface-variant hover:bg-hr-surface-container"}`}
            >
              {ACTION_TYPES[t].label}
            </button>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <label className="col-span-2 flex flex-col gap-1.5 text-label-lg text-hr-on-surface">
            الموظف أو المدرس
            <select
              className={field}
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
            >
              <option value="">اختر...</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.code})
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-label-lg text-hr-on-surface">
            المبلغ{type === "other" && " (اختياري)"}
            <input
              dir="ltr"
              inputMode="decimal"
              className={`${field} text-right`}
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-label-lg text-hr-on-surface">
            العملة
            <select
              className={field}
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              {CURRENCIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="col-span-2 flex flex-col gap-1.5 text-label-lg text-hr-on-surface">
            السبب
            <textarea
              rows={3}
              className="w-full resize-none rounded-xl bg-hr-surface-container-low p-3 text-body-md focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
        </div>
        {submitted && error && (
          <p
            role="alert"
            className="mt-3 flex items-center gap-1.5 text-label-md text-hr-error"
          >
            <CircleAlert size={16} />
            {error}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="h-11 rounded-xl px-5 text-label-lg text-hr-on-surface-variant hover:bg-hr-surface-container"
          >
            إلغاء
          </button>
          <button
            onClick={submit}
            className="flex h-11 items-center gap-2 rounded-xl bg-hr-primary-container px-6 text-label-lg font-bold text-hr-on-primary"
          >
            <Plus size={18} /> حفظ الحركة
          </button>
        </div>
      </div>
    </div>
  );
}
