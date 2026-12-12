"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Clock, RefreshCw, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAccess } from "@/lib/rbac/permission-checker";
import {
  hrApiFetch,
  type ApiBranch,
  type ApiEmployee,
} from "@/services/hr-api";

interface TempAssignmentItem {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  originalBranchId: string;
  originalBranchName: string;
  targetBranchId: string;
  targetBranchName: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: "pending_ceo" | "approved" | "rejected" | "cancelled";
  effectiveState: string;
  createdByName: string;
  decidedByName?: string | null;
}

const STATE_META: Record<
  string,
  { label: string; variant: "warning" | "success" | "primary" | "danger" | "default" }
> = {
  pending_ceo: { label: "بانتظار اعتماد CEO", variant: "warning" },
  scheduled: { label: "معتمد (مجدول)", variant: "primary" },
  active: { label: "ساري الآن", variant: "success" },
  expired: { label: "منتهي (عاد للأساسي)", variant: "default" },
  rejected: { label: "مرفوض", variant: "danger" },
  cancelled: { label: "ملغى", variant: "danger" },
};

export function TemporaryBranchAssignmentsSection({
  employees,
  branches,
}: {
  employees: ApiEmployee[];
  branches: Array<{ id: string; nameAr: string } | ApiBranch>;
}) {
  const access = useAccess();
  const isCeo = access.roleId === "ceo";

  const [items, setItems] = useState<TempAssignmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [employeeId, setEmployeeId] = useState("");
  const [targetBranchId, setTargetBranchId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");

  useEffect(() => {
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Cairo",
    }).format(new Date());
    setStartDate((prev) => prev || today);
    setEndDate((prev) => prev || today);
  }, []);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAssignments = useCallback(async () => {
    try {
      const res = await hrApiFetch<{ items: TempAssignmentItem[] }>(
        "/branch-assignments",
      );
      setItems(res.items ?? []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAssignments();
  }, [loadAssignments]);

  useEffect(() => {
    if (!employeeId && employees.length > 0) setEmployeeId(employees[0].id);
  }, [employeeId, employees]);

  useEffect(() => {
    if (!targetBranchId && branches.length > 0) {
      const firstId =
        "branchId" in branches[0] ? branches[0].branchId : branches[0].id;
      setTargetBranchId(firstId);
    }
  }, [targetBranchId, branches]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSubmitting(true);
    try {
      await hrApiFetch("/branch-assignments", {
        method: "POST",
        body: JSON.stringify({
          employeeId,
          targetBranchId,
          startDate,
          endDate,
          reason: reason.trim(),
        }),
      });
      setReason("");
      setFeedback("تم رفع طلب التكليف المؤقت لاعتماد المدير التنفيذي (CEO).");
      await loadAssignments();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر إنشاء التكليف المؤقت.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecide = async (id: string, status: "approved" | "rejected") => {
    setError(null);
    setFeedback(null);
    try {
      await hrApiFetch(`/branch-assignments/${id}/decide`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setFeedback(
        status === "approved"
          ? "تم اعتماد التكليف المؤقت للفرع."
          : "تم رفض طلب التكليف المؤقت.",
      );
      await loadAssignments();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر تنفيذ القرار.");
    }
  };

  return (
    <section className="glass space-y-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-text-primary">
            <Clock size={18} className="text-primary" />
            <span>التكليف المؤقت لفروع الأكاديمية (اعتماد CEO)</span>
          </h2>
          <p className="text-xs text-text-muted">
            تعيين مؤقت بفترة محددة مع الحفاظ الدائم على الفرع الأساسي وعودة
            تلقائية بعد انتهاء المدة.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setLoading(true);
            void loadAssignments();
          }}
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : undefined} />
          <span>تحديث</span>
        </Button>
      </div>

      <form onSubmit={handleCreate} className="grid gap-3 md:grid-cols-5">
        <label className="space-y-1 text-xs font-semibold text-text-secondary">
          <span>الموظف</span>
          <select
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            className="field-glass h-10 w-full px-2.5 text-xs text-text-primary"
          >
            {employees
              .filter((e) => e.roleId !== "ceo")
              .map((e) => (
                <option key={e.id} value={e.id}>
                  {e.fullName} ({e.code})
                </option>
              ))}
          </select>
        </label>

        <label className="space-y-1 text-xs font-semibold text-text-secondary">
          <span>الفرع المؤقت</span>
          <select
            value={targetBranchId}
            onChange={(e) => setTargetBranchId(e.target.value)}
            className="field-glass h-10 w-full px-2.5 text-xs text-text-primary"
          >
            {branches.map((b) => {
              const bId = "branchId" in b ? b.branchId : b.id;
              return (
                <option key={bId} value={bId}>
                  {b.nameAr}
                </option>
              );
            })}
          </select>
        </label>

        <label className="space-y-1 text-xs font-semibold text-text-secondary">
          <span>من تاريخ</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="field-glass h-10 w-full px-2.5 text-xs text-text-primary"
            required
          />
        </label>

        <label className="space-y-1 text-xs font-semibold text-text-secondary">
          <span>إلى تاريخ</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="field-glass h-10 w-full px-2.5 text-xs text-text-primary"
            required
          />
        </label>

        <div className="flex items-end">
          <Button type="submit" size="sm" disabled={submitting} className="w-full h-10">
            {submitting ? "جارٍ الإرسال..." : "رفع للاعتماد"}
          </Button>
        </div>

        <label className="space-y-1 text-xs font-semibold text-text-secondary md:col-span-5">
          <span>سبب التكليف المؤقت</span>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="مثال: تغطية فرع دمياط خلال فترة الاختبارات"
            className="field-glass h-10 w-full px-3 text-xs text-text-primary"
          />
        </label>
      </form>

      {error && (
        <div className="rounded-xl bg-danger-soft px-4 py-2 text-xs font-semibold text-danger">
          {error}
        </div>
      )}
      {feedback && (
        <div className="rounded-xl bg-success-soft px-4 py-2 text-xs font-semibold text-success">
          {feedback}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-right text-xs">
          <thead className="bg-[rgba(255,255,255,0.03)] text-text-muted">
            <tr className="border-b border-[color:var(--glass-border)]">
              <th className="px-3 py-2.5">الموظف</th>
              <th className="px-3 py-2.5">الفرع الأساسي</th>
              <th className="px-3 py-2.5">الفرع المؤقت</th>
              <th className="px-3 py-2.5">الفترة</th>
              <th className="px-3 py-2.5">الحالة</th>
              <th className="px-3 py-2.5">قرار CEO</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[color:var(--glass-border)]">
            {items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-text-muted">
                  لا توجد تكليفات مؤقتة مسجلة.
                </td>
              </tr>
            ) : (
              items.map((item) => {
                const meta = STATE_META[item.effectiveState] ?? {
                  label: item.effectiveState,
                  variant: "default" as const,
                };
                return (
                  <tr key={item.id}>
                    <td className="px-3 py-2.5 font-semibold text-text-primary">
                      {item.employeeName} ({item.employeeCode})
                    </td>
                    <td className="px-3 py-2.5 text-text-secondary">
                      {item.originalBranchName}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-text-primary">
                      {item.targetBranchName}
                    </td>
                    <td className="px-3 py-2.5 tabular-nums" dir="ltr">
                      {item.startDate} → {item.endDate}
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                    </td>
                    <td className="px-3 py-2.5">
                      {item.status === "pending_ceo" && isCeo ? (
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => void handleDecide(item.id, "approved")}
                          >
                            <CheckCircle2 size={13} />
                            <span>اعتماد</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => void handleDecide(item.id, "rejected")}
                          >
                            <XCircle size={13} />
                            <span>رفض</span>
                          </Button>
                        </div>
                      ) : (
                        <span className="text-text-muted">
                          {item.decidedByName || "—"}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
