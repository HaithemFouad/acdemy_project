"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Award,
  Building2,
  ClipboardList,
  Clock,
  FileText,
  GitBranch,
  Headset,
  Laptop,
  MessageSquare,
  PhoneCall,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { HrStatCard } from "@/components/admin/hr-stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  hrApiFetch,
  type ApiBranch,
  type ApiDepartment,
  type ApiEmployee,
} from "@/services/hr-api";

type WorkFilter = "all" | "active" | "remote" | "office";

const CS_PHASE4_MODULES = [
  {
    key: "cases",
    title: "حالات المتابعة والمكالمات",
    desc: "متابعة التذاكر المفتوحة، المكالمات الواردة والصادرة، ومستوى SLA.",
    icon: PhoneCall,
  },
  {
    key: "distribution",
    title: "توزيع الحالات",
    desc: "توزيع تلقائي وعادل للحالات على مسؤولي خدمة العملاء حسب الوردية.",
    icon: GitBranch,
  },
  {
    key: "qa",
    title: "تقييم الجودة (QA)",
    desc: "مراجعة عينات المكالمات، نماذج التقييم، ومؤشر رضا أولياء الأمور.",
    icon: Award,
  },
  {
    key: "communications",
    title: "سجل التواصل",
    desc: "أرشيف موحد لرسائل واتساب، البريد، والمكالمات المرتبطة بكل ولي أمر.",
    icon: MessageSquare,
  },
] as const;

