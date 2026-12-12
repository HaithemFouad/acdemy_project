"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  Building2,
  CheckCircle2,
  Clock,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { saveBranches, useBranchesStore } from "@/services/branches-store";
import {
  saveDepartments,
  useDepartmentsStore,
} from "@/services/departments-store";
import { hrApiFetch, type ApiBranch, type ApiDepartment, type ApiEmployee, type ApiTransfer } from "@/services/hr-api";
import { TemporaryBranchAssignmentsSection } from "./temporary-branch-assignments-section";

export default function EmployeeTransfersPage() {
  const branches = useBranchesStore();
  const departments = useDepartmentsStore();
  const [staffDirectory, setStaffDirectory] = useState<ApiEmployee[]>([]);
  const [transferHistory, setTransferHistory] = useState<ApiTransfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [transferEmpId, setTransferEmpId] = useState<string>("");
  const [transferTargetDeptId, setTransferTargetDeptId] = useState<string>("");
  const [transferTargetBranchId, setTransferTargetBranchId] =
    useState<string>("br_cairo");
  const [transferReason, setTransferReason] = useState(
    "إعادة هيكلة وتدعيم القسم بالكفاءات",
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      hrApiFetch<{ items: ApiBranch[] }>("/branches").catch(() => ({
        items: [],
      })),
      hrApiFetch<{ items: ApiDepartment[] }>("/departments").catch(() => ({
        items: [],
      })),
      hrApiFetch<{ items: ApiEmployee[] }>("/employees").catch(() => ({
        items: [],
      })),
      hrApiFetch<{ items: ApiTransfer[] }>("/transfers").catch(() => ({
        items: [],
      })),
    ])
      .then(([branchesRes, deptsRes, empsRes, trRes]) => {
        if (!active) return;
        if (branchesRes.items.length > 0) {
          saveBranches(branchesRes.items);
          setTransferTargetBranchId((prev) =>
            branchesRes.items.some((b) => b.id === prev)
              ? prev
              : branchesRes.items[0].id,
          );
        }
        if (deptsRes.items.length > 0) {
          saveDepartments(deptsRes.items);
          setTransferTargetDeptId((prev) => prev || deptsRes.items[0].id);
        }
        setStaffDirectory(empsRes.items);
        if (empsRes.items.length > 0) {
          setTransferEmpId((prev) => prev || empsRes.items[0].id);
        }
        setTransferHistory(trRes.items);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const selectedEmp = useMemo(
    () => staffDirectory.find((e) => e.id === transferEmpId) ?? staffDirectory[0],
    [staffDirectory, transferEmpId],
  );

  const targetDept = useMemo(
    () => departments.find((d) => d.id === transferTargetDeptId),
    [departments, transferTargetDeptId],
  );

  const handleExecuteTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!selectedEmp || !transferTargetDeptId) return;

    setSubmitting(true);
    try {
      const res = await hrApiFetch<{ transfer: ApiTransfer }>("/transfers", {
        method: "POST",
        body: JSON.stringify({
          employeeId: selectedEmp.id,
          toDepartmentId: transferTargetDeptId,
          toBranchId: transferTargetBranchId,
          reason: transferReason.trim() || "نقل تنظيمي",
        }),
      });

      setStaffDirectory((prev) =>
        prev.map((emp) =>
          emp.id === selectedEmp.id
            ? {
                ...emp,
                departmentId: transferTargetDeptId,
                departmentName: targetDept?.nameAr ?? transferTargetDeptId,
                branchId: transferTargetBranchId,
              }
            : emp,
        ),
      );
      setTransferHistory((prev) => [res.transfer, ...prev]);
      setNotice(
        `تم نقل ${selectedEmp.fullName} إلى قسم "${res.transfer.toDepartmentName}" وحفظه في MongoDB بنجاح.`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "تعذر تنفيذ النقل في الخادم.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-sm xl:flex-row xl:items-center">
        <div className="flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-xl bg-hr-secondary-fixed text-hr-on-secondary-fixed">
            <ArrowLeftRight size={22} />
          </div>
          <div>
            <h1 className="text-headline-lg text-hr-on-surface">
              نقل موظف من قسم إلى قسم آخر / تغيير الفريق أو الفرع
            </h1>
            <p className="text-body-md text-hr-on-surface-variant">
              صفحة مستقلة لتنفيذ التنقلات التنظيمية بين الأقسام والفروع مع تحديث
              قائد القسم ومواعيد العمل تلقائياً
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/people/departments"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border-default bg-hr-surface-container-low px-3.5 py-2 text-xs font-semibold text-hr-on-surface hover:bg-hr-surface-container"
          >
            <Building2 size={15} strokeWidth={1.5} />
            <span>الأقسام والمواعيد</span>
          </Link>
          <Link
            href="/admin/people/employees/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-hr-primary px-3.5 py-2 text-xs font-semibold text-hr-on-primary"
          >
            <Users size={15} strokeWidth={1.5} />
            <span>إضافة موظف جديد</span>
          </Link>
        </div>
      </div>

      {notice ? (
        <div className="flex items-center gap-2.5 rounded-2xl border border-success/40 bg-success-soft px-4 py-3 text-sm font-semibold text-success">
          <CheckCircle2 size={18} className="shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}

      {error ? (
        <div className="flex items-center gap-2.5 rounded-2xl border border-danger/40 bg-danger-soft px-4 py-3 text-sm font-semibold text-danger">
          <ShieldAlert size={18} className="shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Transfer Form */}
      {loading ? (
        <div className="space-y-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-sm">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
      ) : (
        <form
          onSubmit={handleExecuteTransfer}
          className="space-y-5 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-sm"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <label className="block space-y-1.5 text-xs font-semibold text-hr-on-surface-variant">
              <span>الموظف المراد نقله</span>
              <select
                value={transferEmpId}
                onChange={(e) => setTransferEmpId(e.target.value)}
                disabled={staffDirectory.length === 0}
                className="h-11 w-full rounded-xl border border-border-default bg-hr-surface-container-low px-3 text-sm font-semibold text-hr-on-surface disabled:opacity-60"
              >
                {staffDirectory.length === 0 ? (
                  <option value="">لا يوجد موظفون مسجلون بعد</option>
                ) : (
                  staffDirectory.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.fullName} ({emp.code})
                    </option>
                  ))
                )}
              </select>
              {selectedEmp ? (
                <span className="block text-xs text-hr-on-surface-variant">
                  الحالي:{" "}
                  <strong className="text-hr-on-surface">
                    {selectedEmp.departmentName}
                  </strong>{" "}
                  •{" "}
                  {branches.find((b) => b.id === selectedEmp.branchId)?.nameAr ??
                    selectedEmp.branchId}
                </span>
              ) : null}
            </label>

            <label className="block space-y-1.5 text-xs font-semibold text-hr-on-surface-variant">
              <span>القسم الجديد (المنقول إليه)</span>
              <select
                value={transferTargetDeptId}
                onChange={(e) => setTransferTargetDeptId(e.target.value)}
                disabled={departments.length === 0}
                className="h-11 w-full rounded-xl border border-border-default bg-hr-surface-container-low px-3 text-sm font-semibold text-hr-primary disabled:opacity-60"
              >
                {departments.length === 0 ? (
                  <option value="">لا توجد أقسام</option>
                ) : (
                  departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nameAr}
                    </option>
                  ))
                )}
              </select>
            </label>

            <label className="block space-y-1.5 text-xs font-semibold text-hr-on-surface-variant">
              <span>الفرع المعتمد بعد النقل</span>
              <select
                value={transferTargetBranchId}
                onChange={(e) => setTransferTargetBranchId(e.target.value)}
                className="h-11 w-full rounded-xl border border-border-default bg-hr-surface-container-low px-3 text-sm text-hr-on-surface"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.nameAr}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {targetDept ? (
            <div className="flex flex-wrap items-center gap-4 rounded-xl bg-hr-primary-fixed/40 px-4 py-3 text-xs font-semibold text-hr-primary">
              <span className="flex items-center gap-1.5">
                <ShieldCheck size={15} />
                <span>
                  قائد القسم (وقائد الفريق المباشر):{" "}
                  <strong>{targetDept.managerName || "غير محدد"}</strong>
                </span>
              </span>
              <span className="flex items-center gap-1.5 tabular-nums">
                <Clock size={15} />
                <span>
                  مواعيد الدوام الموحدة بعد النقل:{" "}
                  <bdi dir="ltr">
                    {targetDept.shiftStartHHmm} – {targetDept.shiftEndHHmm}
                  </bdi>
                </span>
              </span>
            </div>
          ) : null}

          <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
            <input
              type="text"
              value={transferReason}
              onChange={(e) => setTransferReason(e.target.value)}
              placeholder="سبب النقل الإداري"
              className="h-11 w-full rounded-xl border border-border-default bg-hr-surface-container-low px-3 text-sm text-hr-on-surface sm:max-w-md"
            />
            <button
              type="submit"
              disabled={submitting || !selectedEmp || !transferTargetDeptId}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-hr-primary px-6 text-sm font-semibold text-hr-on-primary shadow-sm transition-colors hover:bg-hr-primary/90 disabled:opacity-50 cursor-pointer"
            >
              <ArrowLeftRight size={17} />
              <span>
                {submitting ? "جارٍ التنفيذ..." : "اعتماد نقل الموظف للقسم الجديد"}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* Transfer History */}
      <div className="rounded-2xl bg-hr-surface-container-lowest p-6 shadow-sm">
        <h2 className="mb-3 text-title-md font-semibold text-hr-on-surface">
          سجل قرارات النقل الداخلي (<span className="tabular-nums">{transferHistory.length}</span>)
        </h2>
        {transferHistory.length === 0 ? (
          <p className="text-sm text-hr-on-surface-variant">
            لم يتم تنفيذ أي عمليات نقل مسجلة بعد
          </p>
        ) : (
          <div className="space-y-2.5">
            {transferHistory.map((item) => (
              <div
                key={item._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-hr-surface-container-low px-4 py-3 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-hr-on-surface">
                    {item.employeeName} ({item.employeeCode})
                  </span>
                  <span className="text-hr-on-surface-variant">نُقل من</span>
                  <span className="rounded-md bg-hr-surface-container px-2 py-0.5 text-hr-on-surface-variant">
                    {item.fromDepartmentName}
                  </span>
                  <span className="text-hr-on-surface-variant">إلى</span>
                  <span className="rounded-md bg-hr-tertiary-fixed px-2 py-0.5 font-semibold text-hr-on-tertiary-fixed">
                    {item.toDepartmentName} (قائد القسم: {item.toLeadName})
                  </span>
                  <span className="text-hr-on-surface-variant">
                    — {item.reason}
                  </span>
                </div>
                <span className="font-mono tabular-nums text-hr-on-surface-variant">
                  {item.createdAt
                    ? new Date(item.createdAt).toLocaleDateString("ar-EG")
                    : ""}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <TemporaryBranchAssignmentsSection
        employees={staffDirectory}
        branches={branches}
      />
    </div>
  );
}
