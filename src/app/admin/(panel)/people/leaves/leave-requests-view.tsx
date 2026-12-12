"use client";
// app/admin/people/leaves/leave-requests-view.tsx
// Page content only. Sidebar + header live in the HR layout (not here).

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FilterX,
  Plane,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UserRoundX,
  X,
  XCircle,
} from "lucide-react";
import { hrApiFetch, type ApiEmployee } from "@/services/hr-api";
import {
  HEADCOUNT,
  LEAVE_TYPES,
  STATUSES,
  type LeaveRequest,
  type LeaveType,
  type RequestStatus,
} from "./data";

const num = "ar-EG-u-nu-latn";
const fmt = (d: string) =>
  new Intl.DateTimeFormat(num, {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(d));
const range = (r: LeaveRequest) =>
  r.startDate === r.endDate
    ? fmt(r.startDate)
    : `${fmt(r.startDate)} - ${fmt(r.endDate)}`;
const covers = (r: LeaveRequest, d: string) =>
  r.status === "approved" && r.startDate <= d && d <= r.endDate;
const card =
  "rounded-2xl bg-hr-surface-container-lowest shadow-[0_4px_20px_-2px_rgba(109,58,240,0.06)]";
const field =
  "h-11 w-full rounded-xl bg-hr-surface-container-low px-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20";

const TABS: { key: "all" | RequestStatus; label: string }[] = [
  { key: "all", label: "الكل" },
  { key: "pending", label: "قيد المراجعة" },
  { key: "approved", label: "معتمدة" },
  { key: "rejected", label: "مرفوضة" },
  { key: "cancelled", label: "ملغاة" },
];

export function LeaveRequestsView({
  initialRows,
}: {
  initialRows: LeaveRequest[];
}) {
  const [rows, setRows] = useState(initialRows);
  const [tab, setTab] = useState<"all" | RequestStatus>("pending");
  const [q, setQ] = useState("");
  const [type, setType] = useState<"" | LeaveType>("");
  const [dept, setDept] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [employees, setEmployees] = useState<ApiEmployee[]>([]);
  const [newReq, setNewReq] = useState({
    employeeId: "",
    leaveType: "regular" as LeaveType,
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    reason: "",
  });
  const [feedback, setFeedback] = useState<string | null>(null);

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  useEffect(() => {
    setRows(initialRows);
  }, [initialRows]);

  useEffect(() => {
    if (!createOpen || employees.length > 0) return;
    hrApiFetch<{ items: ApiEmployee[] }>("/employees")
      .then((res) => {
        const list = (res.items ?? []).filter((e) => e.roleId !== "ceo");
        setEmployees(list);
        if (list[0]) {
          setNewReq((prev) => ({ ...prev, employeeId: prev.employeeId || list[0].id }));
        }
      })
      .catch(() => {});
  }, [createOpen, employees.length]);

  const departments = useMemo(
    () => [...new Set(rows.map((r) => r.person.department))],
    [rows],
  );
  const count = (s: "all" | RequestStatus) =>
    s === "all" ? rows.length : rows.filter((r) => r.status === s).length;

  const visible = rows.filter(
    (r) =>
      (tab === "all" || r.status === tab) &&
      (!type || r.leaveType === type) &&
      (!dept || r.person.department === dept) &&
      (!q ||
        r.person.name.includes(q) ||
        r.person.code.toLowerCase().includes(q.toLowerCase())),
  );

  const decide = async (ids: string[], status: "approved" | "rejected") => {
    if (ids.length === 0 || submitting) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await hrApiFetch<{ items: LeaveRequest[] }>("/leaves/decide", {
        method: "PATCH",
        body: JSON.stringify({ ids, status }),
      });
      if (Array.isArray(res.items)) {
        setRows(res.items);
      }
      setSelected([]);
      setFeedback(
        status === "approved"
          ? "تم اعتماد الطلبات المحددة بنجاح."
          : "تم رفض الطلبات المحددة.",
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "تعذر تنفيذ القرار.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReq.employeeId || submitting) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await hrApiFetch<{ item: LeaveRequest }>("/leaves", {
        method: "POST",
        body: JSON.stringify(newReq),
      });
      if (res.item) {
        setRows((prev) => [res.item, ...prev]);
      }
      setCreateOpen(false);
      setFeedback("تم تسجيل طلب الإجازة بنجاح.");
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : "تعذر إنشاء طلب الإجازة.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  // KPIs
  const pending = rows.filter((r) => r.status === "pending");
  const month = today.slice(0, 7);
  const approvedMonth = rows.filter(
    (r) => r.status === "approved" && r.startDate.startsWith(month),
  );
  const byType = (t: LeaveType) =>
    approvedMonth.filter((r) => r.leaveType === t).length;
  const onLeaveToday = rows.filter((r) => covers(r, today));
  const teachersNoSub = rows.filter(
    (r) =>
      r.status === "approved" && r.person.kind === "teacher" && !r.substitute,
  );

  // Week strip (Sun → Sat)
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + i);
    const iso = d.toISOString().slice(0, 10);
    return {
      iso,
      day: d.getUTCDate(),
      label: new Intl.DateTimeFormat("ar-EG", {
        weekday: "short",
        timeZone: "UTC",
      }).format(d),
      n: rows.filter((r) => covers(r, iso)).length,
    };
  });

  // Approved days per department
  const deptDays = departments
    .map((d) => ({
      d,
      days: rows
        .filter((r) => r.status === "approved" && r.person.department === d)
        .reduce((s, r) => s + r.days, 0),
    }))
    .filter((x) => x.days > 0)
    .sort((a, b) => b.days - a.days);
  const totalDays = deptDays.reduce((s, x) => s + x.days, 0) || 1;

  return (
    <div className="flex flex-col gap-6 p-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-headline-lg text-hr-on-surface">
            طلبات الإجازات
          </h1>
          <p className="mt-1 max-w-3xl text-body-md text-hr-on-surface-variant">
            الموظف أو المعلم يقدّم الطلب، والموارد البشرية تقرر: اعتماد أو رفض.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-hr-primary-container px-4 py-2.5 text-body-md font-bold text-hr-on-primary shadow-sm hover:opacity-95 cursor-pointer"
          >
            <Plus size={18} />
            طلب إجازة جديد
          </button>
          <Link
            href="/admin/people/leaves?tab=policies"
            className="flex items-center gap-2 rounded-xl bg-hr-surface-container-low px-4 py-2.5 text-body-md font-semibold hover:bg-hr-surface-container"
          >
            <SlidersHorizontal
              size={18}
              className="text-hr-on-surface-variant"
            />{" "}
            رصيد وسياسات الإجازات
          </Link>
          <button className="flex items-center gap-2 rounded-xl bg-hr-surface-container-low px-4 py-2.5 text-body-md font-semibold hover:bg-hr-surface-container">
            <Download size={18} className="text-hr-on-surface-variant" /> تصدير
            السجل
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl bg-hr-primary/10 px-4 py-2.5 text-body-md font-semibold text-hr-primary">
          {feedback}
        </div>
      )}

      {createOpen && (
        <form
          onSubmit={handleCreateRequest}
          className={`${card} grid grid-cols-1 gap-4 p-5 md:grid-cols-12`}
        >
          <div className="md:col-span-4">
            <label className="mb-1 block text-label-md text-hr-on-surface-variant">
              الموظف
            </label>
            <select
              required
              value={newReq.employeeId}
              onChange={(e) =>
                setNewReq((p) => ({ ...p, employeeId: e.target.value }))
              }
              className={field}
            >
              {employees.length === 0 ? (
                <option value="">لا يوجد موظفون</option>
              ) : (
                employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.fullName} ({emp.code})
                  </option>
                ))
              )}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-label-md text-hr-on-surface-variant">
              النوع
            </label>
            <select
              value={newReq.leaveType}
              onChange={(e) =>
                setNewReq((p) => ({
                  ...p,
                  leaveType: e.target.value as LeaveType,
                }))
              }
              className={field}
            >
              {(["regular", "casual", "sick", "unpaid"] as LeaveType[]).map((k) => (
                <option key={k} value={k}>
                  {LEAVE_TYPES[k].label}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="mb-1 block text-label-md text-hr-on-surface-variant">
              من تاريخ
            </label>
            <input
              type="date"
              required
              value={newReq.startDate}
              onChange={(e) =>
                setNewReq((p) => ({ ...p, startDate: e.target.value }))
              }
              className={field}
            />
          </div>
          <div className="md:col-span-3">
            <label className="mb-1 block text-label-md text-hr-on-surface-variant">
              إلى تاريخ
            </label>
            <input
              type="date"
              required
              value={newReq.endDate}
              onChange={(e) =>
                setNewReq((p) => ({ ...p, endDate: e.target.value }))
              }
              className={field}
            />
          </div>
          <div className="md:col-span-8">
            <label className="mb-1 block text-label-md text-hr-on-surface-variant">
              السبب
            </label>
            <input
              value={newReq.reason}
              onChange={(e) =>
                setNewReq((p) => ({ ...p, reason: e.target.value }))
              }
              placeholder="سبب الإجازة (اختياري)"
              className={field}
            />
          </div>
          <div className="flex items-end justify-end gap-2 md:col-span-4">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="h-11 rounded-xl bg-hr-surface-container px-4 text-body-md font-semibold text-hr-on-surface"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={submitting || !newReq.employeeId}
              className="h-11 rounded-xl bg-hr-primary-container px-5 text-body-md font-bold text-hr-on-primary disabled:opacity-50"
            >
              حفظ الطلب
            </button>
          </div>
        </form>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Kpi
          title="قيد المراجعة"
          icon={<Clock size={22} />}
          tone="bg-hr-primary/10 text-hr-primary"
          value={pending.length}
          note={`${pending.filter((r) => r.leaveType === "casual" || r.leaveType === "emergency").length} عارضة تحتاج قرارًا اليوم`}
        />
        <Kpi
          title="معتمدة هذا الشهر"
          icon={<CheckCircle2 size={22} />}
          tone="bg-hr-tertiary/10 text-hr-tertiary"
          value={approvedMonth.length}
          note={`${byType("regular") + byType("annual")} اعتيادية • ${byType("casual") + byType("emergency")} عارضة • ${byType("sick")} مرضية • ${byType("unpaid")} بدون راتب`}
        />
        <Kpi
          title="في إجازة اليوم"
          icon={<Plane size={22} />}
          tone="bg-hr-secondary-container/20 text-hr-on-secondary-container"
          value={onLeaveToday.length}
          note={`من أصل ${HEADCOUNT}`}
        />
        <Kpi
          title="معلمون بلا بديل"
          icon={<UserRoundX size={22} />}
          tone="bg-hr-error/10 text-hr-error"
          value={teachersNoSub.length}
          note="إجازات معتمدة، والفريق الفني يرتب البديل"
        />
        <Kpi
          title="مرفوضة / ملغاة"
          icon={<XCircle size={22} />}
          tone="bg-hr-error/10 text-hr-error"
          value={count("rejected") + count("cancelled")}
          note={`${count("rejected")} مرفوضة • ${count("cancelled")} ملغاة`}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* Table column */}
        <div className="flex flex-col gap-4 xl:col-span-8">
          <div className={`${card} space-y-4 p-4`}>
            <div className="flex gap-2 overflow-x-auto border-b border-hr-surface-container pb-2">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-label-md font-medium transition-all ${
                    tab === t.key
                      ? "bg-hr-primary font-bold text-hr-on-primary shadow-[0_4px_12px_rgba(109,58,240,0.25)]"
                      : "text-hr-on-surface-variant hover:bg-hr-surface-container"
                  }`}
                >
                  {t.label}
                  <span
                    className={`rounded-full px-2 py-0.5 font-semibold ${tab === t.key ? "bg-white/20" : "bg-hr-surface-container"}`}
                  >
                    {count(t.key)}
                  </span>
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-12">
              <div className="relative md:col-span-4">
                <Search
                  size={18}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-hr-on-surface-variant"
                />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="بحث بالاسم أو الرقم الوظيفي"
                  className={`${field} pr-10`}
                />
              </div>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as "" | LeaveType)}
                className={`${field} md:col-span-3`}
              >
                <option value="">نوع الإجازة: الكل</option>
                {Object.entries(LEAVE_TYPES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
              <select
                value={dept}
                onChange={(e) => setDept(e.target.value)}
                className={`${field} md:col-span-3`}
              >
                <option value="">القسم: الكل</option>
                {departments.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
              <button
                onClick={() => {
                  setQ("");
                  setType("");
                  setDept("");
                }}
                className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-hr-surface-container-high text-label-md font-medium hover:bg-hr-surface-container md:col-span-2"
              >
                <FilterX size={18} /> إعادة ضبط
              </button>
            </div>
          </div>

          <div className={`${card} overflow-hidden`}>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-right">
                <thead>
                  <tr className="bg-hr-surface-container-low text-label-md font-medium text-hr-on-surface-variant">
                    <th className="w-12 px-4 py-3.5" />
                    {[
                      "الموظف",
                      "نوع الإجازة",
                      "المدة",
                      "الرصيد",
                      "البديل",
                      "الحالة",
                      "الإجراء",
                    ].map((h) => (
                      <th key={h} className="px-3 py-3.5">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-container">
                  {visible.map((r) => {
                    const isPending = r.status === "pending";
                    const left = r.balance
                      ? r.balance.entitled - r.balance.used
                      : null;
                    return (
                      <tr
                        key={r.id}
                        className="transition-colors hover:bg-hr-surface-container-low/60"
                      >
                        <td className="px-4 py-4 text-center">
                          {isPending && (
                            <input
                              type="checkbox"
                              className="h-4 w-4 cursor-pointer accent-hr-primary"
                              checked={selected.includes(r.id)}
                              onChange={(e) =>
                                setSelected((s) =>
                                  e.target.checked
                                    ? [...s, r.id]
                                    : s.filter((x) => x !== r.id),
                                )
                              }
                            />
                          )}
                        </td>
                        <td className="px-3 py-4">
                          <div className="flex items-center gap-1.5">
                            <span className="text-body-md font-bold text-hr-on-surface">
                              {r.person.name}
                            </span>
                            <span className="rounded bg-hr-surface-container px-1.5 py-0.5 text-label-sm font-semibold text-hr-on-surface-variant">
                              #{r.person.code}
                            </span>
                          </div>
                          <span className="text-body-sm text-hr-on-surface-variant">
                            {r.person.kind === "teacher" ? "معلم" : "موظف"} •{" "}
                            {r.person.title}
                          </span>
                        </td>
                        <td className="px-3 py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-label-sm font-semibold ${LEAVE_TYPES[r.leaveType].badge}`}
                          >
                            {LEAVE_TYPES[r.leaveType].label}
                          </span>
                        </td>
                        <td className="px-3 py-4">
                          <div className="text-label-md font-bold text-hr-on-surface">
                            {r.days.toLocaleString(num)}{" "}
                            {r.days === 1 ? "يوم" : "أيام"}
                          </div>
                          <div className="text-body-sm text-hr-on-surface-variant">
                            {range(r)}
                          </div>
                          {!!r.disciplinePointsUsed && (
                            <div className="text-label-sm font-semibold text-hr-tertiary">
                              {r.disciplinePointsUsed} نقطة انضباط مستخدمة
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-4">
                          {r.balance && left !== null ? (
                            <div className="w-28">
                              <div className="mb-1 flex justify-between text-label-sm">
                                <span className="font-semibold text-hr-on-surface">
                                  متبقي {left}
                                </span>
                                <span className="text-hr-on-surface-variant">
                                  من {r.balance.entitled}
                                </span>
                              </div>
                              <div className="h-1.5 overflow-hidden rounded-full bg-hr-surface-container">
                                <div
                                  className="h-full rounded-full bg-hr-primary"
                                  style={{
                                    width: `${(left / r.balance.entitled) * 100}%`,
                                  }}
                                />
                              </div>
                            </div>
                          ) : (
                            <span className="text-label-md text-hr-on-surface-variant">
                              بدون رصيد
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-4 text-label-md">
                          {r.person.kind !== "teacher" ? (
                            <span className="text-hr-on-surface-variant">
                              —
                            </span>
                          ) : r.substitute ? (
                            <span className="font-semibold text-hr-on-surface">
                              {r.substitute}
                            </span>
                          ) : (
                            <span className="font-semibold text-hr-on-surface-variant">
                              بانتظار الفريق الفني
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-label-sm font-semibold ${STATUSES[r.status].badge}`}
                          >
                            {STATUSES[r.status].label}
                          </span>
                          {r.decidedBy && (
                            <div className="mt-1 text-label-sm text-hr-on-surface-variant">
                              بواسطة {r.decidedBy}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center justify-center gap-1.5">
                            {isPending && (
                              <>
                                <IconBtn
                                  title="اعتماد"
                                  onClick={() => decide([r.id], "approved")}
                                  cls="bg-hr-tertiary-container/10 text-hr-tertiary-container hover:bg-hr-tertiary-container hover:text-hr-on-tertiary"
                                >
                                  <Check size={18} />
                                </IconBtn>
                                <IconBtn
                                  title="رفض"
                                  onClick={() => decide([r.id], "rejected")}
                                  cls="bg-hr-error-container/40 text-hr-on-error-container hover:bg-hr-error hover:text-hr-on-error"
                                >
                                  <X size={18} />
                                </IconBtn>
                              </>
                            )}
                            <IconBtn
                              title="التفاصيل"
                              cls="bg-hr-surface-container text-hr-on-surface-variant hover:bg-hr-surface-container-high"
                            >
                              <Eye size={18} />
                            </IconBtn>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {!visible.length && (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-12 text-center text-body-md text-hr-on-surface-variant"
                      >
                        لا توجد طلبات مطابقة. غيّر الفلاتر أو التبويب.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="border-t border-hr-surface-container bg-hr-surface-container-low/50 p-4 text-label-md text-hr-on-surface-variant">
              عرض <b className="text-hr-on-surface">{visible.length}</b> من أصل{" "}
              <b className="text-hr-on-surface">{rows.length}</b> طلبًا
            </div>
          </div>
        </div>

        {/* Side panels */}
        <div className="flex flex-col gap-4 xl:col-span-4">
          <div className={`${card} p-6`}>
            <div className="mb-4 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-primary/10 text-hr-primary">
                <CalendarDays size={20} />
              </div>
              <div>
                <h3 className="text-body-md font-bold text-hr-on-surface">
                  المجازون خلال الأسبوع
                </h3>
                <span className="text-label-sm text-hr-on-surface-variant">
                  إجازات معتمدة فقط
                </span>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1.5 text-center">
              {week.map((w) => (
                <div
                  key={w.iso}
                  className={`flex flex-col rounded-xl px-1 py-2 ${w.iso === today ? "bg-hr-primary-container text-hr-on-primary shadow-md" : "bg-hr-surface-container-low"}`}
                >
                  <span className="text-label-sm font-medium opacity-80">
                    {w.label}
                  </span>
                  <span className="mt-0.5 text-label-md font-bold">
                    {w.day}
                  </span>
                  <span
                    className={`mt-1 text-label-sm font-bold ${w.n ? "" : "opacity-30"}`}
                  >
                    {w.n}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className={`${card} p-6`}>
            <div className="mb-4 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-secondary/10 text-hr-secondary">
                <ShieldCheck size={20} />
              </div>
              <h3 className="text-body-md font-bold text-hr-on-surface">
                كيف يُحسم الطلب
              </h3>
            </div>
            <ol className="space-y-3 text-body-sm text-hr-on-surface-variant">
              <li>
                <b className="block text-label-md text-hr-on-surface">
                  1. الموظف أو المعلم يقدّم الطلب
                </b>
                سنوية، مرضية، طارئة، أو بدون راتب.
              </li>
              <li>
                <b className="block text-label-md text-hr-primary">
                  2. الموارد البشرية تقرر
                </b>
                اعتماد أو رفض، ويُسجل القرار باسم من اتخذه ووقته.
              </li>
              <li>
                <b className="block text-label-md text-hr-on-surface">
                  3. الأثر على الراتب
                </b>
                يتحدد حسب سياسة الإجازة السارية، ويُحفظ في لقطة الرواتب. لا
                يُعاد حسابه بعد اعتماد الرواتب.
              </li>
              <li>
                <b className="block text-label-md text-hr-on-surface">
                  4. البديل للمعلمين
                </b>
                الفريق الفني ينسّق البديل بعد اعتماد الإجازة.
              </li>
            </ol>
          </div>

          <div className={`${card} p-6`}>
            <h3 className="mb-3 text-body-md font-bold text-hr-on-surface">
              الأيام المعتمدة حسب القسم
            </h3>
            <div className="space-y-3">
              {deptDays.map((x) => (
                <div key={x.d}>
                  <div className="mb-1 flex justify-between text-label-sm">
                    <span className="font-semibold text-hr-on-surface">
                      {x.d}
                    </span>
                    <span className="font-bold text-hr-primary">
                      {x.days} يوم
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-hr-surface-container">
                    <div
                      className="h-full rounded-full bg-hr-primary"
                      style={{ width: `${(x.days / totalDays) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
              {!deptDays.length && (
                <p className="text-label-md text-hr-on-surface-variant">
                  لا توجد إجازات معتمدة بعد.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bulk bar: sticky inside the content area, so it never overlaps the sidebar */}
      {selected.length > 0 && (
        <div className="sticky bottom-4 z-30 flex items-center justify-between rounded-2xl border border-hr-surface-container bg-hr-surface-container-lowest/95 p-4 shadow-[0_12px_36px_rgba(109,58,240,0.18)] backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-hr-primary/10 text-headline-sm text-hr-primary">
              {selected.length}
            </div>
            <span className="text-body-md font-bold text-hr-on-surface">
              تم تحديد {selected.length} طلبات قيد المراجعة
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => decide(selected, "rejected")}
              className="flex items-center gap-1.5 rounded-xl bg-hr-error-container px-4 py-2.5 text-label-md font-medium text-hr-on-error-container hover:bg-hr-error hover:text-hr-on-error"
            >
              <XCircle size={18} /> رفض المحدد
            </button>
            <button
              onClick={() => decide(selected, "approved")}
              className="flex items-center gap-2 rounded-xl bg-hr-primary px-6 py-2.5 text-body-md font-semibold text-hr-on-primary shadow-sm transition-colors hover:bg-hr-primary/90 cursor-pointer"
            >
              <BadgeCheck size={18} strokeWidth={1.5} /> اعتماد المحدد ({selected.length})
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Kpi({
  title,
  value,
  note,
  icon,
  tone,
}: {
  title: string;
  value: number;
  note: string;
  icon: React.ReactNode;
  tone: string;
}) {
  const barCls = tone.includes("error")
    ? "bg-hr-error"
    : tone.includes("tertiary")
      ? "bg-hr-tertiary-container"
      : tone.includes("secondary")
        ? "bg-hr-secondary"
        : tone.includes("amber")
          ? "bg-amber-500"
          : "bg-hr-primary";

  return (
    <div className="relative flex flex-col justify-between gap-3 overflow-hidden rounded-2xl border border-border-subtle bg-hr-surface-container-lowest p-5 shadow-sm transition-colors">
      <div className={`absolute inset-x-0 top-0 h-1 ${barCls}`} />
      <div className="flex items-center justify-between">
        <span className="text-label-md font-medium text-hr-on-surface-variant">
          {title}
        </span>
        <div
          className={`flex size-9 items-center justify-center rounded-xl ${tone}`}
        >
          {icon}
        </div>
      </div>
      <div className="text-display-xl font-semibold tabular-nums text-hr-on-surface">
        {value.toLocaleString(num, { minimumIntegerDigits: 2 })}
      </div>
      <span className="text-xs text-hr-on-surface-variant">{note}</span>
    </div>
  );
}

function IconBtn({
  title,
  cls,
  onClick,
  children,
}: {
  title: string;
  cls: string;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${cls}`}
    >
      {children}
    </button>
  );
}