export function CustomerServiceDashboardView() {
  const [loading, setLoading] = useState(true);
  const [branches, setBranches] = useState<ApiBranch[]>([]);
  const [csDept, setCsDept] = useState<ApiDepartment | null>(null);
  const [employees, setEmployees] = useState<ApiEmployee[]>([]);
  const [canViewEmployees, setCanViewEmployees] = useState(false);

  const [branchFilter, setBranchFilter] = useState("all");
  const [workFilter, setWorkFilter] = useState<WorkFilter>("all");
  const [search, setSearch] = useState("");

  const loadData = useCallback(async () => {
    try {
      const [meRes, branchesRes, deptsRes] = await Promise.allSettled([
        hrApiFetch<{ user?: { roleId?: string } }>("/auth/me"),
        hrApiFetch<{ items?: ApiBranch[] }>("/branches"),
        hrApiFetch<{ items?: ApiDepartment[] }>("/departments"),
      ]);

      const branchItems =
        branchesRes.status === "fulfilled" ? (branchesRes.value.items ?? []) : [];
      setBranches(branchItems);

      const deptItems =
        deptsRes.status === "fulfilled" ? (deptsRes.value.items ?? []) : [];
      const foundCs =
        deptItems.find((d) => d.id === "cs" || d.nameAr.includes("خدمة العملاء")) ??
        null;
      setCsDept(foundCs);

      const roleId =
        meRes.status === "fulfilled" ? meRes.value.user?.roleId : undefined;
      const privileged = roleId === "ceo" || roleId === "hr";
      setCanViewEmployees(privileged);

      if (privileged) {
        const empRes = await hrApiFetch<{ items?: ApiEmployee[] }>(
          "/employees",
        ).catch(() => null);
        const allEmps = empRes?.items ?? [];
        setEmployees(
          allEmps.filter(
            (e) =>
              e.departmentId === "cs" ||
              e.roleId === "cs" ||
              e.departmentName?.includes("خدمة العملاء"),
          ),
        );
      } else {
        setEmployees([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const branchMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of branches) {
      map.set(b.branchId, b.nameAr);
    }
    return map;
  }, [branches]);

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((emp) => {
      if (branchFilter !== "all" && emp.branchId !== branchFilter) return false;
      if (workFilter === "active" && emp.status !== "active") return false;
      if (workFilter === "remote" && emp.workMode !== "remote") return false;
      if (workFilter === "office" && emp.workMode !== "office") return false;
      if (!q) return true;
      return (
        emp.fullName.toLowerCase().includes(q) ||
        emp.code.toLowerCase().includes(q) ||
        emp.email.toLowerCase().includes(q)
      );
    });
  }, [employees, branchFilter, workFilter, search]);

  const activeCount = useMemo(
    () => employees.filter((e) => e.status === "active").length,
    [employees],
  );
  const totalCsMembers = canViewEmployees
    ? employees.length
    : (csDept?.employeesCount ?? 0);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="glass relative overflow-hidden">
        <div
          className="h-1 w-full"
          style={{ backgroundImage: "var(--hra-gradient-brand)" }}
          aria-hidden="true"
        />
        <div className="p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="primary">خدمة العملاء · المرحلة 4</Badge>
                <Badge variant="secondary">
                  {csDept?.managerName
                    ? `مسؤول القسم: ${csDept.managerName}`
                    : "المتابعة والعمليات"}
                </Badge>
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-text-primary">
                لوحة خدمة العملاء
              </h1>
              <p className="max-w-3xl text-sm leading-relaxed text-text-secondary">
                متابعة فريق خدمة العملاء، الورديات المعتمدة، حالات التواصل،
                ومؤشرات الجودة في مساحة واحدة مرتبطة بفروع الأكاديمية.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="relative min-w-[180px]">
                <select
                  aria-label="تصفية حسب الفرع"
                  value={branchFilter}
                  onChange={(e) => setBranchFilter(e.target.value)}
                  className="field-glass h-11 w-full px-3 text-xs font-semibold text-text-primary"
                >
                  <option value="all">كل الفروع</option>
                  {branches.map((b) => (
                    <option key={b.branchId} value={b.branchId}>
                      {b.nameAr}
                    </option>
                  ))}
                </select>
              </div>

              <Link href="/admin/workspace/tasks">
                <Button variant="outline" size="md">
                  <ClipboardList size={16} />
                  <span>المهام</span>
                </Button>
              </Link>

              <Link href="/admin/workspace/daily-report">
                <Button variant="primary" size="md">
                  <FileText size={16} />
                  <span>التقرير اليومي</span>
                </Button>
              </Link>

              <Button
                variant="outline"
                size="md"
                onClick={() => {
                  setLoading(true);
                  void loadData();
                }}
                disabled={loading}
                aria-label="تحديث البيانات"
              >
                <RefreshCw
                  size={16}
                  className={loading ? "animate-spin" : undefined}
                />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <HrStatCard
          label="فريق خدمة العملاء"
          icon={Headset}
          tone="primary"
          footer={
            canViewEmployees
              ? `${activeCount} موظف نشط حالياً`
              : "إجمالي المسجلين في القسم"
          }
        >
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-3xl font-extrabold text-text-primary">
              {totalCsMembers}
            </span>
            <span className="text-xs font-medium text-text-muted">موظف</span>
          </div>
        </HrStatCard>

        <HrStatCard
          label="الوردية المعتمدة للقسم"
          icon={Clock}
          tone="secondary"
          footer={
            csDept
              ? `فترة السماح: ${csDept.graceMinutes} دقيقة`
              : "لم تُحدد وردية القسم بعد"
          }
        >
          <div className="flex items-baseline gap-2 tabular-nums" dir="ltr">
            <span className="text-2xl font-extrabold text-text-primary">
              {csDept
                ? `${csDept.shiftStartHHmm} – ${csDept.shiftEndHHmm}`
                : "—"}
            </span>
          </div>
        </HrStatCard>

        <HrStatCard
          label="حالات المتابعة والمكالمات"
          icon={PhoneCall}
          tone="warning"
          footer="تُفعل تلقائياً عند ربط وحدة الحالات"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-3xl font-extrabold tabular-nums text-text-primary">
              0
            </span>
            <Badge variant="warning">المرحلة 4</Badge>
          </div>
        </HrStatCard>

        <HrStatCard
          label="مؤشر تقييم الجودة (QA)"
          icon={Award}
          tone="success"
          footer="تقييم جودة المكالمات ورضا العملاء"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-3xl font-extrabold tabular-nums text-text-primary">
              —
            </span>
            <Badge variant="secondary">بانتظار التفعيل</Badge>
          </div>
        </HrStatCard>
      </section>

      {/* Main Content Grid */}
      <div className="grid gap-6 xl:grid-cols-3">
        {/* CS Team Table */}
        <section className="glass overflow-hidden xl:col-span-2">
          <div className="flex flex-col gap-3 border-b border-[color:var(--glass-border)] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <div className="grid size-9 place-items-center rounded-xl bg-primary-soft text-primary">
                <Users size={18} />
              </div>
              <div>
                <h2 className="text-base font-bold text-text-primary">
                  أعضاء فريق خدمة العملاء
                </h2>
                <p className="text-xs text-text-muted">
                  الموظفون المرتبطون بقسم خدمة العملاء ونمط عملهم
                </p>
              </div>
            </div>

            {canViewEmployees && (
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "all", label: "الكل" },
                    { id: "active", label: "نشط" },
                    { id: "remote", label: "عن بُعد" },
                    { id: "office", label: "مكتبي" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setWorkFilter(tab.id)}
                    className={
                      workFilter === tab.id ? "chip-active" : "chip"
                    }
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {canViewEmployees ? (
            <>
              <div className="border-b border-[color:var(--glass-border)] px-5 py-3">
                <div className="relative max-w-sm">
                  <Search
                    size={16}
                    className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-text-muted"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="ابحث بالاسم أو الكود أو البريد..."
                    className="field-glass h-11 w-full pr-10 pl-3 text-sm text-text-primary placeholder:text-text-muted"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-right text-sm">
                  <thead className="bg-[rgba(255,255,255,0.03)] text-xs font-semibold text-text-muted">
                    <tr className="border-b border-[color:var(--glass-border)]">
                      <th className="px-5 py-3">الموظف</th>
                      <th className="px-4 py-3">الفرع</th>
                      <th className="px-4 py-3">نمط العمل</th>
                      <th className="px-4 py-3">الوردية</th>
                      <th className="px-4 py-3">الحالة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[color:var(--glass-border)]">
                    {filteredEmployees.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-5 py-10 text-center text-sm text-text-muted"
                        >
                          {loading
                            ? "جارٍ تحميل بيانات الفريق..."
                            : "لا يوجد موظفون مطابقون في قسم خدمة العملاء."}
                        </td>
                      </tr>
                    ) : (
                      filteredEmployees.map((emp) => (
                        <tr
                          key={emp.id}
                          className="transition-colors hover:bg-[rgba(255,255,255,0.03)]"
                        >
                          <td className="px-5 py-3.5">
                            <Link
                              href={`/admin/people/employees/${emp.id}`}
                              className="font-semibold text-text-primary hover:text-[color:var(--accent-text)]"
                            >
                              {emp.fullName}
                            </Link>
                            <div className="text-xs text-text-muted">
                              {emp.code} · {emp.email}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-text-secondary">
                            <span className="inline-flex items-center gap-1.5">
                              <Building2 size={14} className="text-text-muted" />
                              {branchMap.get(emp.branchId) ?? emp.branchId}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <Badge
                              variant={
                                emp.workMode === "remote" ? "secondary" : "primary"
                              }
                            >
                              <Laptop size={12} />
                              {emp.workMode === "remote" ? "عن بُعد" : "مكتبي"}
                            </Badge>
                          </td>
                          <td
                            className="px-4 py-3.5 text-xs tabular-nums text-text-secondary"
                            dir="ltr"
                          >
                            {emp.workStart} – {emp.workEnd}
                          </td>
                          <td className="px-4 py-3.5">
                            <Badge
                              variant={
                                emp.status === "active" ? "success" : "danger"
                              }
                            >
                              {emp.status === "active" ? "نشط" : "غير نشط"}
                            </Badge>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="p-6 text-center space-y-3">
              <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary-soft text-primary">
                <ShieldCheck size={22} />
              </div>
              <h3 className="text-sm font-bold text-text-primary">
                بيانات القسم متاحة وفق صلاحيات حسابك
              </h3>
              <p className="mx-auto max-w-md text-xs leading-relaxed text-text-muted">
                يمكنك متابعة مهامك اليومية وإرسال التقرير اليومي وطلبات الإجازات
                والسلف من بوابة الموظف، بينما يظهر دليل الموظفين الكامل
                لمسؤولي الموارد البشرية والإدارة العليا.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                <Link href="/admin/workspace/tasks">
                  <Button variant="primary" size="sm">
                    فتح مهامي
                  </Button>
                </Link>
                <Link href="/admin/workspace/daily-report">
                  <Button variant="outline" size="sm">
                    إرسال التقرير اليومي
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* Phase 4 Modules Roadmap */}
        <section className="space-y-4">
          <div className="glass p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-text-primary">
                وحدات خدمة العملاء
              </h2>
              <Badge variant="primary">المرحلة 4</Badge>
            </div>
            <div className="space-y-3">
              {CS_PHASE4_MODULES.map((mod) => {
                const Icon = mod.icon;
                return (
                  <div
                    key={mod.key}
                    className="rounded-2xl border border-[color:var(--glass-border)] bg-[rgba(255,255,255,0.03)] p-3.5"
                  >
                    <div className="flex items-start gap-3">
                      <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary-soft text-secondary">
                        <Icon size={17} />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-xs font-bold text-text-primary">
                            {mod.title}
                          </h3>
                          <span className="text-[11px] font-medium text-text-muted">
                            مخطط
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-text-muted">
                          {mod.desc}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
