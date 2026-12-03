import Link from "next/link";
import { connection } from "next/server";
import {
  Award,
  CircleCheck,
  Gavel,
  OctagonAlert,
  Search,
  TrendingUp,
  TriangleAlert,
  Wand2,
  type LucideIcon,
} from "lucide-react";
import { DEPARTMENTS } from "../../employees/new/data";
import {
  lastMonthPointsAwarded,
  MAX_UNRESOLVED,
  rows,
  STREAK_DAYS,
  topPoints,
  type Row,
} from "./data";

export type SearchParams = Record<string, string | string[] | undefined>;

const pad = (n: number) => String(n).padStart(2, "0");
const first = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v[0] : v) ?? "";
const initials = (n: string) =>
  n
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join(" ");
const ar = (o: Intl.DateTimeFormatOptions, d: string) =>
  new Intl.DateTimeFormat("ar-EG", { timeZone: "UTC", ...o }).format(
    new Date(`${d}T00:00:00Z`),
  );

type Tab = "" | "threshold" | "streak" | "resolved";
const matchTab = (r: Row, t: Tab) =>
  t === "threshold"
    ? r.unresolved >= MAX_UNRESOLVED
    : t === "streak"
      ? r.streak > 0
      : t === "resolved"
        ? r.unresolved === 0 && r.resolvedThisMonth > 0
        : true;

function Kpi({
  label,
  icon: Icon,
  iconCls,
  value,
  valueCls = "text-hr-on-surface",
  unit,
  note,
  noteCls = "text-hr-on-surface-variant",
}: {
  label: string;
  icon: LucideIcon;
  iconCls: string;
  value: string | number;
  valueCls?: string;
  unit: string;
  note: string;
  noteCls?: string;
}) {
  return (
    <div className="flex flex-col justify-between rounded-2xl bg-hr-surface-container-lowest p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-label-md text-hr-on-surface-variant">
          {label}
        </span>
        <div className={`grid size-9 place-items-center rounded-xl ${iconCls}`}>
          <Icon size={20} />
        </div>
      </div>
      <div className="flex items-baseline gap-2">
        <span className={`text-display-xl ${valueCls}`}>{value}</span>
        <span className="text-label-sm text-hr-on-surface-variant">{unit}</span>
      </div>
      <div className={`mt-2 text-label-sm ${noteCls}`}>{note}</div>
    </div>
  );
}

function StreakBar({ n, done }: { n: number; done?: boolean }) {
  return (
    <div className="grid h-2 grid-cols-4 gap-1.5" aria-hidden>
      {Array.from({ length: STREAK_DAYS }).map((_, i) => (
        <div
          key={i}
          className={`rounded-full ${i < n ? (done ? "bg-hr-tertiary-container" : "bg-hr-secondary") : "bg-hr-surface-container"}`}
        />
      ))}
    </div>
  );
}

