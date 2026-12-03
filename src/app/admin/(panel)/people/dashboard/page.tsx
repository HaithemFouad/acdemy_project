import {
  Building2,
  Check,
  CalendarClock,
  CalendarDays,
  Clock,
  Gavel,
  Laptop,
  ChartPie,
  TriangleAlert,
  UserCheck,
  UserX,
  X,
  Banknote,
  type LucideIcon,
} from "lucide-react";
import { Suspense } from "react";
import { NowLabel } from "@/components/admin/now-label";
import { RefreshButton } from "@/components/admin/refresh-button";
import { LiveDashboardStats } from "@/components/attendance/live-hr-sync";
import {
  attendance as a,
  leaveRequests,
  LEAVE_LABEL,
  pendingLeaveCount,
  leavesStartingNextWeek,
  payroll,
  VIOLATION_THRESHOLD,
  violations,
  type LeaveType,
} from "./data";

const MONTH = { month: "long", year: "numeric" } as const;
const Now = ({ o }: { o: Intl.DateTimeFormatOptions }) => (
  <Suspense fallback={null}>
    <NowLabel options={o} />
  </Suspense>
);
const PAYROLL_LABEL = { draft: "مسودة", approved: "معتمد", locked: "مقفل" };
const LEAVE_STYLE: Record<LeaveType, string> = {
  annual: "bg-hr-surface-container text-hr-primary",
  sick: "bg-hr-secondary-fixed text-hr-on-secondary-fixed",
  emergency: "bg-hr-error-container text-hr-on-error-container",
  unpaid: "bg-hr-surface-container-high text-hr-on-surface-variant",
};

function Kpi({
  label,
  icon: Icon,
  iconCls,
  value,
  valueCls = "text-hr-on-surface",
  unit,
  badge,
  badgeCls,
  note,
}: {
  label: string;
  icon: LucideIcon;
  iconCls: string;
  value: number;
  valueCls?: string;
  unit: string;
  badge: string;
  badgeCls: string;
  note: string;
}) {
  const barCls = iconCls.includes("error")
    ? "bg-hr-error"
    : iconCls.includes("tertiary")
      ? "bg-hr-tertiary-container"
      : iconCls.includes("secondary")
        ? "bg-hr-secondary"
        : "bg-hr-primary";

  return (
    <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border-subtle bg-hr-surface-container-lowest p-5 shadow-sm transition-colors">
      <div className={`absolute inset-x-0 top-0 h-1 ${barCls}`} />
      <div className="flex items-center justify-between gap-2">
        <span className="text-label-md font-medium text-hr-on-surface-variant">
          {label}
        </span>
        <div className={`grid size-9 place-items-center rounded-xl ${iconCls}`}>
          <Icon size={18} strokeWidth={1.5} />
        </div>
      </div>
      <div className="mt-4 flex items-baseline justify-between">
        <div className="flex items-baseline gap-1 tabular-nums">
          <span className={`text-display-xl font-semibold ${valueCls}`}>{value}</span>
          <span className="text-label-sm text-hr-on-surface-variant">
            {unit}
          </span>
        </div>
        <span className={`rounded-full px-2 py-0.5 text-label-sm ${badgeCls}`}>
          {badge}
        </span>
      </div>
      <div className="mt-2 text-body-sm text-hr-on-surface-variant">{note}</div>
    </div>
  );
}

