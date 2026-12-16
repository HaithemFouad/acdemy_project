"use client";
// app/admin/(panel)/finance/payment-management/proxy-payments-tab.tsx
// التبويب الثالث داخل صفحة إدارة المدفوعات: "مدفوعات من ولي أمر آخر" (Proxy Payments).
// يتيح للمحاسب مراجعة المدفوعات التي يدفع فيها ولي أمر لصالح طالب تابع لولي أمر آخر،
// مع فصل واضح بين بيانات الدافع والمستفيد، ومعالجة المبلغ الزائد (Overpayment) بإضافته
// إلى محفظة ولي الأمر الدافع فقط عند الاعتماد، وتطبيق ضوابط الخصوصية لـ Parent Code.

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpDown,
  BadgeCheck,
  Calendar,
  Check,
  CheckCircle2,
  Eye,
  FileText,
  FilterX,
  GraduationCap,
  History,
  Hourglass,
  Image as ImageIcon,
  Lock,
  Mail,
  Maximize2,
  Phone,
  Receipt,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import {
  INITIAL_PROXY_AUDIT,
  INITIAL_PROXY_PAYMENTS,
  PROXY_REJECTION_REASONS,
  type ProxyAuditEntry,
  type ProxyPaymentRecord,
  type ProxyPaymentStatus,
} from "./proxy-data";

const NOW_LABEL = "11 نوفمبر 2026 - 20:30";
const ACCOUNTANT_NAME = "أ. كريم الشافعي";

/** إخفاء جزء من Parent Code عند العرض (مثلاً PRC-48-7731 -> PRC-**-**31) */
function maskParentCode(code: string): string {
  const parts = code.split("-");
  if (parts.length === 3) {
    const tail = parts[2].slice(-2);
    return `${parts[0]}-**-**${tail}`;
  }
  if (code.length > 4) {
    return `${code.slice(0, 3)}****${code.slice(-2)}`;
  }
  return "****";
}

/** أول حرف فقط من اسم الطالب للعرض العام عبر Parent Code */
function maskStudentPublicInitial(studentName: string): string {
  const trimmed = studentName.trim();
  if (!trimmed) return "ط.***";
  return `${trimmed.charAt(0)}. ***`;
}

type DateFilterKey = "all" | "today" | "last_3_days" | "this_month";
type SortByKey = "newest" | "oldest" | "amount_desc" | "amount_asc";

