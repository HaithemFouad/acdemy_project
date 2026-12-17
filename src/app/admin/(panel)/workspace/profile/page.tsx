"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Landmark,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  UserCircle2,
  AlertTriangle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { HrStatCard } from "@/components/admin/hr-stat-card";
import {
  changeMyPassword,
  getMyAttendanceSummary,
  getMyProfile,
  hrApiFetch,
  type ApiMyAttendanceSummary,
  type ApiMyProfile,
} from "@/services/hr-api";

interface MyLateSummary {
  allowance?: {
    remainingMinutes: number;
    totalMinutes: number;
    usedMinutes: number;
  };
}

interface MyLeavesSummary {
  balances?: {
    regular?: { remaining: number; total: number };
    casual?: { remaining: number; total: number };
    sick?: { remaining: number; total: number };
  };
}

function getCairoMonth(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
  })
    .format(new Date())
    .slice(0, 7);
}

function formatTimeCairo(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      timeZone: "Africa/Cairo",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "—";
  }
}

const ROLE_LABELS: Record<string, string> = {
  ceo: "المدير التنفيذي (CEO)",
  hr: "الموارد البشرية",
  department_head: "مسؤول قسم",
  team_lead: "قائد فريق",
  finance: "الحسابات والمالية",
  assist: "موظف",
  staff: "موظف",
};