export async function ViolationsContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  await connection(); // الشهر الحالي بتوقيت القاهرة يتحسب وقت الطلب (cacheComponents)
  const nowMonth = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
  })
    .format(new Date())
    .slice(0, 7);
  const month = /^\d{4}-\d{2}$/.test(first(sp.month))
    ? first(sp.month)
    : nowMonth;
  const months = [0, 1, 2].map((i) => {
    const d = new Date(`${nowMonth}-01T00:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() - i);
    return d.toISOString().slice(0, 7);
  });
  if (!months.includes(month)) months.push(month);

  const q = first(sp.q).trim(),
    dept = first(sp.dept),
    tab = first(sp.tab) as Tab;
  const href = (over: Record<string, string>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({
      month: first(sp.month),
      q,
      dept,
      tab,
      ...over,
    }))
      if (v) p.set(k, v);
    return p.toString() ? `?${p}` : "?";
  };

  const list = rows.filter(
    (r) =>
      (!q || r.name.includes(q) || r.job.includes(q)) &&
      (!dept || r.departmentId === dept) &&
      matchTab(r, tab),
  );
  const unresolvedTotal = rows.reduce((s, r) => s + r.unresolved, 0);
  const atThreshold = rows.filter((r) => r.unresolved >= MAX_UNRESOLVED);
  const cancelled = atThreshold.filter(
    (r) => r.deduction === "cancelled",
  ).length;
  const streaking = rows
    .filter((r) => r.streak > 0)
    .sort((a, b) => b.streak - a.streak);
  const resolvedTotal = rows.reduce((s, r) => s + r.resolvedThisMonth, 0);
  const sel =
    "h-11 w-full rounded-xl bg-hr-surface-container-low px-3 text-body-sm text-hr-on-surface focus:bg-hr-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-hr-primary/20";

  const TABS: { id: Tab; label: string; count: number; cls: string }[] = [
    { id: "", label: "الكل", count: rows.length, cls: "" },
    {
      id: "threshold",
      label: "عند حد الخصم",
      count: atThreshold.length,
      cls: "text-hr-error",
    },
    {
      id: "streak",
      label: "مسار تصحيح نشط",
      count: streaking.length,
      cls: "text-hr-secondary",
    },
    {
      id: "resolved",
      label: "تمت تسويتها",
      count: rows.filter((r) => matchTab(r, "resolved")).length,
      cls: "text-hr-tertiary-container",
    },
  ];

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2 text-label-md text-hr-on-surface-variant">
          <span>الموارد البشرية</span>
          <span>/</span>
          <span className="font-semibold text-hr-primary">
            المخالفات ونقاط الانضباط
          </span>
        </div>
        <h1 className="text-headline-lg text-hr-on-surface">
          المخالفات ونقاط الانضباط
        </h1>
        <p className="text-body-md text-hr-on-surface-variant">
          مخالفات التأخير الشهرية، ومسار التصحيح (4 أيام متتالية بالحضور قبل
          الموعد بساعة)، وخصم تلقائي عند 3 مخالفات غير محلولة.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Kpi
          label="مخالفات غير محلولة"
          icon={TriangleAlert}
          iconCls="bg-hr-error-container/60 text-hr-error"
          value={unresolvedTotal}
          unit="مخالفة"
          note={`لدى ${rows.filter((r) => r.unresolved).length} موظفين`}
        />
        <Kpi
          label="عند حد الخصم"
          icon={OctagonAlert}
          iconCls="bg-hr-error text-hr-on-error"
          value={atThreshold.length}
          valueCls="text-hr-error"
          unit="موظفين"
          note={
            cancelled
              ? `ألغت HR خصم ${cancelled} منهم`
              : "الخصم تلقائي ويمكن لـ HR إلغاؤه"
          }
          noteCls="text-hr-error font-semibold"
        />
        <Kpi
          label="مسارات التصحيح النشطة"
          icon={TrendingUp}
          iconCls="bg-hr-secondary-container/40 text-hr-secondary"
          value={streaking.length}
          unit={`في تحدي ${STREAK_DAYS} أيام`}
          note={`${streaking.filter((r) => r.streak >= STREAK_DAYS).length} يكتمل اليوم`}
          noteCls="text-hr-secondary font-semibold"
        />
        <Kpi
          label="مخالفات تمت تسويتها"
          icon={CircleCheck}
          iconCls="bg-hr-tertiary-fixed/40 text-hr-tertiary-container"
          value={resolvedTotal}
          valueCls="text-hr-tertiary-container"
          unit="هذا الشهر"
          note="بإتمام مسار التصحيح"
        />
        <Kpi
          label="نقاط الشهر السابق"
          icon={Award}
          iconCls="bg-hr-primary-fixed/60 text-hr-primary"
          value={`+${lastMonthPointsAwarded}`}
          valueCls="text-hr-primary"
          unit="نقطة"
          note={`نقطة لكل موظف التزم (${lastMonthPointsAwarded} موظفًا)`}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <div className="flex flex-col gap-4 xl:col-span-8">
          <div className="flex flex-col gap-4 rounded-2xl bg-hr-surface-container-lowest p-4 shadow-sm">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {TABS.map((t) => (
                <Link
                  key={t.id || "all"}
                  href={href({ tab: t.id })}
                  className={`whitespace-nowrap rounded-xl px-4 py-2 text-label-md font-semibold transition-colors ${tab === t.id ? "bg-hr-primary text-hr-on-primary shadow-sm" : `bg-hr-surface-container-low hover:bg-hr-surface-container ${t.cls || "text-hr-on-surface"}`}`}
                >
                  {t.label} ({t.count})
                </Link>
              ))}
            </div>
            <form className="grid grid-cols-1 gap-2 md:grid-cols-12">
              {tab && <input type="hidden" name="tab" value={tab} />}
              <div className="relative md:col-span-5">
                <Search
                  size={19}
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-hr-on-surface-variant"
                />
                <input
                  name="q"
                  defaultValue={q}
                  placeholder="ابحث باسم الموظف أو المسمى..."
                  className={sel + " pr-10"}
                />
              </div>
              <select
                name="dept"
                defaultValue={dept}
                aria-label="القسم"
                className={sel + " md:col-span-3"}
              >
                <option value="">جميع الأقسام</option>
                {DEPARTMENTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <select
                name="month"
                defaultValue={month}
                aria-label="الشهر"
                className={sel + " md:col-span-2"}
              >
                {months.map((m) => (
                  <option key={m} value={m}>
                    {ar({ month: "long", year: "numeric" }, `${m}-01`)}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="h-11 rounded-xl bg-hr-primary-container text-label-lg text-hr-on-primary hover:opacity-95 md:col-span-2"
              >
                تطبيق
              </button>
            </form>
          </div>

          <div className="overflow-hidden rounded-2xl bg-hr-surface-container-lowest shadow-sm">
            <div className="flex items-center gap-2 bg-hr-surface-container-low/40 p-4">
              <span className="text-headline-sm text-hr-on-surface">
                سجل المخالفات ومسارات التصحيح
              </span>
              <span className="rounded-full bg-hr-surface-container-highest px-2 py-0.5 text-label-sm text-hr-on-surface-variant">
                {list.length} موظفين
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-right">
                <thead>
                  <tr className="bg-hr-surface-container-low text-label-md text-hr-on-surface-variant">
                    {[
                      "الموظف",
                      "آخر تأخير",
                      "غير محلولة",
                      "مسار التصحيح",
                      "الخصم",
                      "رصيد النقاط",
                      "إجراء",
                    ].map((h) => (
                      <th key={h} className="px-4 py-3">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-hr-surface-container-low text-body-sm text-hr-on-surface">
                  {list.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="p-10 text-center text-hr-on-surface-variant"
                      >
                        لا توجد نتائج مطابقة.
                      </td>
                    </tr>
                  )}
                  {list.map((r) => {
                    const hit = r.unresolved >= MAX_UNRESOLVED;
                    const badge = hit
                      ? "bg-hr-error text-hr-on-error font-bold"
                      : r.unresolved === 2
                        ? "bg-hr-secondary-fixed text-hr-on-secondary-fixed"
                        : r.unresolved === 1
                          ? "bg-hr-surface-container-highest text-hr-on-surface-variant"
                          : "bg-hr-tertiary-fixed text-hr-on-tertiary-fixed";
                    return (
                      <tr
                        key={r.id}
                        className={`transition-colors hover:bg-hr-surface-container-low/40 ${hit && r.deduction === "active" ? "bg-hr-error-container/10" : ""}`}
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="grid size-10 shrink-0 place-items-center rounded-full bg-hr-primary-fixed text-label-lg font-bold text-hr-primary">
                              {initials(r.name)}
                            </div>
                            <div className="flex flex-col leading-tight">
                              <span className="text-label-lg text-hr-on-surface">
                                {r.name}
                              </span>
                              <span className="text-label-sm text-hr-on-surface-variant">
                                {r.job}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          {r.lastDay ? (
                            <div className="flex flex-col">
                              <span className="font-semibold">
                                تأخير ({r.lastLateMinutes} دقيقة)
                              </span>
                              <span className="text-label-sm text-hr-on-surface-variant">
                                {ar(
                                  { day: "numeric", month: "long" },
                                  `${month}-${pad(r.lastDay)}`,
                                )}
                              </span>
                            </div>
                          ) : (
                            <span className="text-hr-on-surface-variant">
                              —
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-label-sm ${badge}`}
                          >
                            {r.unresolved
                              ? `${r.unresolved} من ${MAX_UNRESOLVED}${hit ? " (حد الخصم)" : ""}`
                              : "لا مخالفات"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          {r.streak > 0 ? (
                            <div className="flex w-36 flex-col gap-1">
                              <div
                                className={`flex justify-between text-label-sm font-semibold ${r.streak >= STREAK_DAYS ? "text-hr-tertiary-container" : "text-hr-secondary"}`}
                              >
                                <span>
                                  اليوم {r.streak} من {STREAK_DAYS}
                                </span>
                                <span>
                                  {Math.round((r.streak / STREAK_DAYS) * 100)}%
                                </span>
                              </div>
                              <StreakBar
                                n={r.streak}
                                done={r.streak >= STREAK_DAYS}
                              />
                            </div>
                          ) : (
                            <span className="text-label-sm text-hr-on-surface-variant">
                              {r.unresolved ? "لا يوجد مسار نشط" : "—"}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          {r.deduction === "active" && (
                            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-hr-error-container px-2.5 py-1 text-label-sm font-semibold text-hr-on-error-container">
                              <Gavel size={14} />
                              خصم تلقائي
                            </span>
                          )}
                          {r.deduction === "cancelled" && (
                            <span className="inline-flex whitespace-nowrap rounded-lg bg-hr-surface-container px-2.5 py-1 text-label-sm text-hr-on-surface-variant">
                              أُلغي بواسطة HR
                            </span>
                          )}
                          {r.deduction === "none" && (
                            <span className="text-label-sm text-hr-on-surface-variant">
                              لا يوجد
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-center text-label-lg font-bold text-hr-primary">
                          {r.points}
                        </td>
                        <td className="px-4 py-3.5">
                          {r.deduction === "active" && (
                            // TODO: Server Action: إلغاء الخصم التلقائي (قيد عكسي في hr_action + سبب + audit_log)
                            <button
                              type="button"
                              className="whitespace-nowrap rounded-lg bg-hr-surface-container-low px-3 py-1.5 text-label-md font-semibold text-hr-error transition-colors hover:bg-hr-error-container"
                            >
                              إلغاء الخصم
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 xl:col-span-4">
          <div className="rounded-2xl bg-hr-surface-container-lowest p-4 shadow-sm">
            <div className="mb-3 flex items-center gap-3">
              <div className="grid size-9 place-items-center rounded-xl bg-hr-primary-fixed text-hr-primary">
                <Wand2 size={20} />
              </div>
              <div>
                <div className="text-headline-sm text-hr-on-surface">
                  مسار التصحيح
                </div>
                <div className="text-label-sm text-hr-on-surface-variant">
                  تصحيح التأخير بالحضور المبكر
                </div>
              </div>
            </div>
            <p className="rounded-xl bg-hr-surface-container-low p-3 text-body-sm text-hr-on-surface-variant">
              الحضور{" "}
              <b className="text-hr-primary">{STREAK_DAYS} أيام متتالية</b> قبل
              موعد الدوام بساعة يحل مخالفة واحدة. تُعالَج مخالفة واحدة في كل
              مرة، وأي انقطاع يعيد العداد إلى اليوم الأول.
            </p>
            <div className="mt-4 flex flex-col gap-3">
              <div className="flex justify-between text-label-md font-semibold text-hr-on-surface">
                <span>اضافه موظف جديد</span>
                <span className="text-hr-secondary">{streaking.length}</span>
              </div>
              {streaking.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl p-2.5 transition-colors hover:bg-hr-surface-container-low"
                >
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-label-md font-semibold text-hr-on-surface">
                      {r.name}
                    </span>
                    <span
                      className={`text-label-sm font-bold ${r.streak >= STREAK_DAYS ? "text-hr-tertiary-container" : "text-hr-secondary"}`}
                    >
                      اليوم {r.streak} من {STREAK_DAYS}
                    </span>
                  </div>
                  <StreakBar n={r.streak} done={r.streak >= STREAK_DAYS} />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-hr-surface-container-lowest p-4 shadow-sm">
            <div className="mb-1 flex items-center gap-2">
              <Award size={22} className="text-hr-primary" />
              <span className="text-headline-sm text-hr-on-surface">
                أعلى أرصدة نقاط الانضباط
              </span>
            </div>
            <p className="mb-3 text-body-sm text-hr-on-surface-variant">
              نقطة واحدة شهريًا لمن لم يغب والتزم بالحضور في الموعد، وتتراكم
              وتُستخدم في الإجازات.
            </p>
            <div className="flex flex-col gap-2">
              {topPoints.map((p, i) => (
                <div
                  key={p.name}
                  className="flex items-center justify-between rounded-xl bg-hr-surface-container-low/60 p-2.5 hover:bg-hr-surface-container"
                >
                  <div className="flex items-center gap-3">
                    <div className="grid size-9 place-items-center rounded-full bg-hr-primary-fixed text-label-md font-bold text-hr-primary">
                      {i + 1}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-label-md font-semibold text-hr-on-surface">
                        {p.name}
                      </span>
                      <span className="text-label-sm text-hr-on-surface-variant">
                        {p.job}
                      </span>
                    </div>
                  </div>
                  <span className="text-label-lg font-bold text-hr-primary">
                    {p.points} نقطة
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