export function ProxyPaymentsTab({
  showToast,
}: {
  showToast: (msg: string) => void;
}) {
  const [rows, setRows] = useState<ProxyPaymentRecord[]>(
    INITIAL_PROXY_PAYMENTS,
  );
  const [auditLogs, setAuditLogs] =
    useState<ProxyAuditEntry[]>(INITIAL_PROXY_AUDIT);

  // Filters & Sorting
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ProxyPaymentStatus>(
    "all",
  );
  const [dateFilter, setDateFilter] = useState<DateFilterKey>("all");
  const [sortBy, setSortBy] = useState<SortByKey>("newest");

  // UI states: Loading, Error, Success banners
  const [isLoading, setIsLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // Selected row for Details Modal / Drawer (تفاصيل عملية الدفع بالنيابة)
  const [selectedRecord, setSelectedRecord] =
    useState<ProxyPaymentRecord | null>(null);

  // Proof of Payment Preview Modal
  const [proofPreviewRecord, setProofPreviewRecord] =
    useState<ProxyPaymentRecord | null>(null);

  // Confirmation Modals (Approve / Reject)
  const [approveTarget, setApproveTarget] =
    useState<ProxyPaymentRecord | null>(null);
  const [rejectTarget, setRejectTarget] = useState<ProxyPaymentRecord | null>(
    null,
  );
  const [rejectionReason, setRejectionReason] = useState<string>(
    PROXY_REJECTION_REASONS[0],
  );
  const [rejectionNotes, setRejectionNotes] = useState("");
  const [rejectionError, setRejectionError] = useState(false);

  // KPI metrics
  const kpis = useMemo(() => {
    const totalCount = rows.length;
    const pendingCount = rows.filter((r) => r.status === "pending").length;
    const approvedCount = rows.filter((r) => r.status === "approved").length;
    const totalCreditedOverpayment = rows.reduce((sum, r) => {
      const over = Math.max(0, r.paidAmount - r.requiredAmount);
      return r.status === "approved" && r.walletCredited ? sum + over : sum;
    }, 0);
    const pendingOverpayment = rows.reduce((sum, r) => {
      const over = Math.max(0, r.paidAmount - r.requiredAmount);
      return r.status === "pending" ? sum + over : sum;
    }, 0);
    return {
      totalCount,
      pendingCount,
      approvedCount,
      totalCreditedOverpayment,
      pendingOverpayment,
    };
  }, [rows]);

  // Filtered and Sorted rows
  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const day11Start = new Date(2026, 10, 11, 0, 0).getTime();
    const day9Start = new Date(2026, 10, 9, 0, 0).getTime();

    const list = rows.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (dateFilter === "today" && r.paidAtMs < day11Start) return false;
      if (dateFilter === "last_3_days" && r.paidAtMs < day9Start) return false;
      if (q) {
        const hay =
          `${r.code} ${r.payerName} ${r.payerPhone} ${r.beneficiaryParentName} ${r.studentName} ${r.studentCode} ${r.subscriptionCode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "newest") return b.paidAtMs - a.paidAtMs;
      if (sortBy === "oldest") return a.paidAtMs - b.paidAtMs;
      if (sortBy === "amount_desc") return b.paidAmount - a.paidAmount;
      return a.paidAmount - b.paidAmount;
    });
  }, [rows, searchQuery, statusFilter, dateFilter, sortBy]);

  const simulateRefresh = () => {
    setIsLoading(true);
    setErrorBanner(null);
    window.setTimeout(() => {
      setIsLoading(false);
    }, 450);
  };

  // Open Approve Confirmation
  const openApproveModal = (rec: ProxyPaymentRecord) => {
    setErrorBanner(null);
    setApproveTarget(rec);
  };

  // Confirm Approval (with Overpayment credited strictly to Payer's Wallet)
  const handleConfirmApprove = () => {
    if (!approveTarget) return;
    const target = approveTarget;
    setIsLoading(true);
    setErrorBanner(null);

    window.setTimeout(() => {
      // Simulate transient error once if flagged on the record
      if (target.simulateFailOnce) {
        setRows((prev) =>
          prev.map((r) =>
            r.id === target.id ? { ...r, simulateFailOnce: false } : r,
          ),
        );
        setIsLoading(false);
        setApproveTarget(null);
        setErrorBanner(
          `تعذّر إتمام ترحيل العملية (${target.code}) مؤقتاً أثناء التحقق من محفظة الدافع. يرجى إعادة المحاولة.`,
        );
        return;
      }

      const overpayment = Math.max(0, target.paidAmount - target.requiredAmount);

      setRows((prev) =>
        prev.map((r) =>
          r.id === target.id
            ? {
                ...r,
                status: "approved",
                reviewerName: ACCOUNTANT_NAME,
                reviewedAtLabel: NOW_LABEL,
                walletCredited: overpayment > 0,
                payerWalletBalance: r.payerWalletBalance + overpayment,
              }
            : r,
        ),
      );

      // Update selectedRecord if open
      setSelectedRecord((prev) =>
        prev && prev.id === target.id
          ? {
              ...prev,
              status: "approved",
              reviewerName: ACCOUNTANT_NAME,
              reviewedAtLabel: NOW_LABEL,
              walletCredited: overpayment > 0,
              payerWalletBalance: prev.payerWalletBalance + overpayment,
            }
          : prev,
      );

      const newEntries: ProxyAuditEntry[] = [
        {
          id: `aud-app-${Date.now()}`,
          timestampLabel: NOW_LABEL,
          accountantName: ACCOUNTANT_NAME,
          action: "approve",
          paymentCode: target.code,
          details: `اعتماد دفعة بالنيابة (${target.paidAmount.toLocaleString("en-US")} ${target.currency}) لصالح الطالب ${target.studentName} (ولي الأمر المستفيد: ${target.beneficiaryParentName}) بدفع من: ${target.payerName}`,
        },
      ];

      if (overpayment > 0) {
        newEntries.unshift({
          id: `aud-wal-${Date.now() + 1}`,
          timestampLabel: NOW_LABEL,
          accountantName: ACCOUNTANT_NAME,
          action: "wallet_credit",
          paymentCode: target.code,
          details: `إضافة ${overpayment.toLocaleString("en-US")} ${target.currency} (مبلغ زائد) إلى محفظة ولي الأمر الدافع: ${target.payerName} (وليس محفظة المستفيد)`,
        });
      }

      setAuditLogs((prev) => [...newEntries, ...prev]);
      setIsLoading(false);
      setApproveTarget(null);

      const msg =
        overpayment > 0
          ? `تم اعتماد العملية (${target.code}) وإضافة المبلغ الزائد (${overpayment.toLocaleString("en-US")} ${target.currency}) إلى محفظة ولي الأمر الدافع (${target.payerName}).`
          : `تم اعتماد عملية الدفع بالنيابة (${target.code}) لصالح الطالب (${target.studentName}) بنجاح.`;

      setSuccessBanner(msg);
      showToast(msg);
    }, 350);
  };

  // Open Reject Confirmation
  const openRejectModal = (rec: ProxyPaymentRecord) => {
    setErrorBanner(null);
    setRejectTarget(rec);
    setRejectionReason(PROXY_REJECTION_REASONS[0]);
    setRejectionNotes("");
    setRejectionError(false);
  };

  // Confirm Rejection
  const handleConfirmReject = () => {
    if (!rejectTarget) return;
    if (!rejectionReason.trim()) {
      setRejectionError(true);
      return;
    }
    const target = rejectTarget;
    const fullReason = rejectionNotes.trim()
      ? `${rejectionReason} — ${rejectionNotes.trim()}`
      : rejectionReason;

    setIsLoading(true);
    window.setTimeout(() => {
      setRows((prev) =>
        prev.map((r) =>
          r.id === target.id
            ? {
                ...r,
                status: "rejected",
                reviewerName: ACCOUNTANT_NAME,
                reviewedAtLabel: NOW_LABEL,
                rejectionReason: fullReason,
                walletCredited: false,
              }
            : r,
        ),
      );

      setSelectedRecord((prev) =>
        prev && prev.id === target.id
          ? {
              ...prev,
              status: "rejected",
              reviewerName: ACCOUNTANT_NAME,
              reviewedAtLabel: NOW_LABEL,
              rejectionReason: fullReason,
              walletCredited: false,
            }
          : prev,
      );

      const entry: ProxyAuditEntry = {
        id: `aud-rej-${Date.now()}`,
        timestampLabel: NOW_LABEL,
        accountantName: ACCOUNTANT_NAME,
        action: "reject",
        paymentCode: target.code,
        details: `رفض دفعة بالنيابة (${target.code}) من الدافع ${target.payerName} — السبب: ${fullReason}`,
      };
      setAuditLogs((prev) => [entry, ...prev]);
      setIsLoading(false);
      setRejectTarget(null);

      const msg = `تم رفض العملية (${target.code}) وتسجيل السبب في سجل التدقيق وإشعار ولي الأمر الدافع (${target.payerName}).`;
      setSuccessBanner(msg);
      showToast(msg);
    }, 300);
  };

  const renderStatusBadge = (status: ProxyPaymentStatus) => {
    if (status === "pending") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-3 py-1 text-label-sm font-semibold text-warning">
          <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
          مقبول وتحت المراجعة
        </span>
      );
    }
    if (status === "approved") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-hr-tertiary-fixed/40 px-3 py-1 text-label-sm font-semibold text-hr-tertiary">
          <Check size={14} />
          معتمدة
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-hr-error-container px-3 py-1 text-label-sm font-semibold text-hr-error">
        <XCircle size={14} />
        مرفوضة
      </span>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {/* ================================================================= */}
      {/* PRIVACY & OVERPAYMENT GOVERNANCE BANNER                           */}
      {/* ================================================================= */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl bg-gradient-to-l from-hr-primary/10 via-hr-surface-container-low to-hr-secondary-container/10 p-4 shadow-xs lg:flex-row lg:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-hr-primary-container text-hr-on-primary shadow-xs">
            <Lock size={20} />
          </div>
          <div className="flex flex-col">
            <span className="text-label-lg font-bold text-hr-on-surface">
              ضوابط الدفع بالنيابة والخصوصية (Parent Code) ومعالجة المبالغ الزائدة
            </span>
            <p className="mt-0.5 text-body-sm text-hr-on-surface-variant">
              كود ولي الأمر (<strong className="text-hr-on-surface">Parent Code</strong>) مخصص للسداد فقط وليس وسيلة تسجيل دخول أو مصادقة، ولا يتيح للدافع الاطلاع على بيانات أبناء المستفيد (يظهر للدافع أول حرف من اسم الطالب والمبلغ المستحق فقط). عند وجود{" "}
              <strong className="text-hr-on-surface">مبلغ زائد (Overpayment)</strong>، يُضاف الرصيد الزائد حصرياً إلى{" "}
              <strong className="text-hr-primary">محفظة ولي الأمر الدافع</strong> عند الاعتماد.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={simulateRefresh}
          className="flex shrink-0 items-center gap-1.5 self-start rounded-xl bg-hr-surface-container-lowest px-3.5 py-2 text-label-md font-semibold text-hr-on-surface shadow-xs transition-colors hover:bg-hr-surface-container lg:self-center"
        >
          <RefreshCw size={16} className={isLoading ? "animate-spin text-hr-primary" : "text-hr-primary"} />
          <span>مزامنة السجل</span>
        </button>
      </div>

      {/* ================================================================= */}
      {/* STATUS BANNERS: ERROR / SUCCESS / LOADING                         */}
      {/* ================================================================= */}
      {errorBanner && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-hr-error/30 bg-hr-error-container/50 px-4 py-3 text-hr-error"
        >
          <div className="flex items-center gap-2 text-body-sm font-semibold">
            <AlertTriangle size={18} className="shrink-0" />
            <span>{errorBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="rounded-lg p-1 hover:bg-hr-error-container"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {successBanner && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-hr-tertiary/25 bg-hr-tertiary-fixed/30 px-4 py-3 text-hr-tertiary"
        >
          <div className="flex items-center gap-2 text-body-sm font-semibold">
            <CheckCircle2 size={18} className="shrink-0" />
            <span>{successBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessBanner(null)}
            className="rounded-lg p-1 hover:bg-hr-tertiary-fixed/50"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* ================================================================= */}
      {/* KPI CARDS (4 CARDS SPECIFIC TO PROXY PAYMENTS)                    */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {/* 1. إجمالي عمليات الدفع بالنيابة */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-hr-surface-container-lowest p-6 shadow-xs">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-label-md text-hr-on-surface-variant">
              إجمالي عمليات الدفع بالنيابة
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-hr-surface-container text-hr-primary">
              <Users size={22} />
            </div>
          </div>
          <div className="mb-1 flex items-baseline gap-1.5">
            <span className="text-display-xl font-bold text-hr-on-surface">
              {kpis.totalCount}
            </span>
            <span className="text-label-md text-hr-on-surface-variant">
              عملية مسجلة
            </span>
          </div>
          <span className="text-body-sm text-hr-on-surface-variant">
            دفع عبر Parent Code لصالح طالب آخر
          </span>
        </div>

        {/* 2. عمليات تنتظر المراجعة */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-hr-surface-container-lowest p-6 shadow-xs">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="text-label-md text-hr-on-surface">
                عمليات تنتظر المراجعة
              </span>
              {kpis.pendingCount > 0 && (
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-amber-500" />
              )}
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-warning-soft text-warning">
              <Hourglass size={22} />
            </div>
          </div>
          <div className="mb-1 flex items-baseline gap-1.5">
            <span className="text-display-xl font-bold text-warning">
              {kpis.pendingCount}
            </span>
            <span className="text-label-md text-hr-on-surface-variant">
              بانتظار الاعتماد
            </span>
          </div>
          <span className="text-body-sm font-medium text-warning">
            منها {kpis.pendingOverpayment.toLocaleString("en-US")} EGP مبالغ زائدة مقبولة وتحت المراجعة
          </span>
        </div>

        {/* 3. عمليات معتمدة */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-hr-surface-container-lowest p-6 shadow-xs">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-label-md text-hr-on-surface-variant">
              عمليات معتمدة
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-hr-tertiary-fixed/30 text-hr-tertiary">
              <CheckCircle2 size={22} />
            </div>
          </div>
          <div className="mb-1 flex items-baseline gap-1.5">
            <span className="text-display-xl font-bold text-hr-tertiary">
              {kpis.approvedCount}
            </span>
            <span className="text-label-md text-hr-on-surface-variant">
              عملية مكتملة
            </span>
          </div>
          <span className="text-body-sm text-hr-on-surface-variant">
            تم تفعيل اشتراكات الطلاب المستفيدين
          </span>
        </div>

        {/* 4. إجمالي المبالغ الزائدة المحولة لمحافظ الدافعين */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-hr-surface-container-lowest p-6 shadow-xs">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-label-md text-hr-on-surface-variant">
              إجمالي المبالغ الزائدة المحولة لمحافظ الدافعين
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-hr-primary-fixed text-hr-primary">
              <Wallet size={22} />
            </div>
          </div>
          <div className="mb-1 flex items-baseline gap-1">
            <span className="text-display-xl font-bold text-hr-primary">
              {kpis.totalCreditedOverpayment.toLocaleString("en-US")}
            </span>
            <span className="text-label-lg text-hr-on-surface-variant">
              EGP
            </span>
          </div>
          <span className="text-body-sm text-hr-on-surface-variant">
            أُضيفت حصرياً لمحافظ أولياء الأمور الدافعين
          </span>
        </div>
      </div>

      {/* ================================================================= */}
      {/* SEARCH, FILTER & SORT TOOLBAR                                     */}
      {/* ================================================================= */}
      <div className="flex flex-col gap-4 rounded-2xl bg-hr-surface-container-lowest p-4 shadow-xs">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          {/* Search Input */}
          <div className="flex flex-1 items-center rounded-xl bg-hr-surface-container-low px-4 py-2">
            <Search size={20} className="ml-2 text-hr-outline" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث برقم العملية (PRX-...)، اسم ولي الأمر الدافع، اسم ولي الأمر المستفيد، أو اسم الطالب..."
              className="w-full bg-transparent text-body-md text-hr-on-surface placeholder:text-hr-outline focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="text-hr-outline hover:text-hr-on-surface"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* Date Filter & Sort Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Date Filter */}
            <div className="flex items-center rounded-xl bg-hr-surface-container-low px-3 py-2">
              <Calendar
                size={18}
                className="ml-1.5 text-hr-on-surface-variant"
              />
              <select
                value={dateFilter}
                onChange={(e) =>
                  setDateFilter(e.target.value as DateFilterKey)
                }
                className="cursor-pointer bg-transparent text-label-md text-hr-on-surface focus:outline-none"
              >
                <option value="all">التاريخ: جميع الفترات</option>
                <option value="today">اليوم (11 نوفمبر)</option>
                <option value="last_3_days">آخر 3 أيام</option>
                <option value="this_month">هذا الشهر (نوفمبر 2026)</option>
              </select>
            </div>

            {/* Sort By */}
            <div className="flex items-center rounded-xl bg-hr-surface-container-low px-3 py-2">
              <ArrowUpDown
                size={18}
                className="ml-1.5 text-hr-on-surface-variant"
              />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortByKey)}
                className="cursor-pointer bg-transparent text-label-md text-hr-on-surface focus:outline-none"
              >
                <option value="newest">الترتيب: الأحدث أولاً</option>
                <option value="oldest">الترتيب: الأقدم أولاً</option>
                <option value="amount_desc">المبلغ: من الأعلى للأقل</option>
                <option value="amount_asc">المبلغ: من الأقل للأعلى</option>
              </select>
            </div>

            {/* Reset Filters */}
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("all");
                setDateFilter("all");
                setSortBy("newest");
              }}
              title="إعادة تعيين المرشحات"
              className="flex items-center justify-center rounded-xl bg-hr-surface-container-low p-2 text-hr-on-surface transition-colors hover:bg-hr-surface-container"
            >
              <FilterX size={20} />
            </button>
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {(
            [
              { key: "all", label: "جميع الحالات", count: rows.length },
              {
                key: "pending",
                label: "مقبول وتحت المراجعة",
                count: rows.filter((r) => r.status === "pending").length,
              },
              {
                key: "approved",
                label: "معتمدة",
                count: rows.filter((r) => r.status === "approved").length,
              },
              {
                key: "rejected",
                label: "مرفوضة",
                count: rows.filter((r) => r.status === "rejected").length,
              },
            ] as const
          ).map((pill) => {
            const active = statusFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setStatusFilter(pill.key)}
                className={`flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-label-md transition-colors ${
                  active
                    ? "bg-hr-primary text-hr-on-primary shadow-xs"
                    : "bg-hr-surface-container-low text-hr-on-surface hover:bg-hr-surface-container"
                }`}
              >
                <span>{pill.label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-label-sm ${
                    active
                      ? "bg-hr-surface-container-low/20 text-white"
                      : "bg-hr-surface-container text-hr-on-surface-variant"
                  }`}
                >
                  {pill.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================================================================= */}
      {/* PROXY PAYMENTS TABLE                                              */}
      {/* ================================================================= */}
      <div className="overflow-hidden rounded-2xl bg-hr-surface-container-lowest shadow-xs">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16 text-hr-on-surface-variant">
            <RefreshCw size={28} className="animate-spin text-hr-primary" />
            <span className="text-label-lg">
              جاري تحميل وتحديث مدفوعات أولياء الأمور الآخرين...
            </span>
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-hr-surface-container-low text-hr-outline">
              <Users size={24} />
            </div>
            <span className="text-headline-sm font-bold text-hr-on-surface">
              لا توجد مدفوعات بالنيابة مطابقة للبحث
            </span>
            <p className="max-w-md text-body-sm text-hr-on-surface-variant">
              لم يتم العثور على عمليات دفع من ولي أمر آخر تطابق معايير البحث أو
              الفلترة المحددة حالياً.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("all");
                setDateFilter("all");
              }}
              className="mt-2 rounded-xl bg-hr-primary px-4 py-2 text-label-md font-semibold text-hr-on-primary"
            >
              عرض جميع العمليات
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-right">
              <thead>
                <tr className="select-none bg-hr-surface-container-low text-label-md text-hr-on-surface-variant">
                  <th className="px-4 py-4 font-semibold">رقم عملية الدفع</th>
                  <th className="px-4 py-4 font-semibold">
                    اسم ولي الأمر الدافع
                  </th>
                  <th className="px-4 py-4 font-semibold">
                    هاتف ولي الأمر الدافع
                  </th>
                  <th className="px-4 py-4 font-semibold">
                    اسم ولي الأمر المستفيد
                  </th>
                  <th className="px-4 py-4 font-semibold">
                    اسم الطالب المستفيد
                  </th>
                  <th className="px-4 py-4 font-semibold">المبلغ المستحق</th>
                  <th className="px-4 py-4 font-semibold">المبلغ المدفوع</th>
                  <th className="px-4 py-4 font-semibold">
                    المبلغ الزائد إن وجد
                  </th>
                  <th className="px-4 py-4 font-semibold">تاريخ الدفع</th>
                  <th className="px-4 py-4 text-center font-semibold">
                    إثبات الدفع
                  </th>
                  <th className="px-4 py-4 font-semibold">حالة المدفوعة</th>
                  <th className="px-4 py-4 text-center font-semibold">
                    الإجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hr-surface-container-high/60 text-body-sm">
                {filteredRows.map((row) => {
                  const overpayment = Math.max(
                    0,
                    row.paidAmount - row.requiredAmount,
                  );
                  const isPending = row.status === "pending";
                  const isRejected = row.status === "rejected";

                  return (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedRecord(row)}
                      className={`cursor-pointer transition-colors ${
                        isPending
                          ? "hover:bg-warning-soft/50"
                          : isRejected
                            ? "hover:bg-hr-error-container/10"
                            : "hover:bg-hr-surface-container-low/60"
                      }`}
                    >
                      {/* 1. رقم عملية الدفع */}
                      <td className="px-4 py-4 text-label-md font-semibold text-hr-primary">
                        <div className="flex items-center gap-1.5">
                          <span>{row.code}</span>
                          {isPending && (
                            <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
                          )}
                        </div>
                      </td>

                      {/* 2. اسم ولي الأمر الدافع */}
                      <td className="px-4 py-4">
                        <div className="flex flex-col">
                          <span className="inline-flex items-center gap-1 text-label-md font-bold text-hr-primary">
                            <UserCheck size={14} />
                            {row.payerName}
                          </span>
                          <span className="text-label-sm text-hr-on-surface-variant">
                            الدافع • كود: {maskParentCode(row.payerParentCode)}
                          </span>
                        </div>
                      </td>

                      {/* 3. رقم هاتف ولي الأمر الدافع */}
                      <td className="px-4 py-4 font-mono text-label-sm text-hr-on-surface" dir="ltr">
                        {row.payerPhone}
                      </td>

                      {/* 4. اسم ولي الأمر المستفيد */}
                      <td className="px-4 py-4">
                        <div className="flex flex-col">
                          <span className="text-label-md font-semibold text-hr-on-surface">
                            {row.beneficiaryParentName}
                          </span>
                          <span className="text-label-sm text-hr-on-surface-variant">
                            ولي أمر الطالب المستفيد
                          </span>
                        </div>
                      </td>

                      {/* 5. اسم الطالب المستفيد */}
                      <td className="px-4 py-4">
                        <div className="flex flex-col">
                          <span className="text-label-md font-semibold text-hr-on-surface">
                            {row.studentName}
                          </span>
                          <span className="text-label-sm text-hr-on-surface-variant">
                            {row.studentCode} • {row.subscriptionCode}
                          </span>
                        </div>
                      </td>

                      {/* 6. المبلغ المستحق */}
                      <td className="px-4 py-4 font-medium text-hr-on-surface">
                        {row.requiredAmount.toLocaleString("en-US")}{" "}
                        {row.currency}
                      </td>

                      {/* 7. المبلغ المدفوع */}
                      <td className="px-4 py-4 font-bold text-hr-tertiary">
                        {row.paidAmount.toLocaleString("en-US")} {row.currency}
                      </td>

                      {/* 8. المبلغ الزائد إن وجد */}
                      <td className="px-4 py-4">
                        {overpayment > 0 ? (
                          <div className="flex flex-col">
                            <span className="inline-flex w-fit items-center gap-1 rounded-md bg-hr-primary-fixed px-2 py-0.5 text-label-sm font-bold text-hr-primary">
                              <Wallet size={13} />+
                              {overpayment.toLocaleString("en-US")}{" "}
                              {row.currency}
                            </span>
                            <span className="mt-0.5 text-[11px] text-hr-on-surface-variant">
                              {row.status === "approved"
                                ? `أُضيف لمحفظة ${row.payerName}`
                                : `يُحول لمحفظة ${row.payerName}`}
                            </span>
                          </div>
                        ) : (
                          <span className="text-label-sm text-hr-on-surface-variant">
                            لا يوجد (0 EGP)
                          </span>
                        )}
                      </td>

                      {/* 9. تاريخ الدفع */}
                      <td className="px-4 py-4 text-label-sm text-hr-on-surface">
                        {row.paidAtLabel}
                      </td>

                      {/* 10. إثبات الدفع */}
                      <td
                        className="px-4 py-4 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => setProofPreviewRecord(row)}
                          title="معاينة إثبات الدفع"
                          className="inline-flex items-center gap-1 rounded-lg bg-hr-surface-container px-2.5 py-1.5 text-label-sm font-semibold text-hr-primary transition-colors hover:bg-hr-surface-container-high"
                        >
                          {row.proofType === "image" ? (
                            <ImageIcon size={15} />
                          ) : (
                            <FileText size={15} />
                          )}
                          <span>معاينة</span>
                        </button>
                      </td>

                      {/* 11. حالة المدفوعة */}
                      <td className="px-4 py-4">
                        {renderStatusBadge(row.status)}
                      </td>

                      {/* 12. الإجراءات */}
                      <td
                        className="px-4 py-4 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-center gap-1">
                          {isPending && (
                            <>
                              <button
                                type="button"
                                onClick={() => openApproveModal(row)}
                                className="flex items-center gap-1 rounded-lg bg-hr-tertiary px-2.5 py-1 text-label-sm font-semibold text-hr-on-tertiary shadow-xs transition-colors hover:bg-hr-tertiary-container"
                              >
                                <Check size={14} />
                                اعتماد
                              </button>
                              <button
                                type="button"
                                onClick={() => openRejectModal(row)}
                                className="flex items-center gap-1 rounded-lg bg-hr-error-container/60 px-2.5 py-1 text-label-sm font-semibold text-hr-error transition-colors hover:bg-hr-error-container"
                              >
                                <X size={14} />
                                رفض
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedRecord(row)}
                            title="عرض تفاصيل عملية الدفع بالنيابة"
                            className="rounded-lg p-1.5 text-hr-on-surface-variant transition-colors hover:bg-hr-surface-container hover:text-hr-primary"
                          >
                            <Eye size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* AUDIT LOG FOR PROXY PAYMENTS                                      */}
      {/* ================================================================= */}
      <div className="rounded-2xl bg-hr-surface-container-lowest p-6 shadow-xs">
        <h3 className="mb-4 flex items-center gap-2 text-headline-sm font-semibold text-hr-on-surface">
          <History size={20} className="text-hr-primary" />
          سجل التدقيق المالي لمدفوعات أولياء الأمور الآخرين (Audit Log)
        </h3>
        <ol className="flex flex-col gap-3">
          {auditLogs.map((log) => (
            <li
              key={log.id}
              className="flex gap-3 rounded-xl bg-hr-surface-container-low p-3"
            >
              <span
                className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                  log.action === "approve"
                    ? "bg-hr-tertiary"
                    : log.action === "wallet_credit"
                      ? "bg-hr-primary"
                      : "bg-hr-error"
                }`}
              />
              <div className="flex flex-1 flex-col gap-0.5 text-body-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-label-md font-bold text-hr-on-surface">
                    {log.action === "approve"
                      ? "اعتماد عملية دفع بالنيابة"
                      : log.action === "wallet_credit"
                        ? "إضافة مبلغ زائد لمحفظة الدافع"
                        : "رفض عملية دفع بالنيابة"}{" "}
                    • {log.paymentCode}
                  </span>
                  <span className="text-label-sm text-hr-on-surface-variant">
                    {log.timestampLabel}
                  </span>
                </div>
                <span className="text-hr-on-surface-variant">
                  بواسطة: {log.accountantName}
                </span>
                <span className="text-hr-on-surface">{log.details}</span>
              </div>
            </li>
          ))}
        </ol>
      </div>

      {/* ================================================================= */}
      {/* DETAILS MODAL: أولاً الدافع / ثانياً المستفيد / ثالثاً تفاصيل الدفع */}
      {/* ================================================================= */}
      {selectedRecord && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedRecord(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-hr-surface-container-high bg-hr-surface-container-lowest shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-hr-surface-container-high bg-hr-surface-container-low px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-hr-primary text-hr-on-primary">
                  <Users size={22} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-headline-sm font-bold text-hr-on-surface">
                      تفاصيل عملية الدفع بالنيابة — {selectedRecord.code}
                    </h2>
                    {renderStatusBadge(selectedRecord.status)}
                  </div>
                  <p className="mt-0.5 text-body-sm text-hr-on-surface-variant">
                    قام <strong>{selectedRecord.payerName}</strong> بالدفع لصالح
                    الطالب <strong>{selectedRecord.studentName}</strong> التابع
                    لولي الأمر <strong>{selectedRecord.beneficiaryParentName}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-hr-on-surface-variant hover:bg-hr-surface-container hover:text-hr-on-surface"
              >
                <X size={20} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {/* Two visually distinct cards: 1) Payer Parent  2) Beneficiary Parent */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* أولاً: بيانات ولي الأمر الدافع (بطاقة مستقلة ومميزة بصرياً) */}
                <div className="flex flex-col justify-between rounded-2xl border-2 border-hr-primary/30 bg-hr-primary-fixed/25 p-5">
                  <div>
                    <div className="mb-3 flex items-center justify-between border-b border-hr-primary/15 pb-2.5">
                      <span className="flex items-center gap-2 text-label-lg font-bold text-hr-primary">
                        <UserCheck size={19} />
                        أولاً: بيانات ولي الأمر الدافع
                      </span>
                      <span className="rounded-full bg-hr-primary px-2.5 py-0.5 text-label-sm font-bold text-hr-on-primary">
                        الطرف الدافع
                      </span>
                    </div>

                    <div className="space-y-2.5 text-body-sm">
                      <div className="flex items-center justify-between rounded-xl bg-hr-surface-container-lowest p-3">
                        <span className="text-hr-on-surface-variant">
                          اسم ولي الأمر الدافع:
                        </span>
                        <span className="text-base font-bold text-hr-on-surface">
                          {selectedRecord.payerName}
                        </span>
                      </div>

                      <div className="flex items-center justify-between rounded-xl bg-hr-surface-container-lowest p-3">
                        <span className="flex items-center gap-1 text-hr-on-surface-variant">
                          <Phone size={14} /> رقم الهاتف:
                        </span>
                        <span className="font-mono font-semibold text-hr-on-surface" dir="ltr">
                          {selectedRecord.payerPhone}
                        </span>
                      </div>

                      <div className="flex items-center justify-between rounded-xl bg-hr-surface-container-lowest p-3">
                        <span className="flex items-center gap-1 text-hr-on-surface-variant">
                          <Lock size={14} /> Parent Code المستخدم:
                        </span>
                        <span
                          className="rounded-md bg-hr-surface-container px-2.5 py-1 font-mono text-label-md font-bold text-hr-primary"
                          dir="ltr"
                        >
                          {maskParentCode(selectedRecord.payerParentCode)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between rounded-xl bg-hr-surface-container-lowest p-3">
                        <span className="flex items-center gap-1 text-hr-on-surface-variant">
                          <Wallet size={14} /> رصيد محفظة الدافع:
                        </span>
                        <span className="font-bold text-hr-primary">
                          {selectedRecord.payerWalletBalance.toLocaleString(
                            "en-US",
                          )}{" "}
                          {selectedRecord.currency}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Privacy note inside Payer card */}
                  <div className="mt-3 rounded-xl bg-hr-surface-container-lowest/90 p-2.5 text-label-sm text-hr-on-surface-variant">
                    <strong className="text-hr-on-surface">
                      ما ظهر للدافع في شاشة السداد العامة:
                    </strong>{" "}
                    رمز الطالب ({maskStudentPublicInitial(selectedRecord.studentName)})
                    والمبلغ المستحق (
                    {selectedRecord.requiredAmount.toLocaleString("en-US")}{" "}
                    {selectedRecord.currency}) فقط دون كشف بيانات أبناء المستفيد.
                  </div>
                </div>

                {/* ثانياً: بيانات ولي الأمر المستفيد (بطاقة مستقلة ومميزة بصرياً) */}
                <div className="flex flex-col justify-between rounded-2xl border-2 border-hr-secondary/30 bg-hr-secondary-fixed/25 p-5">
                  <div>
                    <div className="mb-3 flex items-center justify-between border-b border-hr-secondary/15 pb-2.5">
                      <span className="flex items-center gap-2 text-label-lg font-bold text-hr-secondary">
                        <GraduationCap size={19} />
                        ثانياً: بيانات ولي الأمر المستفيد
                      </span>
                      <span className="rounded-full bg-hr-secondary px-2.5 py-0.5 text-label-sm font-bold text-hr-on-secondary">
                        الطرف المستفيد
                      </span>
                    </div>

                    <div className="space-y-2.5 text-body-sm">
                      <div className="flex items-center justify-between rounded-xl bg-hr-surface-container-lowest p-3">
                        <span className="text-hr-on-surface-variant">
                          اسم ولي الأمر المستفيد:
                        </span>
                        <span className="text-base font-bold text-hr-on-surface">
                          {selectedRecord.beneficiaryParentName}
                        </span>
                      </div>

                      <div className="flex items-center justify-between rounded-xl bg-hr-surface-container-lowest p-3">
                        <span className="flex items-center gap-1 text-hr-on-surface-variant">
                          <Phone size={14} /> بيانات الاتصال للمحاسب:
                        </span>
                        <div className="flex flex-col items-end">
                          <span className="font-mono font-semibold text-hr-on-surface" dir="ltr">
                            {selectedRecord.beneficiaryPhone}
                          </span>
                          <span className="flex items-center gap-1 text-label-sm text-hr-on-surface-variant">
                            <Mail size={12} /> {selectedRecord.beneficiaryEmail}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between rounded-xl bg-hr-surface-container-lowest p-3">
                        <span className="text-hr-on-surface-variant">
                          اسم الطالب المدفوع لصالحه:
                        </span>
                        <span className="text-base font-bold text-hr-secondary">
                          {selectedRecord.studentName}
                        </span>
                      </div>

                      <div className="flex items-center justify-between rounded-xl bg-hr-surface-container-lowest p-3">
                        <span className="text-hr-on-surface-variant">
                          رقم الطالب / الاشتراك المرتبط:
                        </span>
                        <div className="text-left">
                          <span className="block font-mono font-bold text-hr-on-surface">
                            {selectedRecord.studentCode} •{" "}
                            {selectedRecord.subscriptionCode}
                          </span>
                          <span className="text-label-sm text-hr-on-surface-variant">
                            {selectedRecord.subscriptionTitle}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 rounded-xl bg-hr-surface-container-lowest/90 p-2.5 text-label-sm text-hr-on-surface-variant">
                    تظهر بيانات المستفيد والطالب كاملة للمحاسب فقط داخل لوحة
                    الإدارة وفق صلاحياته، ولا تُعرض للدافع.
                  </div>
                </div>
              </div>

              {/* ثالثاً: تفاصيل الدفع ومعالجة المبلغ الزائد (Overpayment) */}
              <div className="rounded-2xl bg-hr-surface-container-low p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-label-lg font-bold text-hr-on-surface">
                    <Receipt size={19} className="text-hr-primary" />
                    ثالثاً: تفاصيل الدفع ومعالجة المبلغ الزائد
                  </span>
                  <span className="text-label-sm text-hr-on-surface-variant">
                    تاريخ الدفع: {selectedRecord.paidAtLabel}
                  </span>
                </div>

                {(() => {
                  const overpayment = Math.max(
                    0,
                    selectedRecord.paidAmount - selectedRecord.requiredAmount,
                  );
                  return (
                    <>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                        <div className="rounded-xl bg-hr-surface-container-lowest p-3 text-center">
                          <span className="block text-label-sm text-hr-on-surface-variant">
                            رقم العملية
                          </span>
                          <span className="font-mono text-base font-bold text-hr-on-surface">
                            {selectedRecord.code}
                          </span>
                        </div>
                        <div className="rounded-xl bg-hr-surface-container-lowest p-3 text-center">
                          <span className="block text-label-sm text-hr-on-surface-variant">
                            المبلغ المستحق
                          </span>
                          <span className="text-lg font-bold text-hr-on-surface">
                            {selectedRecord.requiredAmount.toLocaleString(
                              "en-US",
                            )}{" "}
                            {selectedRecord.currency}
                          </span>
                        </div>
                        <div className="rounded-xl bg-hr-surface-container-lowest p-3 text-center">
                          <span className="block text-label-sm text-hr-on-surface-variant">
                            المبلغ الذي دفعه ولي الأمر
                          </span>
                          <span className="text-lg font-bold text-hr-tertiary">
                            {selectedRecord.paidAmount.toLocaleString("en-US")}{" "}
                            {selectedRecord.currency}
                          </span>
                        </div>
                        <div
                          className={`rounded-xl p-3 text-center ${
                            overpayment > 0
                              ? "bg-hr-primary-fixed/60"
                              : "bg-hr-surface-container-lowest"
                          }`}
                        >
                          <span className="block text-label-sm text-hr-on-surface-variant">
                            المبلغ الزائد (Overpayment)
                          </span>
                          <span
                            className={`text-lg font-bold ${
                              overpayment > 0
                                ? "text-hr-primary"
                                : "text-hr-on-surface-variant"
                            }`}
                          >
                            {overpayment.toLocaleString("en-US")}{" "}
                            {selectedRecord.currency}
                          </span>
                        </div>
                      </div>

                      {/* Overpayment Routing Box */}
                      {overpayment > 0 && (
                        <div className="mt-3 flex flex-col justify-between gap-2 rounded-xl border border-hr-primary/25 bg-hr-surface-container-lowest p-3.5 sm:flex-row sm:items-center">
                          <div className="flex items-start gap-2.5">
                            <Wallet
                              size={20}
                              className="mt-0.5 shrink-0 text-hr-primary"
                            />
                            <div className="text-body-sm">
                              <span className="font-bold text-hr-on-surface">
                                المستفيد من المبلغ الزائد (
                                {overpayment.toLocaleString("en-US")}{" "}
                                {selectedRecord.currency}):{" "}
                              </span>
                              <strong className="text-hr-primary">
                                محفظة ولي الأمر الدافع ({selectedRecord.payerName})
                              </strong>
                              <p className="text-label-sm text-hr-on-surface-variant">
                                لا يُضاف المبلغ الزائد إلى محفظة ولي الأمر
                                المستفيد ({selectedRecord.beneficiaryParentName}
                                ).
                              </p>
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-3 py-1 text-label-sm font-bold ${
                              selectedRecord.walletCredited
                                ? "bg-hr-tertiary-fixed/50 text-hr-tertiary"
                                : "bg-warning-soft text-warning"
                            }`}
                          >
                            {selectedRecord.walletCredited
                              ? "تمت الإضافة لمحفظة الدافع"
                              : "يُضاف للمحفظة فور الاعتماد"}
                          </span>
                        </div>
                      )}
                    </>
                  );
                })()}

                {/* Proof of Payment Preview inside Details */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hr-surface-container-high bg-hr-surface-container-lowest p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-hr-surface-container text-hr-primary">
                      {selectedRecord.proofType === "image" ? (
                        <ImageIcon size={22} />
                      ) : (
                        <FileText size={22} />
                      )}
                    </div>
                    <div className="text-body-sm">
                      <span className="block font-bold text-hr-on-surface">
                        إثبات الدفع المرفق: {selectedRecord.proofFileName}
                      </span>
                      <span className="text-label-sm text-hr-on-surface-variant">
                        {selectedRecord.paymentMethod} • المرجع:{" "}
                        {selectedRecord.bankReference}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setProofPreviewRecord(selectedRecord)}
                    className="flex items-center gap-1.5 rounded-xl bg-hr-primary-fixed/60 px-3.5 py-2 text-label-md font-bold text-hr-primary transition-colors hover:bg-hr-primary-fixed"
                  >
                    <Maximize2 size={16} />
                    <span>معاينة الصورة / الملف</span>
                  </button>
                </div>

                {selectedRecord.status === "rejected" &&
                  selectedRecord.rejectionReason && (
                    <div className="mt-3 rounded-xl bg-hr-error-container/50 p-3 text-body-sm text-hr-error">
                      <strong>سبب الرفض المسجل:</strong>{" "}
                      {selectedRecord.rejectionReason}
                    </div>
                  )}
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hr-surface-container-high bg-hr-surface-container-lowest px-6 py-4">
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="rounded-xl bg-hr-surface-container px-5 py-2.5 text-label-lg font-semibold text-hr-on-surface hover:bg-hr-surface-container-high"
              >
                إغلاق
              </button>

              {selectedRecord.status === "pending" && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openRejectModal(selectedRecord)}
                    className="flex items-center gap-1.5 rounded-xl bg-hr-error-container px-4 py-2.5 text-label-lg font-bold text-hr-error hover:bg-hr-error-container/80"
                  >
                    <XCircle size={18} />
                    <span>رفض المدفوعة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openApproveModal(selectedRecord)}
                    className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-hr-primary to-hr-primary-container px-6 py-2.5 text-label-lg font-bold text-hr-on-primary shadow-md hover:opacity-95"
                  >
                    <BadgeCheck size={20} />
                    <span>اعتماد المدفوعة</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* PROOF OF PAYMENT PREVIEW LIGHTBOX MODAL                           */}
      {/* ================================================================= */}
      {proofPreviewRecord && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setProofPreviewRecord(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-xl flex-col overflow-hidden rounded-3xl bg-hr-surface-container-lowest shadow-2xl"
          >
            <div className="flex items-center justify-between bg-hr-surface-container-low p-4">
              <div className="flex items-center gap-2">
                <Receipt size={20} className="text-hr-primary" />
                <span className="text-headline-sm font-bold text-hr-on-surface">
                  معاينة إثبات الدفع ({proofPreviewRecord.code})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setProofPreviewRecord(null)}
                className="rounded-lg p-1 text-hr-on-surface-variant hover:text-hr-on-surface"
              >
                <X size={20} />
              </button>
            </div>

            <div className="bg-hr-surface-container/30 p-6">
              <div className="mx-auto flex max-w-md flex-col gap-3 rounded-2xl border border-hr-outline-variant/40 bg-hr-surface-container-lowest p-5 shadow-md">
                <div className="flex items-center justify-between border-b border-hr-surface-container pb-2.5">
                  <span className="text-label-lg font-bold text-hr-primary">
                    {proofPreviewRecord.paymentMethod}
                  </span>
                  <span className="rounded-full bg-hr-tertiary-fixed px-2.5 py-0.5 text-label-sm font-bold text-hr-on-tertiary-fixed">
                    {proofPreviewRecord.proofFileName}
                  </span>
                </div>
                <div className="space-y-2 text-body-sm">
                  <div className="flex justify-between">
                    <span className="text-hr-on-surface-variant">
                      المرجع البنكي:
                    </span>
                    <span className="font-mono font-bold">
                      {proofPreviewRecord.bankReference}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-hr-on-surface-variant">
                      المرسل (ولي الأمر الدافع):
                    </span>
                    <span className="font-bold">
                      {proofPreviewRecord.payerName}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-hr-on-surface-variant">
                      Parent Code المستخدم:
                    </span>
                    <span className="font-mono">
                      {maskParentCode(proofPreviewRecord.payerParentCode)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-hr-on-surface-variant">
                      المبلغ المحول في الإيصال:
                    </span>
                    <span className="font-bold text-hr-tertiary">
                      {proofPreviewRecord.paidAmount.toLocaleString("en-US")}.00{" "}
                      {proofPreviewRecord.currency}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-hr-on-surface-variant">
                      تاريخ التحويل:
                    </span>
                    <span>{proofPreviewRecord.paidAtLabel}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end bg-hr-surface-container-low p-4">
              <button
                type="button"
                onClick={() => setProofPreviewRecord(null)}
                className="rounded-xl bg-hr-primary px-6 py-2 text-label-md font-bold text-hr-on-primary"
              >
                إغلاق المعاينة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* APPROVE CONFIRMATION MODAL                                        */}
      {/* ================================================================= */}
      {approveTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setApproveTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-lg flex-col gap-4 rounded-3xl border border-hr-surface-container-high bg-hr-surface-container-lowest p-8 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-hr-tertiary-fixed text-hr-tertiary">
                <BadgeCheck size={28} />
              </div>
              <button
                type="button"
                onClick={() => setApproveTarget(null)}
                className="rounded-lg p-1 text-hr-on-surface-variant hover:text-hr-on-surface"
              >
                <X size={20} />
              </button>
            </div>

            <div>
              <h3 className="text-headline-sm font-bold text-hr-on-surface">
                تأكيد اعتماد عملية الدفع بالنيابة
              </h3>
              <p className="mt-1 text-body-sm text-hr-on-surface-variant">
                سيتم تفعيل اشتراك الطالب المستفيد وتوثيق العملية في سجل التدقيق
                المالي.
              </p>
            </div>

            {(() => {
              const over = Math.max(
                0,
                approveTarget.paidAmount - approveTarget.requiredAmount,
              );
              return (
                <div className="space-y-2 rounded-2xl bg-hr-surface-container-low p-4 text-body-sm">
                  <div className="flex justify-between">
                    <span className="text-hr-on-surface-variant">
                      رقم العملية:
                    </span>
                    <span className="font-mono font-bold">
                      {approveTarget.code}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-hr-on-surface-variant">
                      ولي الأمر الدافع:
                    </span>
                    <span className="font-bold text-hr-primary">
                      {approveTarget.payerName}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-hr-on-surface-variant">
                      الطالب المستفيد (ولي أمره):
                    </span>
                    <span className="font-bold text-hr-on-surface">
                      {approveTarget.studentName} (
                      {approveTarget.beneficiaryParentName})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-hr-on-surface-variant">
                      المبلغ المستحق / المدفوع:
                    </span>
                    <span className="font-bold">
                      {approveTarget.requiredAmount.toLocaleString("en-US")} /{" "}
                      {approveTarget.paidAmount.toLocaleString("en-US")}{" "}
                      {approveTarget.currency}
                    </span>
                  </div>
                  {over > 0 && (
                    <div className="mt-2 rounded-xl border border-hr-primary/25 bg-hr-primary-fixed/40 p-2.5 text-label-sm">
                      <div className="flex justify-between font-bold text-hr-primary">
                        <span>المبلغ الزائد:</span>
                        <span>
                          {over.toLocaleString("en-US")}{" "}
                          {approveTarget.currency}
                        </span>
                      </div>
                      <span className="block text-hr-on-surface">
                        يُضاف كرصيد إلى:{" "}
                        <strong>
                          محفظة ولي الأمر الدافع ({approveTarget.payerName})
                        </strong>
                      </span>
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setApproveTarget(null)}
                className="flex-1 rounded-xl bg-hr-surface-container py-2.5 text-label-lg font-semibold text-hr-on-surface hover:bg-hr-surface-container-high"
              >
                تراجع
              </button>
              <button
                type="button"
                onClick={handleConfirmApprove}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-hr-tertiary py-2.5 text-label-lg font-bold text-hr-on-tertiary shadow-md hover:bg-hr-tertiary-container"
              >
                <Check size={18} />
                <span>تأكيد الاعتماد</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* REJECT CONFIRMATION MODAL                                         */}
      {/* ================================================================= */}
      {rejectTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setRejectTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-lg flex-col gap-4 rounded-3xl border border-hr-surface-container-high bg-hr-surface-container-lowest p-8 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-hr-error-container/60 text-hr-error">
                <ShieldAlert size={28} />
              </div>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-lg p-1 text-hr-on-surface-variant hover:text-hr-on-surface"
              >
                <X size={20} />
              </button>
            </div>

            <div>
              <h3 className="text-headline-sm font-bold text-hr-error">
                رفض عملية الدفع بالنيابة ({rejectTarget.code})
              </h3>
              <p className="mt-1 text-body-sm text-hr-on-surface-variant">
                الدافع: <strong>{rejectTarget.payerName}</strong> • لصالح الطالب:{" "}
                <strong>{rejectTarget.studentName}</strong>
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-label-md font-semibold text-hr-on-surface">
                سبب الرفض (إلزامي)*
              </label>
              <select
                value={rejectionReason}
                onChange={(e) => {
                  setRejectionReason(e.target.value);
                  setRejectionError(false);
                }}
                className={`w-full rounded-xl bg-hr-surface-container-low px-4 py-2.5 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 ${
                  rejectionError ? "ring-2 ring-hr-error" : "focus:ring-hr-error"
                }`}
              >
                {PROXY_REJECTION_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-label-md font-semibold text-hr-on-surface">
                ملاحظات إضافية
              </label>
              <textarea
                rows={2}
                value={rejectionNotes}
                onChange={(e) => setRejectionNotes(e.target.value)}
                placeholder="توضيح إضافي يسجل في Audit Log..."
                className="w-full resize-none rounded-xl bg-hr-surface-container-low p-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-error"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="flex-1 rounded-xl bg-hr-surface-container py-2.5 text-label-lg font-semibold text-hr-on-surface hover:bg-hr-surface-container-high"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-hr-error py-2.5 text-label-lg font-bold text-hr-on-error shadow-md hover:bg-hr-on-error-container"
              >
                <X size={18} />
                <span>تأكيد الرفض</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
