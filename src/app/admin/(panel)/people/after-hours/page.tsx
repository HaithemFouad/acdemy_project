"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { hrApiFetch, type ApiEmployee } from "@/services/hr-api";

interface AfterHoursItem {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  validFrom: string;
  validTo: string;
  reason: string;
  status: "active" | "revoked";
  isCurrentlyValid: boolean;
  grantedByName: string;
  modifiedByName?: string | null;
  revokedByName?: string | null;
}

interface LoginAuditItem {
  id: string;
  employeeName: string;
  email: string;
  mode: string;
  ipAddress: string;
  branchId: string;
  attendanceTouched: boolean;
  note: string;
  createdAt?: string | null;
}

export default function AfterHoursPermissionsPage() {
  const [employees, setEmployees] = useState<ApiEmployee[]>([]);
  const [items, setItems] = useState<AfterHoursItem[]>([]);
  const [loginLogs, setLoginLogs] = useState<LoginAuditItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [employeeId, setEmployeeId] = useState("");
  const [validFrom, setValidFrom] = useState("");
  const [validTo, setValidTo] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [empRes, ahRes] = await Promise.all([
        hrApiFetch<{ items: ApiEmployee[] }>("/employees").catch(() => ({
          items: [],
        })),
        hrApiFetch<{ items: AfterHoursItem[]; loginLogs: LoginAuditItem[] }>(
          "/after-hours",
        ).catch(() => ({ items: [], loginLogs: [] })),
      ]);
      const emps = (empRes.items ?? []).filter((e) => e.roleId !== "ceo");
      setEmployees(emps);
      if (!employeeId && emps.length > 0) setEmployeeId(emps[0].id);
      setItems(ahRes.items ?? []);
      setLoginLogs(ahRes.loginLogs ?? []);
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    if (!employeeId || !validFrom || !validTo) {
      setError("يرجى اختيار الموظف وتحديد فترة الصلاحية.");
      return;
    }
    setSubmitting(true);
    try {
      await hrApiFetch("/after-hours", {
        method: "POST",
        body: JSON.stringify({
          employeeId,
          validFrom: new Date(validFrom).toISOString(),
          validTo: new Date(validTo).toISOString(),
          reason: reason.trim(),
        }),
      });
      setReason("");
      setFeedback("تم منح صلاحية الدخول بعد ساعات العمل الرسمية بنجاح.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر منح الصلاحية.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevoke = async (id: string) => {
    setError(null);
    try {
      await hrApiFetch(`/after-hours/${id}/revoke`, { method: "PATCH" });
      setFeedback("تم إلغاء صلاحية الدخول بعد الدوام.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر إلغاء الصلاحية.");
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
            <Badge variant="primary">الموارد البشرية · فصل الحضور</Badge>
            <h1 className="text-2xl font-extrabold text-text-primary">
              صلاحيات الدخول بعد ساعات العمل
            </h1>
            <p className="text-sm text-text-secondary">
              منح وتعديل وإلغاء إذن دخول الموظفين للنظام خارج أوقات الدوام
              الرسمية دون إنشاء أو تعديل أي سجل حضور أو انصراف.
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

      <form onSubmit={handleGrant} className="glass space-y-4 p-6">
        <h2 className="flex items-center gap-2 text-base font-bold text-text-primary">
          <ShieldCheck size={18} className="text-primary" />
          <span>منح إذن دخول بعد الدوام</span>
        </h2>

        <div className="grid gap-4 md:grid-cols-4">
          <label className="space-y-1.5 text-xs font-semibold text-text-secondary">
            <span>الموظف</span>
            <select
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="field-glass h-11 w-full px-3 text-sm text-text-primary"
            >
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.fullName} ({e.code})
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-xs font-semibold text-text-secondary">
            <span>بداية الصلاحية</span>
            <input
              type="datetime-local"
              value={validFrom}
              onChange={(e) => setValidFrom(e.target.value)}
              className="field-glass h-11 w-full px-3 text-sm text-text-primary"
              required
            />
          </label>

          <label className="space-y-1.5 text-xs font-semibold text-text-secondary">
            <span>نهاية الصلاحية</span>
            <input
              type="datetime-local"
              value={validTo}
              onChange={(e) => setValidTo(e.target.value)}
              className="field-glass h-11 w-full px-3 text-sm text-text-primary"
              required
            />
          </label>

          <label className="space-y-1.5 text-xs font-semibold text-text-secondary">
            <span>السبب</span>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="مثال: متابعة تسليم طارئ"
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
            <UserCheck size={16} />
            <span>{submitting ? "جارٍ الحفظ..." : "منح الصلاحية"}</span>
          </Button>
        </div>
      </form>

      <section className="glass overflow-hidden">
        <div className="border-b border-[color:var(--glass-border)] p-5">
          <h2 className="text-base font-bold text-text-primary">
            سجل صلاحيات الدخول بعد الدوام ({items.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-right text-sm">
            <thead className="bg-[rgba(255,255,255,0.03)] text-xs text-text-muted">
              <tr className="border-b border-[color:var(--glass-border)]">
                <th className="px-4 py-3">الموظف</th>
                <th className="px-4 py-3">من</th>
                <th className="px-4 py-3">إلى</th>
                <th className="px-4 py-3">السبب</th>
                <th className="px-4 py-3">بواسطة</th>
                <th className="px-4 py-3">الحالة</th>
                <th className="px-4 py-3">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--glass-border)]">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-text-muted">
                    لا توجد صلاحيات دخول بعد الدوام مسجلة.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3 font-semibold text-text-primary">
                      {item.employeeName}{" "}
                      <span className="text-xs text-text-muted">
                        ({item.employeeCode})
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums" dir="ltr">
                      {new Date(item.validFrom).toLocaleString("ar-EG")}
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums" dir="ltr">
                      {new Date(item.validTo).toLocaleString("ar-EG")}
                    </td>
                    <td className="px-4 py-3 text-xs text-text-secondary">
                      {item.reason || "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-text-secondary">
                      {item.grantedByName}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          item.status === "revoked"
                            ? "danger"
                            : item.isCurrentlyValid
                              ? "success"
                              : "warning"
                        }
                      >
                        {item.status === "revoked"
                          ? "ملغاة"
                          : item.isCurrentlyValid
                            ? "نشطة الآن"
                            : "مجدولة / منتهية"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {item.status === "active" && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => void handleRevoke(item.id)}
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

      <section className="glass overflow-hidden">
        <div className="border-b border-[color:var(--glass-border)] p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-text-primary">
            <Clock size={18} className="text-secondary" />
            <span>سجل تدقيق الدخول (Login Audit Log)</span>
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-right text-sm">
            <thead className="bg-[rgba(255,255,255,0.03)] text-xs text-text-muted">
              <tr className="border-b border-[color:var(--glass-border)]">
                <th className="px-4 py-3">الموظف</th>
                <th className="px-4 py-3">الوضع</th>
                <th className="px-4 py-3">تأثير الحضور</th>
                <th className="px-4 py-3">IP</th>
                <th className="px-4 py-3">التوقيت</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--glass-border)]">
              {loginLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-text-muted">
                    لا توجد عمليات دخول مسجلة في سجل التدقيق بعد.
                  </td>
                </tr>
              ) : (
                loginLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-3 font-medium text-text-primary">
                      {l.employeeName}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          l.mode === "after_hours_permission"
                            ? "secondary"
                            : "primary"
                        }
                      >
                        {l.mode === "after_hours_permission"
                          ? "بعد الدوام (بإذن)"
                          : "دوام رسمي"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {l.attendanceTouched ? (
                        <span className="inline-flex items-center gap-1 text-success">
                          <CheckCircle2 size={14} /> تم تسجيل الحضور
                        </span>
                      ) : (
                        <span className="text-text-muted">
                          لم يُنشأ أو يُعدّل سجل حضور
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums" dir="ltr">
                      {l.ipAddress || "—"}
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums" dir="ltr">
                      {l.createdAt
                        ? new Date(l.createdAt).toLocaleString("ar-EG")
                        : "—"}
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
