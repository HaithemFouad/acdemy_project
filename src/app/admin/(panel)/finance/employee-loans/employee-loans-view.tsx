"use client";
// app/admin/(panel)/finance/employee-loans/employee-loans-view.tsx
// Accountant Employee Loans / Advances (سلفيات الموظفين - قسم الشؤون المالية والحسابات)

import { useEffect, useMemo, useState } from "react";
import { financeApi } from "@/services/finance-api";
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowUpDown,
  BadgeCheck,
  Ban,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  FileText,
  Filter,
  Info,
  Lock,
  Receipt,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import {
  INITIAL_EMPLOYEE_LOANS,
  type EmployeeLoanRecord,
  type LoanDepartmentKey,
  type LoanStatusKey,
} from "./data";

type SortOrderKey = "desc" | "asc" | "amount-high";

export function EmployeeLoansView() {
  const [loans, setLoans] = useState<EmployeeLoanRecord[]>(
    INITIAL_EMPLOYEE_LOANS,
  );
  const [treasuryAvailable, setTreasuryAvailable] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<LoanStatusKey>("pending");

  useEffect(() => {
    let active = true;
    financeApi
      .listEmployeeLoans()
      .then((res) => {
        if (!active) return;
        setTreasuryAvailable(Number(res.treasuryAvailableEgp ?? 0));
        if (Array.isArray(res.items)) {
          const mapped: EmployeeLoanRecord[] = res.items.map((item) => {
            const parts = item.employeeName.trim().split(/\s+/);
            const initials =
              parts.length >= 2
                ? `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`
                : item.employeeName.slice(0, 2);
            const deptKey: LoanDepartmentKey =
              item.departmentId === "tech" || item.departmentId === "academics"
                ? "academic"
                : item.departmentId === "cs"
                  ? "support"
                  : item.departmentId === "hr"
                    ? "hr"
                    : "it";
            const dt = item.createdAt ? new Date(item.createdAt) : new Date();
            return {
              id: item.id,
              orderCode: item.orderCode,
              employeeName: item.employeeName,
              employeeCode: item.employeeCode,
              initials: initials || "م",
              avatarTone: "primary",
              departmentKey: deptKey,
              departmentLabel: item.departmentLabel,
              jobTitle: item.jobTitle || "موظف",
              amountEgp: item.amountEgp,
              submittedDate: dt.toLocaleDateString("ar-EG"),
              sortTimestamp: dt.getTime(),
              hrApprover: item.decidedBy || "إدارة الموارد البشرية",
              status: item.status,
            };
          });
          setLoans(mapped);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const [searchQuery, setSearchQuery] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState<
    "all" | LoanDepartmentKey
  >("all");
  const [sortOrder, setSortOrder] = useState<SortOrderKey>("desc");

  // Modal 1: Advance Request Details
  const [detailsModalLoanId, setDetailsModalLoanId] = useState<string | null>(
    null,
  );

  // Modal 2: Strict Liquidity Confirmation Dialog
  const [confirmState, setConfirmState] = useState<{
    loan: EmployeeLoanRecord;
    actionType: "approve" | "reject";
  } | null>(null);

  // Toast Notification
  const [toast, setToast] = useState<{
    message: string;
    isError?: boolean;
  } | null>(null);

  const showToast = (message: string, isError = false) => {
    setToast({ message, isError });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  };

  const kpiStats = useMemo(() => {
    const pending = loans.filter((l) => l.status === "pending");
    const approved = loans.filter((l) => l.status === "approved");
    const rejected = loans.filter((l) => l.status === "rejected");

    return {
      pendingCount: pending.length,
      pendingAmount: pending.reduce((s, l) => s + l.amountEgp, 0),
      approvedCount: approved.length,
      approvedAmount: approved.reduce((s, l) => s + l.amountEgp, 0),
      rejectedCount: rejected.length,
      rejectedAmount: rejected.reduce((s, l) => s + l.amountEgp, 0),
      treasuryAvailable,
    };
  }, [loans, treasuryAvailable]);

  // Filtered & sorted rows for the active tab
  const filteredLoans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = loans.filter((loan) => {
      if (loan.status !== activeTab) return false;
      if (departmentFilter !== "all" && loan.departmentKey !== departmentFilter)
        return false;
      if (q) {
        const hay =
          `${loan.orderCode} ${loan.employeeName} ${loan.employeeCode} ${loan.departmentLabel} ${loan.jobTitle}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortOrder === "amount-high") return b.amountEgp - a.amountEgp;
      if (sortOrder === "asc") return a.sortTimestamp - b.sortTimestamp;
      return b.sortTimestamp - a.sortTimestamp;
    });
  }, [loans, activeTab, departmentFilter, searchQuery, sortOrder]);

  const detailsModalLoan = useMemo(() => {
    if (!detailsModalLoanId) return null;
    return loans.find((l) => l.id === detailsModalLoanId) ?? null;
  }, [loans, detailsModalLoanId]);

  const featuredLoan = useMemo(() => {
    return (
      loans.find((l) => l.orderCode === "ADV-2026-0045") ?? loans[0] ?? null
    );
  }, [loans]);

  const handleExecuteFinalAction = async () => {
    if (!confirmState) return;
    const { loan, actionType } = confirmState;

    try {
      const res = await financeApi.decideEmployeeLoan(loan.id, actionType);
      setTreasuryAvailable(Number(res.treasuryAvailableEgp ?? treasuryAvailable));
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "تعذر تنفيذ القرار المالي.",
        true,
      );
      setConfirmState(null);
      return;
    }

    setLoans((prev) =>
      prev.map((item) =>
        item.id === loan.id
          ? {
              ...item,
              status: actionType === "approve" ? "approved" : "rejected",
            }
          : item,
      ),
    );

    setConfirmState(null);
    setDetailsModalLoanId(null);

    if (actionType === "approve") {
      showToast(
        `تم تأكيد توافر السيولة للطلب ${loan.orderCode} بنجاح. أُرسل إشعار لـ HR.`,
        false,
      );
    } else {
      showToast(
        `تم رفض الطلب ${loan.orderCode} لعدم توافر السيولة وتحديث النظام.`,
        true,
      );
    }
  };

  return (
    <div className="flex flex-col w-full text-text-primary">
      {/* Top Visual Accent & Atmospheric Glow */}
      <div className="relative w-full">
        <div className="absolute -top-6 right-1/4 w-96 h-36 bg-gradient-to-l from-[#6d3af0]/10 via-[#49ddff]/10 to-transparent blur-3xl pointer-events-none rounded-full" />
        <div className="absolute -top-10 left-12 w-64 h-32 bg-success-soft blur-2xl pointer-events-none rounded-full" />
      </div>

      {/* Page Header & Regulatory Guidance Bar */}
      <div className="flex flex-col gap-4 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-[28px] leading-[38px] font-bold text-text-primary tracking-tight">
                سلفيات الموظفين
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-hr-surface-container text-[color:var(--accent-text)] text-[11px] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-[#540cd8] animate-pulse" />
                نظام تدقيق السيولة النقدية
              </span>
            </div>
            <p className="text-[14px] leading-[22px] text-text-secondary mt-1">
              مراجعة طلبات السلف الواردة من إدارة الموارد البشرية وتأكيد توافر
              السيولة المالية بخزينة الأكاديمية للصرف.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-hr-surface-container-low shadow-sm text-text-primary">
              <Wallet size={18} className="text-success" />
              <span className="text-[12px] font-medium text-text-secondary">
                رصيد الخزينة المتاح:
              </span>
              <span className="text-[18px] leading-[28px] text-success font-bold tracking-tight">
                {kpiStats.treasuryAvailable.toLocaleString("en-US")} EGP
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                showToast("تمت مزامنة رصيد الخزينة والطلبات المحدثة مع HR")
              }
              title="تحديث البيانات"
              className="flex items-center justify-center p-2.5 rounded-xl bg-hr-surface-container-low text-text-secondary hover:text-[color:var(--accent-text)] hover:bg-hr-surface-container transition-all shadow-sm"
            >
              <RefreshCw size={20} />
            </button>
          </div>
        </div>

        {/* Regulatory Notice Banner */}
        <div className="flex items-start gap-2.5 px-4 py-2.5 rounded-xl bg-hr-surface-container-low shadow-sm">
          <div className="p-1.5 rounded-lg bg-hr-surface-container text-[color:var(--accent-text)] flex items-center justify-center mt-0.5 shrink-0">
            <ShieldCheck size={19} />
          </div>
          <div className="flex-1 flex flex-wrap items-center justify-between gap-y-1 text-text-primary">
            <p className="text-[13px] leading-[20px] text-text-secondary">
              <span className="text-[14px] font-semibold text-text-primary ml-1">
                تنبيه تنظيمي لمدققي الحسابات:
              </span>
              تأكيد توافر السيولة المعتمدة يتيح لإدارة HR استلام وتسليم المبلغ
              للموظف • لا يملك المحاسب صلاحية تعديل المبالغ المطلوبة أو إعادة
              جدولة السلفيات.
            </p>
            <span className="text-[11px] font-semibold text-text-muted bg-hr-surface-container-low px-2.5 py-0.5 rounded-md">
              بروتوكول الرقابة المالية v2.4
            </span>
          </div>
        </div>
      </div>

      {/* Stat Summary Bar (4 Elevated KPI Panels) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        {/* Stat 1: Total Requests */}
        <div className="flex flex-col justify-between p-6 rounded-xl bg-hr-surface-container-low shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-text-secondary">
              إجمالي طلبات السلف
            </span>
            <div className="w-9 h-9 rounded-xl bg-hr-surface-container flex items-center justify-center text-[color:var(--accent-text)]">
              <Receipt size={20} />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[36px] leading-[48px] text-text-primary font-bold">
                {loans.length}
              </span>
              <span className="text-[11px] font-semibold text-text-secondary">
                طلباً مسجلاً
              </span>
            </div>
            <div className="flex items-center justify-between mt-2 bg-hr-surface-container-low px-2.5 py-1.5 rounded-lg">
              <span className="text-[13px] text-text-secondary">
                القيمة الإجمالية
              </span>
              <span className="text-[14px] text-[color:var(--accent-text)] font-bold">
                {loans
                  .reduce((s, l) => s + l.amountEgp, 0)
                  .toLocaleString("en-US")}{" "}
                EGP
              </span>
            </div>
          </div>
          <div className="absolute top-0 right-0 left-0 h-1 bg-gradient-to-l from-[#540cd8] to-[#49ddff]" />
        </div>

        {/* Stat 2: Pending Accountant Review */}
        <div className="flex flex-col justify-between p-6 rounded-xl bg-hr-surface-container-low shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-text-secondary">
              قيد المراجعة والتدقيق
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 flex items-center justify-center text-warning">
              <Clock size={20} />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[36px] leading-[48px] text-text-primary font-bold">
                {kpiStats.pendingCount}
              </span>
              <span className="text-[11px] text-warning font-semibold">
                تنتظر قرار المحاسب
              </span>
            </div>
            <div className="flex items-center justify-between mt-2 bg-amber-500/10 px-2.5 py-1.5 rounded-lg">
              <span className="text-[13px] text-text-secondary">
                السيولة المطلوبة
              </span>
              <span className="text-[14px] text-warning font-bold">
                {kpiStats.pendingAmount.toLocaleString("en-US")} EGP
              </span>
            </div>
          </div>
          <div className="absolute top-0 right-0 left-0 h-1 bg-amber-500" />
        </div>

        {/* Stat 3: Liquidity Confirmed */}
        <div className="flex flex-col justify-between p-6 rounded-xl bg-hr-surface-container-low shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-text-secondary">
              معتمدة (سيولة متوفرة)
            </span>
            <div className="w-9 h-9 rounded-xl bg-success-soft flex items-center justify-center text-success">
              <CheckCircle2 size={20} />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[36px] leading-[48px] text-text-primary font-bold">
                {kpiStats.approvedCount}
              </span>
              <span className="text-[11px] text-success font-semibold">
                تم تأكيد صرفها
              </span>
            </div>
            <div className="flex items-center justify-between mt-2 bg-success-soft px-2.5 py-1.5 rounded-lg">
              <span className="text-[13px] text-text-secondary">سيولة محجوزة</span>
              <span className="text-[14px] text-success font-bold">
                {kpiStats.approvedAmount.toLocaleString("en-US")} EGP
              </span>
            </div>
          </div>
          <div className="absolute top-0 right-0 left-0 h-1 bg-[#00573a]" />
        </div>

        {/* Stat 4: Rejected Requests */}
        <div className="flex flex-col justify-between p-6 rounded-xl bg-hr-surface-container-low shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-text-secondary">
              مرفوضة لعدم التوافر
            </span>
            <div className="w-9 h-9 rounded-xl bg-danger-soft flex items-center justify-center text-danger">
              <XCircle size={20} />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[36px] leading-[48px] text-text-primary font-bold">
                {kpiStats.rejectedCount}
              </span>
              <span className="text-[11px] text-danger font-semibold">
                تم إعادتها إلى HR
              </span>
            </div>
            <div className="flex items-center justify-between mt-2 bg-danger-soft px-2.5 py-1.5 rounded-lg">
              <span className="text-[13px] text-text-secondary">قيمة المرفوض</span>
              <span className="text-[14px] text-danger font-bold">
                {kpiStats.rejectedAmount.toLocaleString("en-US")} EGP
              </span>
            </div>
          </div>
          <div className="absolute top-0 right-0 left-0 h-1 bg-[#ba1a1a]" />
        </div>
      </div>

      {/* Main Management Panel (Tabs, Search/Filters, Orders Table) */}
      <div className="flex flex-col w-full rounded-2xl glass shadow-sm overflow-hidden">
        {/* Header with 3 Core Filter Tabs */}
        <div className="px-6 pt-6 bg-hr-surface-container-low flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 bg-hr-surface-container-low p-1.5 rounded-xl flex-wrap">
            {/* Tab 1: Under Review */}
            <button
              type="button"
              onClick={() => setActiveTab("pending")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[14px] font-semibold transition-all ${
                activeTab === "pending"
                  ? "bg-hr-surface-container-low text-text-primary shadow-sm"
                  : "text-text-secondary hover:text-text-primary hover:bg-hr-surface-container-low/50"
              }`}
            >
              <span>قيد المراجعة</span>
              <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-amber-500/15 text-warning text-[11px] font-bold">
                {kpiStats.pendingCount}
              </span>
            </button>

            {/* Tab 2: Approved */}
            <button
              type="button"
              onClick={() => setActiveTab("approved")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[14px] font-semibold transition-all ${
                activeTab === "approved"
                  ? "bg-hr-surface-container-low text-text-primary shadow-sm"
                  : "text-text-secondary hover:text-text-primary hover:bg-hr-surface-container-low/50"
              }`}
            >
              <span>معتمدة – تم تأكيد توافر السيولة</span>
              <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-success-soft text-success text-[11px] font-bold">
                {kpiStats.approvedCount}
              </span>
            </button>

            {/* Tab 3: Rejected */}
            <button
              type="button"
              onClick={() => setActiveTab("rejected")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[14px] font-semibold transition-all ${
                activeTab === "rejected"
                  ? "bg-hr-surface-container-low text-text-primary shadow-sm"
                  : "text-text-secondary hover:text-text-primary hover:bg-hr-surface-container-low/50"
              }`}
            >
              <span>مرفوضة</span>
              <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-danger-soft text-danger text-[11px] font-bold">
                {kpiStats.rejectedCount}
              </span>
            </button>
          </div>

          {/* Action Indicator / Mode Info */}
          <div className="flex items-center gap-2 text-text-secondary text-[11px] font-semibold">
            <ArrowLeftRight size={15} className="text-[color:var(--accent-text)]" />
            <span>تحديث فوري مع منصة الموارد البشرية (HR Sync)</span>
          </div>
        </div>

        {/* Filter & Live Search Toolbar */}
        <div className="p-6 flex flex-wrap items-center justify-between gap-4 bg-hr-surface-container-low">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
            {/* Search Field */}
            <div className="relative flex items-center flex-1 max-w-md bg-hr-surface-container-low rounded-xl px-4 py-2.5 shadow-inner">
              <Search size={19} className="text-text-muted ml-2 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="البحث باسم الموظف أو رقم الطلب (ADV-2026-XXXX)..."
                className="w-full bg-transparent text-[14px] text-text-primary placeholder:text-text-muted focus:outline-none"
              />
              {searchQuery.trim() !== "" && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-text-muted hover:text-text-primary"
                >
                  <X size={17} />
                </button>
              )}
            </div>

            {/* Department Filter */}
            <div className="relative min-w-[210px]">
              <select
                value={departmentFilter}
                onChange={(e) =>
                  setDepartmentFilter(
                    e.target.value as "all" | LoanDepartmentKey,
                  )
                }
                className="w-full h-[44px] appearance-none bg-hr-surface-container-low text-text-primary text-[13px] px-4 pl-9 rounded-xl cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#540cd8]/20"
              >
                <option value="all">جميع الأقسام</option>
                <option value="academic">الشؤون الأكاديمية</option>
                <option value="it">تكنولوجيا المعلومات</option>
                <option value="support">خدمة العملاء والدعم</option>
                <option value="marketing">التسويق والعلاقات</option>
                <option value="hr">الموارد البشرية</option>
              </select>
              <Filter
                size={16}
                className="text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
            </div>

            {/* Sorting */}
            <div className="relative min-w-[190px]">
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as SortOrderKey)}
                className="w-full h-[44px] appearance-none bg-hr-surface-container-low text-text-primary text-[13px] px-4 pl-9 rounded-xl cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#540cd8]/20"
              >
                <option value="desc">تاريخ الطلب: الأحدث أولاً</option>
                <option value="asc">تاريخ الطلب: الأقدم أولاً</option>
                <option value="amount-high">المبلغ: من الأعلى للأقل</option>
              </select>
              <ArrowUpDown
                size={16}
                className="text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
            </div>
          </div>

          {/* Quick Export / Data Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                showToast(
                  "جاري تصدير كشف سلفيات الموظفين المالي بصيغة Excel/CSV...",
                )
              }
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-hr-surface-container text-text-secondary hover:text-text-primary hover:bg-hr-surface-container transition-colors text-[12px] font-medium"
            >
              <Download size={17} />
              <span>تصدير الكشف</span>
            </button>
          </div>
        </div>

        {/* Data Table Container */}
        <div className="w-full overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-hr-surface-container-low text-[12px] text-text-secondary select-none">
                <th className="py-4 px-6 text-right font-medium">رقم الطلب</th>
                <th className="py-4 px-4 text-right font-medium">اسم الموظف</th>
                <th className="py-4 px-4 text-right font-medium">القسم</th>
                <th className="py-4 px-4 text-right font-medium">
                  المسمى الوظيفي
                </th>
                <th className="py-4 px-4 text-right font-medium">
                  المبلغ المطلوب
                </th>
                <th className="py-4 px-4 text-right font-medium">
                  تاريخ تقديم الطلب
                </th>
                <th className="py-4 px-4 text-right font-medium">حالة الطلب</th>
                <th className="py-4 px-6 text-center font-medium">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f3ff] text-[14px]">
              {filteredLoans.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-10 text-center text-text-secondary text-[13px]"
                  >
                    لا توجد طلبات سلف مطابقة للفلاتر المحددة في هذا التبويب.
                  </td>
                </tr>
              ) : (
                filteredLoans.map((loan) => (
                  <tr
                    key={loan.id}
                    className={`hover:bg-hr-surface-container-low transition-colors group ${
                      loan.isHighlighted && loan.status === "pending"
                        ? "bg-[#540cd8]/5"
                        : ""
                    }`}
                  >
                    <td className="py-4 px-6">
                      <span
                        className={`font-mono text-[14px] ${
                          loan.status === "pending"
                            ? "text-[color:var(--accent-text)] font-bold"
                            : loan.status === "approved"
                              ? "text-text-secondary font-medium"
                              : "text-text-muted font-medium"
                        }`}
                      >
                        {loan.orderCode}
                      </span>
                    </td>

                    <td className="py-4 px-4">
                      <div
                        className={`flex items-center gap-2.5 ${
                          loan.status === "rejected" ? "opacity-80" : ""
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                            loan.avatarTone === "primary"
                              ? "bg-primary-soft text-[color:var(--accent-text)]"
                              : loan.avatarTone === "secondary"
                                ? "bg-secondary-soft text-[color:var(--teal-text)]"
                                : loan.avatarTone === "surface"
                                  ? "bg-hr-surface-container text-[color:var(--accent-text)]"
                                  : "bg-hr-surface-container text-text-secondary"
                          }`}
                        >
                          {loan.initials}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[14px] font-semibold text-text-primary">
                            {loan.employeeName}
                          </span>
                          <span className="text-[11px] font-semibold text-text-secondary font-mono">
                            {loan.employeeCode}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <span className="inline-flex items-center whitespace-nowrap px-2.5 py-1 rounded-lg bg-hr-surface-container text-text-secondary text-[13px]">
                        {loan.departmentLabel}
                      </span>
                    </td>

                    <td className="py-4 px-4 text-text-primary">
                      {loan.jobTitle}
                    </td>

                    <td className="py-4 px-4">
                      {loan.status === "rejected" ? (
                        <span className="text-[18px] text-text-secondary font-bold tracking-tight line-through opacity-70">
                          {loan.amountEgp.toLocaleString("en-US")} EGP
                        </span>
                      ) : (
                        <span
                          className={`text-[18px] font-bold tracking-tight ${
                            loan.status === "approved"
                              ? "text-success"
                              : loan.isHighlighted
                                ? "text-[color:var(--accent-text)]"
                                : "text-text-primary"
                          }`}
                        >
                          {loan.amountEgp.toLocaleString("en-US")} EGP
                        </span>
                      )}
                    </td>

                    <td className="py-4 px-4 text-text-secondary text-[13px]">
                      {loan.submittedDate}
                    </td>

                    <td className="py-4 px-4">
                      {loan.status === "pending" && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 text-warning text-[12px] font-medium">
                          <span className="w-2 h-2 rounded-full bg-amber-600" />
                          قيد المراجعة
                        </span>
                      )}
                      {loan.status === "approved" && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success-soft text-success text-[12px] font-medium">
                          <span className="w-2 h-2 rounded-full bg-[#00573a]" />
                          معتمدة – تم تأكيد توافر السيولة
                        </span>
                      )}
                      {loan.status === "rejected" && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-danger-soft text-danger text-[12px] font-medium">
                          <span className="w-2 h-2 rounded-full bg-[#ba1a1a]" />
                          مرفوضة لعدم توفر السيولة
                        </span>
                      )}
                    </td>

                    <td className="py-4 px-6">
                      {loan.status === "pending" ? (
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailsModalLoanId(loan.id)}
                            className="px-2.5 py-1.5 rounded-lg text-text-secondary hover:text-[color:var(--accent-text)] hover:bg-hr-surface-container transition-colors text-[12px] font-medium flex items-center gap-1"
                          >
                            <Eye size={17} />
                            <span>عرض التفاصيل</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                loan,
                                actionType: "approve",
                              })
                            }
                            className="px-3.5 py-1.5 rounded-lg bg-[#00573a] text-white hover:opacity-90 transition-opacity text-[12px] font-medium shadow-sm flex items-center gap-1"
                          >
                            <Check size={15} />
                            <span>الموافقة وتأكيد السيولة</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                loan,
                                actionType: "reject",
                              })
                            }
                            title="رفض الطلب لعدم توافر السيولة"
                            className="px-2.5 py-1.5 rounded-lg text-danger hover:bg-danger-soft transition-colors text-[12px] font-medium flex items-center gap-1"
                          >
                            <X size={17} />
                            <span>رفض</span>
                          </button>
                        </div>
                      ) : (
                        <div className="text-center">
                          <button
                            type="button"
                            onClick={() => setDetailsModalLoanId(loan.id)}
                            className="px-2.5 py-1.5 rounded-lg text-text-secondary hover:text-[color:var(--accent-text)] hover:bg-hr-surface-container transition-colors text-[12px] font-medium inline-flex items-center gap-1"
                          >
                            <Eye size={17} />
                            <span>عرض التفاصيل</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer / Count Indicator */}
        <div className="px-6 py-4 bg-hr-surface-container-low flex flex-wrap items-center justify-between gap-2 text-text-secondary text-[13px] border-t border-[color:var(--glass-border)]">
          <div className="flex items-center gap-1">
            <span>عرض</span>
            <span className="font-bold text-text-primary">
              {filteredLoans.length}
            </span>
            <span>من أصل</span>
            <span className="font-bold text-text-primary">16</span>
            <span>طلبات سلفة مسجلة</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#00573a]" />
            <span className="text-[11px] font-semibold">
              الخزينة النقدية الرئيسية متصلة وتعمل بصورة طبيعية
            </span>
          </div>
        </div>
      </div>

      {/* MODAL 1: Interactive Advance Request Details Modal (Centered) */}
      {detailsModalLoan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-surface-elevated border border-[color:var(--glass-border)]/40 backdrop-blur-sm"
          onClick={() => setDetailsModalLoanId(null)}
        >
          <div
            className="relative w-full max-w-2xl bg-hr-surface-container-low rounded-2xl shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-8 pt-6 pb-4 flex items-center justify-between bg-hr-surface-container-low">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary-soft flex items-center justify-center text-[color:var(--accent-text)] shrink-0">
                  <FileText size={21} />
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[22px] leading-[32px] text-text-primary font-bold">
                      تفاصيل طلب السلفة
                    </h3>
                    <span className="font-mono text-[14px] font-semibold text-[color:var(--accent-text)] px-2 py-0.5 rounded bg-primary-soft">
                      {detailsModalLoan.orderCode}
                    </span>
                  </div>
                  <span className="text-[13px] text-text-secondary">
                    طلب سلفة وارد من إدارة الموارد البشرية للمطابقة المالية
                    وتأكيد السيولة
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailsModalLoanId(null)}
                className="w-9 h-9 rounded-xl bg-hr-surface-container-low text-text-secondary hover:text-text-primary hover:bg-hr-surface-container flex items-center justify-center transition-colors"
              >
                <X size={19} />
              </button>
            </div>

            {/* Modal Body Content */}
            <div className="px-8 py-6 flex flex-col gap-6 overflow-y-auto max-h-[75vh]">
              {/* Employee & Workflow Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-hr-surface-container-low">
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-semibold text-text-secondary">
                    اسم الموظف
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[14px] text-text-primary font-bold">
                      {detailsModalLoan.employeeName}
                    </span>
                    <span className="text-[11px] text-text-muted font-mono">
                      ({detailsModalLoan.employeeCode})
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-semibold text-text-secondary">
                    القسم الوظيفي
                  </span>
                  <span className="text-[14px] text-text-primary">
                    {detailsModalLoan.departmentLabel}
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-semibold text-text-secondary">
                    المسمى الوظيفي
                  </span>
                  <span className="text-[14px] text-text-primary">
                    {detailsModalLoan.jobTitle}
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-semibold text-text-secondary">
                    تاريخ تقديم الطلب والاعتماد
                  </span>
                  <div className="flex items-center gap-1 text-text-secondary flex-wrap">
                    <span className="text-[13px] font-medium text-text-primary">
                      {detailsModalLoan.submittedDate}
                    </span>
                    <span className="text-xs text-text-muted">
                      • بواسطة {detailsModalLoan.hrApprover} (HR)
                    </span>
                  </div>
                </div>
              </div>

              {/* Prominent Read-Only Amount Card */}
              <div className="p-6 rounded-2xl bg-gradient-to-l from-[#540cd8]/15 via-primary-soft/40 to-transparent border border-[color:var(--glass-border)] flex flex-col gap-2 relative overflow-hidden">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-[12px] text-[color:var(--accent-text)] font-bold">
                    المبلغ المطلوب للصرف
                  </span>
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#540cd8] text-white font-semibold">
                    للعرض فقط • غير قابل للتعديل
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-[36px] leading-[48px] text-[color:var(--accent-text)] font-bold tracking-tight">
                    {detailsModalLoan.amountEgp.toLocaleString("en-US")}
                  </span>
                  <span className="text-[18px] text-text-primary font-bold">
                    EGP
                  </span>
                </div>
                <p className="text-[13px] text-text-secondary flex items-center gap-1.5">
                  <Lock size={15} className="text-success shrink-0" />
                  <span>
                    المبلغ معتمد نهائياً من قسم HR ومخصص للمعاينة المحاسبية؛ لا
                    يملك المحاسب صلاحية التعديل.
                  </span>
                </p>
              </div>

              {/* HR Verification Notes */}
              <div className="flex flex-col gap-1.5 p-4 rounded-xl bg-hr-surface-container-low shadow-sm border border-[color:var(--glass-border)]">
                <div className="flex items-center gap-1.5 text-text-primary">
                  <ClipboardCheck size={18} className="text-[color:var(--accent-text)]" />
                  <span className="text-[12px] font-bold">
                    تقرير فحص قسم الموارد البشرية (HR Note)
                  </span>
                </div>
                <p className="text-[14px] text-text-secondary pr-4 leading-relaxed">
                  تمت مراجعة أهلية الموظف وسجل الاستحقاق من قبل قسم الموارد
                  البشرية، ويُرجى تأكيد توفر السيولة المالية بالخزينة لإتمام
                  تسليم المبلغ نقداً من قِبلنا.
                </p>
              </div>
            </div>

            {/* Modal Action Bar */}
            {detailsModalLoan.status === "pending" ? (
              <div className="px-8 py-4 bg-hr-surface-container-low flex flex-wrap items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setDetailsModalLoanId(null)}
                  className="px-4 py-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-hr-surface-container transition-colors text-[14px] font-semibold"
                >
                  إلغاء وإغلاق
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmState({
                        loan: detailsModalLoan,
                        actionType: "reject",
                      })
                    }
                    className="px-4 py-2 rounded-xl text-danger hover:bg-danger-soft transition-colors text-[14px] font-semibold flex items-center gap-1.5"
                  >
                    <Ban size={17} />
                    <span>رفض الطلب</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmState({
                        loan: detailsModalLoan,
                        actionType: "approve",
                      })
                    }
                    className="px-6 py-2.5 rounded-xl bg-[#00573a] text-white hover:opacity-90 text-[14px] font-bold shadow-md transition-all flex items-center gap-2"
                  >
                    <CheckCircle2 size={19} />
                    <span>الموافقة وتأكيد توافر السيولة</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="px-8 py-4 bg-hr-surface-container-low flex items-center justify-between">
                <span className="text-[13px] text-text-secondary">
                  الطلب تمت معالجته بالفعل ومحفوظ في السجل العام
                </span>
                <button
                  type="button"
                  onClick={() => setDetailsModalLoanId(null)}
                  className="px-6 py-2 rounded-xl bg-hr-surface-container text-text-primary text-[14px] font-semibold hover:bg-hr-surface-container transition-colors"
                >
                  إغلاق
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 2: Strict Liquidity Confirmation Dialog */}
      {confirmState && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-surface-elevated border border-[color:var(--glass-border)]/50 backdrop-blur-md"
          onClick={() => setConfirmState(null)}
        >
          <div
            className="relative w-full max-w-lg bg-hr-surface-container-low rounded-2xl shadow-2xl p-8 flex flex-col gap-6"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Icon Indicator */}
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
                confirmState.actionType === "approve"
                  ? "bg-success-soft text-success"
                  : "bg-danger-soft text-danger"
              }`}
            >
              {confirmState.actionType === "approve" ? (
                <BadgeCheck size={30} />
              ) : (
                <AlertTriangle size={30} />
              )}
            </div>

            {/* Confirmation Headings */}
            <div className="flex flex-col gap-1.5">
              <h4 className="text-[22px] leading-[32px] text-text-primary font-bold">
                {confirmState.actionType === "approve"
                  ? "تأكيد توافر السيولة النقدية"
                  : "رفض طلب السلفة لعدم توافر السيولة"}
              </h4>
              {confirmState.actionType === "approve" ? (
                <p className="text-[14px] text-text-secondary leading-relaxed">
                  هل تؤكد توافر السيولة النقدية بمبلغ{" "}
                  <strong className="text-text-primary font-bold">
                    {confirmState.loan.amountEgp.toLocaleString("en-US")} EGP
                  </strong>{" "}
                  في خزينة الأكاديمية لصالح{" "}
                  <strong className="text-text-primary font-bold">
                    {confirmState.loan.employeeName}
                  </strong>
                  ؟ سيتم إشعار مسؤولي HR فورياً لاستلام وتسليم السلفة للموظف.
                </p>
              ) : (
                <p className="text-[14px] text-text-secondary leading-relaxed">
                  هل تؤكد رفض طلب السلفة رقم{" "}
                  <strong className="text-text-primary font-bold">
                    {confirmState.loan.orderCode}
                  </strong>{" "}
                  الخاص بالموظف{" "}
                  <strong className="text-text-primary font-bold">
                    {confirmState.loan.employeeName}
                  </strong>
                  ؟ سيتم إشعار إدارة HR بسبب الرفض المالي.
                </p>
              )}
            </div>

            {/* Action Safeguard Note */}
            <div className="p-4 rounded-xl bg-hr-surface-container-low flex items-start gap-2">
              <Shield size={18} className="text-text-muted mt-0.5 shrink-0" />
              <span className="text-[13px] text-text-secondary">
                هذا الإجراء سيثبت قيد الملاءة النقدية في دفتر الأستاذ الداخلي
                ولن يترتب عليه صرف فوري إلا بحضور مسؤول HR.
              </span>
            </div>

            {/* Confirmation Buttons */}
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmState(null)}
                className="px-4 py-2 rounded-xl text-text-secondary hover:bg-hr-surface-container transition-colors text-[14px] font-semibold"
              >
                تراجع
              </button>
              <button
                type="button"
                onClick={handleExecuteFinalAction}
                className={`px-8 py-2.5 rounded-xl text-white text-[14px] font-bold shadow-md hover:opacity-90 transition-opacity ${
                  confirmState.actionType === "approve"
                    ? "bg-[#00573a]"
                    : "bg-[#ba1a1a]"
                }`}
              >
                {confirmState.actionType === "approve"
                  ? "تأكيد نهائي للسيولة"
                  : "تأكيد الرفض المالي"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification Feedback */}
      {toast && (
        <div className="fixed bottom-6 left-6 z-[70] flex items-center gap-2.5 px-6 py-4 rounded-xl bg-surface-elevated border border-[color:var(--glass-border)] text-[#ebf1ff] shadow-2xl transition-all duration-300">
          {toast.isError ? (
            <Info size={21} className="text-[#ffdad6] shrink-0" />
          ) : (
            <CheckCircle2 size={21} className="text-[#6ffbbe] shrink-0" />
          )}
          <span className="text-[14px] font-semibold">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
