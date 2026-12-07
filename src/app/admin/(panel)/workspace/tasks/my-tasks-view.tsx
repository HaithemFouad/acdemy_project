"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  Play,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { hrApiFetch } from "@/services/hr-api";

interface MyTaskItem {
  code: string;
  title: string;
  description: string;
  departmentFull: string;
  sentDate: string;
  dueDateLabel: string;
  status: "new" | "in_progress" | "overdue" | "completed";
  statusBadgeLabel: string;
}

interface WorkspaceTasksResponse {
  employee: {
    fullName: string;
    code: string;
    departmentName: string;
  };
  tasks: MyTaskItem[];
}

const STATUS_DOT: Record<MyTaskItem["status"], string> = {
  new: "bg-sky-500",
  in_progress: "bg-amber-500",
  overdue: "bg-rose-500",
  completed: "bg-emerald-500",
};

type TaskTab = "all" | MyTaskItem["status"];

export function MyTasksView() {
  const [tasks, setTasks] = useState<MyTaskItem[]>([]);
  const [empName, setEmpName] = useState("");
  const [deptName, setDeptName] = useState("");
  const [tab, setTab] = useState<TaskTab>("all");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const loadTasks = useCallback(async () => {
    const res = await hrApiFetch<WorkspaceTasksResponse>("/tasks-reports/my");
    setTasks(res.tasks ?? []);
    setEmpName(res.employee?.fullName ?? "");
    setDeptName(res.employee?.departmentName ?? "");
  }, []);

  useEffect(() => {
    let active = true;
    loadTasks()
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadTasks]);

  const counts = useMemo(
    () => ({
      all: tasks.length,
      new: tasks.filter((t) => t.status === "new").length,
      in_progress: tasks.filter((t) => t.status === "in_progress").length,
      completed: tasks.filter((t) => t.status === "completed").length,
      overdue: tasks.filter((t) => t.status === "overdue").length,
    }),
    [tasks],
  );

  const visibleTasks = useMemo(
    () =>
      tab === "all" ? tasks : tasks.filter((t) => t.status === tab),
    [tasks, tab],
  );

  const updateStatus = (
    code: string,
    nextStatus: "in_progress" | "completed",
  ) => {
    if (isPending) return;
    setNotice(null);
    startTransition(async () => {
      try {
        await hrApiFetch(
          `/tasks-reports/my/tasks/${encodeURIComponent(code)}/status`,
          {
            method: "PATCH",
            body: JSON.stringify({ status: nextStatus }),
          },
        );
        await loadTasks();
        setNotice(
          nextStatus === "completed"
            ? "تم تحديد المهمة كمكتملة"
            : "تم بدء تنفيذ المهمة",
        );
      } catch (err) {
        setNotice(
          err instanceof Error ? err.message : "تعذر تحديث حالة المهمة",
        );
      }
    });
  };

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true">
        <Skeleton className="h-20 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-text-primary">المهام</h1>
          <p className="mt-1 text-sm text-text-secondary">
            {empName ? `${empName} — ${deptName}` : "المهام وطلبات التقارير المسندة من الموارد البشرية"}
          </p>
        </div>

        <Link
          href="/admin/workspace/daily-report"
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-border-default bg-surface-elevated px-4 text-sm font-medium text-text-primary hover:bg-surface"
        >
          <FileText size={16} strokeWidth={1.5} />
          <span>إرسال التقرير اليومي</span>
        </Link>
      </header>

      {notice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-border-subtle bg-surface-elevated px-4 py-3 text-sm font-medium text-text-primary"
        >
          <CheckCircle2
            size={16}
            strokeWidth={1.5}
            className="shrink-0 text-emerald-600"
          />
          <span>{notice}</span>
        </div>
      ) : null}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["all", `الكل (${counts.all})`],
            ["new", `جديدة (${counts.new})`],
            ["in_progress", `قيد التنفيذ (${counts.in_progress})`],
            ["completed", `مكتملة (${counts.completed})`],
            ["overdue", `متأخرة (${counts.overdue})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-xl px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
              tab === key
                ? "bg-primary text-text-on-accent"
                : "border border-border-subtle bg-surface text-text-secondary hover:text-text-primary"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tasks List */}
      {visibleTasks.length === 0 ? (
        <div className="rounded-2xl border border-border-subtle bg-surface p-10 text-center">
          <ClipboardList
            size={28}
            strokeWidth={1.5}
            className="mx-auto text-text-muted"
          />
          <p className="mt-3 text-sm text-text-secondary">
            لا توجد مهام مسندة في هذا التبويب حالياً
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleTasks.map((task) => (
            <article
              key={task.code}
              className="rounded-2xl border border-border-subtle bg-surface p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-text-muted">
                      {task.code}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle px-2.5 py-0.5 text-xs font-medium text-text-primary">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[task.status]}`}
                      />
                      <span>{task.statusBadgeLabel}</span>
                    </span>
                  </div>
                  <h2 className="text-base font-semibold text-text-primary">
                    {task.title}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {task.status === "new" || task.status === "overdue" ? (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => updateStatus(task.code, "in_progress")}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border-default bg-surface-elevated px-3 text-xs font-medium text-text-primary hover:bg-surface cursor-pointer"
                    >
                      <Play size={14} strokeWidth={1.5} />
                      <span>بدء التنفيذ</span>
                    </button>
                  ) : null}

                  {task.status !== "completed" ? (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => updateStatus(task.code, "completed")}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-medium text-text-on-accent hover:opacity-90 cursor-pointer"
                    >
                      <CheckCircle2 size={14} strokeWidth={1.5} />
                      <span>تم الإنجاز</span>
                    </button>
                  ) : null}
                </div>
              </div>

              <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                {task.description}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-border-subtle pt-3 text-xs text-text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar size={14} strokeWidth={1.5} />
                  <span>تاريخ الإسناد: {task.sentDate}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <Clock size={14} strokeWidth={1.5} />
                  <span>الموعد النهائي: {task.dueDateLabel}</span>
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
