"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Laptop,
  Send,
  User,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { hrApiFetch } from "@/services/hr-api";

interface WorkspaceEmployee {
  id: string;
  fullName: string;
  code: string;
  email: string;
  jobTitle: string;
  departmentId: string;
  departmentName: string;
  branchId: string;
  branchName: string;
  workMode: "office" | "remote";
  shiftStart: string;
  shiftEnd: string;
}

interface MyReportItem {
  id: string;
  reportDate: string;
  sentTime: string;
  progressPercent: number | null;
  status: "received" | "review" | "not_sent" | "late";
  summary: string;
  hrAuditNote: string;
}

interface WorkspaceResponse {
  employee: WorkspaceEmployee;
  reports: MyReportItem[];
}

const REPORT_STATUS_META: Record<
  MyReportItem["status"],
  { label: string; dotClass: string }
> = {
  received: { label: "تم الاستلام", dotClass: "bg-emerald-500" },
  review: { label: "قيد المراجعة", dotClass: "bg-amber-500" },
  late: { label: "متأخر", dotClass: "bg-rose-500" },
  not_sent: { label: "غير مرسل", dotClass: "bg-slate-400" },
};

function getCairoToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
  }).format(new Date());
}

export function DailyReportView() {
  const [employee, setEmployee] = useState<WorkspaceEmployee | null>(null);
  const [reports, setReports] = useState<MyReportItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [reportDate, setReportDate] = useState<string>(() => getCairoToday());
  const [progressPercent, setProgressPercent] = useState<string>("100");
  const [summary, setSummary] = useState<string>("");
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const loadWorkspace = useCallback(async () => {
    const res = await hrApiFetch<WorkspaceResponse>("/tasks-reports/my");
    setEmployee(res.employee);
    setReports(res.reports ?? []);
  }, []);

  useEffect(() => {
    let active = true;
    loadWorkspace()
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadWorkspace]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim() || isPending) return;
    setNotice(null);

    startTransition(async () => {
      try {
        await hrApiFetch("/tasks-reports/my/report", {
          method: "POST",
          body: JSON.stringify({
            reportDate,
            progressPercent: Math.min(
              100,
              Math.max(0, Number(progressPercent) || 100),
            ),
            summary: summary.trim(),
          }),
        });
        await loadWorkspace();
        setSummary("");
        setNotice("تم إرسال التقرير اليومي وحفظه بنجاح");
      } catch (err) {
        setNotice(
          err instanceof Error ? err.message : "تعذر إرسال التقرير اليومي",
        );
      }
    });
  };

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-text-primary">
            التقرير اليومي
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            بياناتك الوظيفية وإرسال تقرير الإنجاز اليومي إلى الموارد البشرية
          </p>
        </div>
      </header>

      {/* Employee & Department Info Card */}
      {employee ? (
        <section className="rounded-2xl border border-border-subtle bg-surface p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-start gap-3">
              <User
                size={18}
                strokeWidth={1.5}
                className="mt-0.5 shrink-0 text-text-secondary"
              />
              <div>
                <div className="text-xs text-text-muted">الموظف</div>
                <div className="text-sm font-medium text-text-primary">
                  {employee.fullName}
                </div>
                <div className="font-mono text-xs text-text-secondary">
                  {employee.code}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Building2
                size={18}
                strokeWidth={1.5}
                className="mt-0.5 shrink-0 text-text-secondary"
              />
              <div>
                <div className="text-xs text-text-muted">القسم والفرع</div>
                <div className="text-sm font-medium text-text-primary">
                  {employee.departmentName}
                </div>
                <div className="text-xs text-text-secondary">
                  {employee.branchName}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Laptop
                size={18}
                strokeWidth={1.5}
                className="mt-0.5 shrink-0 text-text-secondary"
              />
              <div>
                <div className="text-xs text-text-muted">المسمى ونمط العمل</div>
                <div className="text-sm font-medium text-text-primary">
                  {employee.jobTitle}
                </div>
                <div className="text-xs text-text-secondary">
                  {employee.workMode === "remote" ? "عن بُعد" : "مكتبي"}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock
                size={18}
                strokeWidth={1.5}
                className="mt-0.5 shrink-0 text-text-secondary"
              />
              <div>
                <div className="text-xs text-text-muted">مواعيد الدوام</div>
                <div
                  className="font-mono text-sm font-medium text-text-primary"
                  dir="ltr"
                >
                  {employee.shiftStart} – {employee.shiftEnd}
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : null}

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

      {/* Submit Daily Report Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-border-subtle bg-surface p-6"
      >
        <div className="flex items-center gap-2 border-b border-border-subtle pb-3">
          <FileText
            size={18}
            strokeWidth={1.5}
            className="text-text-secondary"
          />
          <h2 className="text-base font-semibold text-text-primary">
            إرسال التقرير اليومي
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-xs font-medium text-text-secondary">
            <span className="flex items-center gap-1.5">
              <Calendar size={14} strokeWidth={1.5} />
              <span>تاريخ التقرير</span>
            </span>
            <input
              type="date"
              required
              value={reportDate}
              onChange={(e) => setReportDate(e.target.value)}
              className="h-10 w-full rounded-xl border border-border-default bg-surface-elevated px-3 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </label>

          <label className="space-y-1.5 text-xs font-medium text-text-secondary">
            <span>نسبة إنجاز مهام اليوم (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              required
              value={progressPercent}
              onChange={(e) => setProgressPercent(e.target.value)}
              className="h-10 w-full rounded-xl border border-border-default bg-surface-elevated px-3 font-mono text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </label>
        </div>

        <label className="block space-y-1.5 text-xs font-medium text-text-secondary">
          <span>ملخص الأعمال المنجزة</span>
          <textarea
            rows={4}
            required
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="اكتب ما تم إنجازه اليوم والملاحظات المهمة"
            className="w-full rounded-xl border border-border-default bg-surface-elevated p-3 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isPending || !summary.trim()}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-text-on-accent transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <Send size={16} strokeWidth={1.5} />
            <span>{isPending ? "جارٍ الإرسال" : "إرسال التقرير"}</span>
          </button>
        </div>
      </form>

      {/* Submitted Reports History */}
      <section className="rounded-2xl border border-border-subtle bg-surface p-6">
        <h2 className="mb-4 text-base font-semibold text-text-primary">
          سجل التقارير المرسلة ({reports.length})
        </h2>

        {reports.length === 0 ? (
          <p className="py-6 text-center text-sm text-text-secondary">
            لم يتم إرسال تقارير يومية بعد
          </p>
        ) : (
          <div className="space-y-3">
            {reports.map((rep) => {
              const meta = REPORT_STATUS_META[rep.status];
              return (
                <div
                  key={rep.id}
                  className="rounded-xl border border-border-subtle bg-surface-elevated p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3 text-xs text-text-secondary">
                      <span className="font-mono font-semibold text-text-primary">
                        {rep.reportDate}
                      </span>
                      <span className="font-mono">{rep.sentTime}</span>
                      {rep.progressPercent !== null ? (
                        <span className="font-mono">
                          الإنجاز: {rep.progressPercent}%
                        </span>
                      ) : null}
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle px-2.5 py-0.5 text-xs font-medium text-text-primary">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`}
                      />
                      <span>{meta.label}</span>
                    </span>
                  </div>

                  <p className="mt-2 text-sm leading-relaxed text-text-primary">
                    {rep.summary}
                  </p>

                  {rep.hrAuditNote ? (
                    <div className="mt-2 rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs text-text-secondary">
                      ملاحظة الموارد البشرية: {rep.hrAuditNote}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