export default function MyProfilePage() {
  const [profile, setProfile] = useState<ApiMyProfile | null>(null);
  const [summary, setSummary] = useState<ApiMyAttendanceSummary | null>(null);
  const [lateRemaining, setLateRemaining] = useState<number | null>(null);
  const [lateTotal, setLateTotal] = useState<number>(120);
  const [leaveSummary, setLeaveSummary] = useState<MyLeavesSummary | null>(null);
  const [month, setMonth] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [loadingMonth, setLoadingMonth] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [pwSubmitting, setPwSubmitting] = useState(false);
  const [pwFeedback, setPwFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadAll = useCallback(async (targetMonth: string) => {
    setLoadError(null);
    try {
      const [prof, att, lateRes, leaveRes] = await Promise.all([
        getMyProfile(),
        getMyAttendanceSummary(targetMonth),
        hrApiFetch<MyLateSummary>("/late-permissions/my").catch(() => null),
        hrApiFetch<MyLeavesSummary>("/leaves/my").catch(() => null),
      ]);
      setProfile(prof);
      setSummary(att);
      if (lateRes?.allowance) {
        setLateRemaining(lateRes.allowance.remainingMinutes);
        setLateTotal(lateRes.allowance.totalMinutes);
      }
      if (leaveRes) {
        setLeaveSummary(leaveRes);
      }
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "تعذر تحميل بيانات الملف الشخصي.",
      );
    } finally {
      setLoading(false);
      setLoadingMonth(false);
    }
  }, []);

  useEffect(() => {
    const target = month || getCairoMonth();
    if (!month) {
      setMonth(target);
      return;
    }
    void loadAll(target);
  }, [loadAll, month]);

  const handleMonthChange = (nextMonth: string) => {
    setLoadingMonth(true);
    setMonth(nextMonth);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwFeedback(null);

    if (!currentPassword.trim()) {
      setPwFeedback({
        type: "error",
        text: "يرجى إدخال كلمة المرور الحالية.",
      });
      return;
    }
    if (newPassword.length < 6) {
      setPwFeedback({
        type: "error",
        text: "كلمة المرور الجديدة يجب ألا تقل عن 6 أحرف.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwFeedback({
        type: "error",
        text: "كلمتا المرور غير متطابقتين.",
      });
      return;
    }

    setPwSubmitting(true);
    try {
      const res = await changeMyPassword({
        currentPassword,
        newPassword,
      });
      setPwFeedback({
        type: "success",
        text: res.messageAr || "تم تغيير كلمة المرور بنجاح.",
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setProfile((prev) =>
        prev ? { ...prev, mustChangePassword: false } : prev,
      );
    } catch (err) {
      setPwFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "تعذر تغيير كلمة المرور.",
      });
    } finally {
      setPwSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="glass p-8 text-center text-sm text-text-muted">
        جاري تحميل الملف الشخصي...
      </div>
    );
  }

  if (loadError || !profile) {
    return (
      <div className="glass space-y-3 p-6 text-center">
        <p className="text-sm text-danger">
          {loadError || "تعذر تحميل بيانات الملف الشخصي."}
        </p>
        <Button
          variant="secondary"
          onClick={() => {
            setLoading(true);
            void loadAll(month);
          }}
        >
          <RefreshCw size={14} />
          <span>إعادة المحاولة</span>
        </Button>
      </div>
    );
  }

  const englishFullName = [
    profile.firstNameEn,
    profile.secondNameEn,
    profile.thirdNameEn,
  ]
    .filter(Boolean)
    .join(" ");

  const hasBankInfo = Boolean(
    profile.bankAccount?.accountHolderName ||
      profile.bankAccount?.bankName ||
      profile.bankAccount?.accountNumber ||
      profile.bankAccount?.iban,
  );

  return (
    <div className="space-y-6">
      {/* Hero Profile Card */}
      <section className="glass overflow-hidden">
        <div
          className="h-1 w-full"
          style={{
            background: "linear-gradient(90deg, #8b5cf6, #2dd4bf)",
          }}
        />
        <div className="flex flex-col gap-6 p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8b5cf6] to-[#6d3df0] text-white shadow-lg shadow-[#7c4dff]/25">
              <UserCircle2 size={32} />
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-text-primary">
                  {profile.fullName}
                </h1>
                <span className="tag-purple font-mono text-xs" dir="ltr">
                  {profile.code}
                </span>
                <span className="tag-teal text-xs">
                  {ROLE_LABELS[profile.roleId] ?? profile.roleId}
                </span>
              </div>
              {englishFullName ? (
                <p className="text-xs text-text-muted" dir="ltr">
                  {englishFullName}
                </p>
              ) : null}
              <p className="text-sm text-text-muted">
                {profile.jobTitle || "موظف بالأكاديمية"} •{" "}
                {profile.departmentName}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border-default bg-white/5 px-3 py-1 text-text-primary">
                  <Building2 size={13} className="text-accent-text" />
                  <span>{profile.branchName}</span>
                  {profile.isTemporaryBranch ? (
                    <Badge variant="warning">تكليف مؤقت</Badge>
                  ) : null}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border-default bg-white/5 px-3 py-1 text-text-primary">
                  <Clock size={13} className="text-teal-text" />
                  <span>
                    الدوام:{" "}
                    <bdi dir="ltr" className="tabular-nums">
                      {profile.shiftStartHHmm} – {profile.shiftEndHHmm}
                    </bdi>{" "}
                    (سماح {profile.graceMinutes} د)
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border-default bg-white/5 px-3 py-1 text-text-primary">
                  {profile.workMode === "office" ? "حضور بالمقر" : "عمل عن بُعد"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 text-xs text-text-muted lg:items-end">
            <div className="flex items-center gap-2">
              <Mail size={14} className="text-accent-text" />
              <span dir="ltr">{profile.email}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone size={14} className="text-teal-text" />
              <span dir="ltr">{profile.phone || "غير مسجل"}</span>
            </div>
            {profile.isTemporaryBranch && profile.temporaryAssignmentEndsAt ? (
              <div className="text-[11px] text-amber-400">
                الفرع الأساسي: {profile.primaryBranchName} (ينتهي التكليف:{" "}
                <bdi dir="ltr">
                  {profile.temporaryAssignmentEndsAt.slice(0, 10)}
                </bdi>
                )
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Attendance KPI Cards */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-text-primary">
              ملخص الحضور والتأخيرات
            </h2>
            <p className="text-xs text-text-muted">
              إحصائيات حضورك الفعلي ودقائق التأخير المسجلة للشهر المحدد
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-text-muted" htmlFor="profile-month">
              الشهر:
            </label>
            <input
              id="profile-month"
              type="month"
              value={month}
              onChange={(e) => handleMonthChange(e.target.value)}
              className="field-glass h-10 px-3 text-xs tabular-nums"
              dir="ltr"
            />
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setLoadingMonth(true);
                void loadAll(month);
              }}
              disabled={loadingMonth}
            >
              <RefreshCw
                size={13}
                className={loadingMonth ? "animate-spin" : ""}
              />
              <span>تحديث</span>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <HrStatCard
            label="أيام الحضور الفعلية"
            icon={CalendarCheck2}
            tone="primary"
            footer={`خلال شهر ${summary?.month ?? month}`}
          >
            {summary?.attendedDays ?? 0}
          </HrStatCard>
          <HrStatCard
            label="الحضور في الموعد"
            icon={CheckCircle2}
            tone="success"
            footer="أيام بدون أي تأخير"
          >
            {summary?.onTimeDays ?? 0}
          </HrStatCard>
          <HrStatCard
            label="التأخيرات المسجلة"
            icon={AlertTriangle}
            tone={(summary?.totalLateMinutes ?? 0) > 0 ? "warning" : "neutral"}
            footer={`${summary?.lateDays ?? 0} يوم تأخير${
              (summary?.totalExcusedLateMinutes ?? 0) > 0
                ? ` (معفى ${summary?.totalExcusedLateMinutes} د بإذن)`
                : ""
            }`}
          >
            {summary?.totalLateMinutes ?? 0} د
          </HrStatCard>
          <HrStatCard
            label="رصيد إذن التأخير المتبقي"
            icon={Clock}
            tone="secondary"
            footer={`من أصل ${lateTotal} دقيقة شهريًا`}
          >
            {lateRemaining !== null ? `${lateRemaining} د` : `${lateTotal} د`}
          </HrStatCard>
        </div>
      </section>

      {/* Main Grid: Attendance Table + Password & Bank Details */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Monthly Attendance & Lateness Log */}
        <section className="glass overflow-hidden xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default px-5 py-4">
            <div>
              <h3 className="text-sm font-bold text-text-primary">
                سجل الحضور والتأخيرات الشهري
              </h3>
              <p className="text-xs text-text-muted">
                تفاصيل أوقات الحضور والانصراف ودقائق التأخير عن آخر موعد مسموح
              </p>
            </div>
            <Badge variant="default">
              {summary?.records.length ?? 0} يوم مسجّل
            </Badge>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-right text-xs">
              <thead>
                <tr className="border-b border-border-default bg-white/[0.03] text-text-muted">
                  <th className="px-4 py-3 font-medium">التاريخ</th>
                  <th className="px-4 py-3 font-medium">وقت الحضور</th>
                  <th className="px-4 py-3 font-medium">وقت الانصراف</th>
                  <th className="px-4 py-3 font-medium">الفرع</th>
                  <th className="px-4 py-3 font-medium">الحالة والتأخير</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-default">
                {!summary || summary.records.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-sm text-text-muted"
                    >
                      لا توجد سجلات حضور مسجلة لهذا الشهر حتى الآن.
                    </td>
                  </tr>
                ) : (
                  summary.records.map((row) => (
                    <tr
                      key={row.id}
                      className="transition-colors hover:bg-white/[0.03]"
                    >
                      <td
                        className="whitespace-nowrap px-4 py-3 font-medium tabular-nums text-text-primary"
                        dir="ltr"
                      >
                        {row.dateKey}
                      </td>
                      <td
                        className="whitespace-nowrap px-4 py-3 tabular-nums text-text-primary"
                        dir="ltr"
                      >
                        {formatTimeCairo(row.checkInAt)}
                      </td>
                      <td
                        className="whitespace-nowrap px-4 py-3 tabular-nums text-text-muted"
                        dir="ltr"
                      >
                        {formatTimeCairo(row.checkOutAt)}
                      </td>
                      <td className="px-4 py-3 text-text-muted">
                        {row.branchName}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {row.lateMinutes > 0 ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="warning">
                              متأخر {row.lateMinutes} دقيقة
                            </Badge>
                            {row.excusedLateMinutes > 0 ? (
                              <span className="text-[11px] text-teal-text">
                                (خصم {row.excusedLateMinutes} د إذن)
                              </span>
                            ) : null}
                          </div>
                        ) : (
                          <Badge variant="success">في الموعد</Badge>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right Column: Change Password + Bank & Leave Balances */}
        <div className="space-y-6">
          {/* Change Password Card */}
          <section className="glass p-5">
            <div className="mb-4 flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#8b5cf6]/15 text-accent-text">
                <KeyRound size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-text-primary">
                  الأمان وتغيير كلمة المرور
                </h3>
                <p className="text-xs text-text-muted">
                  قم بتحديث كلمة مرور حسابك في أي وقت
                </p>
              </div>
            </div>

            {profile.mustChangePassword ? (
              <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
                يُفضّل تغيير كلمة المرور الافتراضية الخاصة بك الآن لتأمين
                حسابك.
              </div>
            ) : null}

            <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="current-password"
                  className="block text-xs font-medium text-text-muted"
                >
                  كلمة المرور الحالية
                </label>
                <div className="relative">
                  <input
                    id="current-password"
                    type={showCurrent ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="أدخل كلمة المرور الحالية"
                    className="field-glass w-full pl-10 pr-3 text-sm"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((v) => !v)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
                    aria-label="إظهار أو إخفاء كلمة المرور الحالية"
                  >
                    {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="new-password"
                  className="block text-xs font-medium text-text-muted"
                >
                  كلمة المرور الجديدة
                </label>
                <div className="relative">
                  <input
                    id="new-password"
                    type={showNew ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="6 أحرف على الأقل"
                    className="field-glass w-full pl-10 pr-3 text-sm"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
                    aria-label="إظهار أو إخفاء كلمة المرور الجديدة"
                  >
                    {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="confirm-password"
                  className="block text-xs font-medium text-text-muted"
                >
                  تأكيد كلمة المرور الجديدة
                </label>
                <input
                  id="confirm-password"
                  type={showNew ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="أعد كتابة كلمة المرور الجديدة"
                  className="field-glass w-full px-3 text-sm"
                  autoComplete="new-password"
                />
              </div>

              {pwFeedback ? (
                <div
                  className={`rounded-xl border px-3 py-2 text-xs ${
                    pwFeedback.type === "success"
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      : "border-rose-500/30 bg-rose-500/10 text-rose-300"
                  }`}
                >
                  {pwFeedback.text}
                </div>
              ) : null}

              <Button
                type="submit"
                variant="primary"
                className="w-full"
                disabled={pwSubmitting}
              >
                <ShieldCheck size={15} />
                <span>
                  {pwSubmitting ? "جاري التحديث..." : "حفظ كلمة المرور الجديدة"}
                </span>
              </Button>
            </form>
          </section>

          {/* Leave Balances Summary */}
          {leaveSummary?.balances ? (
            <section className="glass space-y-3 p-5">
              <h3 className="text-sm font-bold text-text-primary">
                أرصدة الإجازات السنوية
              </h3>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl border border-border-default bg-white/[0.03] p-2.5">
                  <div className="text-text-muted">اعتيادي</div>
                  <div className="mt-1 text-sm font-bold tabular-nums text-text-primary">
                    {leaveSummary.balances.regular?.remaining ?? 0} /{" "}
                    {leaveSummary.balances.regular?.total ?? 14}
                  </div>
                </div>
                <div className="rounded-xl border border-border-default bg-white/[0.03] p-2.5">
                  <div className="text-text-muted">عارضة</div>
                  <div className="mt-1 text-sm font-bold tabular-nums text-text-primary">
                    {leaveSummary.balances.casual?.remaining ?? 0} /{" "}
                    {leaveSummary.balances.casual?.total ?? 7}
                  </div>
                </div>
                <div className="rounded-xl border border-border-default bg-white/[0.03] p-2.5">
                  <div className="text-text-muted">مرضي</div>
                  <div className="mt-1 text-sm font-bold tabular-nums text-text-primary">
                    {leaveSummary.balances.sick?.remaining ?? 0} /{" "}
                    {leaveSummary.balances.sick?.total ?? 10}
                  </div>
                </div>
              </div>
            </section>
          ) : null}

          {/* Bank Account Card (Read-only) */}
          <section className="glass space-y-3 p-5">
            <div className="flex items-center gap-2">
              <Landmark size={16} className="text-teal-text" />
              <h3 className="text-sm font-bold text-text-primary">
                بيانات التحويل البنكي للراتب
              </h3>
            </div>
            {hasBankInfo ? (
              <dl className="space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-text-muted">اسم صاحب الحساب</dt>
                  <dd className="font-medium text-text-primary">
                    {profile.bankAccount?.accountHolderName || "—"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-text-muted">البنك</dt>
                  <dd className="font-medium text-text-primary">
                    {profile.bankAccount?.bankName || "—"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-text-muted">رقم الحساب</dt>
                  <dd className="font-mono text-text-primary" dir="ltr">
                    {profile.bankAccount?.accountNumber || "—"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-text-muted">IBAN</dt>
                  <dd className="font-mono text-text-primary" dir="ltr">
                    {profile.bankAccount?.iban || "—"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-text-muted">SWIFT</dt>
                  <dd className="font-mono text-text-primary" dir="ltr">
                    {profile.bankAccount?.swiftCode || "—"}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-xs text-text-muted">
                لم يتم تسجيل بيانات حساب بنكي بعد — يرجى التواصل مع الموارد
                البشرية.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
