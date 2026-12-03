import Link from "next/link";
import { connection } from "next/server";
import {
  Building2,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  FilePlus,
  Laptop,
  Search,
  UserCheck,
  UserX,
  type LucideIcon,
} from "lucide-react";
import { HeaderCheckoutPill } from "@/components/attendance/header-checkout-pill";
import { LiveAttendanceHistory } from "@/components/attendance/live-hr-sync";
import { DEPARTMENTS } from "../employees/new/data";
import { rows, summary, type Row } from "./data";

export type SearchParams = Record<string, string | string[] | undefined>;

const CAIRO = "Africa/Cairo";
const pad = (n: number) => String(n).padStart(2, "0");
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const fmt12 = (t: string) => {
  const h = Number(t.slice(0, 2));
  return `${pad(h % 12 || 12)}:${t.slice(3, 5)} ${h < 12 ? "ص" : "م"}`;
};
const fmtDur = (m: number) => `${pad(Math.floor(m / 60))} س ${pad(m % 60)} د`;
const initials = (n: string) =>
  n
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join(" ");
const first = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v[0] : v) ?? "";

type Status = "present" | "late" | "leave" | "absent";
const lateOf = (r: Row) =>
  r.checkIn ? Math.max(0, toMin(r.checkIn) - toMin(r.workStart)) : 0;
const statusOf = (r: Row): Status =>
  r.state === "leave"
    ? "leave"
    : r.state === "absent"
      ? "absent"
      : lateOf(r) > 0
        ? "late"
        : "present";

const STATUS_CHIPS: {
  id: "" | Status;
  label: string;
  count: number;
  dot: string;
}[] = [
  { id: "", label: "الكل", count: summary.total, dot: "" },
  {
    id: "present",
    label: "حاضر في الموعد",
    count: summary.present,
    dot: "bg-hr-tertiary-container",
  },
  { id: "late", label: "متأخر", count: summary.late, dot: "bg-hr-secondary" },
  {
    id: "leave",
    label: "في إجازة",
    count: summary.onLeave,
    dot: "bg-hr-primary-container",
  },
  { id: "absent", label: "غائب", count: summary.absent, dot: "bg-hr-error" },
];

function Kpi({
  label,
  icon: Icon,
  iconCls,
  children,
}: {
  label: string;
  icon: LucideIcon;
  iconCls: string;
  children: React.ReactNode;
}) {
  const barCls = iconCls.includes("error")
    ? "bg-hr-error"
    : iconCls.includes("tertiary")
      ? "bg-hr-tertiary-container"
      : iconCls.includes("secondary")
        ? "bg-hr-secondary"
        : "bg-hr-primary";

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border-subtle bg-hr-surface-container-lowest p-5 shadow-sm transition-colors">
      <div className={`absolute inset-x-0 top-0 h-1 ${barCls}`} />
      <div className="mb-3 flex items-center justify-between">
        <span className="text-label-md font-medium text-hr-on-surface-variant">
          {label}
        </span>
        <div className={`grid size-9 place-items-center rounded-xl ${iconCls}`}>
          <Icon size={18} strokeWidth={1.5} />
        </div>
      </div>
      <div className="tabular-nums">{children}</div>
    </div>
  );
}

