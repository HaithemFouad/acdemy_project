"use client";
// app/admin/people/dashboard/teachers-hr/teachers-hr-view.tsx
// Page content only. Sidebar + header live in the HR layout.

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRightLeft,
  BadgeCheck,
  CalendarX2,
  Check,
  CircleAlert,
  FileText,
  FilterX,
  GraduationCap,
  Info,
  Plus,
  Search,
  Timer,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { hrApiFetch } from "@/services/hr-api";
import {
  CURRENCIES,
  EVENT_TYPES,
  MODELS,
  type Contract,
  type Entitlement,
  type SalaryModel,
  type SubAssignment,
  type Teacher,
  type TeacherEvent,
} from "./data";

const num = "ar-EG-u-nu-latn";
const n = (v: number) => v.toLocaleString(num, { maximumFractionDigits: 1 });
const at = (s: string) => new Date(s + ":00Z");
const fmtDT = (s: string) =>
  new Intl.DateTimeFormat(num, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(at(s));
const fmtD = (d: string) =>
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
const money = (r: Record<string, number>) =>
  Object.entries(r)
    .filter(([, v]) => v)
    .map(([c, v]) => `${n(v)} ${c}`)
    .join(" • ") || "0";
const sumBy = <T,>(rows: T[], cur: (x: T) => string, val: (x: T) => number) =>
  rows.reduce<Record<string, number>>(
    (a, x) => ({ ...a, [cur(x)]: (a[cur(x)] ?? 0) + val(x) }),
    {},
  );

const describe = (c: Contract) =>
  c.model === "fixed"
    ? `${n(c.fixedAmount ?? 0)} ${c.currency}`
    : c.model === "percentage"
      ? `${c.percentage}% من قيمة الحصة`
      : `${n(c.fixedAmount ?? 0)} ${c.currency} + ${c.percentage}%`;

// Rules from the design doc (section 19 + decisions): notice >= 1h => no deduction; otherwise full class value.
// 65+ minutes late = treated as absence (substitute handling); up to 64 may continue.
function assess(e: TeacherEvent) {
  const noticeMin = e.noticeGivenAt
    ? (at(e.scheduledAt).getTime() - at(e.noticeGivenAt).getTime()) / 60000
    : -1;
  const hasNotice = noticeMin >= 60;
  const asAbsence = e.type === "late" && (e.minutesLate ?? 0) >= 65;
  return { hasNotice, asAbsence, deduction: hasNotice ? 0 : e.classValue };
}

const card =
  "rounded-2xl bg-hr-surface-container-lowest shadow-[0_4px_20px_-2px_rgba(109,58,240,0.06)]";
const field =
  "h-11 w-full rounded-xl bg-hr-surface-container-low px-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20";
const th = "px-4 py-3.5 font-semibold";

type Tab = "teachers" | "events" | "subs" | "pay";

interface Props {
  teachers: Teacher[];
  initialContracts: Contract[];
  initialEvents: TeacherEvent[];
  initialSubs: SubAssignment[];
  entitlements: Entitlement[];
}

export function TeachersHrView({
  teachers,
  initialContracts,
  initialEvents,
  initialSubs,
  entitlements,
}: Props) {
  const [tab, setTab] = useState<Tab>("teachers");
  const [contracts, setContracts] = useState(initialContracts);
  const [events, setEvents] = useState(initialEvents);
  const [subs, setSubs] = useState(initialSubs);

  useEffect(() => {
    setContracts(initialContracts);
    setEvents(initialEvents);
    setSubs(initialSubs);
  }, [initialContracts, initialEvents, initialSubs]);
  const [q, setQ] = useState("");
  const [model, setModel] = useState<"" | SalaryModel>("");
  const [status, setStatus] = useState<"" | "active" | "inactive">("");
  const [dialog, setDialog] = useState<Teacher | null>(null);

  const name = (id: string) => teachers.find((t) => t.id === id)?.name ?? "—";
  const current = (id: string) =>
    contracts.find((c) => c.teacherId === id && c.effectiveTo === null);

  const rows = useMemo(
    () =>
      teachers.map((t) => {
        const ents = entitlements.filter((e) => e.teacherId === t.id);
        return {
          t,
          contract: current(t.id),
          hours: ents.reduce((s, e) => s + e.minutes, 0) / 60,
          byRole: (r: string) =>
            ents
              .filter((e) => e.role === r)
              .reduce((s, e) => s + e.minutes, 0) / 60,
          earned: sumBy(
            ents,
            (e) => e.currency,
            (e) => e.earned,
          ),
          deduction: sumBy(
            ents,
            (e) => e.currency,
            (e) => e.deduction,
          ),
          net: sumBy(
            ents,
            (e) => e.currency,
            (e) => e.earned - e.deduction,
          ),
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [teachers, contracts, entitlements],
  );

  const pendingEvents = events.filter(
    (e) => assess(e).deduction > 0 && !e.approvedBy,
  );
  const pendingSubs = subs.filter((s) => !s.hrApprovedBy);
  const totalHours = rows.reduce((s, r) => s + r.hours, 0);
  const netAll = sumBy(
    entitlements,
    (e) => e.currency,
    (e) => e.earned - e.deduction,
  );

  const visible = rows.filter(
    ({ t, contract }) =>
      (!q ||
        t.name.includes(q) ||
        t.code.toLowerCase().includes(q.toLowerCase())) &&
      (!model || contract?.model === model) &&
      (!status || t.status === status),
  );

  const approveEvent = async (id: string) => {
    try {
      const res = await hrApiFetch<{ approvedBy?: string }>(
        `/teacher-affairs/events/${encodeURIComponent(id)}/approve`,
        { method: "PATCH", body: JSON.stringify({}) },
      );
      setEvents((es) =>
        es.map((e) =>
          e.id === id ? { ...e, approvedBy: res.approvedBy ?? "أنت" } : e,
        ),
      );
    } catch {
      // Ignore transient error
    }
  };

  const approveSub = async (id: string) => {
    try {
      const res = await hrApiFetch<{ hrApprovedBy?: string }>(
        `/teacher-affairs/substitutes/${encodeURIComponent(id)}/approve`,
        { method: "PATCH", body: JSON.stringify({}) },
      );
      setSubs((ss) =>
        ss.map((s) =>
          s.id === id ? { ...s, hrApprovedBy: res.hrApprovedBy ?? "أنت" } : s,
        ),
      );
    } catch {
      // Ignore transient error
    }
  };

  const saveContract = async (c: Omit<Contract, "id" | "effectiveTo">) => {
    try {
      const res = await hrApiFetch<{ contract: Contract }>(
        "/teacher-affairs/contracts",
        {
          method: "POST",
          body: JSON.stringify(c),
        },
      );
      if (res.contract) {
        setContracts((cs) => [
          ...cs.map((x) =>
            x.teacherId === c.teacherId && x.effectiveTo === null
              ? { ...x, effectiveTo: dayBefore(c.effectiveFrom) }
              : x,
          ),
          res.contract,
        ]);
      }
    } catch {
      // Ignore transient error
    }
  };

  const tabs: {
    key: Tab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    {
      key: "teachers",
      label: "سجل المدرسين والعقود",
      icon: <GraduationCap size={20} />,
      badge: teachers.length,
    },
    {
      key: "events",
      label: "أحداث المدرسين",
      icon: <CalendarX2 size={20} />,
      badge: pendingEvents.length,
    },
    {
      key: "subs",
      label: "اعتماد البدلاء",
      icon: <ArrowRightLeft size={20} />,
      badge: pendingSubs.length,
    },
    { key: "pay", label: "المستحقات", icon: <Wallet size={20} /> },
  ];

  return (
    <div className="flex flex-col gap-6 p-8">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-headline-lg text-hr-on-surface">
            المدرسون: العقود والأحداث والبدلاء
          </h1>
          <p className="mt-1 max-w-3xl text-body-md text-hr-on-surface-variant">
            الموارد البشرية تحدد عقد كل مدرس وقيمة الحصة، وتعتمد الخصومات
            الناتجة عن أحداث الحصص، وتعتمد البدلاء الذين يختارهم الفريق الفني.
          </p>
        </div>
        <Link
          href="/admin/people/leaves"
          className="flex h-11 items-center gap-2 rounded-xl bg-hr-surface-container-low px-4 text-label-lg hover:bg-hr-surface-container"
        >
          <CalendarX2 size={18} className="text-hr-secondary" /> إجازات المدرسين
          المخططة
        </Link>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi
          title="مدرسون نشطون"
          icon={<Users size={20} />}
          tone="bg-hr-primary-fixed/50 text-hr-primary"
          value={String(teachers.filter((t) => t.status === "active").length)}
          note={(Object.keys(MODELS) as SalaryModel[])
            .map(
              (m) =>
                `${rows.filter((r) => r.contract?.model === m).length} ${MODELS[m]}`,
            )
            .join(" • ")}
        />
        <Kpi
          title="ساعات الشهر المنفذة"
          icon={<Timer size={20} />}
          tone="bg-hr-surface-container-high text-hr-primary"
          value={n(totalHours)}
          note="من استحقاقات الحصص"
        />
        <Kpi
          title="أحداث بانتظار اعتمادك"
          icon={<CalendarX2 size={20} />}
          tone="bg-hr-error-container/60 text-hr-error"
          value={String(pendingEvents.length)}
          note="خصومات تحتاج اعتماد HR"
          alert={pendingEvents.length > 0}
        />
        <Kpi
          title="بدلاء بانتظار اعتمادك"
          icon={<ArrowRightLeft size={20} />}
          tone="bg-hr-secondary-fixed/50 text-hr-secondary"
          value={String(pendingSubs.length)}
          note="اختارهم الفريق الفني"
          alert={pendingSubs.length > 0}
        />
      </div>

      {/* Tabs */}
      <div className={`${card} flex gap-6 overflow-x-auto px-6 pt-2`}>
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-1 pb-3 transition-colors ${tab === t.key ? "border-hr-primary text-headline-sm text-hr-primary" : "border-transparent text-body-md text-hr-on-surface-variant hover:text-hr-on-surface"}`}
          >
            {t.icon}
            {t.label}
            {!!t.badge && (
              <span
                className={`rounded-full px-2 py-0.5 text-label-sm font-bold ${t.key === "teachers" ? "bg-hr-primary/10 text-hr-primary" : "bg-hr-error text-hr-on-error"}`}
              >
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <div className="flex flex-col gap-4 xl:col-span-8">
          {tab === "teachers" && (
            <>
              <div
                className={`${card} grid grid-cols-1 items-center gap-3 p-4 md:grid-cols-12`}
              >
                <div className="relative md:col-span-5">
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
                  value={model}
                  onChange={(e) => setModel(e.target.value as "" | SalaryModel)}
                  className={`${field} md:col-span-3`}
                >
                  <option value="">نموذج الراتب: الكل</option>
                  {Object.entries(MODELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as "" | "active" | "inactive")
                  }
                  className={`${field} md:col-span-3`}
                >
                  <option value="">الحالة: الكل</option>
                  <option value="active">نشط</option>
                  <option value="inactive">غير نشط</option>
                </select>
                <button
                  aria-label="إعادة ضبط"
                  onClick={() => {
                    setQ("");
                    setModel("");
                    setStatus("");
                  }}
                  className="flex h-11 items-center justify-center rounded-xl bg-hr-surface-container-low hover:bg-hr-surface-container md:col-span-1"
                >
                  <FilterX size={18} />
                </button>
              </div>
              <Table
                heads={[
                  "المدرس",
                  "العقد الحالي",
                  "ساعات الشهر",
                  "الحالة",
                  "الإجراء",
                ]}
              >
                {visible.map(({ t, contract, hours }) => (
                  <tr
                    key={t.id}
                    className="hover:bg-hr-surface-container-low/60"
                  >
                    <td className="px-4 py-4">
                      <div className="text-label-lg text-hr-on-surface">
                        {t.name}
                      </div>
                      <div className="text-label-sm text-hr-on-surface-variant">
                        {t.specialty} • #{t.code}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      {contract ? (
                        <>
                          <div className="text-label-md font-semibold text-hr-primary">
                            {MODELS[contract.model]}
                          </div>
                          <div className="text-label-sm text-hr-on-surface">
                            {describe(contract)}
                          </div>
                          <div className="text-label-sm text-hr-on-surface-variant">
                            منذ {fmtD(contract.effectiveFrom)}
                          </div>
                        </>
                      ) : (
                        <span className="text-label-md text-hr-error">
                          لا يوجد عقد ساري
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-headline-sm text-hr-on-surface">
                      {n(hours)}
                      <span className="mr-1 text-label-sm font-normal text-hr-on-surface-variant">
                        ساعة
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-label-sm ${t.status === "active" ? "bg-hr-tertiary-fixed/40 text-hr-tertiary" : "bg-hr-surface-container-high text-hr-on-surface-variant"}`}
                      >
                        {t.status === "active" ? "نشط" : "غير نشط"}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <button
                        onClick={() => setDialog(t)}
                        className="flex items-center gap-1.5 rounded-lg bg-hr-surface-container-low px-3 py-2 text-label-md hover:bg-hr-surface-container"
                      >
                        <FileText size={16} /> عقد جديد
                      </button>
                    </td>
                  </tr>
                ))}
                {!visible.length && <Empty cols={5} />}
              </Table>
            </>
          )}

          {tab === "events" && (
            <Table
              heads={["المدرس والحصة", "الحدث", "الإشعار", "الخصم", "الإجراء"]}
            >
              {events.map((e) => {
                const a = assess(e);
                return (
                  <tr
                    key={e.id}
                    className="hover:bg-hr-surface-container-low/60"
                  >
                    <td className="px-4 py-4">
                      <div className="text-label-lg text-hr-on-surface">
                        {name(e.teacherId)}
                      </div>
                      <div className="text-label-sm text-hr-on-surface-variant">
                        {e.sessionTitle} • {fmtDT(e.scheduledAt)}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-label-md">
                      <span className="font-semibold text-hr-on-surface">
                        {EVENT_TYPES[e.type]}
                        {e.type === "late" ? ` ${e.minutesLate} د` : ""}
                      </span>
                      {a.asAbsence && (
                        <div className="text-label-sm text-hr-error">
                          65 دقيقة أو أكثر: يُعامل كغياب ويُفعَّل البديل
                        </div>
                      )}
                      {e.type === "late" && !a.asAbsence && (
                        <div className="text-label-sm text-hr-on-surface-variant">
                          يستمر في الحصة
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4 text-label-md">
                      {a.hasNotice ? (
                        <span className="font-semibold text-hr-tertiary">
                          قبل ساعة أو أكثر
                        </span>
                      ) : (
                        <span className="font-semibold text-hr-error">
                          بدون إشعار كافٍ
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-label-lg">
                      {a.deduction
                        ? `${n(a.deduction)} ${e.currency}`
                        : "بدون خصم"}
                    </td>
                    <td className="px-4 py-4">
                      {a.deduction === 0 ? (
                        <span className="text-label-sm text-hr-on-surface-variant">
                          لا يحتاج اعتماد
                        </span>
                      ) : e.approvedBy ? (
                        <span className="text-label-sm text-hr-tertiary">
                          اعتمده {e.approvedBy}
                        </span>
                      ) : (
                        <button
                          onClick={() => approveEvent(e.id)}
                          className="flex items-center gap-1.5 rounded-lg bg-hr-primary px-3 py-2 text-label-md font-bold text-hr-on-primary"
                        >
                          <Check size={16} /> اعتماد الخصم
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!events.length && <Empty cols={5} />}
            </Table>
          )}

          {tab === "subs" && (
            <Table
              heads={[
                "الحصة",
                "المدرس الأصلي",
                "البديل",
                "الدقائق الفعلية",
                "الإجراء",
              ]}
            >
              {subs.map((s) => (
                <tr key={s.id} className="hover:bg-hr-surface-container-low/60">
                  <td className="px-4 py-4">
                    <div className="text-label-lg text-hr-on-surface">
                      {s.sessionTitle}
                    </div>
                    <div className="text-label-sm text-hr-on-surface-variant">
                      {fmtDT(s.scheduledAt)}
                    </div>
                  </td>
                  <td className="px-4 py-4 text-body-md">
                    {name(s.originalTeacherId)}
                  </td>
                  <td className="px-4 py-4">
                    <div className="text-label-lg text-hr-on-surface">
                      {name(s.substituteTeacherId)}
                    </div>
                    <div className="text-label-sm text-hr-on-surface-variant">
                      اختاره {s.selectedBy}
                    </div>
                  </td>
                  <td className="px-4 py-4 text-body-md">
                    {s.actualMinutes
                      ? `${s.actualMinutes} د (الحد 120)`
                      : "لم تُسجل"}
                  </td>
                  <td className="px-4 py-4">
                    {s.hrApprovedBy ? (
                      <span className="flex items-center gap-1 text-label-sm text-hr-tertiary">
                        <BadgeCheck size={16} /> اعتمده {s.hrApprovedBy}
                      </span>
                    ) : (
                      <button
                        onClick={() => approveSub(s.id)}
                        className="flex items-center gap-1.5 rounded-lg bg-hr-primary px-3 py-2 text-label-md font-bold text-hr-on-primary"
                      >
                        <Check size={16} /> اعتماد البديل
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {!subs.length && <Empty cols={5} />}
            </Table>
          )}

          {tab === "pay" && (
            <Table
              heads={[
                "المدرس",
                "ساعات أصلي",
                "ساعات بديل",
                "ساعات تعويضية",
                "المستحق",
                "الخصم",
                "الصافي",
              ]}
            >
              {rows.map((r) => (
                <tr
                  key={r.t.id}
                  className="hover:bg-hr-surface-container-low/60"
                >
                  <td className="px-4 py-3 text-label-lg text-hr-on-surface">
                    {r.t.name}
                  </td>
                  {(["original", "substitute", "makeup"] as const).map((k) => (
                    <td key={k} className="px-4 py-3 text-body-md">
                      {n(r.byRole(k))}
                    </td>
                  ))}
                  <td className="px-4 py-3 text-body-md">{money(r.earned)}</td>
                  <td className="px-4 py-3 text-body-md text-hr-error">
                    {money(r.deduction)}
                  </td>
                  <td className="px-4 py-3 text-body-md font-bold text-hr-primary">
                    {money(r.net)}
                  </td>
                </tr>
              ))}
              <tr className="bg-hr-surface-container-low/50">
                <td className="px-4 py-3 text-label-lg" colSpan={6}>
                  إجمالي صافي المستحقات (لكل عملة على حدة)
                </td>
                <td className="px-4 py-3 text-label-lg font-bold text-hr-primary">
                  {money(netAll)}
                </td>
              </tr>
            </Table>
          )}
        </div>

        {/* Side: rules */}
        <div className="flex flex-col gap-4 xl:col-span-4">
          <div className={`${card} p-6`}>
            <h3 className="mb-3 text-label-lg font-bold text-hr-on-surface">
              قواعد الحصص والخصم
            </h3>
            <ul className="space-y-2 text-body-sm text-hr-on-surface-variant">
              <li className="rounded-lg bg-hr-surface-container-low p-2.5">
                إشعار قبل الحصة بساعة أو أكثر: بدون خصم.
              </li>
              <li className="rounded-lg bg-hr-surface-container-low p-2.5">
                غياب أو تأخر أو مغادرة بدون إشعار كافٍ: خصم كامل قيمة الحصة،
                باعتماد HR.
              </li>
              <li className="rounded-lg bg-hr-surface-container-low p-2.5">
                التأخر حتى 64 دقيقة يستمر في الحصة، و65 دقيقة أو أكثر يُعامل
                كغياب.
              </li>
              <li className="rounded-lg bg-hr-surface-container-low p-2.5">
                البديل يختاره الفريق الفني وتعتمده HR، ويُدفع له بنموذجه ودقائقه
                الفعلية (الحد 120 دقيقة، بدون حد أدنى).
              </li>
              <li className="rounded-lg bg-hr-surface-container-low p-2.5">
                العقود تُنشأ كنسخ جديدة ولا تُعدَّل القديمة. نسبة المدرس تُحسب
                على قيمة الحصة التي تحددها HR.
              </li>
            </ul>
          </div>
          <div className="flex items-start gap-2 rounded-xl bg-hr-surface-container-low p-4 text-label-md text-hr-on-surface-variant">
            <Info size={16} className="mt-0.5 shrink-0" />
            الاعتماد النهائي للرواتب وترحيلها يتم من صفحة المرتبات.
          </div>
        </div>
      </div>

      {dialog && (
        <ContractDialog
          teacher={dialog}
          current={current(dialog.id)}
          onClose={() => setDialog(null)}
          onSave={(c) => {
            saveContract(c);
            setDialog(null);
          }}
        />
      )}
    </div>
  );
}

function Table({
  heads,
  children,
}: {
  heads: string[];
  children: React.ReactNode;
}) {
  return (
    <div className={`${card} overflow-hidden`}>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-right">
          <thead>
            <tr className="bg-hr-surface-container-low text-label-md text-hr-on-surface-variant">
              {heads.map((h) => (
                <th key={h} className={th}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-hr-surface-container">
            {children}
          </tbody>
        </table>
      </div>
    </div>
  );
}
const Empty = ({ cols }: { cols: number }) => (
  <tr>
    <td
      colSpan={cols}
      className="py-12 text-center text-body-md text-hr-on-surface-variant"
    >
      لا توجد بيانات مطابقة.
    </td>
  </tr>
);

function Kpi({
  title,
  value,
  note,
  icon,
  tone,
  alert,
}: {
  title: string;
  value: string;
  note: string;
  icon: React.ReactNode;
  tone: string;
  alert?: boolean;
}) {
  const barCls = alert
    ? "bg-hr-error"
    : tone.includes("error")
      ? "bg-hr-error"
      : tone.includes("secondary")
        ? "bg-hr-secondary"
        : tone.includes("tertiary")
          ? "bg-hr-tertiary-container"
          : "bg-hr-primary";

  return (
    <div className="relative flex flex-col justify-between gap-3 overflow-hidden rounded-2xl border border-border-subtle bg-hr-surface-container-lowest p-5 shadow-sm transition-colors">
      <div className={`absolute inset-x-0 top-0 h-1 ${barCls}`} />
      <div className="flex items-center justify-between">
        <span className="text-label-md text-hr-on-surface-variant">
          {title}
        </span>
        <span
          className={`flex size-9 items-center justify-center rounded-xl ${tone}`}
        >
          {icon}
        </span>
      </div>
      <div
        className={`text-display-xl ${alert ? "text-hr-error" : "text-hr-on-surface"}`}
      >
        {value}
      </div>
      <span className="text-label-sm text-hr-on-surface-variant">{note}</span>
    </div>
  );
}

function ContractDialog({
  teacher,
  current,
  onClose,
  onSave,
}: {
  teacher: Teacher;
  current?: Contract;
  onClose: () => void;
  onSave: (c: Omit<Contract, "id" | "effectiveTo">) => void;
}) {
  const [model, setModel] = useState<SalaryModel>(current?.model ?? "fixed");
  const [fixed, setFixed] = useState(String(current?.fixedAmount ?? ""));
  const [pct, setPct] = useState(String(current?.percentage ?? ""));
  const [currency, setCurrency] = useState(current?.currency ?? "EGP");
  const [from, setFrom] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const needsFixed = model !== "percentage";
  const needsPct = model !== "fixed";
  const error =
    needsFixed && !(Number(fixed) > 0)
      ? "أدخل مبلغًا ثابتًا أكبر من صفر."
      : needsPct && !(Number(pct) > 0 && Number(pct) <= 100)
        ? "النسبة بين 1 و100."
        : !from
          ? "حدد تاريخ السريان."
          : current && from <= current.effectiveFrom
            ? "التاريخ يجب أن يكون بعد بداية العقد الحالي."
            : "";

  function submit() {
    setSubmitted(true);
    if (error) return;
    onSave({
      teacherId: teacher.id,
      model,
      fixedAmount: needsFixed ? Number(fixed) : undefined,
      percentage: needsPct ? Number(pct) : undefined,
      currency,
      effectiveFrom: from,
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
        className="w-full max-w-lg rounded-2xl bg-hr-surface-container-lowest p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-headline-sm text-hr-on-surface">
            عقد جديد: {teacher.name}
          </h3>
          <button
            aria-label="إغلاق"
            onClick={onClose}
            className="rounded-lg p-1.5 hover:bg-hr-surface-container"
          >
            <X size={18} />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="col-span-2 flex flex-col gap-1.5 text-label-lg text-hr-on-surface">
            نموذج الراتب
            <select
              className={field}
              value={model}
              onChange={(e) => setModel(e.target.value as SalaryModel)}
            >
              {Object.entries(MODELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          {needsFixed && (
            <label className="flex flex-col gap-1.5 text-label-lg text-hr-on-surface">
              المبلغ الثابت
              <input
                dir="ltr"
                inputMode="decimal"
                className={`${field} text-right`}
                value={fixed}
                onChange={(e) =>
                  setFixed(e.target.value.replace(/[^\d.]/g, ""))
                }
              />
            </label>
          )}
          {needsPct && (
            <label className="flex flex-col gap-1.5 text-label-lg text-hr-on-surface">
              النسبة % من قيمة الحصة
              <input
                dir="ltr"
                inputMode="decimal"
                className={`${field} text-right`}
                value={pct}
                onChange={(e) => setPct(e.target.value.replace(/[^\d.]/g, ""))}
              />
            </label>
          )}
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
          <label className="flex flex-col gap-1.5 text-label-lg text-hr-on-surface">
            تاريخ السريان
            <input
              type="date"
              className={field}
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
        </div>
        <p className="mt-3 flex items-start gap-2 rounded-lg bg-hr-surface-container-low p-3 text-label-md text-hr-on-surface-variant">
          <Info size={16} className="mt-0.5 shrink-0" /> يُغلق العقد الحالي قبل
          تاريخ السريان بيوم، ولا يوجد تحويل تلقائي بين العملات.
        </p>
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
            <Plus size={18} /> حفظ العقد
          </button>
        </div>
      </div>
    </div>
  );
}
