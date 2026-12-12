"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  Clock,
  Edit3,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { HrStatCard } from "@/components/admin/hr-stat-card";
import { Skeleton } from "@/components/ui/skeleton";
import { saveBranches, useBranchesStore } from "@/services/branches-store";
import {
  saveDepartments,
  useDepartmentsStore,
  type ManagedDepartment,
} from "@/services/departments-store";
import { hrApiFetch, type ApiBranch, type ApiDepartment } from "@/services/hr-api";

function addMinutesToHHmm(hhmm: string, delta: number): string {
  const [h, m] = hhmm.split(":").map(Number);
  const total = (((h || 0) * 60 + (m || 0) + delta) % 1440 + 1440) % 1440;
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, "0")}:${String(nm).padStart(2, "0")}`;
}

export default function DepartmentsPage() {
  const branches = useBranchesStore();
  const departments = useDepartmentsStore();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Department form state
  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [branchId, setBranchId] = useState<string>("br_cairo");
  const [managerName, setManagerName] = useState("");
  const [shiftStartHHmm, setShiftStartHHmm] = useState("11:00");
  const [shiftEndHHmm, setShiftEndHHmm] = useState("20:00");
  const [earlyCheckInMinutes, setEarlyCheckInMinutes] = useState(30);
  const [graceMinutes, setGraceMinutes] = useState(10);
  const [qrCheckInCutoffMinutes, setQrCheckInCutoffMinutes] = useState(15);
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      hrApiFetch<{ items: ApiBranch[] }>("/branches").catch(() => null),
      hrApiFetch<{ items: ApiDepartment[] }>("/departments").catch(() => null),
    ])
      .then(([bRes, dRes]) => {
        if (!active) return;
        if (bRes && Array.isArray(bRes.items) && bRes.items.length > 0) {
          saveBranches(bRes.items);
          setBranchId((prev) =>
            bRes.items.some((b) => b.id === prev) ? prev : bRes.items[0].id,
          );
        }
        if (dRes && Array.isArray(dRes.items)) {
          saveDepartments(dRes.items);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setNameAr("");
    setNameEn("");
    setBranchId("br_cairo");
    setManagerName("");
    setShiftStartHHmm("11:00");
    setShiftEndHHmm("20:00");
    setEarlyCheckInMinutes(30);
    setGraceMinutes(10);
    setQrCheckInCutoffMinutes(15);
    setDescription("");
    setFormError(null);
  };

  const handleEdit = (dept: ManagedDepartment) => {
    setEditingId(dept.id);
    setNameAr(dept.nameAr);
    setNameEn(dept.nameEn ?? "");
    setBranchId(dept.branchId);
    setManagerName(dept.managerName ?? "");
    setShiftStartHHmm(dept.shiftStartHHmm);
    setShiftEndHHmm(dept.shiftEndHHmm);
    setEarlyCheckInMinutes(dept.earlyCheckInMinutes);
    setGraceMinutes(dept.graceMinutes);
    setQrCheckInCutoffMinutes(dept.qrCheckInCutoffMinutes);
    setDescription(dept.description ?? "");
    setFormError(null);
    setSavedNotice(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmed = nameAr.trim();
    if (!trimmed) {
      setFormError("يرجى إدخال اسم القسم.");
      return;
    }
    if (shiftEndHHmm <= shiftStartHHmm) {
      setFormError("موعد الانصراف يجب أن يكون بعد موعد بدء العمل.");
      return;
    }

    const payload = {
      nameAr: trimmed,
      nameEn: nameEn.trim() || undefined,
      branchId,
      managerName: managerName.trim(),
      shiftStartHHmm,
      shiftEndHHmm,
      earlyCheckInMinutes: Math.max(0, Number(earlyCheckInMinutes) || 0),
      graceMinutes: Math.max(0, Number(graceMinutes) || 0),
      qrCheckInCutoffMinutes: Math.max(0, Number(qrCheckInCutoffMinutes) || 0),
      description: description.trim() || undefined,
    };

    setSubmitting(true);
    try {
      const res = editingId
        ? await hrApiFetch<{ department: ApiDepartment }>(
            `/departments/${editingId}`,
            { method: "PATCH", body: JSON.stringify(payload) },
          )
        : await hrApiFetch<{ department: ApiDepartment }>("/departments", {
            method: "POST",
            body: JSON.stringify(payload),
          });

      const saved = res.department;
      const nextList = editingId
        ? departments.map((d) => (d.id === editingId ? saved : d))
        : [saved, ...departments];
      saveDepartments(nextList);

      setSavedNotice(
        editingId
          ? `تم تحديث قسم "${saved.nameAr}" في MongoDB بنجاح.`
          : `تم إنشاء قسم "${saved.nameAr}" وحفظه في MongoDB بنجاح.`,
      );
      resetForm();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "تعذر حفظ القسم (تأكد من تسجيل دخول CEO/HR وتشغيل الباك إند).",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setFormError(null);
    try {
      await hrApiFetch(`/departments/${id}`, { method: "DELETE" });
      saveDepartments(departments.filter((d) => d.id !== id));
      if (editingId === id) resetForm();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "تعذر حذف القسم من الخادم.",
      );
    }
  };

  const earlyPreview = addMinutesToHHmm(shiftStartHHmm, -earlyCheckInMinutes);
  const gracePreview = addMinutesToHHmm(shiftStartHHmm, graceMinutes);
  const cutoffPreview = addMinutesToHHmm(shiftStartHHmm, qrCheckInCutoffMinutes);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-sm xl:flex-row xl:items-center">
        <div className="flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-xl bg-hr-primary-fixed text-hr-primary">
            <Building2 size={24} />
          </div>
          <div>
            <h1 className="text-headline-lg text-hr-on-surface">
              إنشاء وإدارة الأقسام والمواعيد الموحدة
            </h1>
            <p className="text-body-md text-hr-on-surface-variant">
              أنشئ الأقسام، عيّن مسؤول القسم، وحدد مواعيد الحضور والانصراف مرة
              واحدة ليتم تطبيقها تلقائياً على أي موظف يُضاف للقسم
            </p>
          </div>
        </div>
        <Link
          href="/admin/people/employees/new"
          className="inline-flex items-center gap-2 rounded-xl bg-hr-primary px-4 py-2.5 text-label-md font-semibold text-hr-on-primary transition-colors hover:bg-hr-primary/90"
        >
          <Plus size={16} />
          <span>إضافة موظف جديد لقسم</span>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <HrStatCard
          label="إجمالي الأقسام المُنشأة"
          icon={Building2}
          tone="primary"
          footer="تظهر تلقائياً في شاشة الموظفين ورموز QR"
        >
          <div className="text-display-xl font-semibold">
            {departments.length}
          </div>
        </HrStatCard>

        <HrStatCard
          label="أقسام لها مسؤول معيّن"
          icon={UserCheck}
          tone="success"
          footer="مسؤول القسم هو قائد الفريق المباشر"
        >
          <div className="text-display-xl font-semibold">
            {departments.filter((d) => Boolean(d.managerId)).length}
          </div>
        </HrStatCard>

        <HrStatCard
          label="سياسة الجداول"
          icon={Clock}
          tone="secondary"
          footer="تُطبّق تلقائياً عند إضافة موظف جديد"
        >
          <div className="text-title-md font-semibold">
            موحّدة تلقائياً لكل قسم
          </div>
        </HrStatCard>
      </div>

      {savedNotice ? (
        <div className="flex items-center gap-2.5 rounded-2xl border border-success/40 bg-success-soft px-4 py-3 text-sm font-semibold text-success">
          <CheckCircle2 size={18} className="shrink-0" />
          <span>{savedNotice}</span>
        </div>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Create / Edit Department Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-sm lg:col-span-5"
        >
          <div className="flex items-center justify-between border-b border-border-subtle pb-3">
            <h2 className="text-title-md font-semibold text-hr-on-surface">
              {editingId ? "تعديل بيانات ومواعيد القسم" : "إنشاء قسم جديد"}
            </h2>
            {editingId ? (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-bold text-hr-primary hover:underline cursor-pointer"
              >
                إلغاء التعديل
              </button>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5 text-xs font-semibold text-hr-on-surface-variant">
              <span>اسم القسم *</span>
              <input
                type="text"
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                placeholder="مثال: التسويق الرقمي"
                className="h-10 w-full rounded-xl border border-border-default bg-hr-surface-container-low px-3 text-sm text-hr-on-surface outline-none focus:border-hr-primary"
                required
              />
            </label>

            <label className="block space-y-1.5 text-xs font-semibold text-hr-on-surface-variant">
              <span>الاسم بالإنجليزية (لتوليد الرقم الوظيفي) *</span>
              <input
                type="text"
                dir="ltr"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="e.g. Accounting"
                className="h-10 w-full rounded-xl border border-border-default bg-hr-surface-container-low px-3 text-sm text-hr-on-surface outline-none focus:border-hr-primary"
                required
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5 text-xs font-semibold text-hr-on-surface-variant">
              <div className="flex items-center justify-between">
                <span>الفرع الافتراضي</span>
                <Link
                  href="/admin/people/branches"
                  className="text-[11px] font-medium text-hr-primary hover:underline"
                >
                  إدارة الفروع
                </Link>
              </div>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="h-10 w-full rounded-xl border border-border-default bg-hr-surface-container-low px-3 text-sm text-hr-on-surface"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.nameAr}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5 text-xs font-semibold text-hr-on-surface-variant">
              <span>مسؤول القسم</span>
              <input
                type="text"
                value={managerName}
                onChange={(e) => setManagerName(e.target.value)}
                placeholder="اسم مسؤول القسم (اختياري)"
                className="h-10 w-full rounded-xl border border-border-default bg-hr-surface-container-low px-3 text-sm text-hr-on-surface outline-none focus:border-hr-primary"
              />
            </label>
          </div>

          {/* Unified Shift Times */}
          <div className="space-y-3 rounded-xl border border-border-subtle bg-hr-surface-container-low p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-hr-on-surface">
              <Clock size={16} strokeWidth={1.5} className="text-hr-primary" />
              <span>مواعيد الدوام الموحدة للقسم</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-medium text-hr-on-surface-variant">
                <span>بداية الدوام</span>
                <input
                  type="time"
                  value={shiftStartHHmm}
                  onChange={(e) => setShiftStartHHmm(e.target.value)}
                  className="h-10 w-full rounded-lg border border-border-default bg-hr-surface-container-lowest px-2 text-center text-sm tabular-nums text-hr-on-surface"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-hr-on-surface-variant">
                <span>نهاية الدوام (الانصراف)</span>
                <input
                  type="time"
                  value={shiftEndHHmm}
                  onChange={(e) => setShiftEndHHmm(e.target.value)}
                  className="h-10 w-full rounded-lg border border-border-default bg-hr-surface-container-lowest px-2 text-center text-sm tabular-nums text-hr-on-surface"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1 text-xs font-medium text-hr-on-surface-variant">
                <span>حضور مبكر (د)</span>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={earlyCheckInMinutes}
                  onChange={(e) => setEarlyCheckInMinutes(Number(e.target.value))}
                  className="h-9 w-full rounded-lg border border-border-default bg-hr-surface-container-lowest px-2 text-center text-xs tabular-nums text-hr-on-surface"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-hr-on-surface-variant">
                <span>سماح التأخير (د)</span>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={graceMinutes}
                  onChange={(e) => setGraceMinutes(Number(e.target.value))}
                  className="h-9 w-full rounded-lg border border-border-default bg-hr-surface-container-lowest px-2 text-center text-xs tabular-nums text-hr-on-surface"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-hr-on-surface-variant">
                <span>إغلاق QR (د)</span>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={qrCheckInCutoffMinutes}
                  onChange={(e) =>
                    setQrCheckInCutoffMinutes(Number(e.target.value))
                  }
                  className="h-9 w-full rounded-lg border border-border-default bg-hr-surface-container-lowest px-2 text-center text-xs tabular-nums text-hr-on-surface"
                />
              </label>
            </div>

            <div className="rounded-lg bg-hr-primary-fixed/50 px-3 py-2 text-xs font-medium tabular-nums text-hr-primary">
              نافذة QR الحضور:{" "}
              <bdi dir="ltr">
                {earlyPreview} – {cutoffPreview}
              </bdi>{" "}
              • السماح حتى <bdi dir="ltr">{gracePreview}</bdi> • الانصراف من{" "}
              <bdi dir="ltr">{shiftEndHHmm}</bdi>
            </div>
          </div>

          <label className="block space-y-1.5 text-xs font-medium text-hr-on-surface-variant">
            <span>وصف مختصر (اختياري)</span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="ملاحظات الجدول أو مهام القسم"
              className="w-full rounded-xl border border-border-default bg-hr-surface-container-low p-3 text-sm text-hr-on-surface outline-none focus:border-hr-primary"
            />
          </label>

          {formError ? (
            <div className="rounded-xl bg-hr-error-container px-3 py-2 text-xs font-semibold text-hr-error">
              {formError}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-hr-primary text-sm font-semibold text-hr-on-primary shadow-sm transition-colors hover:bg-hr-primary/90 disabled:opacity-60 cursor-pointer"
          >
            <Plus size={16} strokeWidth={1.5} />
            <span>
              {submitting
                ? "جارٍ الحفظ..."
                : editingId
                  ? "حفظ التعديلات على القسم"
                  : "إنشاء القسم وتوحيد المواعيد"}
            </span>
          </button>
        </form>

        {/* Existing Departments Directory */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-title-md font-semibold text-hr-on-surface">
              الأقسام المعتمدة (<span className="tabular-nums">{departments.length}</span>)
            </h2>
            <span className="text-xs text-hr-on-surface-variant">
              تظهر تلقائياً في شاشة الموظفين ورموز QR
            </span>
          </div>

          {loading ? (
            <div className="grid gap-4">
              <Skeleton className="h-32 w-full rounded-2xl" />
              <Skeleton className="h-32 w-full rounded-2xl" />
            </div>
          ) : departments.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border-default bg-hr-surface-container-lowest p-10 text-center">
              <Building2 size={28} strokeWidth={1.5} className="text-hr-on-surface-variant opacity-60" />
              <div className="text-sm font-semibold text-hr-on-surface">
                لا توجد أقسام مُنشأة بعد
              </div>
              <p className="text-xs text-hr-on-surface-variant">
                استخدم نموذج &quot;إنشاء قسم جديد&quot; لإضافة أول قسم وتحديد
                مسؤوله ومواعيد دوامه الموحدة
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {departments.map((dept) => {
                const branchName =
                  branches.find((b) => b.id === dept.branchId)?.nameAr ??
                  dept.branchId;
                const early = addMinutesToHHmm(
                  dept.shiftStartHHmm,
                  -dept.earlyCheckInMinutes,
                );
                const cutoff = addMinutesToHHmm(
                  dept.shiftStartHHmm,
                  dept.qrCheckInCutoffMinutes,
                );

                return (
                  <div
                    key={dept.id}
                    className="rounded-2xl border border-border-subtle bg-hr-surface-container-lowest p-5 shadow-sm transition-colors"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-semibold text-hr-on-surface">
                            {dept.nameAr}
                          </h3>
                          <span className="rounded-full bg-hr-surface-container px-2.5 py-0.5 text-xs font-medium text-hr-on-surface-variant">
                            {branchName}
                          </span>
                        </div>
                        {dept.description ? (
                          <p className="mt-1 text-xs text-hr-on-surface-variant">
                            {dept.description}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEdit(dept)}
                          aria-label={`تعديل ${dept.nameAr}`}
                          className="grid size-8 place-items-center rounded-lg border border-border-default text-hr-on-surface-variant transition-colors hover:bg-hr-surface-container hover:text-hr-primary cursor-pointer"
                        >
                          <Edit3 size={15} strokeWidth={1.5} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(dept.id)}
                          aria-label={`حذف ${dept.nameAr}`}
                          className="grid size-8 place-items-center rounded-lg border border-border-default text-hr-on-surface-variant transition-colors hover:bg-hr-error-container hover:text-hr-error cursor-pointer"
                        >
                          <Trash2 size={15} strokeWidth={1.5} />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-2.5 text-xs sm:grid-cols-3">
                      <div className="flex items-center gap-2 rounded-xl bg-hr-surface-container-low px-3 py-2.5">
                        <ShieldCheck size={16} strokeWidth={1.5} className="shrink-0 text-hr-on-surface-variant" />
                        <div className="min-w-0">
                          <div className="text-xs text-hr-on-surface-variant">
                            مسؤول القسم
                          </div>
                          <div className="truncate font-semibold text-hr-on-surface">
                            {dept.managerName || "غير محدد"}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 rounded-xl bg-hr-surface-container-low px-3 py-2.5">
                        <Clock size={16} strokeWidth={1.5} className="shrink-0 text-hr-on-surface-variant" />
                        <div>
                          <div className="text-xs text-hr-on-surface-variant">
                            الدوام الموحّد (<bdi dir="ltr" className="tabular-nums">{early}–{cutoff}</bdi>)
                          </div>
                          <div className="font-semibold tabular-nums text-hr-on-surface" dir="ltr">
                            {dept.shiftStartHHmm} – {dept.shiftEndHHmm}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 rounded-xl bg-hr-surface-container-low px-3 py-2.5">
                        <Users size={16} strokeWidth={1.5} className="shrink-0 text-hr-on-surface-variant" />
                        <div>
                          <div className="text-xs text-hr-on-surface-variant">
                            الموظفون المسجلون
                          </div>
                          <div className="font-semibold tabular-nums text-hr-on-surface">
                            0 موظف
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