function Card({
  icon: Icon,
  iconCls,
  title,
  subtitle,
  aside,
  children,
}: {
  icon: LucideIcon;
  iconCls: string;
  title: string;
  subtitle: React.ReactNode;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className={`grid size-10 place-items-center rounded-xl ${iconCls}`}
          >
            <Icon size={22} />
          </div>
          <div>
            <h2 className="text-headline-sm text-hr-on-surface">{title}</h2>
            <p className="text-body-sm text-hr-on-surface-variant">
              {subtitle}
            </p>
          </div>
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

export default function DashboardPage() {
  const total = a.present + a.late + a.onLeave + a.absent;
  const attendedRate = total > 0 ? Math.round(((a.present + a.late) / total) * 100) : 0;
  const absentRate = total > 0 ? (Math.round((a.absent / total) * 1000) / 10).toString() : "0";
  const officeRate = a.office.total > 0 ? Math.round((a.office.attended / a.office.total) * 100) : 0;
  const remoteRate = a.remote.total > 0 ? Math.round((a.remote.attended / a.remote.total) * 100) : 0;
  const breached = violations.filter((v) => v.count >= VIOLATION_THRESHOLD);
  const others = violations.filter((v) => v.count < VIOLATION_THRESHOLD);
  const openViolations = violations.reduce((s, v) => s + v.count, 0);

  const C = 2 * Math.PI * 48;
  let acc = 0;
  const segs = [
    { n: a.present, c: "#00724d" },
    { n: a.late, c: "#00687a" },
    { n: a.onLeave, c: "#6d3af0" },
    { n: a.absent, c: "#ba1a1a" },
  ].map((s, i) => {
    const len = total > 0 ? (s.n / total) * C : 0;
    const el = (
      <circle
        key={i}
        cx="60"
        cy="60"
        r="48"
        fill="none"
        stroke={s.c}
        strokeWidth="12"
        strokeDasharray={`${len} ${C - len}`}
        strokeDashoffset={-acc}
      />
    );
    acc += len;
    return el;
  });

  return (
    <div className="flex w-full flex-col gap-6">
      {/* العنوان */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-label-md text-hr-on-surface-variant">
            <span>الرئيسية</span>
            <span>/</span>
            <span className="font-semibold text-hr-primary">
              لوحة التحكم التنفيذية
            </span>
          </div>
          <h1 className="text-headline-lg text-hr-on-surface">
            نظرة عامة على الموارد البشرية
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl bg-hr-surface-container-lowest px-4 py-2 shadow-sm">
            <span className="size-2.5 animate-pulse rounded-full bg-hr-tertiary-container" />
            <span className="text-body-md font-medium text-hr-on-surface">
              <Now
                o={{
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                }}
              />
            </span>
          </div>
          <RefreshButton />
        </div>
      </div>

      {/* إحصائيات حية من MongoDB */}
      <LiveDashboardStats />

      {/* مؤشرات */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Kpi
          label="الحاضرون اليوم"
          icon={UserCheck}
          iconCls="bg-hr-tertiary-container/10 text-hr-tertiary-container"
          value={a.present}
          unit="موظف"
          badge={`${attendedRate}% حضور`}
          badgeCls="bg-hr-tertiary-fixed text-hr-on-tertiary-fixed"
          note="الحاضرون في المكاتب وعن بُعد"
        />
        <Kpi
          label="الغائبون اليوم"
          icon={UserX}
          iconCls="bg-hr-error-container/40 text-hr-error"
          value={a.absent}
          valueCls="text-hr-error"
          unit="موظفين"
          badge={`${absentRate}% غياب`}
          badgeCls="bg-hr-error-container text-hr-on-error-container"
          note={`بعذر: ${a.absentExcused} | بدون عذر: ${a.absentUnexcused}`}
        />
        <Kpi
          label="المتأخرون اليوم"
          icon={Clock}
          iconCls="bg-hr-secondary-fixed/50 text-hr-secondary"
          value={a.late}
          unit="موظفين"
          badge={`متوسط ${a.avgLateMinutes} دقيقة`}
          badgeCls="bg-hr-secondary-fixed text-hr-on-secondary-fixed"
          note={`أعلى تأخير: ${a.maxLateMinutes} دقيقة`}
        />
        <Kpi
          label="طلبات إجازة معلقة"
          icon={CalendarClock}
          iconCls="bg-hr-primary-fixed text-hr-primary"
          value={pendingLeaveCount}
          valueCls="text-hr-primary"
          unit="طلبات"
          badge="مراجعة HR"
          badgeCls="bg-hr-primary-fixed text-hr-on-primary-fixed-variant"
          note={`${leavesStartingNextWeek} إجازات تبدأ الأسبوع القادم`}
        />
        <Kpi
          label="مخالفات مفتوحة"
          icon={TriangleAlert}
          iconCls="bg-hr-error-container/40 text-hr-error"
          value={openViolations}
          unit="حالات"
          badge="قيد المعالجة"
          badgeCls="bg-hr-error-container text-hr-on-error-container"
          note={`${breached.length} حالة بلغت حد الخصم`}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="flex flex-col gap-6 xl:col-span-7">
          {/* توزيع الحضور */}
          <Card
            icon={ChartPie}
            iconCls="bg-hr-primary-fixed text-hr-primary"
            title="توزيع حضور اليوم"
            subtitle={`إجمالي الموظفين المسجلين: ${total}`}
          >
            <div className="grid grid-cols-1 items-center gap-4 py-2 sm:grid-cols-12">
              <div className="relative flex items-center justify-center sm:col-span-5">
                <svg className="size-44 -rotate-90" viewBox="0 0 120 120">
                  <circle
                    cx="60"
                    cy="60"
                    r="48"
                    fill="none"
                    stroke="#e2e8f8"
                    strokeWidth="12"
                  />
                  {segs}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-display-xl text-hr-on-surface">
                    {attendedRate}%
                  </span>
                  <span className="text-label-sm text-hr-on-surface-variant">
                    نسبة الحضور
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:col-span-7">
                {[
                  { l: "حاضر", n: a.present, d: "bg-hr-tertiary-container" },
                  { l: "متأخر", n: a.late, d: "bg-hr-secondary" },
                  { l: "في إجازة", n: a.onLeave, d: "bg-hr-primary-container" },
                  { l: "غائب", n: a.absent, d: "bg-hr-error" },
                ].map((x) => (
                  <div
                    key={x.l}
                    className="flex items-center justify-between rounded-xl bg-hr-surface-container-low p-3"
                  >
                    <div className="flex items-center gap-2">
                      <span className={`size-3 rounded-full ${x.d}`} />
                      <span className="text-label-md text-hr-on-surface-variant">
                        {x.l}
                      </span>
                    </div>
                    <span className="text-headline-sm text-hr-on-surface">
                      {x.n}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
              {[
                {
                  icon: Building2,
                  ic: "text-hr-primary",
                  t: "موظفو المكتب",
                  s: "نسبة الحضور الميداني",
                  r: officeRate,
                  bar: "bg-hr-tertiary-container",
                  total: a.office.total,
                },
                {
                  icon: Laptop,
                  ic: "text-hr-secondary",
                  t: "موظفو العمل عن بُعد",
                  s: "تسجيل الدخول الرقمي",
                  r: remoteRate,
                  bar: "bg-hr-secondary-container",
                  total: a.remote.total,
                },
              ].map((x) => (
                <div
                  key={x.t}
                  className="flex flex-col gap-2 rounded-xl bg-hr-surface-container-low p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-label-lg text-hr-on-surface">
                      <x.icon size={18} className={x.ic} />
                      <span>{x.t}</span>
                    </div>
                    <span className="text-headline-sm text-hr-on-surface">
                      {x.total}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-hr-surface-container">
                    <div
                      className={`h-full rounded-full ${x.bar}`}
                      style={{ width: `${x.r}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-label-sm text-hr-on-surface-variant">
                    <span>{x.s}</span>
                    <span className="font-bold">{x.r}% حضور</span>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* طلبات الإجازة */}
          <Card
            icon={CalendarDays}
            iconCls="bg-hr-primary-fixed text-hr-primary"
            title="طلبات الإجازة المعلقة"
            subtitle="تتطلب قرار الموارد البشرية"
            aside={
              <a
                href="/admin/people/leaves"
                className="text-label-md font-semibold text-hr-primary hover:underline"
              >
                عرض الكل ({pendingLeaveCount})
              </a>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-right">
                <thead>
                  <tr className="bg-hr-surface-container-low text-label-md text-hr-on-surface-variant">
                    <th className="rounded-r-xl px-4 py-3">الموظف</th>
                    <th className="px-3 py-3">نوع الإجازة</th>
                    <th className="px-3 py-3">التواريخ</th>
                    <th className="px-3 py-3">المدة</th>
                    <th className="rounded-l-xl px-4 py-3 text-center">
                      الإجراء
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {leaveRequests.map((r) => (
                    <tr
                      key={r.id}
                      className="transition-colors hover:bg-hr-surface-container-low/70"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="grid size-10 place-items-center rounded-xl bg-hr-surface-container-highest font-bold text-hr-on-surface">
                            {r.name.slice(0, 1)}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-label-lg text-hr-on-surface">
                              {r.name}
                            </span>
                            <span className="text-body-sm text-hr-on-surface-variant">
                              {r.role}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-1 text-label-md ${LEAVE_STYLE[r.type]}`}
                        >
                          {LEAVE_LABEL[r.type]}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-body-sm text-hr-on-surface">
                        {r.dates}
                      </td>
                      <td className="px-3 py-3.5 text-label-lg text-hr-on-surface">
                        {r.days === 1
                          ? "يوم واحد"
                          : r.days === 2
                            ? "يومان"
                            : `${r.days} أيام`}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            title="قبول الطلب"
                            className="grid size-8 place-items-center rounded-lg bg-hr-tertiary-container text-hr-on-tertiary shadow-sm hover:opacity-90"
                          >
                            <Check size={18} />
                          </button>
                          <button
                            type="button"
                            title="رفض الطلب"
                            className="grid size-8 place-items-center rounded-lg bg-hr-error-container text-hr-on-error-container shadow-sm hover:bg-hr-error hover:text-hr-on-error"
                          >
                            <X size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-6 xl:col-span-5">
          {/* المخالفات */}
          <Card
            icon={Gavel}
            iconCls="bg-hr-error-container/40 text-hr-error"
            title="المخالفات المفتوحة"
            subtitle="مخالفات الحضور غير المحلولة هذا الشهر"
            aside={
              <span className="rounded-full bg-hr-error-container px-2.5 py-1 text-label-sm text-hr-on-error-container">
                {openViolations} مخالفات
              </span>
            }
          >
            {breached.map((v) => (
              <div
                key={v.id}
                className="flex flex-col gap-3 rounded-2xl bg-hr-error-container/25 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="size-3 animate-ping rounded-full bg-hr-error" />
                    <span className="text-label-lg text-hr-error">
                      بلوغ حد الخصم ({VIOLATION_THRESHOLD} مخالفات)
                    </span>
                  </div>
                  <span className="rounded-md bg-hr-error px-2 py-0.5 text-label-sm text-hr-on-error">
                    خصم تلقائي
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-hr-surface-container-lowest/80 p-3">
                  <div className="flex flex-col">
                    <span className="text-label-lg text-hr-on-surface">
                      {v.name}
                    </span>
                    <span className="text-body-sm text-hr-on-surface-variant">
                      {v.dept}
                    </span>
                  </div>
                  <div className="text-left">
                    <div className="text-label-lg text-hr-error">
                      خصم حسب سياسة HR
                    </div>
                    <div className="text-body-sm text-hr-on-surface-variant">
                      {v.count} مخالفات غير محلولة
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between text-label-md text-hr-on-error-container">
                  <span>
                    سيُدرج الخصم في مسير <Now o={MONTH} />
                  </span>
                  <button
                    type="button"
                    className="font-bold text-hr-error underline hover:opacity-80"
                  >
                    إلغاء الخصم
                  </button>
                </div>
              </div>
            ))}
            <div className="flex flex-col gap-2.5">
              {others.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between rounded-xl bg-hr-surface-container-low p-3 hover:bg-hr-surface-container"
                >
                  <div className="flex items-center gap-3">
                    <div className="grid size-8 place-items-center rounded-lg bg-hr-surface-container-highest text-label-md font-bold text-hr-on-surface">
                      {v.name.slice(0, 1)}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-label-lg text-hr-on-surface">
                        {v.name}
                      </span>
                      <span className="text-body-sm text-hr-on-surface-variant">
                        {v.dept}
                      </span>
                    </div>
                  </div>
                  <span className="text-label-md font-semibold text-hr-on-surface">
                    {v.count} من {VIOLATION_THRESHOLD}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          {/* المرتبات */}
          <Card
            icon={Banknote}
            iconCls="bg-hr-tertiary-fixed text-hr-on-tertiary-fixed"
            title="حالة المرتبات"
            subtitle={
              <>
                مسير <Now o={MONTH} />
              </>
            }
            aside={
              <span className="rounded-full bg-hr-secondary-fixed px-3 py-1 text-label-md text-hr-on-secondary-fixed">
                {PAYROLL_LABEL[payroll.status]}
              </span>
            }
          >
            <div className="flex flex-col gap-3 rounded-xl bg-hr-surface-container-low p-4">
              <span className="text-label-sm text-hr-on-surface-variant">
                إجمالي المسير لكل عملة (بدون تحويل بين العملات)
              </span>
              {payroll.totals.map((t) => (
                <div key={t.currency} className="flex items-baseline gap-1.5">
                  <span className="text-headline-lg text-hr-primary">
                    {t.amount.toLocaleString("en-US")}
                  </span>
                  <span className="text-label-lg text-hr-on-surface-variant">
                    {t.symbol}
                  </span>
                </div>
              ))}
            </div>
            <a
              href="/admin/people/payroll"
              className="flex w-full items-center justify-center rounded-xl bg-linear-to-r from-hr-primary-container to-hr-secondary py-3 text-label-lg font-bold text-hr-on-primary shadow-md hover:opacity-95"
            >
              فتح مسير الرواتب
            </a>
          </Card>
        </div>
      </div>
    </div>
  );
}
