"use client";
// app/admin/people/dashboard/leave-policies/leave-policies-view.tsx

import Link from "next/link";
import { useState } from "react";
import {
  ChevronLeft,
  CircleAlert,
  Info,
  Lock,
  Plus,
  Search,
} from "lucide-react";
import { hrApiFetch } from "@/services/hr-api";
import { LEAVE_TYPES, type LeaveType } from "../data";
import type { Balance, Policy, SalaryEffect } from "./data";

const num = "ar-EG-u-nu-latn";
const fmt = (d: string) =>
  new Intl.DateTimeFormat(num, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(d));
const dayBefore = (d: string) => {
  const x = new Date(d + "T00:00:00Z");
  x.setUTCDate(x.getUTCDate() - 1);
  return x.toISOString().slice(0, 10);
};
const effectLabel = (e: SalaryEffect) =>
  e.mode === "unset"
    ? "لم يُحدد بعد"
    : e.mode === "none"
      ? "بدون خصم"
      : e.mode === "full"
        ? "خصم كامل من اليوم"
        : `خصم ${e.percent}% من اليوم`;

const card =
  "rounded-2xl bg-hr-surface-container-lowest shadow-[0_4px_20px_-2px_rgba(109,58,240,0.06)]";
const field =
  "h-11 w-full rounded-xl bg-hr-surface-container-low px-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20";
const TYPES: LeaveType[] = ["regular", "casual", "sick", "unpaid"];

export function LeavePoliciesView({
  initialPolicies,
  initialBalances,
}: {
  initialPolicies: Policy[];
  initialBalances: Balance[];
}) {
  const [tab, setTab] = useState<"policies" | "balances">("policies");
  const [policies, setPolicies] = useState(initialPolicies);
  const [balances, setBalances] = useState(initialBalances);

  return (
    <div className="flex flex-col gap-6 p-8">
      <div>
        <Link
          href="/admin/people/leaves"
          className="mb-1 inline-flex items-center gap-1 text-label-md text-hr-on-surface-variant hover:text-hr-primary"
        >
          <ChevronLeft size={16} /> طلبات الإجازات
        </Link>
        <h1 className="text-headline-lg text-hr-on-surface">
          رصيد وسياسات الإجازات
        </h1>
        <p className="mt-1 max-w-3xl text-body-md text-hr-on-surface-variant">
          حدد أثر كل نوع إجازة على الراتب، وأدر أرصدة الموظفين والمعلمين لكل
          سنة.
        </p>
      </div>

      <div className="flex w-fit gap-1 rounded-2xl bg-hr-surface-container-low p-1.5">
        {(
          [
            ["policies", "سياسات الإجازات"],
            ["balances", "أرصدة الموظفين"],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`rounded-xl px-6 py-2.5 text-label-md transition-all ${tab === k ? "bg-hr-primary-container font-bold text-hr-on-primary shadow-sm" : "text-hr-on-surface-variant hover:text-hr-on-surface"}`}
          >
            {l}
          </button>
        ))}
      </div>

      {tab === "policies" ? (
        <PoliciesTab policies={policies} setPolicies={setPolicies} />
      ) : (
        <BalancesTab balances={balances} setBalances={setBalances} />
      )}
    </div>
  );
}

function PoliciesTab({
  policies,
  setPolicies,
}: {
  policies: Policy[];
  setPolicies: React.Dispatch<React.SetStateAction<Policy[]>>;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-3 rounded-xl bg-hr-surface-container-low p-4">
        <Lock size={22} className="mt-0.5 shrink-0 text-hr-primary" />
        <p className="text-body-sm text-hr-on-surface-variant">
          لا تُعدَّل السياسات القديمة أبدًا. أي تغيير يُنشئ نسخة جديدة بتاريخ
          سريان جديد، وتُغلق النسخة السابقة قبله بيوم. القرار على الطلب يحفظ
          نسخة السياسة السارية وقت اتخاذه.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {TYPES.map((t) => (
          <PolicyCard
            key={t}
            type={t}
            versions={policies.filter((p) => p.leaveType === t)}
            setPolicies={setPolicies}
          />
        ))}
      </div>
    </div>
  );
}

