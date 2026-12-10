"use client";
// app/admin/people/dashboard/employees/employees-view.tsx
// Page content only. Sidebar + header live in the HR layout.

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck, Building2, ChevronLeft, ChevronRight, CircleCheck, Download, EllipsisVertical, Eye, FilterX,
  FolderOpen, Link2Off, Lock, Pencil, Search, ShieldCheck, Trash2, TrendingUp, UserCog, UserPlus, Users, Wifi, X,
} from "lucide-react";
import { EmployeePermissionsPicker } from "@/components/admin/employee-permissions-picker";
import { hrApiFetch, type ApiEmployee } from "@/services/hr-api";
import { MODE_LABEL, ROLES, STATUS_LABEL, TODAY, type Employee, type EmployeeStatus, type RoleCode, type WorkMode } from "./data";

const BASE = "/admin/people/employees"; // TODO: confirm route names: [id], [id]/edit, [id]/documents
const NEW_EMPLOYEE = "/admin/people/employees/new";
const num = "ar-EG-u-nu-latn";
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 1000) / 10 : 0);
const fmtD = (d: string) => {
  if (!d) return "غير محدد";
  const dt = new Date(d);
  return Number.isNaN(dt.getTime())
    ? "غير محدد"
    : new Intl.DateTimeFormat(num, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(dt);
};
const daysAgo = (d: string) => {
  const dt = new Date(d);
  return Number.isNaN(dt.getTime()) ? 0 : Math.round((new Date(TODAY).getTime() - dt.getTime()) / 86400000);
};
const initials = (name: string) => name.split(" ").slice(0, 2).map((w) => w[0]).join(" ");

const card = "rounded-2xl bg-hr-surface-container-lowest shadow-[0_4px_20px_-2px_rgba(109,58,240,0.05)]";
const field =
  "h-11 w-full appearance-none rounded-xl bg-hr-surface-container-lowest px-3 text-label-md text-hr-on-surface shadow-sm focus:outline-none focus:ring-2 focus:ring-hr-primary/20";
const NONE = "__none";
const STATUS_CHIP: Record<EmployeeStatus, string> = {
  active: "bg-hr-tertiary-fixed/50 text-hr-on-tertiary-fixed",
  inactive: "bg-hr-surface-container-high text-hr-on-surface-variant",
  unlinked: "bg-hr-error-container text-hr-on-error-container",
};
const DOT: Record<EmployeeStatus, string> = { active: "bg-hr-tertiary", inactive: "bg-hr-outline", unlinked: "bg-hr-error" };
const AVATAR = ["bg-hr-primary/10 text-hr-primary", "bg-hr-secondary-container/40 text-hr-on-secondary-container", "bg-hr-primary-fixed text-hr-primary", "bg-hr-secondary-fixed text-hr-on-secondary-fixed", "bg-hr-surface-container-high text-hr-on-surface"];

type Tab = "all" | EmployeeStatus;

export function EmployeesView({ employees }: { employees: Employee[] }) {
  const [rows, setRows] = useState(employees);
  const [tab, setTab] = useState<Tab>("all");
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("");
  const [team, setTeam] = useState("");
  const [role, setRole] = useState("");
  const [mode, setMode] = useState<"" | WorkMode>("");
  const [size, setSize] = useState(8);
  const [menu, setMenu] = useState<string | null>(null);
  const [permEmployee, setPermEmployee] = useState<Employee | null>(null);
  const [permRole, setPermRole] = useState<RoleCode>("assist");
  const [permList, setPermList] = useState<string[]>([]);
  const [permSaving, setPermSaving] = useState(false);
  const [permError, setPermError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const openPermissionsModal = (emp: Employee) => {
    setPermEmployee(emp);
    const currentRole = emp.roles[0] ?? "assist";
    setPermRole(currentRole);
    setPermList(emp.permissions ?? []);
    setPermError(null);
  };

  const handleSavePermissions = async () => {
    if (!permEmployee) return;
    setPermSaving(true);
    setPermError(null);
    try {
      const res = await hrApiFetch<{ employee: ApiEmployee }>(
        `/employees/${permEmployee.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            roleId: permRole,
            permissions: permList,
          }),
        },
      );
      const updatedRole = (res.employee.roleId as RoleCode) || permRole;
      const updatedPerms = res.employee.permissions ?? permList;
      setRows((prev) =>
        prev.map((item) =>
          item.id === permEmployee.id
            ? { ...item, roles: [updatedRole], permissions: updatedPerms }
            : item,
        ),
      );
      const savedName = permEmployee.name;
      setPermEmployee(null);
      setToastMsg(`تم تحديث صلاحيات ${savedName} بنجاح`);
      window.setTimeout(() => {
        setToastMsg((prev) =>
          prev === `تم تحديث صلاحيات ${savedName} بنجاح` ? null : prev,
        );
      }, 3500);
    } catch (err) {
      setPermError(
        err instanceof Error ? err.message : "تعذر حفظ الصلاحيات، حاول مجدداً.",
      );
    } finally {
      setPermSaving(false);
    }
  };

  // Page resets to 1 whenever any filter changes (derived during render, no effect needed).
  const filterKey = JSON.stringify([tab, dept, team, role, mode, q, size]);
  const [pager, setPager] = useState({ key: filterKey, page: 1 });
  const page = pager.key === filterKey ? pager.page : 1;
  const setPage = (p: number) => setPager({ key: filterKey, page: p });

  const departments = [...new Set(rows.map((e) => e.department))];
  const teams = [...new Set(rows.filter((e) => !dept || e.department === dept).map((e) => e.team).filter(Boolean))] as string[];
  const count = (t: Tab) => (t === "all" ? rows.length : rows.filter((e) => e.status === t).length);

  const filtered = useMemo(
    () =>
      rows.filter((e) =>
        (tab === "all" || e.status === tab) &&
        (!dept || e.department === dept) &&
        (!team || (team === NONE ? !e.team : e.team === team)) &&
        (!role || (role === NONE ? e.roles.length === 0 : e.roles.includes(role as RoleCode))) &&
        (!mode || e.workMode === mode) &&
        (!q || e.name.includes(q) || e.email.toLowerCase().includes(q.toLowerCase()) || e.mobile.replace(/\s/g, "").includes(q.replace(/\s/g, ""))),
      ),
    [rows, tab, dept, team, role, mode, q],
  );
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const visible = filtered.slice((page - 1) * size, page * size);
  useEffect(() => { const close = () => setMenu(null); window.addEventListener("click", close); return () => window.removeEventListener("click", close); }, []);

  const reset = () => { setTab("all"); setQ(""); setDept(""); setTeam(""); setRole(""); setMode(""); };

  // KPIs / side panels (all derived from rows)
  const office = rows.filter((e) => e.workMode === "office").length;
  const remote = rows.length - office;
  const recent = rows.filter((e) => daysAgo(e.hiredAt) >= 0 && daysAgo(e.hiredAt) <= 30).sort((a, b) => b.hiredAt.localeCompare(a.hiredAt));
  const byDept = departments.map((d) => ({ d, n: rows.filter((e) => e.department === d).length })).sort((a, b) => b.n - a.n);
  const noTeam = rows.filter((e) => !e.team && !e.roles.includes("ceo")).length;
  const noRole = rows.filter((e) => e.roles.length === 0).length;
  const unlinked = count("unlinked");

  // TODO: Server Action: update employee.status (active <-> inactive). "unlinked" is not a manual HR choice.
  const setStatus = async (id: string, status: EmployeeStatus) => {
    setRows((rs) => rs.map((e) => (e.id === id ? { ...e, status } : e)));
    try {
      await hrApiFetch(`/employees/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: status === "active" }),
      });
    } catch {
      setRows((rs) =>
        rs.map((e) =>
          e.id === id
            ? { ...e, status: status === "active" ? "inactive" : "active" }
            : e,
        ),
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await hrApiFetch(`/employees/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const deletedName = deleteTarget.name;
      setRows((rs) => rs.filter((e) => e.id !== deleteTarget.id));
      setDeleteTarget(null);
      setToastMsg(`تم حذف الموظف «${deletedName}» بنجاح`);
      window.setTimeout(() => {
        setToastMsg((prev) =>
          prev === `تم حذف الموظف «${deletedName}» بنجاح` ? null : prev,
        );
      }, 3500);
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "تعذر حذف الموظف، حاول مجدداً.",
      );
    } finally {
      setDeleting(false);
    }
  };

  function exportCsv() {
    const head = ["الاسم", "الرقم الوظيفي", "المسمى", "القسم", "الفريق", "الأدوار", "نمط العمل", "من", "إلى", "تاريخ التعيين", "الهاتف", "البريد", "الحالة"];
    const body = filtered.map((e) => [e.name, e.code, e.jobTitle, e.department, e.team ?? "", e.roles.map((r) => ROLES[r]).join(" / "), MODE_LABEL[e.workMode], e.workStart, e.workEnd, e.hiredAt, e.mobile, e.email, STATUS_LABEL[e.status]]);
    const csv = [head, ...body].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = "employees.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  const pageNumbers = Array.from({ length: pages }, (_, i) => i + 1).filter((p) => p === 1 || p === pages || Math.abs(p - page) <= 1);

  return (
    <div className="flex flex-col gap-6 p-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-baseline gap-2">
            <h1 className="text-headline-lg text-hr-on-surface">الموظفون</h1>
            <span className="rounded-full bg-hr-surface-container-high px-2 py-0.5 text-label-md font-semibold text-hr-on-surface-variant">{rows.length} موظفًا مسجلاً</span>
          </div>
          <p className="mt-1 max-w-3xl text-body-md text-hr-on-surface-variant">
            إدارة بيانات الموظفين وتسكينهم في الأقسام والفرق ومواعيد عملهم وحالة حساباتهم. المدرسون يُدارون من صفحة المدرسين.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={exportCsv} className="flex items-center gap-2 rounded-xl bg-hr-surface-container-lowest px-4 py-2.5 text-label-lg text-hr-primary shadow-sm hover:bg-hr-surface-container-low">
            <Download size={18} /> تصدير القائمة
          </button>
          <Link href={NEW_EMPLOYEE} className="flex items-center gap-2 rounded-xl bg-hr-primary px-6 py-2.5 text-label-lg font-semibold text-hr-on-primary shadow-sm transition-colors hover:bg-hr-primary/90">
            <UserPlus size={18} /> إضافة موظف جديد
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi title="إجمالي الموظفين" icon={<Users size={22} />} value={String(rows.length)} note={`${departments.length} أقسام`} />
        <Kpi title="الموظفون النشطون" icon={<CircleCheck size={22} />} value={String(count("active"))} aside={`${pct(count("active"), rows.length)}%`}
          note={`${count("active")} نشط • ${count("inactive")} غير نشط • ${count("unlinked")} غير مرتبط`} />
        <div className="relative flex flex-col justify-between gap-3 overflow-hidden rounded-2xl border border-border-subtle bg-hr-surface-container-lowest p-5 shadow-sm transition-colors">
          <div className="absolute inset-x-0 top-0 h-1 bg-hr-secondary" />
          <div className="flex items-center justify-between">
            <span className="text-label-lg font-medium text-hr-on-surface-variant">نمط العمل</span>
            <span className="flex size-10 items-center justify-center rounded-xl bg-hr-surface-container-low text-hr-secondary"><Building2 size={22} /></span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-headline-lg text-hr-on-surface">{office}</span><span className="text-label-sm text-hr-on-surface-variant">مكتبي</span>
            <span className="text-hr-outline-variant">/</span>
            <span className="text-headline-lg text-hr-secondary">{remote}</span><span className="text-label-sm text-hr-on-surface-variant">عن بُعد</span>
          </div>
          <div className="flex h-2 overflow-hidden rounded-full bg-hr-surface-container">
            <div className="h-full bg-hr-primary" style={{ width: `${pct(office, rows.length)}%` }} />
            <div className="h-full bg-hr-secondary-container" style={{ width: `${pct(remote, rows.length)}%` }} />
          </div>
        </div>
        <Kpi title="تعيينات آخر 30 يومًا" icon={<TrendingUp size={22} />} value={String(recent.length)} note={recent[0] ? `أحدث انضمام: ${recent[0].name}` : "لا توجد تعيينات حديثة"} />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <div className={`${card} overflow-hidden xl:col-span-8`}>
          <div className="flex gap-2 overflow-x-auto px-6 pt-4 pb-1">
            {([["all", "الكل"], ["active", "نشط"], ["inactive", "غير نشط"], ["unlinked", "غير مرتبط"]] as const).map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)}
                className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-label-lg transition-colors ${tab === k ? "bg-hr-primary font-bold text-hr-on-primary shadow-[0_2px_10px_rgba(84,12,216,0.25)]" : "bg-hr-surface-container-low text-hr-on-surface-variant hover:bg-hr-surface-container"}`}>
                {l}
                <span className={`rounded-full px-2 py-0.5 text-label-sm ${tab === k ? "bg-white/20" : k === "unlinked" ? "bg-hr-error-container text-hr-on-error-container" : k === "active" ? "bg-hr-tertiary-fixed text-hr-on-tertiary-fixed" : "bg-hr-surface-container-high"}`}>{count(k)}</span>
              </button>
            ))}
          </div>

          <div className="m-4 grid grid-cols-1 items-center gap-3 rounded-xl bg-hr-surface-container-low/50 p-4 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Search size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-hr-on-surface-variant" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="بحث بالاسم أو البريد أو الهاتف" className={`${field} pr-10 text-body-md`} />
            </div>
            <select aria-label="القسم" value={dept} onChange={(e) => { setDept(e.target.value); setTeam(""); }} className={`${field} md:col-span-2`}>
              <option value="">القسم: الكل</option>
              {departments.map((d) => <option key={d}>{d}</option>)}
            </select>
            <select aria-label="الفريق" value={team} onChange={(e) => setTeam(e.target.value)} className={`${field} md:col-span-2`}>
              <option value="">الفريق: الكل</option>
              <option value={NONE}>بدون فريق</option>
              {teams.map((t) => <option key={t}>{t}</option>)}
            </select>
            <select aria-label="الدور" value={role} onChange={(e) => setRole(e.target.value)} className={`${field} md:col-span-2`}>
              <option value="">الدور: الكل</option>
              <option value={NONE}>بدون دور</option>
              {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <select aria-label="نمط العمل" value={mode} onChange={(e) => setMode(e.target.value as "" | WorkMode)} className={`${field} md:col-span-1`}>
              <option value="">النمط</option>
              <option value="office">مكتبي</option>
              <option value="remote">عن بُعد</option>
            </select>
            <button aria-label="إعادة ضبط الفلاتر" onClick={reset} className="flex h-11 items-center justify-center rounded-xl bg-hr-surface-container-lowest text-hr-on-surface-variant shadow-sm hover:text-hr-primary md:col-span-1">
              <FilterX size={18} />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse text-right">
              <thead>
                <tr className="bg-hr-surface-container-low/60 text-label-md text-hr-on-surface-variant">
                  {["الموظف", "القسم والفريق", "الدور في النظام", "نمط العمل والتوقيت", "تاريخ التعيين", "بيانات الاتصال", "الحالة", "الإجراءات"].map((h, i) => (
                    <th key={h} className={`px-3 py-3.5 font-semibold ${i === 0 ? "pr-6" : ""} ${i === 7 ? "pl-6 text-center" : ""}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((e, i) => {
                  const isCeo = e.roles.includes("ceo");
                  return (
                    <tr key={e.id} className={`transition-colors hover:bg-hr-surface-container-low/40 ${e.status === "inactive" ? "opacity-80" : ""}`}>
                      <td className="py-4 pr-6 pl-3">
                        <div className="flex items-center gap-3">
                          <div className={`flex size-10 shrink-0 items-center justify-center rounded-full text-label-lg font-bold ${e.status === "unlinked" ? "bg-hr-error-container text-hr-on-error-container" : AVATAR[i % AVATAR.length]}`}>{initials(e.name)}</div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-label-lg font-bold text-hr-on-surface">
                              <Link href={`${BASE}/${e.id}`} className="hover:text-hr-primary hover:underline">
                                {e.name}
                              </Link>
                              {isCeo && <BadgeCheck size={16} className="text-hr-primary" aria-label="الرئيس التنفيذي" />}
                            </div>
                            <div className="text-body-sm text-hr-on-surface-variant">{e.jobTitle}</div>
                            <div className="text-label-sm text-hr-outline">{e.code}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-4">
                        <div className="text-body-md font-semibold text-hr-on-surface">{e.department}</div>
                        <div className={`text-body-sm ${e.team ? "font-medium text-hr-secondary" : "text-hr-outline"}`}>{e.team ?? "بدون فريق"}</div>
                      </td>
                      <td className="px-3 py-4">
                        <div className="flex flex-wrap gap-1">
                          {e.roles.length ? e.roles.map((r) => (
                            <span key={r} className={`rounded-full px-2.5 py-1 text-label-sm font-bold ${r === "ceo" || r === "hr" ? "bg-hr-primary-fixed text-hr-on-primary-fixed" : r === "team_lead" ? "bg-hr-secondary-fixed text-hr-on-secondary-fixed" : "bg-hr-surface-container-high text-hr-on-surface-variant"}`}>{ROLES[r]}</span>
                          )) : <span className="rounded-full bg-hr-secondary-fixed/60 px-2.5 py-1 text-label-sm font-bold text-hr-on-secondary-fixed-variant">بدون دور</span>}
                        </div>
                        {!isCeo && (
                          <button
                            type="button"
                            onClick={() => openPermissionsModal(e)}
                            className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                              !e.permissions || e.permissions.length === 0
                                ? "bg-hr-error-container/70 text-hr-on-error-container hover:bg-hr-error-container"
                                : "bg-hr-surface-container-low text-hr-primary hover:bg-hr-primary/10"
                            }`}
                          >
                            <ShieldCheck size={12} />
                            {!e.permissions || e.permissions.length === 0
                              ? "بدون صلاحيات • إضافة"
                              : e.permissions.includes("*")
                                ? "صلاحية شاملة"
                                : `${e.permissions.length} صلاحية`}
                          </button>
                        )}
                      </td>
                      <td className="px-3 py-4">
                        <div className={`flex items-center gap-1 text-body-md font-semibold ${e.workMode === "remote" ? "text-hr-secondary" : "text-hr-on-surface"}`}>
                          {e.workMode === "remote" ? <Wifi size={16} /> : <Building2 size={16} className="text-hr-primary" />}{MODE_LABEL[e.workMode]}
                        </div>
                        <div dir="ltr" className="text-right text-label-sm text-hr-on-surface-variant">{e.workStart} - {e.workEnd}</div>
                      </td>
                      <td className="px-3 py-4 text-label-md text-hr-on-surface">{fmtD(e.hiredAt)}</td>
                      <td className="px-3 py-4" dir="ltr">
                        <div className="text-left text-label-sm text-hr-on-surface">{e.email}</div>
                        <div className="text-left text-label-sm text-hr-on-surface-variant">{e.mobile}</div>
                      </td>
                      <td className="px-3 py-4">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-label-sm font-bold ${STATUS_CHIP[e.status]}`}>
                          <span className={`size-1.5 rounded-full ${DOT[e.status]}`} />{STATUS_LABEL[e.status]}
                        </span>
                      </td>
                      <td className="py-4 pl-6 pr-3">
                        <div className="relative flex items-center justify-center gap-1">
                          <Act href={`${BASE}/${e.id}`} title="عرض الملف"><Eye size={18} /></Act>
                          {!isCeo && <Act href={`${BASE}/${e.id}?modal=edit`} title="تعديل"><Pencil size={18} /></Act>}
                          {!isCeo && (
                            <button
                              type="button"
                              onClick={() => openPermissionsModal(e)}
                              title="صلاحيات الأقسام"
                              aria-label="صلاحيات الأقسام"
                              className="flex size-8 items-center justify-center rounded-lg text-hr-on-surface-variant transition-colors hover:bg-hr-surface-container hover:text-hr-primary"
                            >
                              <ShieldCheck size={18} />
                            </button>
                          )}
                          <Act href={`${BASE}/${e.id}?modal=documents`} title="المستندات"><FolderOpen size={18} /></Act>
                          {isCeo ? (
                            <span title="يُنقل دور الرئيس التنفيذي من الإدارة العليا فقط" className="flex size-8 cursor-help items-center justify-center rounded-lg bg-hr-surface-container-high text-hr-primary"><Lock size={18} /></span>
                          ) : e.status !== "unlinked" && (
                            <>
                              <button title="المزيد" aria-label="المزيد" onClick={(ev) => { ev.stopPropagation(); setMenu(menu === e.id ? null : e.id); }} className="flex size-8 items-center justify-center rounded-lg text-hr-on-surface-variant hover:bg-hr-surface-container hover:text-hr-primary">
                                <EllipsisVertical size={18} />
                              </button>
                              {menu === e.id && (
                                <div onClick={(ev) => ev.stopPropagation()} className="absolute left-0 top-9 z-20 w-40 rounded-xl bg-hr-surface-container-lowest p-1 text-right shadow-xl">
                                  <button onClick={() => { void setStatus(e.id, e.status === "active" ? "inactive" : "active"); setMenu(null); }} className="w-full rounded-lg px-3 py-2 text-right text-label-md hover:bg-hr-surface-container cursor-pointer">
                                    {e.status === "active" ? "تحويل إلى غير نشط" : "تفعيل الموظف"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDeleteError(null);
                                      setDeleteTarget(e);
                                      setMenu(null);
                                    }}
                                    className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-right text-label-md font-semibold text-hr-error hover:bg-hr-error-container/50 cursor-pointer"
                                  >
                                    <Trash2 size={15} />
                                    <span>حذف الموظف</span>
                                  </button>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!visible.length && <tr><td colSpan={8} className="py-14 text-center text-body-md text-hr-on-surface-variant">لا يوجد موظفون مطابقون للفلاتر الحالية.</td></tr>}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
            <div className="flex items-center gap-3 text-body-sm text-hr-on-surface-variant">
              <span>عرض <b className="text-hr-on-surface">{visible.length}</b> من أصل <b className="text-hr-on-surface">{filtered.length}</b> موظفًا</span>
              <label className="flex items-center gap-1.5 text-label-sm">لكل صفحة:
                <select value={size} onChange={(e) => setSize(Number(e.target.value))} className="h-8 rounded-lg bg-hr-surface-container-low px-2 text-label-sm focus:outline-none">
                  {[8, 15, 30, 50].map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
            </div>
            <div className="flex items-center gap-1">
              <button disabled={page === 1} onClick={() => setPage(page - 1)} className="flex h-8 items-center gap-1 rounded-lg bg-hr-surface-container-low px-3 text-label-md text-hr-on-surface-variant disabled:opacity-40"><ChevronRight size={16} /> السابق</button>
              {pageNumbers.map((p, idx) => (
                <span key={p} className="flex items-center gap-1">
                  {idx > 0 && p - pageNumbers[idx - 1] > 1 && <span className="px-1 text-hr-on-surface-variant">...</span>}
                  <button onClick={() => setPage(p)} className={`size-8 rounded-lg text-label-md ${p === page ? "bg-hr-primary font-bold text-hr-on-primary shadow-sm" : "bg-hr-surface-container-low text-hr-on-surface-variant hover:text-hr-on-surface"}`}>{p}</button>
                </span>
              ))}
              <button disabled={page === pages} onClick={() => setPage(page + 1)} className="flex h-8 items-center gap-1 rounded-lg bg-hr-surface-container-low px-3 text-label-md text-hr-on-surface-variant disabled:opacity-40">التالي <ChevronLeft size={16} /></button>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 xl:col-span-4">
          <div className={`${card} p-6`}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-headline-sm text-hr-on-surface">توزيع الموظفين حسب القسم</h2>
              <span className="text-label-sm text-hr-on-surface-variant">{departments.length} أقسام</span>
            </div>
            <div className="space-y-3.5">
              {byDept.map(({ d, n }) => (
                <div key={d}>
                  <div className="mb-1.5 flex justify-between text-label-md">
                    <span className="font-semibold text-hr-on-surface">{d}</span>
                    <span className="text-hr-on-surface-variant"><b className="text-hr-on-surface">{n}</b> ({pct(n, rows.length)}%)</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-hr-surface-container"><div className="h-full rounded-full bg-hr-primary" style={{ width: `${pct(n, rows.length)}%` }} /></div>
                </div>
              ))}
            </div>
          </div>

          <div className={`${card} p-6`}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-headline-sm text-hr-on-surface">تعيينات حديثة</h2>
              <span className="text-label-sm text-hr-on-surface-variant">آخر 30 يومًا</span>
            </div>
            <div className="space-y-3">
              {recent.map((e) => (
                <div key={e.id} className="flex items-center justify-between rounded-xl bg-hr-surface-container-low/60 p-3">
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 items-center justify-center rounded-full bg-hr-primary-fixed text-label-md font-bold text-hr-primary">{initials(e.name)}</div>
                    <div>
                      <div className="text-label-md font-bold text-hr-on-surface">{e.name}</div>
                      <div className="text-body-sm text-hr-on-surface-variant">{e.jobTitle} • {e.department}</div>
                    </div>
                  </div>
                  <span className="rounded-lg bg-hr-surface-container-lowest px-2 py-1 text-label-sm text-hr-outline">منذ {daysAgo(e.hiredAt)} يومًا</span>
                </div>
              ))}
              {!recent.length && <p className="text-label-md text-hr-on-surface-variant">لا توجد تعيينات في آخر 30 يومًا.</p>}
            </div>
          </div>

          <div className={`${card} p-6`}>
            <h2 className="mb-4 text-headline-sm text-hr-on-surface">بيانات تحتاج استكمال</h2>
            <div className="space-y-2.5">
              <Alert icon={<Users size={20} />} tone="bg-hr-surface-container-low" show={noTeam > 0} title={`${noTeam} موظف بدون فريق`} note="تسكين في فرق العمل" onClick={() => { reset(); setTeam(NONE); }} />
              <Alert icon={<UserCog size={20} className="text-hr-secondary" />} tone="bg-hr-secondary-fixed/30" show={noRole > 0} title={`${noRole} بدون دور في النظام`} note="تحديد الصلاحيات" onClick={() => { reset(); setRole(NONE); }} />
              <Alert icon={<Link2Off size={20} className="text-hr-error" />} tone="bg-hr-error-container/40" show={unlinked > 0} title={`${unlinked} حساب غير مرتبط`} note="مراجعة ربط الحسابات" onClick={() => { reset(); setTab("unlinked"); }} />
              {!noTeam && !noRole && !unlinked && <p className="rounded-xl bg-hr-surface-container-low p-3 text-body-sm text-hr-on-surface-variant">كل البيانات مكتملة.</p>}
            </div>
          </div>
        </div>
      </div>

      {permEmployee && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => !permSaving && setPermEmployee(null)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-border-subtle bg-hr-surface-container-lowest shadow-2xl"
            onClick={(ev) => ev.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border-subtle px-6 py-4">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-hr-primary/10 text-hr-primary">
                  <ShieldCheck size={20} />
                </span>
                <div>
                  <h3 className="text-headline-sm font-bold text-hr-on-surface">
                    صلاحيات الأقسام والصفحات
                  </h3>
                  <p className="text-body-sm text-hr-on-surface-variant">
                    {permEmployee.name} • {permEmployee.jobTitle} ({permEmployee.department})
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={permSaving}
                onClick={() => setPermEmployee(null)}
                aria-label="إغلاق"
                className="flex size-9 items-center justify-center rounded-xl text-hr-on-surface-variant hover:bg-hr-surface-container hover:text-hr-on-surface"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 overflow-y-auto p-6">
              <div>
                <label className="mb-2 block text-label-lg font-bold text-hr-on-surface">
                  الدور داخل النظام
                </label>
                <select
                  value={permRole}
                  onChange={(ev) => setPermRole(ev.target.value as RoleCode)}
                  className="h-11 w-full rounded-xl border border-border-default bg-hr-surface-container-low px-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/30"
                >
                  {(Object.entries(ROLES) as [RoleCode, string][])
                    .filter(([k]) => k !== "ceo")
                    .map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                </select>
                <p className="mt-1.5 text-body-sm text-hr-on-surface-variant">
                  عند تغيير الدور يتم عرض صفحات القسم المرتبط به، ويمكنك تطبيق الصلاحيات الافتراضية أو تحديد الصفحات يدوياً.
                </p>
              </div>

              <EmployeePermissionsPicker
                roleId={permRole}
                departmentId={permEmployee.department}
                value={permList}
                onChange={setPermList}
              />

              {permError && (
                <div className="rounded-xl bg-hr-error-container px-4 py-3 text-body-sm font-medium text-hr-on-error-container">
                  {permError}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-border-subtle bg-hr-surface-container-low/40 px-6 py-4">
              <button
                type="button"
                disabled={permSaving}
                onClick={() => setPermEmployee(null)}
                className="rounded-xl px-5 py-2.5 text-label-lg font-semibold text-hr-on-surface-variant hover:bg-hr-surface-container"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={permSaving}
                onClick={handleSavePermissions}
                className="flex items-center gap-2 rounded-xl bg-hr-primary px-6 py-2.5 text-label-lg font-bold text-hr-on-primary shadow-sm hover:bg-hr-primary/90 disabled:opacity-60"
              >
                <ShieldCheck size={18} />
                {permSaving ? "جارٍ الحفظ..." : "حفظ الصلاحيات"}
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            className="glass-strong w-full max-w-md space-y-4 p-6"
            onClick={(ev) => ev.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-hr-error-container text-hr-error">
                <Trash2 size={20} />
              </span>
              <div>
                <h3 className="text-headline-sm font-bold text-hr-on-surface">
                  تأكيد حذف الموظف
                </h3>
                <p className="mt-1 text-body-sm text-hr-on-surface-variant">
                  هل أنت متأكد من حذف حساب <strong>{deleteTarget.name}</strong> ({deleteTarget.code}) نهائياً من قاعدة البيانات؟
                </p>
              </div>
            </div>

            {deleteError && (
              <div className="rounded-xl bg-hr-error-container px-4 py-2.5 text-body-sm font-medium text-hr-on-error-container">
                {deleteError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl px-4 py-2 text-label-md font-semibold text-hr-on-surface-variant hover:bg-hr-surface-container cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-hr-error px-5 py-2 text-label-md font-bold text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                <Trash2 size={16} />
                <span>{deleting ? "جارٍ الحذف..." : "تأكيد الحذف"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {toastMsg && (
        <div className="glass-strong fixed bottom-6 left-6 z-50 flex items-center gap-2 rounded-2xl px-5 py-3 text-body-sm font-semibold text-text-primary shadow-xl">
          <CircleCheck size={18} className="text-[color:var(--teal-text)]" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}

function Kpi({ title, value, note, icon, aside }: { title: string; value: string; note: string; icon: React.ReactNode; aside?: string }) {
  return (
    <div className="relative flex flex-col justify-between gap-3 overflow-hidden rounded-2xl border border-border-subtle bg-hr-surface-container-lowest p-5 shadow-sm transition-colors">
      <div className={`absolute inset-x-0 top-0 h-1 ${aside ? "bg-hr-tertiary-container" : "bg-hr-primary"}`} />
      <div className="flex items-center justify-between">
        <span className="text-label-lg font-medium text-hr-on-surface-variant">{title}</span>
        <span className="flex size-10 items-center justify-center rounded-xl bg-hr-surface-container-low text-hr-primary">{icon}</span>
      </div>
      <div className="flex items-baseline justify-between">
        <span className="text-display-xl text-hr-on-surface">{value}</span>
        {aside && <span className="text-label-md font-bold text-hr-tertiary">{aside}</span>}
      </div>
      <span className="text-body-sm text-hr-on-surface-variant">{note}</span>
    </div>
  );
}

function Act({ href, title, children }: { href: string; title: string; children: React.ReactNode }) {
  return <Link href={href} title={title} aria-label={title} className="flex size-8 items-center justify-center rounded-lg text-hr-on-surface-variant transition-colors hover:bg-hr-surface-container hover:text-hr-primary">{children}</Link>;
}

function Alert({ icon, tone, show, title, note, onClick }: { icon: React.ReactNode; tone: string; show: boolean; title: string; note: string; onClick: () => void }) {
  if (!show) return null;
  return (
    <div className={`flex items-center justify-between gap-3 rounded-xl p-3 ${tone}`}>
      <div className="flex items-center gap-2.5">{icon}<div><div className="text-label-md font-bold text-hr-on-surface">{title}</div><div className="text-body-sm text-hr-on-surface-variant">{note}</div></div></div>
      <button onClick={onClick} className="rounded-lg bg-hr-surface-container-lowest px-2.5 py-1 text-label-sm font-bold text-hr-primary shadow-sm hover:bg-hr-primary hover:text-hr-on-primary">مراجعة</button>
    </div>
  );
}
