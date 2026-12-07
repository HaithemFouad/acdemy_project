"use client";

import { useMemo, useState } from "react";
import {
  Award,
  CheckCircle2,
  Gavel,
  OctagonAlert,
  Plus,
  Search,
  ShieldAlert,
} from "lucide-react";
import { hrApiFetch } from "@/services/hr-api";

export interface ViolationRow {
  id: string;
  employeeId: string;
  name: string;
  job: string;
  departmentId: string;
  departmentName: string;
  unresolved: number;
  resolvedThisMonth: number;
  lastDay?: number;
  lastLateMinutes?: number;
  streak: number;
  deduction: "active" | "cancelled" | "none";
  points: number;
}

export function ViolationsClientView({
  initialRows,
  departments,
  onReload,
}: {
  initialRows: ViolationRow[];
  departments: { id: string; nameAr: string }[];
  onReload: () => Promise<void>;
}) {
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("");
  const [tab, setTab] = useState<"all" | "threshold" | "streak" | "resolved">(
    "all",
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [newEmpId, setNewEmpId] = useState(initialRows[0]?.employeeId ?? "");
  const [newLate, setNewLate] = useState("20");
  const [notice, setNotice] = useState<string | null>(null);

  const visible = useMemo(() => {
    const query = q.trim().toLowerCase();
    return initialRows.filter((r) => {
      if (dept && r.departmentId !== dept) return false;
      if (tab === "threshold" && r.unresolved < 3) return false;
      if (tab === "streak" && r.streak <= 0) return false;
      if (tab === "resolved" && !(r.unresolved === 0 && r.resolvedThisMonth > 0))
        return false;
      if (
        query &&
        !r.name.toLowerCase().includes(query) &&
        !r.departmentName.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [initialRows, dept, tab, q]);

  const totalUnresolved = initialRows.reduce((s, r) => s + r.unresolved, 0);
  const thresholdCount = initialRows.filter((r) => r.unresolved >= 3).length;
  const totalPoints = initialRows.reduce((s, r) => s + r.points, 0);

  const runAction = async (
    row: ViolationRow,
    action: "resolve" | "cancel_deduction" | "award_point",
    label: string,
  ) => {
    setBusyId(row.id);
    setNotice(null);
    try {
      await hrApiFetch(`/performance/violations/${encodeURIComponent(row.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ action }),
      });
      await onReload();
      setNotice(`${label}: ${row.name}`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "تعذر تنفيذ الإجراء.");
    } finally {
      setBusyId(null);
    }
  };

  const handleAddViolation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmpId) return;
    setBusyId("create");
    setNotice(null);
    try {
      await hrApiFetch("/performance/violations", {
        method: "POST",
        body: JSON.stringify({
          employeeId: newEmpId,
          lateMinutes: Number(newLate) || 15,
        }),
      });
      await onReload();
      setAddOpen(false);
      setNotice("تم تسجيل مخالفة التأخير بنجاح.");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "تعذر تسجيل المخالفة.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6 p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-headline-lg text-hr-on-surface">
            المخالفات ونقاط الانضباط
          </h1>
          <p className="mt-1 text-body-md text-hr-on-surface-variant">
            متابعة مخالفات التأخير الشهرية، تسوية المخالفات، وإدارة نقاط الانضباط.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl bg-hr-primary-container px-4 py-2.5 text-label-lg font-bold text-hr-on-primary cursor-pointer"
        >
          <Plus size={18} />
          تسجيل مخالفة تأخير
        </button>
      </div>

      {notice && (
        <div className="rounded-xl bg-hr-primary/10 px-4 py-2.5 text-body-md font-semibold text-hr-primary">
          {notice}
        </div>
      )}

      {addOpen && (
        <form
          onSubmit={handleAddViolation}
          className="grid grid-cols-1 gap-4 rounded-2xl bg-hr-surface-container-lowest p-5 shadow-sm md:grid-cols-12"
        >
          <div className="md:col-span-6">
            <label className="mb-1 block text-label-sm font-semibold text-hr-on-surface-variant">
              الموظف
            </label>
            <select
              value={newEmpId}
              onChange={(e) => setNewEmpId(e.target.value)}
              className="h-11 w-full rounded-xl bg-hr-surface-container-low px-3 text-body-md"
            >
              {initialRows.map((r) => (
                <option key={r.employeeId} value={r.employeeId}>
                  {r.name} ({r.departmentName})
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="mb-1 block text-label-sm font-semibold text-hr-on-surface-variant">
              دقائق التأخير
            </label>
            <input
              type="number"
              min={1}
              value={newLate}
              onChange={(e) => setNewLate(e.target.value)}
              className="h-11 w-full rounded-xl bg-hr-surface-container-low px-3 text-body-md"
            />
          </div>
          <div className="flex items-end justify-end gap-2 md:col-span-3">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="h-11 rounded-xl bg-hr-surface-container px-4 text-label-md font-semibold"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={busyId === "create" || !newEmpId}
              className="h-11 rounded-xl bg-hr-primary-container px-5 text-label-md font-bold text-hr-on-primary disabled:opacity-50"
            >
              حفظ
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-hr-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between text-label-md text-hr-on-surface-variant">
            <span>مخالفات غير محلولة</span>
            <OctagonAlert size={18} className="text-hr-error" />
          </div>
          <div className="mt-2 text-display-md font-bold text-hr-on-surface">
            {totalUnresolved}
          </div>
        </div>
        <div className="rounded-2xl bg-hr-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between text-label-md text-hr-on-surface-variant">
            <span>وصلوا لحد الخصم (3+)</span>
            <ShieldAlert size={18} className="text-hr-secondary" />
          </div>
          <div className="mt-2 text-display-md font-bold text-hr-error">
            {thresholdCount}
          </div>
        </div>
        <div className="rounded-2xl bg-hr-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between text-label-md text-hr-on-surface-variant">
            <span>إجمالي نقاط الانضباط</span>
            <Award size={18} className="text-hr-tertiary" />
          </div>
          <div className="mt-2 text-display-md font-bold text-hr-tertiary">
            {totalPoints}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-hr-surface-container-lowest p-4 shadow-sm">
        <div className="relative min-w-[220px] flex-1">
          <Search
            size={16}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-hr-on-surface-variant"
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="بحث باسم الموظف أو القسم..."
            className="h-10 w-full rounded-xl bg-hr-surface-container-low pr-9 pl-3 text-body-md"
          />
        </div>
        <select
          value={dept}
          onChange={(e) => setDept(e.target.value)}
          className="h-10 rounded-xl bg-hr-surface-container-low px-3 text-body-md"
        >
          <option value="">كل الأقسام</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.nameAr}
            </option>
          ))}
        </select>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["all", "الكل"],
              ["threshold", "حد الخصم (3+)"],
              ["streak", "قيد التصحيح"],
              ["resolved", "تمت التسوية"],
            ] as const
          ).map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                tab === k
                  ? "bg-hr-primary-container text-hr-on-primary"
                  : "bg-hr-surface-container-low text-hr-on-surface-variant"
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-hr-surface-container-lowest shadow-sm">
        <table className="w-full border-collapse text-right">
          <thead>
            <tr className="border-b border-border-subtle text-label-sm text-hr-on-surface-variant">
              <th className="px-4 py-3">الموظف</th>
              <th className="px-4 py-3">القسم</th>
              <th className="px-4 py-3">غير محلولة</th>
              <th className="px-4 py-3">حالة الخصم</th>
              <th className="px-4 py-3">نقاط الانضباط</th>
              <th className="px-4 py-3">إجراءات HR</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-body-md text-hr-on-surface-variant"
                >
                  لا توجد سجلات مطابقة للبحث.
                </td>
              </tr>
            ) : (
              visible.map((r) => (
                <tr
                  key={r.id}
                  className="border-b border-border-subtle/60 last:border-none"
                >
                  <td className="px-4 py-3">
                    <div className="font-bold text-hr-on-surface">{r.name}</div>
                    <div className="text-xs text-hr-on-surface-variant">
                      {r.job}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-body-sm">{r.departmentName}</td>
                  <td className="px-4 py-3 font-bold">
                    {r.unresolved}
                    {r.lastLateMinutes ? (
                      <span className="mr-1.5 text-xs font-normal text-hr-on-surface-variant">
                        (آخر تأخير {r.lastLateMinutes} د)
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    {r.deduction === "active" ? (
                      <span className="rounded-full bg-hr-error-container px-2.5 py-1 text-xs font-bold text-hr-error">
                        خصم مفعّل
                      </span>
                    ) : r.deduction === "cancelled" ? (
                      <span className="rounded-full bg-hr-surface-container px-2.5 py-1 text-xs font-bold text-hr-on-surface-variant">
                        ملغى من HR
                      </span>
                    ) : (
                      <span className="text-xs text-hr-on-surface-variant">
                        لا يوجد
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-bold text-hr-tertiary">
                    {r.points}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {r.unresolved > 0 && (
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() =>
                            runAction(r, "resolve", "تمت تسوية مخالفة")
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-hr-tertiary-fixed px-2.5 py-1 text-xs font-bold text-hr-on-tertiary-fixed cursor-pointer"
                        >
                          <CheckCircle2 size={13} />
                          تسوية
                        </button>
                      )}
                      {r.deduction === "active" && (
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() =>
                            runAction(r, "cancel_deduction", "تم إلغاء الخصم")
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-hr-surface-container px-2.5 py-1 text-xs font-bold text-hr-on-surface cursor-pointer"
                        >
                          <Gavel size={13} />
                          إلغاء الخصم
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() =>
                          runAction(r, "award_point", "تمت إضافة نقطة انضباط")
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-hr-primary/10 px-2.5 py-1 text-xs font-bold text-hr-primary cursor-pointer"
                      >
                        <Award size={13} />
                        +1 نقطة
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