function PolicyCard({
  type,
  versions,
  setPolicies,
}: {
  type: LeaveType;
  versions: Policy[];
  setPolicies: React.Dispatch<React.SetStateAction<Policy[]>>;
}) {
  const sorted = [...versions].sort((a, b) =>
    b.effectiveFrom.localeCompare(a.effectiveFrom),
  );
  const current = sorted.find((p) => p.effectiveTo === null);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<SalaryEffect["mode"]>("none");
  const [percent, setPercent] = useState("50");
  const [from, setFrom] = useState("");
  const [carryOverEnabled, setCarryOverEnabled] = useState(
    Boolean(current?.carryOverEnabled),
  );
  const [maxCarryOverDays, setMaxCarryOverDays] = useState(
    String(current?.maxCarryOverDays ?? 5),
  );
  const [submitted, setSubmitted] = useState(false);

  const error = !from
    ? "حدد تاريخ سريان النسخة الجديدة."
    : current && from <= current.effectiveFrom
      ? "التاريخ يجب أن يكون بعد بداية النسخة الحالية."
      : mode === "partial" && !(Number(percent) > 0 && Number(percent) < 100)
        ? "النسبة بين 1 و99."
        : "";

  async function save() {
    setSubmitted(true);
    if (error) return;
    const effect: SalaryEffect =
      mode === "partial"
        ? { mode, percent: Number(percent) }
        : ({ mode } as SalaryEffect);
    try {
      const res = await hrApiFetch<{ policies: Policy[] }>("/leaves/policies", {
        method: "POST",
        body: JSON.stringify({
          leaveType: type,
          salaryEffect: effect,
          effectiveFrom: from,
          ...(type === "regular"
            ? {
                carryOverEnabled,
                maxCarryOverDays: Math.max(0, Number(maxCarryOverDays) || 0),
              }
            : {}),
        }),
      });
      if (Array.isArray(res.policies)) {
        setPolicies(res.policies);
      }
      setOpen(false);
      setSubmitted(false);
      setFrom("");
    } catch {
      // Keep form open if request fails
    }
  }

  return (
    <div className={`${card} p-6`}>
      <div className="mb-4 flex items-center justify-between">
        <span
          className={`rounded-full px-3 py-1 text-label-sm ${LEAVE_TYPES[type].badge}`}
        >
          إجازة {LEAVE_TYPES[type].label}
        </span>
        <button
          onClick={() => setOpen((o) => !o)}
          className="flex items-center gap-1.5 rounded-xl bg-hr-surface-container-low px-3 py-2 text-label-md hover:bg-hr-surface-container"
        >
          <Plus size={16} /> نسخة جديدة
        </button>
      </div>

      <div className="rounded-xl bg-hr-surface-container-low p-4">
        <div className="text-label-sm text-hr-on-surface-variant">
          الأثر على الراتب (السارية الآن)
        </div>
        <div
          className={`mt-1 text-headline-sm ${current?.salaryEffect.mode === "unset" ? "text-hr-error" : "text-hr-on-surface"}`}
        >
          {current ? effectLabel(current.salaryEffect) : "لا توجد سياسة سارية"}
        </div>
        {current && (
          <div className="mt-1 text-label-sm text-hr-on-surface-variant">
            منذ {fmt(current.effectiveFrom)}
          </div>
        )}
        {(!current || current.salaryEffect.mode === "unset") && (
          <div className="mt-3 flex items-center gap-1.5 text-label-md text-hr-error">
            <CircleAlert size={16} /> حدد الأثر قبل اعتماد طلبات هذا النوع.
          </div>
        )}
      </div>

      {open && (
        <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-hr-surface-container p-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-label-lg text-hr-on-surface">
            الأثر على الراتب
            <select
              className={field}
              value={mode}
              onChange={(e) => setMode(e.target.value as SalaryEffect["mode"])}
            >
              <option value="none">بدون خصم</option>
              <option value="partial">خصم جزئي</option>
              <option value="full">خصم كامل</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-label-lg text-hr-on-surface">
            نسبة الخصم %
            <input
              dir="ltr"
              inputMode="numeric"
              disabled={mode !== "partial"}
              className={`${field} text-right disabled:opacity-50`}
              value={percent}
              onChange={(e) => setPercent(e.target.value.replace(/\D/g, ""))}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-label-lg text-hr-on-surface">
            تاريخ السريان
            <input
              type="date"
              className={field}
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
          {type === "regular" && (
            <div className="flex flex-wrap items-center gap-4 sm:col-span-3 rounded-xl bg-hr-surface-container-low/60 p-3">
              <label className="flex items-center gap-2 text-label-md text-hr-on-surface cursor-pointer">
                <input
                  type="checkbox"
                  checked={carryOverEnabled}
                  onChange={(e) => setCarryOverEnabled(e.target.checked)}
                />
                <span>تفعيل ترحيل الرصيد المتبقي للسنة التالية</span>
              </label>
              {carryOverEnabled && (
                <label className="flex items-center gap-2 text-label-md text-hr-on-surface">
                  <span>الحد الأقصى للترحيل (أيام، 0 = بلا حد):</span>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={maxCarryOverDays}
                    onChange={(e) => setMaxCarryOverDays(e.target.value)}
                    className="h-9 w-20 rounded-lg bg-hr-surface-container px-2 text-center"
                  />
                </label>
              )}
            </div>
          )}
          {submitted && error && (
            <p
              role="alert"
              className="flex items-center gap-1.5 text-label-md text-hr-error sm:col-span-3"
            >
              <CircleAlert size={16} />
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 sm:col-span-3">
            <button
              onClick={() => setOpen(false)}
              className="h-10 rounded-xl px-4 text-label-md text-hr-on-surface-variant hover:bg-hr-surface-container"
            >
              إلغاء
            </button>
            <button
              onClick={save}
              className="h-10 rounded-xl bg-hr-primary-container px-6 text-label-md font-bold text-hr-on-primary"
            >
              حفظ النسخة
            </button>
          </div>
        </div>
      )}

      {sorted.length > 1 && (
        <div className="mt-4">
          <div className="mb-2 text-label-md text-hr-on-surface-variant">
            السجل
          </div>
          <ul className="divide-y divide-hr-surface-container text-body-sm">
            {sorted.map((p) => (
              <li key={p.id} className="flex items-center justify-between py-2">
                <span className="text-hr-on-surface">
                  {effectLabel(p.salaryEffect)}
                </span>
                <span className="text-hr-on-surface-variant">
                  {fmt(p.effectiveFrom)} -{" "}
                  {p.effectiveTo ? fmt(p.effectiveTo) : "الآن"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function BalancesTab({
  balances,
  setBalances,
}: {
  balances: Balance[];
  setBalances: React.Dispatch<React.SetStateAction<Balance[]>>;
}) {
  const years = [...new Set(balances.map((b) => b.year))].sort((a, b) => b - a);
  const [year, setYear] = useState(years[0]);
  const [type, setType] = useState<"" | LeaveType>("");
  const [q, setQ] = useState("");

  const rows = balances.filter(
    (b) =>
      b.year === year &&
      (!type || b.leaveType === type) &&
      (!q ||
        b.person.name.includes(q) ||
        b.person.code.toLowerCase().includes(q.toLowerCase())),
  );

  const setEntitled = async (id: string, v: number) => {
    setBalances((bs) =>
      bs.map((b) => (b.id === id ? { ...b, entitled: v } : b)),
    );
    try {
      await hrApiFetch(`/leaves/balances/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ entitled: v }),
      });
    } catch {
      // Ignore transient error
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className={`${card} grid grid-cols-1 gap-3 p-4 md:grid-cols-12`}>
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
          value={type}
          onChange={(e) => setType(e.target.value as "" | LeaveType)}
          className={`${field} md:col-span-3`}
        >
          <option value="">نوع الإجازة: الكل</option>
          {TYPES.map((t) => (
            <option key={t} value={t}>
              {LEAVE_TYPES[t].label}
            </option>
          ))}
        </select>
        <select
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          className={`${field} md:col-span-3`}
        >
          {years.map((y) => (
            <option key={y} value={y}>
              سنة {y}
            </option>
          ))}
        </select>
      </div>

      <div className={`${card} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-right">
            <thead>
              <tr className="bg-hr-surface-container-low text-label-md text-hr-on-surface-variant">
                {[
                  "الموظف",
                  "نوع الإجازة",
                  "المستحق",
                  "المستخدم",
                  "المتبقي",
                ].map((h) => (
                  <th key={h} className="px-4 py-3.5">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-hr-surface-container">
              {rows.map((b) => {
                const left = b.entitled - b.used;
                return (
                  <tr
                    key={b.id}
                    className="hover:bg-hr-surface-container-low/60"
                  >
                    <td className="px-4 py-3">
                      <span className="text-label-lg text-hr-on-surface">
                        {b.person.name}
                      </span>
                      <span className="mr-2 rounded bg-hr-surface-container px-1.5 py-0.5 text-label-sm text-hr-on-surface-variant">
                        #{b.person.code}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-3 py-1 text-label-sm ${LEAVE_TYPES[b.leaveType].badge}`}
                      >
                        {LEAVE_TYPES[b.leaveType].label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={b.used}
                        step={0.5}
                        dir="ltr"
                        aria-label="المستحق"
                        value={b.entitled}
                        onChange={(e) =>
                          setEntitled(b.id, Number(e.target.value))
                        }
                        className={`h-9 w-20 rounded-lg bg-hr-surface-container-low px-2 text-center text-body-md focus:outline-none focus:ring-2 focus:ring-hr-primary/20 ${left < 0 ? "ring-2 ring-hr-error" : ""}`}
                      />
                    </td>
                    <td className="px-4 py-3 text-body-md text-hr-on-surface">
                      {b.used.toLocaleString(num)}
                    </td>
                    <td
                      className={`px-4 py-3 text-body-md font-bold ${left < 0 ? "text-hr-error" : "text-hr-on-surface"}`}
                    >
                      {left.toLocaleString(num)}
                    </td>
                  </tr>
                );
              })}
              {!rows.length && (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 text-center text-body-md text-hr-on-surface-variant"
                  >
                    لا توجد أرصدة مطابقة.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-start gap-2 border-t border-hr-surface-container bg-hr-surface-container-low/50 p-4 text-label-md text-hr-on-surface-variant">
          <Info size={16} className="mt-0.5 shrink-0" />
          المستخدم يُحدَّث تلقائيًا عند اعتماد طلب إجازة، ولا يُعدَّل يدويًا.
          لكل موظف سجل واحد لكل نوع وسنة.
        </div>
      </div>
    </div>
  );
}
