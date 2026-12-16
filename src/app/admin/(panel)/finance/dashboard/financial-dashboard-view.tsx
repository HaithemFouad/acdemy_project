"use client";
// app/admin/(panel)/finance/dashboard/financial-dashboard-view.tsx
// Financial Dashboard (لوحة التحكم المالية) matching the reference HTML & both visual screenshots.

import { useEffect, useMemo, useState } from "react";
import { financeApi } from "@/services/finance-api";
import {
  ArrowLeft,
  ArrowUpLeft,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Eye,
  FileText,
  History,
  Landmark,
  PieChart,
  Receipt,
  RotateCcw,
  Search,
  Send,
  Shield,
  SlidersHorizontal,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  FINANCIAL_TRANSACTIONS,
  URGENT_ACCOUNTANT_ITEMS,
  type ChartGranularity,
  type DatePresetKey,
  type FinancialTransactionRow,
  type TransactionStatusKey,
  type TransactionTypeKey,
} from "./data";
import { PaymentReviewModal } from "@/components/admin/finance/payment-review-modal";

export function FinancialDashboardView() {
  // Date preset & Chart granularity
  const [datePreset, setDatePreset] = useState<DatePresetKey>("month");
  const [chartGranularity, setChartGranularity] =
    useState<ChartGranularity>("daily");

  // Transactions state (so approving/rejecting in the modal updates the table live)
  const [transactions, setTransactions] = useState<FinancialTransactionRow[]>(
    FINANCIAL_TRANSACTIONS,
  );
  const [dashboardKpis, setDashboardKpis] = useState({
    totalCollectionsEgp: 0,
    approvedPaymentsCount: 0,
    pendingPaymentsCount: 0,
    pendingRefundsCount: 0,
    pendingWithdrawalsCount: 0,
    activeWalletsCount: 0,
    totalWalletsBalanceEgp: 0,
  });

  useEffect(() => {
    let active = true;
    financeApi
      .getDashboard()
      .then((res) => {
        if (!active) return;
        if (res.kpis) {
          setDashboardKpis((prev) => ({ ...prev, ...res.kpis }));
        }
        if (!Array.isArray(res.recentPayments)) return;
        const mapped: FinancialTransactionRow[] = res.recentPayments.map((p) => {
          const st = p.status;
          const dt = p.createdAt ? new Date(p.createdAt) : new Date();
          return {
            id: p.id,
            code: p.code,
            typeKey: p.paymentCategory === "proxy" ? "bank_transfer" : "course_payment",
            typeBadgeLabel: p.paymentCategory === "proxy" ? "تحويل بالنيابة" : "تحويل بنكي",
            typeBadgeTone: "primary",
            parentName: p.parentName,
            parentPhone: "",
            studentOrTargetLabel: p.studentName,
            studentNameOnly: p.studentName,
            studentGradeAndCode: "",
            serviceDescription: "تحويل بنكي مسجل بالنظام",
            amount: p.amount,
            currency: p.currency || "EGP",
            channelLabel: p.method || "تحويل بنكي",
            channelIconType: "bank",
            bankReferenceCode: p.bankReference || p.code,
            targetBankAccount: "",
            dateLabel: dt.toLocaleDateString("ar-EG"),
            timeLabel: dt.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
            statusKey: st === "pending" ? "under_review" : st,
            statusBadgeLabel:
              st === "approved"
                ? "معتمد ومسدد"
                : st === "rejected"
                  ? "مرفوض / إعادة رفع"
                  : "مقبول وتحت المراجعة",
            statusTone: st === "approved" ? "tertiary" : st === "rejected" ? "error" : "secondary",
            actionType: "view_icon",
          };
        });
        setTransactions(mapped);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Table Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"" | TransactionTypeKey>("");
  const [statusFilter, setStatusFilter] = useState<"" | TransactionStatusKey>(
    "",
  );
  const [activePage, setActivePage] = useState(1);

  // Receipt Verification & Bank Transfer Audit Modal (`receipt-modal`)
  const [activeReceiptTxn, setActiveReceiptTxn] =
    useState<FinancialTransactionRow | null>(null);
  const [, setChecklist] = useState({
    amountMatch: true,
    bankStatementMatch: true,
    parentNameMatch: true,
    uniqueHashMatch: true,
  });
  const [, setAccountantNote] = useState(
    "تمت المطابقة مع كشف حساب البنك الأهلي المصري - السجل متطابق تماماً",
  );

  // Toast notification
  const [toastText, setToastText] = useState<string | null>(null);

  const triggerToast = (text: string) => {
    setToastText(text);
    window.setTimeout(() => {
      setToastText((prev) => (prev === text ? null : prev));
    }, 3800);
  };

  // Filtered Transactions
  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((t) => {
      if (typeFilter && t.typeKey !== typeFilter) return false;
      if (statusFilter && t.statusKey !== statusFilter) return false;
      if (q) {
        const hay =
          `${t.code} ${t.parentName} ${t.studentOrTargetLabel} ${t.channelLabel} ${t.typeBadgeLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, searchQuery, typeFilter, statusFilter]);

  const openReceiptModalByCode = (code: string) => {
    const found =
      transactions.find((t) => t.code === code) ?? transactions[1] ?? transactions[0];
    setActiveReceiptTxn(found);
    setChecklist({
      amountMatch: true,
      bankStatementMatch: true,
      parentNameMatch: true,
      uniqueHashMatch: true,
    });
    setAccountantNote(
      "تمت المطابقة مع كشف حساب البنك الأهلي المصري - السجل متطابق تماماً",
    );
  };

  const handleApproveReceipt = async () => {
    if (!activeReceiptTxn) return;
    try {
      await financeApi.approvePayment(activeReceiptTxn.id);
    } catch {
      // keep UI optimistic if offline
    }
    setTransactions((prev) =>
      prev.map((t) =>
        t.code === activeReceiptTxn.code
          ? {
              ...t,
              statusKey: "approved",
              statusBadgeLabel: "معتمد ومسدد",
              statusTone: "tertiary",
              actionType: "view_icon",
            }
          : t,
      ),
    );
    triggerToast(
      `تم اعتماد الدفعة (${activeReceiptTxn.code}) وترحيل القيد المحاسبي بنجاح`,
    );
    setActiveReceiptTxn(null);
  };

  const handleRejectReceipt = async () => {
    if (!activeReceiptTxn) return;
    try {
      await financeApi.rejectPayment(activeReceiptTxn.id, "طلب إعادة رفع الإيصال");
    } catch {
      // keep UI optimistic if offline
    }
    setTransactions((prev) =>
      prev.map((t) =>
        t.code === activeReceiptTxn.code
          ? {
              ...t,
              statusKey: "rejected",
              statusBadgeLabel: "مرفوض / إعادة رفع",
              statusTone: "error",
              actionType: "view_icon",
            }
          : t,
      ),
    );
    triggerToast(
      `تم رفض المعاملة (${activeReceiptTxn.code}) وإرسال إشعار لولي الأمر لإعادة رفع الإيصال`,
    );
    setActiveReceiptTxn(null);
  };

  const handleExportSummary = () => {
    triggerToast("جاري تصدير الملخص المالي والقيود بصيغة Excel...");
    const headers = [
      "رقم العملية",
      "نوع العملية",
      "ولي الأمر",
      "الطالب / المستهدف",
      "المبلغ",
      "العملة",
      "القناة المصرفية",
      "التاريخ",
      "الوقت",
      "الحالة",
    ];
    const rows = filteredTransactions.map((t) => [
      t.code,
      t.typeBadgeLabel,
      t.parentName,
      t.studentOrTargetLabel,
      t.amount,
      t.currency,
      t.channelLabel,
      t.dateLabel,
      t.timeLabel,
      t.statusBadgeLabel,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "financial-dashboard-summary.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex w-full flex-col space-y-6">
      {/* ================================================= */}
      {/* TOP HEADER / ACTION BAR                           */}
      {/* ================================================= */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-headline-lg font-bold text-hr-on-surface">
              لوحة التحكم المالية
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-hr-primary-fixed px-3 py-1 text-label-md font-semibold text-hr-primary">
              <span className="h-2 w-2 animate-pulse rounded-full bg-hr-primary" />
              السنة المالية 2026/2027
            </span>
          </div>
          <p className="mt-1 text-body-md text-hr-on-surface-variant">
            نظرة عامة على العمليات المالية، سيولة الحسابات، والطلبات المعلقة التي
            تتطلب إجراء واعتماد المحاسب المالي العام
          </p>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Date Presets Segmented Controls */}
          <div className="flex items-center rounded-xl bg-hr-surface-container-low p-1 shadow-xs">
            {(
              [
                { key: "today", label: "اليوم" },
                { key: "week", label: "آخر 7 أيام" },
                { key: "month", label: "هذا الشهر (نوفمبر 2026)" },
              ] as const
            ).map((preset) => {
              const active = datePreset === preset.key;
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => setDatePreset(preset.key)}
                  className={`rounded-lg px-3 py-1.5 text-label-md transition-colors ${
                    active
                      ? "bg-hr-surface-container-lowest font-bold text-hr-primary shadow-xs"
                      : "text-hr-on-surface-variant hover:text-hr-on-surface"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setDatePreset("custom");
                triggerToast("تم تفعيل اختيار النطاق الزمني المخصص");
              }}
              className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-label-md transition-colors ${
                datePreset === "custom"
                  ? "bg-hr-surface-container-lowest font-bold text-hr-primary shadow-xs"
                  : "text-hr-on-surface-variant hover:text-hr-on-surface"
              }`}
            >
              <span>مخصص</span>
              <Calendar size={15} />
            </button>
          </div>

          {/* Export Button */}
          <button
            type="button"
            onClick={handleExportSummary}
            className="flex items-center gap-1.5 rounded-xl bg-hr-surface-container-lowest px-4 py-2.5 text-label-lg font-semibold text-hr-primary shadow-xs transition-all hover:bg-hr-surface-container"
          >
            <Download size={19} />
            <span>تصدير الملخص (PDF/Excel)</span>
          </button>
        </div>
      </div>

      {/* ================================================= */}
      {/* KPI METRICS GRID                                  */}
      {/* ================================================= */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {/* 1-2 Unified Card: Payments & Collection Summary */}
        <div className="flex flex-col justify-between rounded-xl bg-hr-surface-container-lowest p-4 shadow-[0_4px_20px_-2px_rgba(109,58,240,0.05)] transition-all hover:shadow-[0_10px_28px_-4px_rgba(109,58,240,0.10)] md:col-span-2 lg:col-span-3 xl:col-span-3">
          <div className="mb-3 flex items-center justify-between border-b border-hr-surface-container pb-2.5">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-hr-primary-fixed text-hr-primary">
                <Wallet size={16} />
              </div>
              <span className="text-label-md font-bold text-hr-on-surface">
                ملخص المدفوعات والتحصيل
              </span>
            </div>
            <span className="rounded-md bg-hr-surface-container-low px-2 py-0.5 text-label-sm font-semibold text-hr-on-surface-variant">
              حالة التحصيل اللحظية
            </span>
          </div>

          <div className="grid flex-1 grid-cols-1 gap-5 md:grid-cols-2 md:gap-6">
            {/* Total Payments */}
            <div className="flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-label-sm font-semibold text-hr-on-surface-variant">
                  إجمالي المدفوعات المحصلة
                </span>
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-hr-primary-fixed text-hr-primary">
                  <Wallet size={15} />
                </div>
              </div>
              <div className="my-2">
                <div className="flex items-baseline gap-1">
                  <span className="text-headline-lg font-bold text-hr-on-surface">
                    {dashboardKpis.totalCollectionsEgp.toLocaleString("en-US")}
                  </span>
                  <span className="text-label-sm font-bold text-hr-on-surface-variant">
                    EGP
                  </span>
                </div>
                <span className="mt-0.5 block text-body-sm text-hr-on-surface-variant">
                  {dashboardKpis.approvedPaymentsCount} عملية ناجحة
                </span>
              </div>
              <div className="flex w-fit items-center gap-1 rounded-md bg-hr-tertiary-fixed/40 px-2 py-1 text-label-sm font-semibold text-hr-tertiary-container">
                <TrendingUp size={14} />
                <span>تحصيلات معتمدة</span>
              </div>
            </div>

            {/* Accepted & Under Review */}
            <div className="flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-label-sm font-semibold text-hr-on-surface-variant">
                  مدفوعات مقبولة وتحت المراجعة
                </span>
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-hr-primary-fixed/60 text-hr-primary">
                  <Clock size={15} />
                </div>
              </div>
              <div className="my-2">
                <div className="flex items-baseline gap-1">
                  <span className="text-headline-lg font-bold text-hr-on-surface">
                    {transactions
                      .filter((t) => t.statusKey === "under_review")
                      .reduce((s, t) => s + t.amount, 0)
                      .toLocaleString("en-US")}
                  </span>
                  <span className="text-label-sm font-bold text-hr-on-surface-variant">
                    EGP
                  </span>
                </div>
                <span className="mt-0.5 block text-body-sm font-medium text-hr-primary">
                  {dashboardKpis.pendingPaymentsCount} دفعة مقبولة بانتظار المطابقة
                </span>
              </div>
              <div className="flex w-fit max-w-full items-center gap-1 truncate rounded-md bg-hr-primary-fixed/50 px-2 py-1 text-label-sm font-semibold text-hr-primary-container">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-hr-primary" />
                <span className="truncate">مقبول وتحت مراجعة المحاسب</span>
              </div>
            </div>
          </div>
        </div>

        {/* 4. Refund Requests */}
        <div className="flex flex-col justify-between rounded-xl bg-hr-surface-container-lowest p-4 shadow-[0_4px_20px_-2px_rgba(109,58,240,0.05)] transition-all hover:shadow-[0_10px_28px_-4px_rgba(109,58,240,0.10)]">
          <div className="flex items-start justify-between">
            <span className="text-label-sm font-semibold text-hr-on-surface-variant">
              طلبات الاسترداد المالي
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-hr-surface-container-highest text-hr-outline">
              <RotateCcw size={20} />
            </div>
          </div>
          <div className="my-2">
            <div className="flex items-baseline gap-1">
              <span className="text-headline-lg font-bold text-hr-on-surface">
                {dashboardKpis.pendingRefundsCount}
              </span>
              <span className="text-label-sm font-bold text-hr-on-surface-variant">
                طلب
              </span>
            </div>
            <span className="mt-0.5 block text-body-sm text-hr-on-surface-variant">
              {dashboardKpis.pendingRefundsCount} طلبات قيد الإجراء
            </span>
          </div>
          <div className="flex w-fit items-center gap-1 rounded-md bg-hr-surface-container-low px-2 py-1 text-label-sm font-semibold text-hr-on-surface-variant">
            <span className="h-1.5 w-1.5 rounded-full bg-hr-outline" />
            <span>قيد مراجعة السياسة</span>
          </div>
        </div>

        {/* 5. Parent Wallets */}
        <div className="flex flex-col justify-between rounded-xl bg-hr-surface-container-lowest p-4 shadow-[0_4px_20px_-2px_rgba(109,58,240,0.05)] transition-all hover:shadow-[0_10px_28px_-4px_rgba(109,58,240,0.10)]">
          <div className="flex items-start justify-between">
            <span className="text-label-sm font-semibold text-hr-on-surface-variant">
              أرصدة محافظ أولياء الأمور
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-hr-tertiary-fixed text-hr-tertiary">
              <Wallet size={20} />
            </div>
          </div>
          <div className="my-2">
            <div className="flex items-baseline gap-1">
              <span className="text-headline-lg font-bold text-hr-on-surface">
                {dashboardKpis.totalWalletsBalanceEgp.toLocaleString("en-US")}
              </span>
              <span className="text-label-sm font-bold text-hr-on-surface-variant">
                EGP
              </span>
            </div>
            <span className="mt-0.5 block text-body-sm text-hr-on-surface-variant">
              {dashboardKpis.activeWalletsCount} محفظة نشطة
            </span>
          </div>
          <div className="flex w-fit items-center gap-1 rounded-md bg-hr-tertiary-fixed/40 px-2 py-1 text-label-sm font-semibold text-hr-tertiary-container">
            <ArrowUpLeft size={15} />
            <span>أرصدة حية</span>
          </div>
        </div>

        {/* 6. Pending Withdrawals */}
        <div className="flex flex-col justify-between rounded-xl bg-hr-surface-container-lowest p-4 shadow-[0_4px_20px_-2px_rgba(109,58,240,0.05)] transition-all hover:shadow-[0_10px_28px_-4px_rgba(109,58,240,0.10)]">
          <div className="flex items-start justify-between">
            <span className="text-label-sm font-semibold text-hr-on-surface-variant">
              طلبات السحب المصرفي
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-hr-surface-container-high text-hr-primary-container">
              <Send size={19} />
            </div>
          </div>
          <div className="my-2">
            <div className="flex items-baseline gap-1">
              <span className="text-headline-lg font-bold text-hr-on-surface">
                {dashboardKpis.pendingWithdrawalsCount}
              </span>
              <span className="text-label-sm font-bold text-hr-on-surface-variant">
                طلب
              </span>
            </div>
            <span className="mt-0.5 block text-body-sm text-hr-on-surface-variant">
              {dashboardKpis.pendingWithdrawalsCount} طلبات سحب من المحفظة
            </span>
          </div>
          <div className="flex w-fit max-w-full items-center gap-1 truncate rounded-md bg-hr-secondary-fixed/50 px-2 py-1 text-label-sm font-semibold text-hr-secondary">
            <span className="h-1.5 w-1.5 rounded-full bg-hr-secondary" />
            <span className="truncate">بانتظار التحقق المصرفي</span>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* VISUAL ANALYTICS: 2 COLUMNS (Area/Bar Chart & Breakdown)          */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Daily Payment Inflow (8 Cols) */}
        <div className="flex flex-col justify-between rounded-xl bg-hr-surface-container-lowest p-6 shadow-[0_4px_20px_-2px_rgba(109,58,240,0.05)] lg:col-span-8">
          <div>
            <div className="flex flex-col justify-between gap-2 pb-4 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-headline-sm font-semibold text-hr-on-surface">
                  حركة وتحصيل التدفقات اليومية
                </h3>
                <p className="mt-0.5 text-body-sm text-hr-on-surface-variant">
                  تتبع السيولة المعتمدة والمبالغ تحت التدقيق لشهر نوفمبر 2026
                </p>
              </div>
              {/* Filter Tabs */}
              <div className="flex items-center rounded-lg bg-hr-surface-container-low p-0.5">
                {(
                  [
                    { key: "daily", label: "يوميًا" },
                    { key: "weekly", label: "أسبوعيًا" },
                    { key: "monthly", label: "شهريًا" },
                  ] as const
                ).map((tab) => {
                  const active = chartGranularity === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setChartGranularity(tab.key)}
                      className={`rounded-md px-3 py-1 text-label-sm font-semibold transition-colors ${
                        active
                          ? "bg-hr-surface-container-lowest text-hr-primary shadow-xs"
                          : "text-hr-on-surface-variant hover:text-hr-on-surface"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-4 pb-4 text-label-sm font-semibold">
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-xs bg-hr-primary" />
                <span className="text-hr-on-surface">
                  مدفوعات مكتملة ومعتمدة (88%)
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-xs bg-hr-secondary-container" />
                <span className="text-hr-on-surface">
                  مقبول وتحت المراجعة والمطابقة (12%)
                </span>
              </div>
            </div>
          </div>

          {/* Modern Responsive SVG Chart Visualization */}
          <div className="relative mt-2 h-64 w-full">
            <svg
              className="h-full w-full overflow-visible"
              preserveAspectRatio="none"
              viewBox="0 0 760 210"
            >
              <defs>
                <linearGradient id="primaryGrad" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#6d3af0" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#6d3af0" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="secondaryGrad" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#49ddff" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#49ddff" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              {/* Horizontal Grid Lines */}
              <line
                stroke="#f0f3ff"
                strokeDasharray="4 4"
                strokeWidth="1.5"
                x1="0"
                x2="760"
                y1="20"
                y2="20"
              />
              <line
                stroke="#f0f3ff"
                strokeDasharray="4 4"
                strokeWidth="1.5"
                x1="0"
                x2="760"
                y1="70"
                y2="70"
              />
              <line
                stroke="#f0f3ff"
                strokeDasharray="4 4"
                strokeWidth="1.5"
                x1="0"
                x2="760"
                y1="120"
                y2="120"
              />
              <line
                stroke="#f0f3ff"
                strokeWidth="1.5"
                x1="0"
                x2="760"
                y1="170"
                y2="170"
              />
              {/* Area Fills */}
              <path
                d="M 10 160 Q 90 140 160 90 T 320 60 T 480 85 T 620 40 T 750 30 L 750 170 L 10 170 Z"
                fill="url(#primaryGrad)"
              />
              {/* Secondary Wave: Temporary Approvals */}
              <path
                d="M 10 168 Q 90 155 160 130 T 320 120 T 480 135 T 620 100 T 750 95 L 750 170 L 10 170 Z"
                fill="url(#secondaryGrad)"
              />
              {/* Primary Trend Line */}
              <path
                d="M 10 160 Q 90 140 160 90 T 320 60 T 480 85 T 620 40 T 750 30"
                fill="none"
                stroke="#540cd8"
                strokeLinecap="round"
                strokeWidth="3.5"
              />
              {/* Secondary Trend Line */}
              <path
                d="M 10 168 Q 90 155 160 130 T 320 120 T 480 135 T 620 100 T 750 95"
                fill="none"
                stroke="#00687a"
                strokeDasharray="5 3"
                strokeLinecap="round"
                strokeWidth="2"
              />
              {/* Interactive Data Points */}
              <circle
                className="cursor-pointer transition-all"
                cx="160"
                cy="90"
                fill="#ffffff"
                r="5"
                stroke="#540cd8"
                strokeWidth="3"
              />
              <circle
                className="cursor-pointer transition-all"
                cx="320"
                cy="60"
                fill="#ffffff"
                r="5"
                stroke="#540cd8"
                strokeWidth="3"
              />
              <circle
                className="cursor-pointer transition-all"
                cx="480"
                cy="85"
                fill="#ffffff"
                r="5"
                stroke="#540cd8"
                strokeWidth="3"
              />
              <circle
                className="cursor-pointer transition-all"
                cx="620"
                cy="40"
                fill="#ffffff"
                r="5"
                stroke="#540cd8"
                strokeWidth="3"
              />
              <circle
                className="cursor-pointer"
                cx="750"
                cy="30"
                fill="#6d3af0"
                r="6"
                stroke="#ffffff"
                strokeWidth="2"
              />
              {/* Peak Tooltip */}
              <g transform="translate(680, 2)">
                <rect fill="#151c27" height="26" rx="6" width="76" x="0" y="0" />
                <text
                  fill="#ffffff"
                  fontSize="10"
                  fontWeight="600"
                  textAnchor="middle"
                  x="38"
                  y="17"
                >
                  54,800 EGP
                </text>
              </g>
            </svg>
            {/* Dates Axis Labels */}
            <div className="flex items-center justify-between px-1 pt-2 text-label-sm font-semibold text-hr-outline">
              <span>01 نوفمبر</span>
              <span>03 نوفمبر</span>
              <span>05 نوفمبر</span>
              <span>07 نوفمبر</span>
              <span>09 نوفمبر</span>
              <span className="font-bold text-hr-primary">
                اليوم (11 نوفمبر)
              </span>
            </div>
          </div>

          {/* Quick Summary Sub-bar */}
          <div className="mt-4 flex flex-col justify-between gap-2 rounded-xl bg-hr-surface-container-low px-4 py-2.5 text-body-sm sm:flex-row sm:items-center">
            <span className="text-hr-on-surface-variant">
              متوسط التحصيل اليومي هذا الشهر:{" "}
              <strong className="text-headline-sm font-bold text-hr-on-surface">
                38,950 EGP
              </strong>
            </span>
            <span className="flex items-center gap-1 text-label-md font-semibold text-hr-tertiary">
              <BadgeCheck size={18} />
              تمت مطابقة 98.4% من قيود الدفع المصرفية تلقائياً
            </span>
          </div>
        </div>

        {/* Transaction Breakdown (4 Cols) */}
        <div className="flex flex-col justify-between rounded-xl bg-hr-surface-container-lowest p-6 shadow-[0_4px_20px_-2px_rgba(109,58,240,0.05)] lg:col-span-4">
          <div>
            <div className="flex items-center justify-between pb-2">
              <h3 className="text-headline-sm font-semibold text-hr-on-surface">
                هيكل التدفقات والعمليات
              </h3>
              <PieChart size={20} className="text-hr-outline" />
            </div>
            <p className="text-body-sm text-hr-on-surface-variant">
              التوزيع النسبي لمصادر الإيرادات وحركات الصرف
            </p>

            {/* Donut Visual */}
            <div className="relative my-4 flex items-center justify-center">
              <div className="relative flex h-36 w-36 items-center justify-center rounded-full bg-gradient-to-tr from-hr-primary via-hr-secondary-container to-hr-tertiary-fixed shadow-inner">
                <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-hr-surface-container-lowest shadow-xs">
                  <span className="text-headline-sm font-bold text-hr-on-surface">
                    428.5K
                  </span>
                  <span className="text-label-sm text-hr-on-surface-variant">
                    إجمالي السيولة
                  </span>
                </div>
              </div>
            </div>

            {/* Metric Breakdowns */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-body-sm">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-hr-primary" />
                  <span className="text-hr-on-surface">
                    رسوم واشتراكات المقررات (68%)
                  </span>
                </div>
                <span className="text-label-md font-bold text-hr-on-surface">
                  291,380 EGP
                </span>
              </div>

              <div className="flex items-center justify-between text-body-sm">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-hr-secondary-container" />
                  <span className="text-hr-on-surface">
                    شحن محافظ الطلاب (18%)
                  </span>
                </div>
                <span className="text-label-md font-bold text-hr-on-surface">
                  77,130 EGP
                </span>
              </div>

              <div className="flex items-center justify-between text-body-sm">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-hr-secondary" />
                  <span className="text-hr-on-surface">
                    مقبول وتحت المراجعة (8%)
                  </span>
                </div>
                <span className="text-label-md font-bold text-hr-on-surface">
                  34,280 EGP
                </span>
              </div>

              <div className="flex items-center justify-between text-body-sm">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-hr-outline-variant" />
                  <span className="text-hr-on-surface">
                    استرداد معتمد (4%)
                  </span>
                </div>
                <span className="text-label-md font-bold text-hr-on-surface">
                  17,140 EGP
                </span>
              </div>

              <div className="flex items-center justify-between text-body-sm">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-hr-error" />
                  <span className="text-hr-on-surface">
                    سحب مصرفي صادر (2%)
                  </span>
                </div>
                <span className="text-label-md font-bold text-hr-on-surface">
                  8,570 EGP
                </span>
              </div>
            </div>
          </div>

          {/* Quick Health Indicator */}
          <div className="mt-4 flex items-center justify-between rounded-xl bg-hr-surface-container-low p-2.5">
            <span className="text-label-sm font-semibold text-hr-on-surface">
              معدل الامتثال والتحصيل المالي:
            </span>
            <span className="rounded-full bg-hr-tertiary-fixed px-2.5 py-0.5 text-label-sm font-bold text-hr-on-tertiary-fixed-variant">
              96.2% ممتاز
            </span>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* RECENT FINANCIAL TRANSACTIONS TABLE                               */}
      {/* ================================================================= */}
      <div className="rounded-xl bg-hr-surface-container-lowest p-6 shadow-[0_4px_20px_-2px_rgba(109,58,240,0.05)]">
        {/* Table Header & Search/Filters */}
        <div className="flex flex-col justify-between gap-4 pb-4 lg:flex-row lg:items-center">
          <div>
            <h3 className="text-headline-sm font-semibold text-hr-on-surface">
              أحدث العمليات والقيود المالية
            </h3>
            <p className="text-body-sm text-hr-on-surface-variant">
              سجل فوري لجميع المدفوعات، الإيداعات، والتحويلات المنجزة والمطلوبة
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search Input */}
            <div className="relative min-w-[240px]">
              <Search
                size={18}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-hr-outline"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث برقم الحركة، الاسم..."
                className="h-10 w-full rounded-xl bg-hr-surface-container-low pr-9 pl-3 text-body-sm text-hr-on-surface placeholder:text-hr-outline focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
              />
            </div>

            {/* Filter Dropdown 1: Transaction Type */}
            <select
              aria-label="نوع العملية"
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as "" | TransactionTypeKey)
              }
              className="h-10 rounded-xl bg-hr-surface-container-low px-3 text-body-sm text-hr-on-surface focus:outline-none"
            >
              <option value="">جميع أنواع العمليات</option>
              <option value="course_payment">مدفوعات رسوم</option>
              <option value="bank_transfer">تحويل بنكي</option>
              <option value="wallet_recharge">شحن محفظة</option>
              <option value="refund_request">استرداد مالي</option>
              <option value="bank_withdrawal">سحب رصيد</option>
            </select>

            {/* Filter Dropdown 2: Status */}
            <select
              aria-label="حالة العملية"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "" | TransactionStatusKey)
              }
              className="h-10 rounded-xl bg-hr-surface-container-low px-3 text-body-sm text-hr-on-surface focus:outline-none"
            >
              <option value="">كل الحالات</option>
              <option value="approved">معتمد وناجح</option>
              <option value="under_review">مقبول وتحت المراجعة</option>
              <option value="rejected">مرفوض</option>
            </select>

            <button
              type="button"
              aria-label="إعادة تعيين الفلاتر"
              onClick={() => {
                setSearchQuery("");
                setTypeFilter("");
                setStatusFilter("");
              }}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-hr-surface-container-low text-hr-on-surface transition-colors hover:bg-hr-surface-container"
            >
              <SlidersHorizontal size={19} />
            </button>
          </div>
        </div>

        {/* Data Table Container */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-right">
            <thead>
              <tr className="bg-hr-surface-container-low text-label-md font-semibold text-hr-on-surface-variant">
                <th className="rounded-r-xl px-4 py-3.5">رقم العملية</th>
                <th className="px-4 py-3.5">نوع العملية</th>
                <th className="px-4 py-3.5">ولي الأمر والطالب</th>
                <th className="px-4 py-3.5">المبلغ والعملة</th>
                <th className="px-4 py-3.5">القناة المصرفية</th>
                <th className="px-4 py-3.5">التاريخ والوقت</th>
                <th className="px-4 py-3.5">حالة العملية</th>
                <th className="rounded-l-xl px-4 py-3.5 text-center">الإجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hr-surface-container-low text-body-sm">
              {filteredTransactions.map((row) => (
                <tr
                  key={row.id}
                  className="transition-colors hover:bg-hr-surface-container-low/60"
                >
                  <td className="px-4 py-4 text-label-md font-bold text-hr-primary">
                    {row.code}
                  </td>

                  <td className="px-4 py-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-label-sm font-semibold ${
                        row.typeBadgeTone === "primary"
                          ? "bg-hr-primary-fixed text-hr-primary"
                          : row.typeBadgeTone === "secondary"
                            ? "bg-hr-secondary-fixed text-hr-secondary"
                            : row.typeBadgeTone === "tertiary"
                              ? "bg-hr-tertiary-fixed text-hr-tertiary"
                              : row.typeBadgeTone === "error"
                                ? "bg-hr-error-container/40 text-hr-on-error-container"
                                : "bg-hr-surface-container-highest text-hr-on-surface-variant"
                      }`}
                    >
                      {row.typeBadgeLabel}
                    </span>
                  </td>

                  <td className="px-4 py-4">
                    <div className="flex flex-col">
                      <span className="text-label-md font-semibold text-hr-on-surface">
                        {row.parentName}
                      </span>
                      <span className="text-label-sm text-hr-on-surface-variant">
                        {row.studentOrTargetLabel}
                      </span>
                    </div>
                  </td>

                  <td className="px-4 py-4 text-label-md font-bold text-hr-on-surface">
                    {row.amount.toLocaleString("en-US")}{" "}
                    <span className="font-normal text-hr-on-surface-variant">
                      {row.currency}
                    </span>
                  </td>

                  <td className="px-4 py-4">
                    <div className="flex items-center gap-1.5 text-hr-on-surface">
                      {row.channelIconType === "card" ? (
                        <CreditCard size={17} className="text-hr-outline" />
                      ) : row.channelIconType === "bank" ? (
                        <Landmark size={17} className="text-hr-outline" />
                      ) : row.channelIconType === "wallet" ? (
                        <Wallet size={17} className="text-hr-outline" />
                      ) : (
                        <History size={17} className="text-hr-outline" />
                      )}
                      <span>{row.channelLabel}</span>
                    </div>
                  </td>

                  <td className="px-4 py-4 text-hr-on-surface-variant">
                    <span>{row.dateLabel}</span>
                    <span className="block text-label-sm">{row.timeLabel}</span>
                  </td>

                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-label-sm font-bold ${
                        row.statusTone === "tertiary"
                          ? "bg-hr-tertiary-fixed text-hr-on-tertiary-fixed-variant"
                          : row.statusTone === "error"
                            ? "bg-hr-error-container text-hr-on-error-container"
                            : row.statusTone === "secondary"
                              ? "bg-hr-secondary-fixed text-hr-on-secondary-fixed"
                              : "bg-hr-surface-container-high text-hr-on-surface-variant"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          row.statusTone === "tertiary"
                            ? "bg-hr-tertiary"
                            : row.statusTone === "error"
                              ? "bg-hr-error"
                              : row.statusTone === "secondary"
                                ? "animate-pulse bg-hr-secondary"
                                : "bg-hr-outline"
                        }`}
                      />
                      {row.statusBadgeLabel}
                    </span>
                  </td>

                  <td className="px-4 py-4 text-center">
                    <button
                      type="button"
                      aria-label="عرض التفاصيل"
                      onClick={() => openReceiptModalByCode(row.code)}
                      className="rounded-lg p-1.5 text-hr-outline transition-all hover:bg-hr-surface-container hover:text-hr-primary"
                    >
                      <Eye size={19} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Table Pagination & Counter */}
        <div className="mt-3 flex flex-col justify-between gap-2 border-t border-hr-surface-container-low pt-4 sm:flex-row sm:items-center">
          <span className="text-body-sm text-hr-on-surface-variant">
            عرض{" "}
            <strong className="text-hr-on-surface">
              {filteredTransactions.length}
            </strong>{" "}
            من أصل <strong className="text-hr-on-surface">312</strong> عملية
            مسجلة في هذا الشهر
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={activePage === 1}
              onClick={() => setActivePage((p) => Math.max(1, p - 1))}
              className="rounded-lg bg-hr-surface-container-low px-3 py-1.5 text-label-sm font-semibold text-hr-on-surface-variant transition-colors hover:text-hr-on-surface disabled:opacity-50"
            >
              السابق
            </button>
            {[1, 2, 3].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setActivePage(p)}
                className={`h-8 w-8 rounded-lg text-label-sm font-bold transition-colors ${
                  activePage === p
                    ? "bg-hr-primary text-hr-on-primary shadow-xs"
                    : "bg-hr-surface-container-low text-hr-on-surface hover:bg-hr-surface-container"
                }`}
              >
                {p}
              </button>
            ))}
            <span className="px-1 text-hr-outline">...</span>
            <button
              type="button"
              onClick={() => setActivePage(45)}
              className={`h-8 w-8 rounded-lg text-label-sm font-bold transition-colors ${
                activePage === 45
                  ? "bg-hr-primary text-hr-on-primary shadow-xs"
                  : "bg-hr-surface-container-low text-hr-on-surface hover:bg-hr-surface-container"
              }`}
            >
              45
            </button>
            <button
              type="button"
              onClick={() => setActivePage((p) => Math.min(45, p + 1))}
              className="rounded-lg bg-hr-surface-container-low px-3 py-1.5 text-label-sm font-semibold text-hr-on-surface transition-colors hover:bg-hr-surface-container"
            >
              التالي
            </button>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* TRANSACTION REVIEW & BANK RECEIPT VERIFICATION MODAL              */}
      {/* ================================================================= */}
      {activeReceiptTxn && (
        <PaymentReviewModal
          key={activeReceiptTxn.code}
          txn={{
            code: activeReceiptTxn.code,
            isApproved: activeReceiptTxn.statusKey === "approved",
            channelLabel: activeReceiptTxn.channelLabel,
            bankReferenceCode: activeReceiptTxn.bankReferenceCode,
            amount: activeReceiptTxn.amount,
            currency: activeReceiptTxn.currency,
            parentName: activeReceiptTxn.parentName,
            parentPhone: activeReceiptTxn.parentPhone,
            studentNameOnly: activeReceiptTxn.studentNameOnly,
            studentGradeAndCode: activeReceiptTxn.studentGradeAndCode,
            serviceDescription: activeReceiptTxn.serviceDescription,
            targetBankAccount: activeReceiptTxn.targetBankAccount,
            dateLabel: activeReceiptTxn.dateLabel,
            timeLabel: activeReceiptTxn.timeLabel,
          }}
          onClose={() => setActiveReceiptTxn(null)}
          onApprove={handleApproveReceipt}
          onReject={handleRejectReceipt}
          onToast={triggerToast}
        />
      )}
      {/* ================================================= */}
      {/* LIVE TOAST NOTIFICATION                           */}
      {/* ================================================= */}
      {toastText && (
        <div className="fixed bottom-6 left-6 z-50 flex items-center gap-2.5 rounded-xl bg-hr-inverse-surface px-4 py-3 text-hr-inverse-on-surface shadow-xl">
          <CheckCircle2 size={20} className="text-hr-tertiary-fixed" />
          <span className="text-label-md">{toastText}</span>
        </div>
      )}
    </div>
  );
}
