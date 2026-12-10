"use client";

import { useEffect, useState } from "react";
import { Building2, ChartPie, Clock, Laptop, UserCheck, Users, UserX } from "lucide-react";
import { HrStatCard } from "@/components/admin/hr-stat-card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  hrApiFetch,
  type ApiAttendanceLogItem,
  type ApiHrDashboard,
} from "@/services/hr-api";

export function LiveDashboardStats() {
  const [data, setData] = useState<ApiHrDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    hrApiFetch<ApiHrDashboard>("/hr/dashboard")
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <HrStatCard
        label="إجمالي الموظفين (MongoDB)"
        icon={Users}
        tone="primary"
        footer={`في ${data.totalDepartments} أقسام معتمدة`}
      >
        <div className="text-display-xl font-semibold">
          {data.totalEmployees}
        </div>
      </HrStatCard>

      <HrStatCard
        label="الحاضرون اليوم"
        icon={UserCheck}
        tone="success"
        footer={`مكتبي: ${data.attendance.office.attended} • عن بُعد: ${data.attendance.remote.attended}`}
      >
        <div className="text-display-xl font-semibold">
          {data.attendance.present}
        </div>
      </HrStatCard>

      <HrStatCard
        label="المتأخرون اليوم"
        icon={Clock}
        tone="secondary"
        footer={`متوسط التأخير: ${data.attendance.avgLateMinutes} دقيقة`}
      >
        <div className="text-display-xl font-semibold">
          {data.attendance.late}
        </div>
      </HrStatCard>

      <HrStatCard
        label="لم يسجلوا حضورهم اليوم"
        icon={UserX}
        tone="danger"
        footer={`تاريخ اليوم: ${data.dateKey}`}
      >
        <div className="text-display-xl font-semibold">
          {data.attendance.absent}
        </div>
      </HrStatCard>
    </div>
  );
}

export function LiveAttendanceHistory() {
  const [items, setItems] = useState<ApiAttendanceLogItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    hrApiFetch<{ items: ApiAttendanceLogItem[] }>("/attendance/history")
      .then((res) => {
        if (active && Array.isArray(res.items)) setItems(res.items);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <Skeleton className="h-32 w-full rounded-2xl" />;
  }

  if (items.length === 0) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-border-subtle bg-hr-surface-container-lowest p-4 text-xs text-hr-on-surface-variant shadow-sm">
        <Building2 size={18} strokeWidth={1.5} />
        <span>
          متصل بقاعدة بيانات MongoDB — لا توجد حركات حضور مسجلة حتى الآن.
        </span>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border-subtle bg-hr-surface-container-lowest p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-title-md font-semibold text-hr-on-surface">
          السجل الحي من قاعدة البيانات ({items.length})
        </h2>
        <span className="text-xs text-hr-on-surface-variant">MongoDB Live</span>
      </div>
      <div className="space-y-2">
        {items.slice(0, 10).map((row) => (
          <div
            key={row._id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-hr-surface-container-low px-4 py-2.5 text-xs"
          >
            <div className="flex items-center gap-2">
              <span className="font-semibold text-hr-on-surface">
                {row.employeeName}
              </span>
              <span className="text-hr-on-surface-variant">
                ({row.departmentId})
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 tabular-nums" dir="ltr">
              <span>{row.dateKey}</span>
              <span className="font-semibold text-hr-tertiary">
                IN:{" "}
                {row.checkInAt
                  ? new Date(row.checkInAt).toLocaleTimeString("ar-EG", {
                      timeZone: "Africa/Cairo",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "—"}
              </span>
              <span className="font-semibold text-hr-secondary">
                OUT:{" "}
                {row.checkOutAt
                  ? new Date(row.checkOutAt).toLocaleTimeString("ar-EG", {
                      timeZone: "Africa/Cairo",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "—"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LiveAttendanceDistributionCard() {
  const [data, setData] = useState<ApiHrDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    hrApiFetch<ApiHrDashboard>("/hr/dashboard")
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <Skeleton className="h-80 w-full rounded-2xl" />;
  }

  const a = data?.attendance ?? {
    present: 0,
    late: 0,
    onLeave: 0,
    absent: 0,
    office: { attended: 0, total: 0 },
    remote: { attended: 0, total: 0 },
  };
  const total = a.present + a.late + a.onLeave + a.absent;
  const attendedRate =
    total > 0 ? Math.round(((a.present + a.late) / total) * 100) : 0;
  const officeRate =
    a.office.total > 0
      ? Math.round((a.office.attended / a.office.total) * 100)
      : 0;
  const remoteRate =
    a.remote.total > 0
      ? Math.round((a.remote.attended / a.remote.total) * 100)
      : 0;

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
    <section className="glass flex flex-col gap-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-hr-primary-fixed text-hr-primary">
            <ChartPie size={20} strokeWidth={1.5} />
          </div>
          <div>
            <h2 className="text-title-lg text-hr-on-surface">
              توزيع حضور اليوم
            </h2>
            <p className="text-body-sm text-hr-on-surface-variant">
              إجمالي الموظفين المسجلين: {total}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 items-center gap-4 py-2 sm:grid-cols-12">
        <div className="relative flex items-center justify-center sm:col-span-5">
          <svg className="size-44 -rotate-90" viewBox="0 0 120 120">
            <circle
              cx="60"
              cy="60"
              r="48"
              fill="none"
              stroke="rgba(148, 163, 184, 0.2)"
              strokeWidth="12"
            />
            {segs}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-display-xl text-hr-on-surface tabular-nums">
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
              <span className="text-headline-sm text-hr-on-surface tabular-nums">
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
              <span className="text-headline-sm text-hr-on-surface tabular-nums">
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
    </section>
  );
}
