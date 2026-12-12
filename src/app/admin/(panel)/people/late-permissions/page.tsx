"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Save, Settings2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { hrApiFetch } from "@/services/hr-api";

interface LateAdminResponse {
  config: {
    monthlyMinutes: number;
    renewalDay: number;
    renewalTimeHHmm: string;
    timezone: string;
    reasonRequired: boolean;
  };
  periodKey: string;
  nextRenewalLabel: string;
  allowances: Array<{
    id: string;
    employeeName: string;
    employeeCode: string;
    totalMinutes: number;
    usedMinutes: number;
    remainingMinutes: number;
  }>;
  requests: Array<{
    id: string;
    employeeName: string;
    employeeCode: string;
    dateKey: string;
    requestedMinutes: number;
    reason: string;
    status: "approved" | "rejected" | "cancelled";
  }>;
}

export default function HrLatePermissionsSettingsPage() {
  const [data, setData] = useState<LateAdminResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const [monthlyMinutes, setMonthlyMinutes] = useState("120");
  const [renewalDay, setRenewalDay] = useState("1");
  const [renewalTimeHHmm, setRenewalTimeHHmm] = useState("00:00");
  const [timezone, setTimezone] = useState("Africa/Cairo");
  const [reasonRequired, setReasonRequired] = useState(false);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await hrApiFetch<LateAdminResponse>("/late-permissions");
      setData(res);
      setMonthlyMinutes(String(res.config.monthlyMinutes));
      setRenewalDay(String(res.config.renewalDay));
      setRenewalTimeHHmm(res.config.renewalTimeHHmm);
      setTimezone(res.config.timezone);
      setReasonRequired(Boolean(res.config.reasonRequired));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSaving(true);
    try {
      await hrApiFetch("/late-permissions/config", {
        method: "PATCH",
        body: JSON.stringify({
          monthlyMinutes: Number(monthlyMinutes) || 120,
          renewalDay: Number(renewalDay) || 1,
          renewalTimeHHmm,
          timezone: timezone.trim() || "Africa/Cairo",
          reasonRequired,
        }),
      });
      setFeedback("تم حفظ إعدادات تجديد رصيد إذن التأخير بنجاح.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر حفظ الإعدادات.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancelRequest = async (id: string) => {
    try {
      await hrApiFetch(`/late-permissions/${id}/cancel`, { method: "PATCH" });
      setFeedback("تم إلغاء الطلب واسترداد الدقائق للموظف.");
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
            <Badge variant="primary">الموارد البشرية · إذن التأخير الشهري</Badge>
            <h1 className="text-2xl font-extrabold text-text-primary">
              إعدادات تجديد إذن التأخير الشهري
            </h1>
            <p className="text-sm text-text-secondary">
              تحديد يوم ووقت تجديد رصيد الساعتين الشهري (120 دقيقة) ومتابعة
              أرصدة الموظفين وطلباتهم.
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

      <form onSubmit={handleSaveConfig} className="glass space-y-4 p-6">
        <h2 className="flex items-center gap-2 text-base font-bold text-text-primary">
          <Settings2 size={18} className="text-primary" />
          <span>جدول التجديد الشهري ({data?.periodKey ?? "—"})</span>
        </h2>

        <div className="grid gap-4 md:grid-cols-4">
          <label className="space-y-1.5 text-xs font-semibold text-text-secondary">
            <span>الرصيد الشهري (بالدقائق)</span>
            <input
              type="number"
              min={1}
              max={600}
              value={monthlyMinutes}
              onChange={(e) => setMonthlyMinutes(e.target.value)}
              className="field-glass h-11 w-full px-3 text-sm text-text-primary"
            />
          </label>

          <label className="space-y-1.5 text-xs font-semibold text-text-secondary">
            <span>يوم التجديد الشهري (1 - 28)</span>
            <input
              type="number"
              min={1}
              max={28}
              value={renewalDay}
              onChange={(e) => setRenewalDay(e.target.value)}
              className="field-glass h-11 w-full px-3 text-sm text-text-primary"
            />
          </label>

          <label className="space-y-1.5 text-xs font-semibold text-text-secondary">
            <span>وقت التجديد</span>
            <input
              type="time"
              value={renewalTimeHHmm}
              onChange={(e) => setRenewalTimeHHmm(e.target.value)}
              className="field-glass h-11 w-full px-3 text-sm text-text-primary"
            />
          </label>

          <label className="space-y-1.5 text-xs font-semibold text-text-secondary">
            <span>المنطقة الزمنية</span>
            <input
              type="text"
              dir="ltr"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="field-glass h-11 w-full px-3 text-sm text-text-primary"
            />
          </label>
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold text-text-primary cursor-pointer">
          <input
            type="checkbox"
            checked={reasonRequired}
            onChange={(e) => setReasonRequired(e.target.checked)}
          />
          <span>إلزام الموظف بكتابة سبب عند تقديم إذن التأخير</span>
        </label>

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

        <div className="flex items-center justify-between">
          <span className="text-xs text-text-muted" dir="ltr">
            Next Renewal: {data?.nextRenewalLabel ?? "—"}
          </span>
          <Button type="submit" disabled={saving}>
            <Save size={16} />
            <span>{saving ? "جارٍ الحفظ..." : "حفظ الإعدادات"}</span>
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
          <table className="w-full min-w-[620px] text-right text-sm">
            <thead className="bg-[rgba(255,255,255,0.03)] text-xs text-text-muted">
              <tr className="border-b border-[color:var(--glass-border)]">
                <th className="px-4 py-3">الموظف</th>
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
                  <td colSpan={6} className="px-4 py-8 text-center text-text-muted">
                    لا توجد طلبات إذن تأخير مسجلة.
                  </td>
                </tr>
              ) : (
                data.requests.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-semibold text-text-primary">
                      {r.employeeName}{" "}
                      <span className="text-xs text-text-muted">
                        ({r.employeeCode})
                      </span>
                    </td>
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
                          onClick={() => void handleCancelRequest(r.id)}
                        >
                          <XCircle size={14} />
                          <span>إلغاء</span>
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
