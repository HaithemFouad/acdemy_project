"use client";

import { useEffect, useState } from "react";
import { Building2, Clock, UserCheck, Users, UserX } from "lucide-react";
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
