"use client";

import { useCallback, useEffect, useState } from "react";
import { Clock, RefreshCw, Send, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { HrStatCard } from "@/components/admin/hr-stat-card";
import { hrApiFetch } from "@/services/hr-api";

interface LateWorkspaceResponse {
  config: {
    monthlyMinutes: number;
    renewalDay: number;
    renewalTimeHHmm: string;
    timezone: string;
    reasonRequired: boolean;
  };
  allowance: {
    periodKey: string;
    nextRenewalLabel: string;
    totalMinutes: number;
    usedMinutes: number;
    remainingMinutes: number;
  };
  requests: Array<{
    id: string;
    dateKey: string;
    periodKey: string;
    requestedMinutes: number;
    reason: string;
    status: "approved" | "rejected" | "cancelled";
    autoApproved: boolean;
  }>;
}

function getCairoToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
  }).format(new Date());
}

export default function MyLatePermissionsPage() {
  const [data, setData] = useState<LateWorkspaceResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const [dateKey, setDateKey] = useState("");
  const [requestedMinutes, setRequestedMinutes] = useState("30");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDateKey((prev) => prev || getCairoToday());
  }, []);

  const loadData = useCallback(async () => {
    try {
      const res = await hrApiFetch<LateWorkspaceResponse>("/late-permissions/my");
      setData(res);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    const mins = Number(requestedMinutes);
    if (!Number.isFinite(mins) || mins < 1 || mins > 120) {
      setError("يرجى إدخال عدد دقائق صحيح بين 1 و 120.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await hrApiFetch<{ remainingMinutes: number }>(
        "/late-permissions/my",
        {
          method: "POST",
          body: JSON.stringify({
            dateKey,
            requestedMinutes: mins,
            reason: reason.trim(),
          }),
        },
      );
      setReason("");
      setFeedback(
        `تمت الموافقة التلقائية على إذن التأخير (${mins} دقيقة). الرصيد المتبقي: ${res.remainingMinutes} دقيقة.`,
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر تقديم الطلب.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id: string) => {
    setError(null);
    setFeedback(null);
    try {
      await hrApiFetch(`/late-permissions/my/${id}/cancel`, {
        method: "PATCH",
      });
      setFeedback("تم إلغاء الطلب واسترداد الدقائق إلى رصيدك الشهري.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر إلغاء الطلب.");
    }
  };

  return (
    <div className="space-y-6">
      <section className="glass relative overflow-hidden">
        <div
          className="h-1 w-full"
          style={{ backgroundImage: "var(--hra-gradient-brand)" }}
        />
        <div className="flex flex-col gap-4 p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <Badge variant="primary">بوابة الموظف · إذن التأخير الشهري</Badge>
            <h1 className="text-2xl font-extrabold text-text-primary">
              إذن التأخير الشهري (ساعتان شهرياً)
            </h1>
            <p className="text-sm text-text-secondary">
              رصيد 120 دقيقة شهرياً يُعتمد تلقائياً عند توفر الرصيد ويُخصم من
              دقائق التأخير الفعلية مع الحفاظ على وقت الحضور الأصلي.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              setLoading(true);
              void loadData();
            }}
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : undefined} />
            <span>تحديث</span>
          </Button>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        <HrStatCard
          label="الرصيد المتبقي"
          icon={Clock}
          tone="success"
          footer={`فترة الرصيد: ${data?.allowance.periodKey ?? "—"}`}
        >
          <div className="text-3xl font-extrabold tabular-nums">
            {data?.allowance.remainingMinutes ?? 120} دقيقة
          </div>
        </HrStatCard>

        <HrStatCard
          label="المستخدم في هذه الفترة"
          icon={Clock}
          tone="warning"
          footer={`من إجمالي ${data?.allowance.totalMinutes ?? 120} دقيقة`}
        >
          <div className="text-3xl font-extrabold tabular-nums">
            {data?.allowance.usedMinutes ?? 0} دقيقة
          </div>
        </HrStatCard>

        <HrStatCard
          label="موعد التجديد القادم"
          icon={Clock}
          tone="primary"
          footer={data?.config.timezone ?? "Africa/Cairo"}
        >
          <div className="text-lg font-bold tabular-nums" dir="ltr">
            {data?.allowance.nextRenewalLabel ?? "—"}
          </div>
        </HrStatCard>
      </div>

      <form onSubmit={handleSubmit} className="glass space-y-4 p-6">
        <h2 className="text-base font-bold text-text-primary">
          طلب إذن تأخير جديد (موافقة تلقائية فورية)
        </h2>

        <div className="grid gap-4 md:grid-cols-3">
          <label className="space-y-1.5 text-xs font-semibold text-text-secondary">
            <span>تاريخ الحضور</span>
            <input
              type="date"
              value={dateKey}
              onChange={(e) => setDateKey(e.target.value)}
              className="field-glass h-11 w-full px-3 text-sm text-text-primary"
              required
            />
          </label>

          <label className="space-y-1.5 text-xs font-semibold text-text-secondary">
            <span>المدة المطلوبة (بالدقائق)</span>
            <input
              type="number"
              min={1}
              max={120}
              value={requestedMinutes}
              onChange={(e) => setRequestedMinutes(e.target.value)}
              className="field-glass h-11 w-full px-3 text-sm text-text-primary"
              required
            />
          </label>

          <label className="space-y-1.5 text-xs font-semibold text-text-secondary">
            <span>
              السبب {data?.config.reasonRequired ? "(مطلوب)" : "(اختياري)"}
            </span>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="مثال: ظرف مواصلات طارئ"
              required={Boolean(data?.config.reasonRequired)}
              className="field-glass h-11 w-full px-3 text-sm text-text-primary"
            />
          </label>
        </div>

        {error && (
          <div className="rounded-xl bg-danger-soft px-4 py-2.5 text-xs font-semibold text-danger">
            {error}
          </div>
        )}
        {feedback && (
          <div className="rounded-xl bg-success-soft px-4 py-2.5 text-xs font-semibold text-success">
            {feedback}
          </div>
        )}

        <div className="flex justify-end">
          <Button type="submit" disabled={submitting}>
            <Send size={16} />
            <span>{submitting ? "جارٍ الإرسال..." : "تقديم الطلب"}</span>
          </Button>
        </div>
      </form>

      <section className="glass overflow-hidden">
        <div className="border-b border-[color:var(--glass-border)] p-5">
          <h2 className="text-base font-bold text-text-primary">
            سجل طلبات إذن التأخير ({data?.requests.length ?? 0})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[580px] text-right text-sm">
            <thead className="bg-[rgba(255,255,255,0.03)] text-xs text-text-muted">
              <tr className="border-b border-[color:var(--glass-border)]">
                <th className="px-4 py-3">التاريخ</th>
                <th className="px-4 py-3">المدة</th>
                <th className="px-4 py-3">السبب</th>
                <th className="px-4 py-3">الحالة</th>
                <th className="px-4 py-3">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--glass-border)]">
              {!data || data.requests.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-text-muted">
                    لم تقم بتقديم طلبات إذن تأخير بعد.
                  </td>
                </tr>
              ) : (
                data.requests.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 tabular-nums" dir="ltr">
                      {r.dateKey}
                    </td>
                    <td className="px-4 py-3 font-bold tabular-nums">
                      {r.requestedMinutes} دقيقة
                    </td>
                    <td className="px-4 py-3 text-xs text-text-secondary">
                      {r.reason || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          r.status === "approved" ? "success" : "danger"
                        }
                      >
                        {r.status === "approved" ? "معتمد تلقائياً" : "ملغى"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {r.status === "approved" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void handleCancel(r.id)}
                        >
                          <XCircle size={14} />
                          <span>إلغاء واسترداد</span>
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
