"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Laptop,
  RefreshCw,
  Search,
  UserCheck,
  UserX,
} from "lucide-react";
import { HeaderCheckoutPill } from "@/components/attendance/header-checkout-pill";
import { Skeleton } from "@/components/ui/skeleton";
import {
  hrApiFetch,
  type ApiAttendanceLogItem,
  type ApiDepartment,
  type ApiEmployee,
} from "@/services/hr-api";

const CAIRO = "Africa/Cairo";

function getCairoToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: CAIRO }).format(
    new Date(),
  );
}

function formatCairoTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("ar-EG", {
    timeZone: CAIRO,
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(
  checkInIso: string | null | undefined,
  checkOutIso: string | null | undefined,
): string {
  if (!checkInIso || !checkOutIso) return "—";
  const diffMin = Math.max(
    0,
    Math.round(
      (new Date(checkOutIso).getTime() - new Date(checkInIso).getTime()) /
        60000,
    ),
  );
  const h = Math.floor(diffMin / 60);
  const m = diffMin % 60;
  return `${String(h).padStart(2, "0")} س ${String(m).padStart(2, "0")} د`;
}

function addDays(dateStr: string, delta: number): string {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

export function AttendanceLiveClient() {
  const [date, setDate] = useState<string>(() => getCairoToday());
  const [q, setQ] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [statusTab, setStatusTab] = useState<
    "all" | "on_time" | "late" | "absent"
  >("all");

  const [employees, setEmployees] = useState<ApiEmployee[]>([]);
  const [departments, setDepartments] = useState<ApiDepartment[]>([]);
  const [logs, setLogs] = useState<ApiAttendanceLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [empRes, histRes, deptRes] = await Promise.all([
        hrApiFetch<{ items: ApiEmployee[] }>("/employees"),
        hrApiFetch<{ items: ApiAttendanceLogItem[] }>("/attendance/history"),
        hrApiFetch<{ items: ApiDepartment[] }>("/departments"),
      ]);
      setEmployees(
        (empRes.items ?? []).filter((e) => e.roleId !== "ceo" && e.status === "active"),
      );
      setLogs(histRes.items ?? []);
      setDepartments(deptRes.items ?? []);
    } catch {
      // Keep existing state on error
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAll(false);
  }, [loadAll]);

  const deptMap = useMemo(
    () => new Map(departments.map((d) => [d.id, d])),
    [departments],
  );

  const rows = useMemo(() => {
    const dayLogs = logs.filter((l) => l.dateKey === date);
    const logByEmp = new Map(dayLogs.map((l) => [l.employeeId, l]));

    const combined = employees.map((emp) => {
      const log = logByEmp.get(emp.id);
      const dept = deptMap.get(emp.departmentId);
      const lateMinutes = log?.lateMinutes ?? 0;
      const state: "on_time" | "late" | "absent" = !log?.checkInAt
        ? "absent"
        : lateMinutes > 0
          ? "late"
          : "on_time";

      return {
        employeeId: emp.id,
        code: emp.code,
        name: emp.fullName,
        departmentId: emp.departmentId,
        departmentName: dept?.nameAr ?? emp.departmentName,
        workMode: emp.workMode,
        shiftStart: dept?.shiftStartHHmm ?? emp.workStart,
        shiftEnd: dept?.shiftEndHHmm ?? emp.workEnd,
        checkInAt: log?.checkInAt ?? null,
        checkOutAt: log?.checkOutAt ?? null,
        lateMinutes,
        outcome: log?.outcome ?? null,
        state,
      };
    });

    // Include any historical log whose employee was deleted/filtered
    for (const log of dayLogs) {
      if (!employees.some((e) => e.id === log.employeeId)) {
        const dept = deptMap.get(log.departmentId);
        const lateMinutes = log.lateMinutes ?? 0;
        combined.push({
          employeeId: log.employeeId,
          code: "—",
          name: log.employeeName,
          departmentId: log.departmentId,
          departmentName: dept?.nameAr ?? log.departmentId,
          workMode: "office",
          shiftStart: dept?.shiftStartHHmm ?? "11:00",
          shiftEnd: dept?.shiftEndHHmm ?? "20:00",
          checkInAt: log.checkInAt,
          checkOutAt: log.checkOutAt,
          lateMinutes,
          outcome: log.outcome,
          state: !log.checkInAt
            ? "absent"
            : lateMinutes > 0
              ? "late"
              : "on_time",
        });
      }
    }

    return combined;
  }, [employees, logs, date, deptMap]);

  const counts = useMemo(
    () => ({
      all: rows.length,
      on_time: rows.filter((r) => r.state === "on_time").length,
      late: rows.filter((r) => r.state === "late").length,
      absent: rows.filter((r) => r.state === "absent").length,
    }),
    [rows],
  );

  const visible = useMemo(() => {
    const query = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusTab !== "all" && r.state !== statusTab) return false;
      if (deptFilter && r.departmentId !== deptFilter) return false;
      if (
        query &&
        !r.name.toLowerCase().includes(query) &&
        !r.code.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [rows, statusTab, deptFilter, q]);

  const dateLabel = useMemo(() => {
    const d = new Date(`${date}T12:00:00Z`);
    if (Number.isNaN(d.getTime())) return date;
    return new Intl.DateTimeFormat("ar-EG", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(d);
  }, [date]);

  if (loading) {
    return (
      <div className="space-y-6 p-4 lg:p-8" aria-busy="true">
        <Skeleton className="h-20 w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-4 lg:p-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-headline-lg text-hr-on-surface">
            الحضور والانصراف اليومي
          </h1>
          <p className="mt-1 text-body-md text-hr-on-surface-variant">
            {dateLabel} — بيانات حية مباشرة من قاعدة بيانات الحضور (وقت الحضور ووقت الانصراف).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <HeaderCheckoutPill />
          <button
            type="button"
            onClick={() => void loadAll(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl bg-hr-surface-container-low px-4 py-2.5 text-label-md font-semibold text-hr-on-surface hover:bg-hr-surface-container cursor-pointer"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            تحديث
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-hr-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between text-label-md text-hr-on-surface-variant">
            <span>إجمالي الموظفين</span>
            <CalendarCheck size={18} className="text-hr-primary" />
          </div>
          <div className="mt-2 text-display-md font-bold text-hr-on-surface">
            {counts.all}
          </div>
        </div>
        <div className="rounded-2xl bg-hr-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between text-label-md text-hr-on-surface-variant">
            <span>حاضر في الموعد</span>
            <UserCheck size={18} className="text-hr-tertiary" />
          </div>
          <div className="mt-2 text-display-md font-bold text-hr-tertiary">
            {counts.on_time}
          </div>
        </div>
        <div className="rounded-2xl bg-hr-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between text-label-md text-hr-on-surface-variant">
            <span>متأخر</span>
            <Clock size={18} className="text-hr-secondary" />
          </div>
          <div className="mt-2 text-display-md font-bold text-hr-secondary">
            {counts.late}
          </div>
        </div>
        <div className="rounded-2xl bg-hr-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between text-label-md text-hr-on-surface-variant">
            <span>لم يسجلوا حضورهم</span>
            <UserX size={18} className="text-hr-error" />
          </div>
          <div className="mt-2 text-display-md font-bold text-hr-error">
            {counts.absent}
          </div>
        </div>
      </div>

      {/* Date & Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-hr-surface-container-lowest p-4 shadow-sm">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDate((d) => addDays(d, -1))}
            className="grid size-10 place-items-center rounded-xl bg-hr-surface-container-low hover:bg-hr-surface-container cursor-pointer"
            aria-label="اليوم السابق"
          >
            <ChevronRight size={18} />
          </button>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value || getCairoToday())}
            className="h-10 rounded-xl bg-hr-surface-container-low px-3 text-body-md"
          />
          <button
            type="button"
            onClick={() => setDate((d) => addDays(d, 1))}
            className="grid size-10 place-items-center rounded-xl bg-hr-surface-container-low hover:bg-hr-surface-container cursor-pointer"
            aria-label="اليوم التالي"
          >
            <ChevronLeft size={18} />
          </button>
        </div>

        <div className="relative min-w-[200px] flex-1">
          <Search
            size={16}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-hr-on-surface-variant"
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="بحث باسم الموظف أو الكود..."
            className="h-10 w-full rounded-xl bg-hr-surface-container-low pr-9 pl-3 text-body-md"
          />
        </div>

        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="h-10 rounded-xl bg-hr-surface-container-low px-3 text-body-md"
        >
          <option value="">كل الأقسام</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.nameAr}
            </option>
          ))}
        </select>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["all", `الكل (${counts.all})`],
              ["on_time", `في الموعد (${counts.on_time})`],
              ["late", `متأخر (${counts.late})`],
              ["absent", `لم يسجل (${counts.absent})`],
            ] as const
          ).map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => setStatusTab(k)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                statusTab === k
                  ? "bg-hr-primary-container text-hr-on-primary"
                  : "bg-hr-surface-container-low text-hr-on-surface-variant"
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {/* Attendance Table */}
      <div className="overflow-x-auto rounded-2xl bg-hr-surface-container-lowest shadow-sm">
        <table className="w-full border-collapse text-right">
          <thead>
            <tr className="border-b border-border-subtle text-label-sm text-hr-on-surface-variant">
              <th className="px-4 py-3.5">الموظف</th>
              <th className="px-4 py-3.5">القسم / نمط العمل</th>
              <th className="px-4 py-3.5">وقت الحضور</th>
              <th className="px-4 py-3.5">وقت الانصراف</th>
              <th className="px-4 py-3.5">مدة الدوام</th>
              <th className="px-4 py-3.5">الحالة</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-body-md text-hr-on-surface-variant"
                >
                  لا توجد سجلات مطابقة لهذا اليوم.
                </td>
              </tr>
            ) : (
              visible.map((r) => (
                <tr
                  key={r.employeeId}
                  className="border-b border-border-subtle/60 last:border-none hover:bg-hr-surface-container-low/40"
                >
                  <td className="px-4 py-3.5">
                    <Link
                      href={`/admin/people/employees/${r.employeeId}`}
                      className="font-bold text-hr-on-surface hover:text-hr-primary"
                    >
                      {r.name}
                    </Link>
                    <div className="font-mono text-xs text-hr-on-surface-variant">
                      {r.code}
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="text-body-sm font-medium">
                      {r.departmentName}
                    </div>
                    <div className="mt-0.5 inline-flex items-center gap-1 text-xs text-hr-on-surface-variant">
                      {r.workMode === "remote" ? (
                        <>
                          <Laptop size={12} /> عن بُعد
                        </>
                      ) : (
                        <>
                          <Building2 size={12} /> مكتبي ({r.shiftStart}–{r.shiftEnd})
                        </>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-body-md font-bold tabular-nums text-hr-on-surface">
                    {formatCairoTime(r.checkInAt)}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-body-md font-bold tabular-nums text-hr-on-surface">
                    {formatCairoTime(r.checkOutAt)}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-body-sm tabular-nums text-hr-on-surface-variant">
                    {formatDuration(r.checkInAt, r.checkOutAt)}
                  </td>
                  <td className="px-4 py-3.5">
                    {r.state === "on_time" ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-hr-tertiary-fixed px-3 py-1 text-xs font-bold text-hr-on-tertiary-fixed">
                        <span className="h-1.5 w-1.5 rounded-full bg-hr-tertiary" />
                        حاضر في الموعد
                      </span>
                    ) : r.state === "late" ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-hr-secondary-fixed px-3 py-1 text-xs font-bold text-hr-on-secondary-fixed">
                        <span className="h-1.5 w-1.5 rounded-full bg-hr-secondary" />
                        متأخر ({r.lateMinutes} د)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-hr-error-container px-3 py-1 text-xs font-bold text-hr-on-error-container">
                        <span className="h-1.5 w-1.5 rounded-full bg-hr-error" />
                        لم يسجل بعد
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
