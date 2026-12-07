"use client";

import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { hrApiFetch } from "@/services/hr-api";
import type {
  AssignableStaffMember,
  ComplianceRow,
  DailyReportRow,
  OverdueAlertTask,
  StaffTaskRow,
} from "./data";
import { TasksDailyReportsView } from "./tasks-daily-reports-view";

interface TasksReportsApiResponse {
  assignableStaff: AssignableStaffMember[];
  tasks: StaffTaskRow[];
  dailyReports: DailyReportRow[];
  complianceRows: ComplianceRow[];
  overdueAlerts: OverdueAlertTask[];
}

export function TasksReportsClientShell() {
  const [data, setData] = useState<TasksReportsApiResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    hrApiFetch<TasksReportsApiResponse>("/tasks-reports")
      .then((res) => {
        if (!active) return;
        setData(res);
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
      <div className="space-y-6 p-4 lg:p-8" aria-busy="true">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <TasksDailyReportsView
      initialTasks={data?.tasks ?? []}
      initialReports={data?.dailyReports ?? []}
      initialStaff={data?.assignableStaff ?? []}
      initialCompliance={data?.complianceRows ?? []}
      initialOverdue={data?.overdueAlerts ?? []}
    />
  );
}