export async function AttendanceContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  await connection();
  const now = new Date();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: CAIRO }).format(
    now,
  ); // YYYY-MM-DD
  const date = /^\d{4}-\d{2}-\d{2}$/.test(first(sp.date))
    ? first(sp.date)
    : today;
  const isToday = date === today;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: CAIRO,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const nowMin =
    Number(parts.find((p) => p.type === "hour")?.value) * 60 +
    Number(parts.find((p) => p.type === "minute")?.value);

  const addDays = (d: string, n: number) => {
    const t = new Date(`${d}T00:00:00Z`);
    t.setUTCDate(t.getUTCDate() + n);
    return t.toISOString().slice(0, 10);
  };
  const dateLabel = new Intl.DateTimeFormat("ar-EG", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00Z`));

  const q = first(sp.q).trim(),
    dept = first(sp.dept),
    mode = first(sp.mode),
    status = first(sp.status);
  const page = Math.min(
    Math.max(Number(first(sp.page)) || 1, 1),
    summary.pages,
  );
  const href = (over: Record<string, string>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({
      date: first(sp.date),
      q,
      dept,
      mode,
      status,
      ...over,
    }))
      if (v) p.set(k, v);
    const s = p.toString();
    return s ? `?${s}` : "?";
  };

  const list = rows.filter(
    (r) =>
      (!q || r.name.includes(q) || r.job.includes(q)) &&
      (!dept || r.departmentId === dept) &&
      (!mode || r.mode === mode) &&
      (!status || statusOf(r) === status),
  );

  const attended = summary.present + summary.late;
  const attendedRate =
    summary.total > 0 ? Math.round((attended / summary.total) * 1000) / 10 : 0;
  const remoteShare =
    attended > 0 ? Math.round((summary.attendedRemote / attended) * 100) : 0;
  const events = rows
    .filter((r) => r.checkIn)
    .sort((a, b) => b.checkIn!.localeCompare(a.checkIn!))
    .slice(0, 5);
  const sel =
    "h-[46px] w-full appearance-none rounded-xl bg-hr-surface-container-low px-4 text-body-md text-hr-on-surface focus:outline-none";

  return (
    <div className="flex w-full flex-col gap-6">
      {/* العنوان + التاريخ */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-sm xl:flex-row xl:items-center">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-hr-primary-fixed text-hr-primary">
            <Clock size={24} />
          </div>
          <div>
            <h1 className="text-headline-lg text-hr-on-surface">
              سجل الحضور والانصراف
            </h1>
            <p className="text-body-md text-hr-on-surface-variant">
              متابعة الحضور اليومي الفعلي، التأخير، الإجازات، والغياب بعذر وبدون
              عذر
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <HeaderCheckoutPill variant="button" />
          <div className="flex items-center rounded-xl bg-hr-surface-container-low px-2 py-1.5 shadow-sm">
          <Link
            href={href({ date: addDays(date, -1), page: "" })}
            aria-label="اليوم السابق"
            className="grid size-8 place-items-center rounded-lg text-hr-on-surface-variant hover:bg-hr-surface-container"
          >
            <ChevronRight size={20} />
          </Link>
          <div className="flex items-center gap-2 px-2">
            <CalendarCheck size={18} className="text-hr-primary" />
            <span className="whitespace-nowrap text-label-lg text-hr-on-surface">
              {dateLabel}
            </span>
          </div>
          <Link
            href={href({ date: addDays(date, 1), page: "" })}
            aria-label="اليوم التالي"
            className="grid size-8 place-items-center rounded-lg text-hr-on-surface-variant hover:bg-hr-surface-container"
          >
            <ChevronLeft size={20} />
          </Link>
          {!isToday && (
            <Link
              href={href({ date: "", page: "" })}
              className="ms-1 rounded-lg bg-hr-surface-container px-3 py-1 text-label-md text-hr-primary hover:bg-hr-primary-fixed"
            >
              اليوم
            </Link>
          )}
          </div>
        </div>
      </div>

      {/* السجل الحي من MongoDB */}
      <LiveAttendanceHistory />

      {/* مؤشرات */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <Kpi
          label="إجمالي الحضور الفعلي"
          icon={UserCheck}
          iconCls="bg-hr-tertiary-fixed/30 text-hr-tertiary-container"
        >
          <div className="flex items-baseline gap-1">
            <span className="text-display-xl text-hr-on-surface">
              {attended}
            </span>
            <span className="text-body-sm text-hr-on-surface-variant">
              / {summary.total}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-hr-surface-container">
            <div
              className="h-full rounded-full bg-hr-tertiary-container"
              style={{ width: `${attendedRate}%` }}
            />
          </div>
          <span className="mt-1 inline-block text-label-sm text-hr-tertiary-container">
            {attendedRate}% نسبة الحضور (تشمل المتأخرين)
          </span>
        </Kpi>
        <Kpi
          label="المتأخرون عن الموعد"
          icon={Clock}
          iconCls="bg-hr-secondary-fixed/50 text-hr-secondary"
        >
          <span className="text-display-xl text-hr-on-surface">
            {summary.late}
          </span>
          <p className="mt-2 text-body-sm text-hr-on-surface-variant">
            متوسط التأخير:{" "}
            <b className="text-hr-on-surface">{summary.avgLateMinutes} دقيقة</b>
          </p>
        </Kpi>
        <Kpi
          label="في إجازة"
          icon={CalendarCheck}
          iconCls="bg-hr-primary-fixed text-hr-primary"
        >
          <span className="text-display-xl text-hr-on-surface">
            {summary.onLeave}
          </span>
          <p className="mt-2 text-body-sm text-hr-on-surface-variant">
            إجازات معتمدة تشمل اليوم
          </p>
        </Kpi>
        <Kpi
          label="الغياب"
          icon={UserX}
          iconCls="bg-hr-error-container text-hr-error"
        >
          <span className="text-display-xl text-hr-error">
            {summary.absent}
          </span>
          <p className="mt-2 text-body-sm text-hr-on-surface-variant">
            بعذر: <b className="text-hr-on-surface">{summary.absentExcused}</b>{" "}
            | بدون عذر:{" "}
            <b className="text-hr-on-surface">{summary.absentUnexcused}</b>
          </p>
        </Kpi>
        <Kpi
          label="توزيع الحاضرين"
          icon={Laptop}
          iconCls="bg-hr-primary-fixed text-hr-primary"
        >
          <div className="flex items-baseline gap-1.5">
            <span className="text-headline-lg text-hr-primary">
              {summary.attendedRemote}
            </span>
            <span className="text-label-sm text-hr-on-surface-variant">
              عن بُعد
            </span>
            <span className="text-hr-on-surface-variant">/</span>
            <span className="text-headline-lg text-hr-on-surface">
              {summary.attendedOffice}
            </span>
            <span className="text-label-sm text-hr-on-surface-variant">
              مقر
            </span>
          </div>
          <div className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full bg-hr-surface-container">
            <div
              className="bg-hr-primary"
              style={{ width: `${remoteShare}%` }}
            />
            <div
              className="bg-hr-secondary-container"
              style={{ width: `${100 - remoteShare}%` }}
            />
          </div>
        </Kpi>
      </div>

      {/* الفلاتر */}
      <div className="flex flex-col gap-4 rounded-2xl bg-hr-surface-container-lowest p-4 shadow-sm">
        <form className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-12">
          {first(sp.date) && (
            <input type="hidden" name="date" value={first(sp.date)} />
          )}
          {status && <input type="hidden" name="status" value={status} />}
          <div className="relative lg:col-span-5">
            <Search
              size={20}
              className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-hr-on-surface-variant"
            />
            <input
              name="q"
              defaultValue={q}
              placeholder="بحث بالاسم أو المسمى الوظيفي..."
              className={sel + " pr-11"}
            />
          </div>
          <select
            name="dept"
            defaultValue={dept}
            aria-label="القسم"
            className={sel + " lg:col-span-3"}
          >
            <option value="">جميع الأقسام</option>
            {DEPARTMENTS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <select
            name="mode"
            defaultValue={mode}
            aria-label="نمط العمل"
            className={sel + " lg:col-span-2"}
          >
            <option value="">نمط العمل: الكل</option>
            <option value="office">مكتبي</option>
            <option value="remote">عن بُعد</option>
          </select>
          <button
            type="submit"
            className="h-[46px] rounded-xl bg-hr-primary-container text-label-lg text-hr-on-primary hover:opacity-95 lg:col-span-2"
          >
            تطبيق
          </button>
        </form>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {STATUS_CHIPS.map((c) => (
            <Link
              key={c.id || "all"}
              href={href({ status: c.id, page: "" })}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2 text-label-md transition-colors ${status === c.id ? "bg-hr-primary-container font-bold text-hr-on-primary shadow-sm" : "bg-hr-surface-container-low text-hr-on-surface hover:bg-hr-surface-container"}`}
            >
              {c.dot && <span className={`size-2 rounded-full ${c.dot}`} />}
              {c.label} ({c.count})
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* الجدول */}
        <div className="overflow-hidden rounded-2xl bg-hr-surface-container-lowest shadow-sm xl:col-span-9">
          <div className="flex items-center gap-2 px-6 py-4">
            <span className="text-headline-sm text-hr-on-surface">
              سجل الحضور اليومي
            </span>
            <span className="rounded-full bg-hr-primary-fixed px-2.5 py-0.5 text-label-sm text-hr-on-primary-fixed-variant">
              {list.length} من {summary.total}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-right">
              <thead>
                <tr className="bg-hr-surface-container-low text-label-md text-hr-on-surface-variant">
                  {[
                    "الموظف",
                    "القسم والنمط",
                    "الدوام",
                    "الحضور",
                    "الانصراف",
                    "المدة الفعلية",
                    "الحالة",
                    "إجراء",
                  ].map((h) => (
                    <th key={h} className="px-4 py-3.5">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-hr-surface-container-low text-body-md text-hr-on-surface">
                {list.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="p-10 text-center text-hr-on-surface-variant"
                    >
                      لا توجد نتائج مطابقة للفلاتر.
                    </td>
                  </tr>
                )}
                {list.map((r) => {
                  const st = statusOf(r),
                    late = lateOf(r);
                  const worked = r.checkIn
                    ? r.checkOut
                      ? toMin(r.checkOut) - toMin(r.checkIn)
                      : isToday
                        ? nowMin - toMin(r.checkIn)
                        : null
                    : null;
                  const pill = {
                    present: [
                      "bg-hr-tertiary-fixed text-hr-on-tertiary-fixed",
                      "bg-hr-tertiary-container",
                      "حاضر في الموعد",
                    ],
                    late: [
                      "bg-hr-error-container text-hr-on-error-container",
                      "bg-hr-error",
                      `متأخر ${late} د`,
                    ],
                    leave: [
                      "bg-hr-surface-container text-hr-on-surface",
                      "bg-hr-on-surface-variant",
                      "في إجازة",
                    ],
                    absent: r.excused
                      ? [
                          "bg-hr-secondary-fixed text-hr-on-secondary-fixed",
                          "bg-hr-secondary",
                          "غياب بعذر",
                        ]
                      : [
                          "bg-hr-error-container text-hr-on-error-container",
                          "bg-hr-error",
                          "غياب بدون عذر",
                        ],
                  }[st];
                  return (
                    <tr
                      key={r.id}
                      className={`transition-colors hover:bg-hr-surface-container-low/60 ${st === "absent" && !r.excused ? "bg-hr-error-container/10" : ""}`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="grid size-10 place-items-center rounded-full bg-hr-primary-fixed text-label-lg font-bold text-hr-primary">
                            {initials(r.name)}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-label-lg text-hr-on-surface">
                              {r.name}
                            </span>
                            <span className="text-label-sm text-hr-on-surface-variant">
                              {r.job}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <span className="text-label-md">
                            {
                              DEPARTMENTS.find(
                                (d) => d.id === r.departmentId,
                              )?.name.split(" (")[0]
                            }
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-label-sm ${r.mode === "remote" ? "bg-hr-primary-fixed font-semibold text-hr-primary" : "bg-hr-surface-container text-hr-on-surface-variant"}`}
                          >
                            {r.mode === "remote" ? (
                              <Laptop size={12} />
                            ) : (
                              <Building2 size={12} />
                            )}
                            {r.mode === "remote" ? "عن بُعد" : "مكتبي"}
                          </span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-body-sm text-hr-on-surface-variant">
                        {fmt12(r.workStart)} - {fmt12(r.workEnd)}
                      </td>
                      <td className="px-4 py-3">
                        {r.checkIn ? (
                          <span
                            className={`text-label-lg font-bold ${late ? "text-hr-error" : ""}`}
                          >
                            {fmt12(r.checkIn)}
                          </span>
                        ) : (
                          <span className="text-label-sm text-hr-on-surface-variant">
                            {st === "absent" ? "لم يسجّل حضورًا" : "—"}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {r.checkOut ? (
                          <span className="text-label-lg font-bold">
                            {fmt12(r.checkOut)}
                          </span>
                        ) : r.checkIn && isToday ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-hr-surface-container px-2.5 py-1 text-label-sm text-hr-on-surface-variant">
                            <span className="size-1.5 animate-pulse rounded-full bg-hr-tertiary-container" />
                            على رأس العمل
                          </span>
                        ) : (
                          <span className="text-hr-on-surface-variant">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-label-md font-semibold">
                        {worked !== null && worked >= 0 ? fmtDur(worked) : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-label-sm ${pill[0]}`}
                        >
                          <span
                            className={`size-1.5 rounded-full ${pill[1]}`}
                          />
                          {pill[2]}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {st === "absent" && !r.excused && (
                          <button
                            type="button"
                            title="تسجيل عذر (يعتمده HR)"
                            className="grid size-8 place-items-center rounded-lg text-hr-on-surface-variant transition-colors hover:bg-hr-surface-container hover:text-hr-primary"
                          >
                            <FilePlus size={18} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between px-6 py-4 text-body-sm text-hr-on-surface-variant">
            <span>
              صفحة <b className="text-hr-on-surface">{page}</b> من{" "}
              <b className="text-hr-on-surface">{summary.pages}</b>
            </span>
            <div className="flex items-center gap-1">
              {page > 1 ? (
                <Link
                  href={href({ page: String(page - 1) })}
                  className="rounded-lg px-3 py-1.5 hover:bg-hr-surface-container"
                >
                  السابق
                </Link>
              ) : (
                <span className="px-3 py-1.5 opacity-40">السابق</span>
              )}
              {page < summary.pages ? (
                <Link
                  href={href({ page: String(page + 1) })}
                  className="rounded-lg bg-hr-primary px-3 py-1.5 text-hr-on-primary"
                >
                  التالي
                </Link>
              ) : (
                <span className="px-3 py-1.5 opacity-40">التالي</span>
              )}
            </div>
          </div>
        </div>

        {/* آخر التسجيلات */}
        <div className="rounded-2xl bg-hr-surface-container-lowest p-4 shadow-sm xl:col-span-3">
          <div className="mb-3 flex items-center gap-2">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-hr-tertiary-container opacity-75" />
              <span className="relative inline-flex size-2.5 rounded-full bg-hr-tertiary-container" />
            </span>
            <h3 className="text-label-lg text-hr-on-surface">
              آخر تسجيلات الحضور
            </h3>
          </div>
          <div className="space-y-2">
            {events.map((r) => (
              <div
                key={r.id}
                className="flex items-start gap-2.5 rounded-xl bg-hr-surface-container-low p-2.5"
              >
                <div
                  className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg ${lateOf(r) ? "bg-hr-error-container text-hr-error" : "bg-hr-tertiary-fixed text-hr-on-tertiary-fixed"}`}
                >
                  <UserCheck size={16} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="truncate text-label-md font-semibold text-hr-on-surface">
                      {r.name}
                    </span>
                    <span className="text-label-sm text-hr-on-surface-variant">
                      {fmt12(r.checkIn!)}
                    </span>
                  </div>
                  <p className="truncate text-body-sm text-hr-on-surface-variant">
                    {lateOf(r)
                      ? `حضور متأخر (+${lateOf(r)} د)`
                      : "حضور في الموعد"}{" "}
                    • {r.mode === "remote" ? "عن بُعد" : "مقر"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
