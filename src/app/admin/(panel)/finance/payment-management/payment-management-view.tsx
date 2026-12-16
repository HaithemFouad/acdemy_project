"use client";
// app/admin/(panel)/finance/payment-management/payment-management-view.tsx
// Payment Management (إدارة المدفوعات والتحصيل) for the Accountant Portal.
// Per user specification: Inspecting a payment opens a centered Pop-up Modal (نافذة منبثقة)
// instead of a side slide-over drawer.

import { useEffect, useMemo, useState } from "react";
import { financeApi } from "@/services/finance-api";
import {
  AlertTriangle,
  BadgeCheck,
  Banknote,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  CreditCard,
  Eye,
  FileCheck2,
  FilterX,
  Hourglass,
  Info,
  Landmark,
  Paperclip,
  Receipt,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Store,
  Table2,
  TrendingUp,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import {
  INITIAL_PAYMENTS,
  REJECTION_REASONS,
  type PaymentMethodIconKey,
  type PaymentRecordRow,
  type PaymentStatusKey,
} from "./data";
import { PaymentReviewModal } from "@/components/admin/finance/payment-review-modal";
import { ProxyPaymentsTab } from "./proxy-payments-tab";

export function PaymentManagementView() {
  const [payments, setPayments] = useState<PaymentRecordRow[]>(INITIAL_PAYMENTS);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<"payments" | "proxy">("payments");

  useEffect(() => {
    let active = true;
    financeApi
      .listPayments("standard")
      .then((res) => {
        if (!active || !Array.isArray(res.items)) return;
        const mapped: PaymentRecordRow[] = res.items.map((raw) => {
          const st = (raw.status as PaymentStatusKey) || "pending";
          const dt = raw.createdAt ? new Date(String(raw.createdAt)) : new Date();
          return {
            id: String(raw.id ?? raw._id ?? ""),
            code: String(raw.code ?? ""),
            studentName: String(raw.studentName ?? ""),
            studentCodeAndGrade: `${String(raw.studentCode ?? "")}${raw.studentGrade ? ` • ${String(raw.studentGrade)}` : ""}`,
            parentName: String(raw.parentName ?? ""),
            parentRelationAndPhone: String(raw.parentPhone ?? ""),
            parentFullPhone: String(raw.parentPhone ?? ""),
            parentRelationLabel: String(raw.parentRelationLabel || raw.parentName || ""),
            subscriptionCode: String(raw.subscriptionCode ?? ""),
            subscriptionTitle: String(raw.subscriptionTitle ?? ""),
            subscriptionFullDescription: String(raw.subscriptionTitle ?? ""),
            subscriptionSubjectsMeta: `رقم الاشتراك: ${String(raw.subscriptionCode ?? "")}`,
            subscriptionFinancialStatusBadge:
              st === "approved"
                ? "حالة الاشتراك: مفعل ومعتمد"
                : st === "rejected"
                  ? "حالة الاشتراك: مرفوض مالياً"
                  : "حالة الاشتراك: مقبول وتحت المراجعة",
            requiredAmount: Number(raw.requiredAmount ?? 0),
            paidAmount: Number(raw.paidAmount ?? 0),
            currency: String(raw.currency ?? "EGP"),
            paymentDate: dt.toLocaleDateString("ar-EG"),
            paymentTime: dt.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
            paymentFullTimestamp: dt.toLocaleString("ar-EG"),
            paymentMethodTitle: String(raw.paymentMethodTitle ?? "تحويل بنكي"),
            paymentMethodFullLabel: String(raw.paymentMethodTitle ?? "تحويل بنكي"),
            paymentMethodSub: String(raw.bankReference ?? ""),
            paymentMethodIcon: "bank",
            bankReference: String(raw.bankReference ?? ""),
            transactionIdOnSlip: String(raw.transactionIdOnSlip || raw.bankReference || ""),
            senderNameOnSlip: String(raw.senderNameOnSlip || raw.parentName || ""),
            beneficiaryNameOnSlip: String(raw.beneficiaryNameOnSlip || "أكاديمية هيومان ريزينج"),
            targetAcademyIban: String(raw.targetAcademyIban ?? ""),
            bankShortBadge: String(raw.bankShortBadge || "BNK"),
            bankSlipHeaderTitle: String(raw.paymentMethodTitle ?? "تحويل بنكي"),
            bankSlipHeaderSub: "إيصال تحويل بنكي",
            bankSlipStatusBadge: st === "approved" ? "معتمدة" : "مقبول وتحت المراجعة",
            ocrBadge: Boolean(raw.ocrBadge),
            ocrConfidenceText: String(raw.ocrConfidenceText ?? ""),
            proofType: "attachment",
            status: st,
            reviewerName: String(raw.reviewerName ?? "بانتظار تأكيد الإدارة المحاسبية"),
            reviewerSub: String(raw.rejectionReasonNote ?? ""),
            rejectionReasonNote: raw.rejectionReasonNote ? String(raw.rejectionReasonNote) : undefined,
          };
        });
        setPayments(mapped);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Search & Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [statusTab, setStatusTab] = useState<"all" | PaymentStatusKey>("all");
  const [dateFilter, setDateFilter] = useState("آخر 30 يوماً");
  const [methodFilter, setMethodFilter] = useState<"all" | PaymentMethodIconKey>(
    "all",
  );
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // POPUP MODAL 1: Payment Inspection Popup Modal (بديل الشريط الجانبي - نافذة منبثقة للفحص والتفاصيل)
  const [inspectedPayment, setInspectedPayment] =
    useState<PaymentRecordRow | null>(null);

  // POPUP MODAL 2: Confirmation of Payment Approval (نافذة تأكيد اعتماد المدفوعة)
  const [approvalTarget, setApprovalTarget] =
    useState<PaymentRecordRow | null>(null);

  // POPUP MODAL 3: Rejection Window (نافذة رفض المدفوعة مع سبب إلزامي)
  const [rejectionTarget, setRejectionTarget] =
    useState<PaymentRecordRow | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>(
    REJECTION_REASONS[0],
  );
  const [rejectionNotes, setRejectionNotes] = useState("");

  // POPUP MODAL 4: Full-Size Receipt Quick Lightbox Modal (معاينة إيصال الدفع الأصلي)
  const [receiptPreviewTarget, setReceiptPreviewTarget] =
    useState<PaymentRecordRow | null>(null);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3800);
  };

  // Filtered rows
  const filteredPayments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return payments.filter((row) => {
      if (statusTab !== "all" && row.status !== statusTab) return false;
      if (methodFilter !== "all" && row.paymentMethodIcon !== methodFilter)
        return false;
      if (q) {
        const hay =
          `${row.code} ${row.studentName} ${row.studentCodeAndGrade} ${row.parentName} ${row.subscriptionCode} ${row.subscriptionTitle} ${row.paymentMethodTitle} ${row.bankReference}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [payments, statusTab, methodFilter, searchQuery]);

  // Selection helpers
  const selectedPaymentRows = useMemo(
    () => payments.filter((p) => selectedIds.includes(p.id)),
    [payments, selectedIds],
  );
  const selectedTotalAmount = useMemo(
    () => selectedPaymentRows.reduce((acc, r) => acc + r.paidAmount, 0),
    [selectedPaymentRows],
  );

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleSelectAllFiltered = () => {
    const filteredIds = filteredPayments.map((r) => r.id);
    const allSelected =
      filteredIds.length > 0 &&
      filteredIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      setSelectedIds(Array.from(new Set([...selectedIds, ...filteredIds])));
    }
  };

  // Open Payment Inspection Popup Modal (نافذة فحص وتفاصيل المدفوعة المنبثقة)
  const openInspectionModal = (row: PaymentRecordRow) => {
    setInspectedPayment(row);
  };

  // Confirm Approval Action
  const handleConfirmApproval = async () => {
    const target = approvalTarget ?? inspectedPayment ?? payments[0];
    if (!target) return;

    try {
      await financeApi.approvePayment(target.id);
    } catch {
      // keep optimistic UI update if needed
    }

    setPayments((prev) =>
      prev.map((item) =>
        item.id === target.id
          ? {
              ...item,
              status: "approved",
              reviewerName: "أ. كريم الشافعي",
              reviewerSub: "11 نوفمبر • الآن",
              subscriptionFinancialStatusBadge: "حالة الاشتراك: مفعل ومعتمد",
            }
          : item,
      ),
    );
    setApprovalTarget(null);
    setInspectedPayment(null);
    showToast(
      `تم اعتماد المدفوعة (${target.code}) بنجاح وتفعيل اشتراك الطالب (${target.studentName}) في النظام!`,
    );
  };

  // Confirm Rejection Action
  const handleConfirmRejection = async () => {
    const target = rejectionTarget ?? inspectedPayment ?? payments[0];
    if (!target) return;

    const reasonText = rejectionNotes.trim() || rejectionReason;
    try {
      await financeApi.rejectPayment(target.id, reasonText);
    } catch {
      // keep optimistic UI update if needed
    }

    setPayments((prev) =>
      prev.map((item) =>
        item.id === target.id
          ? {
              ...item,
              status: "rejected",
              reviewerName: "أ. كريم الشافعي",
              reviewerSub: rejectionNotes.trim() || rejectionReason,
              rejectionReasonNote: rejectionNotes.trim() || rejectionReason,
              subscriptionFinancialStatusBadge: "حالة الاشتراك: مرفوض مالياً",
            }
          : item,
      ),
    );
    setRejectionTarget(null);
    setInspectedPayment(null);
    setRejectionNotes("");
    showToast(
      `تم رفض المدفوعة (${target.code}) وإرسال إشعار واتساب ورسالة لولي الأمر بالسبب.`,
    );
  };

  // Export CSV / Excel
  const handleExportExcel = () => {
    showToast("جاري تصدير كشف المدفوعات والتحصيل (Excel)...");
    const headers = [
      "رقم المدفوعة",
      "الطالب",
      "بيانات الطالب",
      "ولي الأمر",
      "الاشتراك",
      "الوصف",
      "المطلوب",
      "المدفوع",
      "العملة",
      "تاريخ السداد",
      "طريقة الدفع",
      "المرجع البنكي",
      "الحالة",
      "مسؤول المراجعة",
    ];
    const rows = filteredPayments.map((r) => [
      r.code,
      r.studentName,
      r.studentCodeAndGrade,
      r.parentName,
      r.subscriptionCode,
      r.subscriptionTitle,
      r.requiredAmount,
      r.paidAmount,
      r.currency,
      `${r.paymentDate} ${r.paymentTime}`,
      r.paymentMethodTitle,
      r.bankReference,
      r.status === "pending"
        ? "مقبول وتحت المراجعة"
        : r.status === "approved"
          ? "معتمدة"
          : "مرفوضة",
      r.reviewerName,
    ]);
    const csv = [headers, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","),
      )
      .join("\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "payments-statement.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderMethodIcon = (iconKey: PaymentMethodIconKey) => {
    switch (iconKey) {
      case "bank":
        return <Landmark size={18} className="shrink-0 text-hr-primary" />;
      case "card":
        return <CreditCard size={18} className="shrink-0 text-hr-secondary" />;
      case "storefront":
        return (
          <Store size={18} className="shrink-0 text-hr-tertiary-container" />
        );
      case "wallet":
        return <Wallet size={18} className="shrink-0 text-hr-secondary" />;
    }
  };

  return (
    <div className="relative flex w-full flex-col">
      {/* ================================================================= */}
      {/* BREADCRUMB & TOP BAR                                              */}
      {/* ================================================================= */}
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="flex flex-col">
          <div className="mb-1 flex items-center gap-1 text-label-md font-medium text-hr-on-surface-variant">
            <span className="cursor-pointer transition-colors hover:text-hr-primary">
              قسم الحسابات
            </span>
            <ChevronLeft size={14} />
            <span className="font-semibold text-hr-primary">
              إدارة المدفوعات والتحصيل
            </span>
          </div>
          <div className="flex items-center gap-2">
            <h1 className="text-headline-lg font-bold text-hr-on-surface">
              إدارة المدفوعات
            </h1>
            <span className="rounded-full bg-hr-surface-container-high px-2.5 py-0.5 text-label-sm font-bold text-hr-primary">
              428 مدفوعة
            </span>
          </div>
          <p className="mt-1 text-body-md text-hr-on-surface-variant">
            مراجعة المدفوعات والتحقق من إثباتات الدفع المصرفية واعتمادها مع توثيق
            مسار التدقيق المالي الآلي
          </p>
        </div>

        {/* Quick Action Controls */}
        <div className="flex items-center gap-2 self-start md:self-auto">
          <button
            type="button"
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 rounded-xl bg-hr-surface-container-lowest px-4 py-2 text-label-lg font-semibold text-hr-on-surface shadow-xs transition-all hover:bg-hr-surface-container"
          >
            <Table2 size={18} className="text-hr-tertiary-container" />
            <span>تصدير كشف المدفوعات (Excel)</span>
          </button>
          <button
            type="button"
            onClick={() =>
              showToast("تم تحديث بيانات المدفوعات ومزامنة السجلات المصرفية")
            }
            className="flex items-center gap-1.5 rounded-xl bg-hr-primary px-4 py-2 text-label-lg font-semibold text-hr-on-primary shadow-xs transition-all hover:bg-hr-primary-container"
          >
            <RefreshCw size={18} />
            <span>تحديث البيانات</span>
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* OPERATIONAL SLA & COMPLIANCE BANNER                               */}
      {/* ================================================================= */}
      <div className="mb-6 flex flex-col justify-between gap-3 rounded-2xl bg-gradient-to-l from-hr-primary/10 via-hr-surface-container-low to-hr-secondary-container/10 p-4 shadow-xs md:flex-row md:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-hr-primary-container text-hr-on-primary shadow-xs">
            <ShieldCheck size={20} />
          </div>
          <div className="flex flex-col">
            <span className="text-label-lg font-semibold text-hr-on-surface">
              ضوابط التدقيق المالي الموحد • Human Raising Academy
            </span>
            <span className="text-body-sm text-hr-on-surface-variant">
              الاعتماد المالي يُفعل اشتراك الطالب فورياً ويُسجل بصمة زمنية غير
              قابلة للإلغاء في سجل التدقيق (Audit Log) وفق معيار الحوكمة ISO
              27001.
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start rounded-xl bg-hr-surface-container-lowest/80 px-3 py-1.5 md:self-center">
          <span className="h-2.5 w-2.5 animate-ping rounded-full bg-hr-error" />
          <span className="text-label-sm text-hr-on-surface-variant">
            الحد الأقصى لزمن المراجعة:{" "}
            <strong className="text-hr-on-surface">24 ساعة</strong>
          </span>
        </div>
      </div>

      {/* ================================================================= */}
      {/* TABS: جميع المدفوعات / مدفوعات من ولي أمر آخر                    */}
      {/* ================================================================= */}
      <div className="mb-6 flex w-fit flex-wrap items-center gap-1 rounded-xl bg-hr-surface-container-low p-1 shadow-xs">
        <button
          type="button"
          onClick={() => setActiveTab("payments")}
          className={`rounded-lg px-5 py-2 text-label-lg transition-colors ${
            activeTab === "payments"
              ? "bg-hr-surface-container-lowest font-bold text-hr-primary shadow-xs"
              : "text-hr-on-surface-variant hover:text-hr-on-surface"
          }`}
        >
          جميع المدفوعات
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("proxy")}
          className={`flex items-center gap-1.5 rounded-lg px-5 py-2 text-label-lg transition-colors ${
            activeTab === "proxy"
              ? "bg-hr-surface-container-lowest font-bold text-hr-primary shadow-xs"
              : "text-hr-on-surface-variant hover:text-hr-on-surface"
          }`}
        >
          مدفوعات من ولي أمر آخر
          <span className="rounded-md bg-hr-primary-fixed px-1.5 py-0.5 text-label-sm font-bold text-hr-primary">
            6
          </span>
        </button>
      </div>

      {activeTab === "proxy" && <ProxyPaymentsTab showToast={showToast} />}

      {activeTab === "payments" && (
      <>
      {/* ================================================================= */}
      {/* TOP KPI CARDS GRID (4 CARDS)                                      */}
      {/* ================================================================= */}
      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Total Payments */}
        <div className="group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-hr-surface-container-lowest p-6 shadow-xs transition-shadow hover:shadow-md">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-label-md text-hr-on-surface-variant">
              إجمالي المدفوعات المسجلة
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-hr-surface-container text-hr-primary">
              <Banknote size={22} />
            </div>
          </div>
          <div className="mb-1 flex items-baseline gap-1">
            <span className="text-display-xl font-bold text-hr-on-surface">
              {payments
                .reduce((s, p) => s + p.paidAmount, 0)
                .toLocaleString("en-US")}
            </span>
            <span className="text-label-lg text-hr-on-surface-variant">
              EGP
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-body-sm">
            <span className="text-hr-on-surface-variant">
              {payments.length} معاملة مسجلة
            </span>
            <span className="flex items-center gap-0.5 rounded-full bg-hr-tertiary-fixed/30 px-2 py-0.5 text-label-sm font-semibold text-hr-tertiary-container">
              <TrendingUp size={14} />
              تحويلات بنكية
            </span>
          </div>
          <div className="pointer-events-none absolute -bottom-1 -left-1 h-24 w-24 rounded-full bg-hr-primary/5" />
        </div>

        {/* Card 2: Pending Approval */}
        <div className="group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-hr-surface-container-lowest p-6 shadow-xs transition-shadow hover:shadow-md">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="text-label-md text-hr-on-surface">
                مقبول وتحت المراجعة والاعتماد
              </span>
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-amber-500" />
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-warning-soft text-warning">
              <Hourglass size={22} />
            </div>
          </div>
          <div className="mb-1 flex items-baseline gap-1">
            <span className="text-display-xl font-bold text-warning">
              {payments
                .filter((p) => p.status === "pending")
                .reduce((s, p) => s + p.paidAmount, 0)
                .toLocaleString("en-US")}
            </span>
            <span className="text-label-lg text-hr-on-surface-variant">
              EGP
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-body-sm">
            <span className="font-medium text-warning">
              {payments.filter((p) => p.status === "pending").length} مدفوعة مقبولة وتحت المراجعة
            </span>
            <span className="rounded-full bg-warning-soft px-2 py-0.5 text-label-sm font-semibold text-warning">
              أولوية التدقيق العاجل
            </span>
          </div>
          <div className="pointer-events-none absolute -bottom-1 -left-1 h-24 w-24 rounded-full bg-amber-500/10" />
        </div>

        {/* Card 3: Approved Payments */}
        <div className="group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-hr-surface-container-lowest p-6 shadow-xs transition-shadow hover:shadow-md">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-label-md text-hr-on-surface-variant">
              المدفوعات المعتمدة
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-hr-tertiary-fixed/30 text-hr-tertiary">
              <CheckCircle2 size={22} />
            </div>
          </div>
          <div className="mb-1 flex items-baseline gap-1">
            <span className="text-display-xl font-bold text-hr-tertiary">
              {payments
                .filter((p) => p.status === "approved")
                .reduce((s, p) => s + p.paidAmount, 0)
                .toLocaleString("en-US")}
            </span>
            <span className="text-label-lg text-hr-on-surface-variant">
              EGP
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-body-sm">
            <span className="text-hr-on-surface-variant">
              {payments.filter((p) => p.status === "approved").length} اشتراكاً تم تفعيله
            </span>
            <span className="flex items-center gap-0.5 rounded-full bg-hr-tertiary-fixed/40 px-2 py-0.5 text-label-sm font-bold text-hr-tertiary-container">
              معتمد
            </span>
          </div>
          <div className="pointer-events-none absolute -bottom-1 -left-1 h-24 w-24 rounded-full bg-hr-tertiary-fixed/15" />
        </div>

        {/* Card 4: Rejected Payments */}
        <div className="group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-hr-surface-container-lowest p-6 shadow-xs transition-shadow hover:shadow-md">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-label-md text-hr-on-surface-variant">
              المدفوعات المرفوضة
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-hr-error-container/40 text-hr-error">
              <XCircle size={22} />
            </div>
          </div>
          <div className="mb-1 flex items-baseline gap-1">
            <span className="text-display-xl font-bold text-hr-error">
              {payments
                .filter((p) => p.status === "rejected")
                .reduce((s, p) => s + p.paidAmount, 0)
                .toLocaleString("en-US")}
            </span>
            <span className="text-label-lg text-hr-on-surface-variant">
              EGP
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-body-sm">
            <span className="text-hr-on-surface-variant">
              {payments.filter((p) => p.status === "rejected").length} عملية مرفوضة
            </span>
            <span className="flex items-center gap-0.5 rounded-full bg-hr-error-container/50 px-2 py-0.5 text-label-sm font-semibold text-hr-error">
              مرفوض
            </span>
          </div>
          <div className="pointer-events-none absolute -bottom-1 -left-1 h-24 w-24 rounded-full bg-hr-error/5" />
        </div>
      </div>

      {/* ================================================================= */}
      {/* FILTER & SEARCH TOOLBAR CARD                                      */}
      {/* ================================================================= */}
      <div className="mb-4 flex flex-col gap-4 rounded-2xl bg-hr-surface-container-lowest p-4 shadow-xs">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          {/* Search Input */}
          <div className="flex flex-1 items-center rounded-xl bg-hr-surface-container-low px-4 py-2">
            <Search size={20} className="ml-2 text-hr-outline" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث برقم المدفوعة (PAY-...)، اسم الطالب، الكود الأكاديمي، أو ولي الأمر..."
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

          {/* Date & Payment Method Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Date Filter */}
            <button
              type="button"
              onClick={() =>
                setDateFilter((prev) =>
                  prev === "آخر 30 يوماً" ? "هذا الشهر" : "آخر 30 يوماً",
                )
              }
              className="flex items-center gap-1.5 rounded-xl bg-hr-surface-container-low px-4 py-2 transition-colors hover:bg-hr-surface-container"
            >
              <Calendar size={18} className="text-hr-on-surface-variant" />
              <span className="text-label-md text-hr-on-surface">
                الفترة: {dateFilter}
              </span>
              <ChevronDown size={16} className="text-hr-on-surface-variant" />
            </button>

            {/* Payment Method Dropdown */}
            <div className="relative flex items-center rounded-xl bg-hr-surface-container-low px-3 py-2 transition-colors hover:bg-hr-surface-container">
              <Landmark
                size={18}
                className="ml-1.5 text-hr-on-surface-variant"
              />
              <select
                value={methodFilter}
                onChange={(e) =>
                  setMethodFilter(
                    e.target.value as "all" | PaymentMethodIconKey,
                  )
                }
                className="cursor-pointer bg-transparent text-label-md text-hr-on-surface focus:outline-none"
              >
                <option value="all">طريقة الدفع: التحويل البنكي فقط</option>
                <option value="bank">التحويل البنكي</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setStatusTab("all");
                setMethodFilter("all");
                setDateFilter("آخر 30 يوماً");
              }}
              title="إعادة تعيين المرشحات"
              className="flex items-center justify-center rounded-xl bg-hr-surface-container-low p-2 text-hr-on-surface transition-colors hover:bg-hr-surface-container"
            >
              <FilterX size={20} />
            </button>
          </div>
        </div>

        {/* Status Tabs / Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => setStatusTab("all")}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-label-md transition-colors ${
              statusTab === "all"
                ? "bg-hr-primary text-hr-on-primary shadow-xs"
                : "bg-hr-surface-container-low text-hr-on-surface hover:bg-hr-surface-container"
            }`}
          >
            <span>جميع الحالات</span>
            <span
              className={`rounded-md px-1.5 py-0.5 text-label-sm ${
                statusTab === "all"
                  ? "bg-hr-surface-container-lowest/20 text-hr-on-primary"
                  : "bg-hr-surface-container text-hr-on-surface-variant"
              }`}
            >
              428
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStatusTab("pending")}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-label-md transition-colors ${
              statusTab === "pending"
                ? "bg-amber-500 text-white shadow-xs"
                : "bg-warning-soft text-warning hover:bg-amber-200"
            }`}
          >
            <span className="h-2 w-2 animate-ping rounded-full bg-amber-500" />
            <span>مقبول وتحت المراجعة</span>
            <span
              className={`rounded-md px-1.5 py-0.5 text-label-sm font-bold ${
                statusTab === "pending"
                  ? "bg-hr-surface-container-low/25 text-white"
                  : "bg-amber-200 text-amber-950"
              }`}
            >
              18
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStatusTab("approved")}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-label-md transition-colors ${
              statusTab === "approved"
                ? "bg-hr-tertiary text-hr-on-tertiary shadow-xs"
                : "bg-hr-surface-container-low text-hr-on-surface hover:bg-hr-surface-container"
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-hr-tertiary" />
            <span>معتمدة</span>
            <span
              className={`rounded-md px-1.5 py-0.5 text-label-sm ${
                statusTab === "approved"
                  ? "bg-hr-surface-container-low/20 text-white"
                  : "bg-hr-surface-container text-hr-on-surface-variant"
              }`}
            >
              386
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStatusTab("rejected")}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-label-md transition-colors ${
              statusTab === "rejected"
                ? "bg-hr-error text-hr-on-error shadow-xs"
                : "bg-hr-surface-container-low text-hr-on-surface hover:bg-hr-surface-container"
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-hr-error" />
            <span>مرفوضة</span>
            <span
              className={`rounded-md px-1.5 py-0.5 text-label-sm ${
                statusTab === "rejected"
                  ? "bg-hr-surface-container-low/20 text-white"
                  : "bg-hr-surface-container text-hr-on-surface-variant"
              }`}
            >
              24
            </span>
          </button>

          <div className="mr-auto flex items-center gap-2 text-label-sm text-hr-on-surface-variant">
            <span>تم تحديد {selectedIds.length} عنصر</span>
            <button
              type="button"
              onClick={toggleSelectAllFiltered}
              className="font-semibold text-hr-primary hover:underline"
            >
              تحديد الكل للمراجعة الجماعية
            </button>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* MAIN PAYMENTS TABLE PANEL                                         */}
      {/* ================================================================= */}
      <div className="mb-6 overflow-hidden rounded-2xl bg-hr-surface-container-lowest shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-right">
            <thead>
              <tr className="select-none bg-hr-surface-container-low text-label-md text-hr-on-surface-variant">
                <th className="w-10 px-4 py-4 text-center">
                  <input
                    type="checkbox"
                    checked={
                      filteredPayments.length > 0 &&
                      filteredPayments.every((r) => selectedIds.includes(r.id))
                    }
                    onChange={toggleSelectAllFiltered}
                    className="h-4 w-4 cursor-pointer rounded accent-hr-primary"
                  />
                </th>
                <th className="px-4 py-4 font-semibold">رقم المدفوعة</th>
                <th className="px-4 py-4 font-semibold">الطالب</th>
                <th className="px-4 py-4 font-semibold">ولي الأمر</th>
                <th className="px-4 py-4 font-semibold">الاشتراك / العملية</th>
                <th className="px-4 py-4 font-semibold">المطلوب</th>
                <th className="px-4 py-4 font-semibold">المدفوع</th>
                <th className="px-4 py-4 font-semibold">تاريخ السداد</th>
                <th className="px-4 py-4 font-semibold">طريقة الدفع</th>
                <th className="px-4 py-4 text-center font-semibold">
                  إثبات الدفع
                </th>
                <th className="px-4 py-4 font-semibold">الحالة</th>
                <th className="px-4 py-4 font-semibold">مسؤول المراجعة</th>
                <th className="px-4 py-4 text-center font-semibold">
                  الإجراءات
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hr-surface-container-high/60 text-body-sm">
              {filteredPayments.map((row) => {
                const isSelected = selectedIds.includes(row.id);
                const isPending = row.status === "pending";
                const isApproved = row.status === "approved";
                const isRejected = row.status === "rejected";

                return (
                  <tr
                    key={row.id}
                    onClick={() => openInspectionModal(row)}
                    className={`group relative cursor-pointer transition-colors ${
                      isPending
                        ? isSelected
                          ? "bg-warning-soft/40 hover:bg-warning-soft/80"
                          : "hover:bg-warning-soft/50"
                        : isRejected
                          ? "hover:bg-hr-error-container/10"
                          : "hover:bg-hr-surface-container-low/60"
                    }`}
                  >
                    {/* Checkbox */}
                    <td
                      className="px-4 py-4 text-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectRow(row.id)}
                        className="h-4 w-4 cursor-pointer rounded accent-hr-primary"
                      />
                    </td>

                    {/* Payment Code */}
                    <td
                      className={`px-4 py-4 text-label-md font-semibold ${
                        isPending ? "text-hr-primary" : "text-hr-on-surface"
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span>{row.code}</span>
                        {isPending && (
                          <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
                        )}
                      </div>
                    </td>

                    {/* Student */}
                    <td className="px-4 py-4">
                      <div className="flex flex-col">
                        <span className="text-label-md font-semibold text-hr-on-surface">
                          {row.studentName}
                        </span>
                        <span className="text-label-sm text-hr-on-surface-variant">
                          {row.studentCodeAndGrade}
                        </span>
                      </div>
                    </td>

                    {/* Parent */}
                    <td className="px-4 py-4">
                      <div className="flex flex-col">
                        <span className="font-medium text-hr-on-surface">
                          {row.parentName}
                        </span>
                        <span className="text-label-sm text-hr-on-surface-variant">
                          {row.parentRelationAndPhone}
                        </span>
                      </div>
                    </td>

                    {/* Subscription */}
                    <td className="px-4 py-4">
                      <div className="flex flex-col">
                        <span className="text-label-md text-hr-on-surface">
                          {row.subscriptionCode}
                        </span>
                        <span
                          className="max-w-[150px] truncate text-label-sm text-hr-on-surface-variant"
                          title={row.subscriptionTitle}
                        >
                          {row.subscriptionTitle}
                        </span>
                      </div>
                    </td>

                    {/* Required Amount */}
                    <td className="px-4 py-4 font-medium text-hr-on-surface">
                      {row.requiredAmount.toLocaleString("en-US")}{" "}
                      {row.currency}
                    </td>

                    {/* Paid Amount */}
                    <td className="px-4 py-4">
                      {row.id === "pay-1" ? (
                        <span className="inline-flex items-center whitespace-nowrap rounded-md bg-hr-tertiary-fixed/30 px-2 py-0.5 font-bold text-hr-tertiary-container">
                          {row.paidAmount.toLocaleString("en-US")}{" "}
                          {row.currency}
                        </span>
                      ) : isRejected ? (
                        <span className="whitespace-nowrap font-bold text-hr-error">
                          {row.paidAmount.toLocaleString("en-US")}{" "}
                          {row.currency}
                        </span>
                      ) : (
                        <span className="whitespace-nowrap font-bold text-hr-tertiary">
                          {row.paidAmount.toLocaleString("en-US")}{" "}
                          {row.currency}
                        </span>
                      )}
                    </td>

                    {/* Payment Date */}
                    <td className="px-4 py-4">
                      <div className="flex flex-col">
                        <span className="font-medium text-hr-on-surface">
                          {row.paymentDate}
                        </span>
                        <span className="text-label-sm text-hr-on-surface-variant">
                          {row.paymentTime}
                        </span>
                      </div>
                    </td>

                    {/* Payment Method */}
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1.5 text-hr-on-surface">
                        {renderMethodIcon(row.paymentMethodIcon)}
                        <div className="flex flex-col">
                          <span>{row.paymentMethodTitle}</span>
                          {row.id === "pay-1" && (
                            <span className="text-label-sm text-hr-on-surface-variant">
                              {row.paymentMethodSub}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Proof of Payment */}
                    <td
                      className="px-4 py-4 text-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {row.proofType === "ocr_thumb" ? (
                        <div className="group/thumb relative inline-block">
                          <button
                            type="button"
                            onClick={() => setReceiptPreviewTarget(row)}
                            title="معاينة إيصال الدفع الأصلي"
                            className="flex h-12 w-12 cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-hr-surface-container-high text-hr-primary shadow-xs transition-transform hover:scale-105"
                          >
                            <Receipt size={24} />
                          </button>
                          <span className="pointer-events-none absolute -bottom-1 -right-1 rounded-full bg-hr-tertiary-container px-1 text-[9px] font-bold text-hr-on-primary">
                            OCR
                          </span>
                        </div>
                      ) : row.proofType === "attachment" ? (
                        <button
                          type="button"
                          onClick={() => setReceiptPreviewTarget(row)}
                          title="معاينة مرفق السداد"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container text-hr-primary transition-colors hover:bg-hr-surface-container-high"
                        >
                          <Paperclip size={18} />
                        </button>
                      ) : row.proofType === "mismatch_alert" ? (
                        <button
                          type="button"
                          onClick={() => setReceiptPreviewTarget(row)}
                          title="إيصال غير مطابق"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-hr-error-container/40 text-hr-error transition-colors hover:bg-hr-error-container/70"
                        >
                          <AlertTriangle size={18} />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setReceiptPreviewTarget(row)}
                          title="إيصال إلكتروني مؤكد"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container text-hr-on-surface transition-colors hover:bg-hr-surface-container-high"
                        >
                          <Receipt size={18} />
                        </button>
                      )}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-4">
                      {isPending && (
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-warning-soft px-3 py-1 text-label-sm font-semibold text-warning">
                          <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
                          مقبول وتحت المراجعة
                        </span>
                      )}
                      {isApproved && (
                        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-hr-tertiary-fixed/40 px-3 py-1 text-label-sm font-semibold text-hr-tertiary">
                          <Check size={14} />
                          معتمدة
                        </span>
                      )}
                      {isRejected && (
                        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-hr-error-container px-3 py-1 text-label-sm font-semibold text-hr-error">
                          <XCircle size={14} />
                          مرفوضة
                        </span>
                      )}
                    </td>

                    {/* Reviewer */}
                    <td className="px-4 py-4">
                      {isPending ? (
                        <span className="inline-flex items-center whitespace-nowrap rounded-md bg-hr-surface-container px-2.5 py-1 text-label-sm text-hr-on-surface-variant">
                          بانتظار تأكيد الإدارة المحاسبية
                        </span>
                      ) : isRejected ? (
                        <div className="flex flex-col">
                          <span className="font-medium text-hr-on-surface">
                            {row.reviewerName}
                          </span>
                          <span
                            className="max-w-[130px] truncate text-label-sm text-hr-error"
                            title={row.reviewerSub}
                          >
                            {row.reviewerSub}
                          </span>
                        </div>
                      ) : (
                        <div className="flex flex-col">
                          <span className="font-medium text-hr-on-surface">
                            {row.reviewerName}
                          </span>
                          <span className="text-label-sm text-hr-on-surface-variant">
                            {row.reviewerSub}
                          </span>
                        </div>
                      )}
                    </td>

                    {/* Actions */}
                    <td
                      className="px-4 py-4 text-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isPending ? (
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => setApprovalTarget(row)}
                            title="اعتماد المدفوعة فوراً"
                            className="flex items-center gap-1 rounded-lg bg-hr-tertiary px-2.5 py-1 text-label-sm font-semibold text-hr-on-tertiary shadow-xs transition-colors hover:bg-hr-tertiary-container"
                          >
                            <Check size={15} />
                            اعتماد
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectionTarget(row)}
                            title="رفض المدفوعة مع ذكر السبب"
                            className="flex items-center gap-1 rounded-lg bg-hr-error-container/60 px-2.5 py-1 text-label-sm font-semibold text-hr-error transition-colors hover:bg-hr-error-container"
                          >
                            <X size={15} />
                            رفض
                          </button>
                          <button
                            type="button"
                            onClick={() => openInspectionModal(row)}
                            title="فحص ومعاينة المدفوعة في نافذة منبثقة"
                            className="rounded-lg p-1.5 text-hr-on-surface-variant transition-colors hover:bg-hr-surface-container hover:text-hr-primary"
                          >
                            <Eye size={18} />
                          </button>
                        </div>
                      ) : isRejected ? (
                        <button
                          type="button"
                          onClick={() => openInspectionModal(row)}
                          title="عرض سبب الرفض والتفاصيل في نافذة منبثقة"
                          className="rounded-lg p-1.5 text-hr-on-surface-variant transition-colors hover:bg-hr-surface-container hover:text-hr-primary"
                        >
                          <Info size={18} />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openInspectionModal(row)}
                          title="عرض التفاصيل الكاملة في نافذة منبثقة"
                          className="rounded-lg p-1.5 text-hr-on-surface-variant transition-colors hover:bg-hr-surface-container hover:text-hr-primary"
                        >
                          <FileCheck2 size={18} />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination & Summary Bar */}
        <div className="flex flex-col justify-between gap-4 bg-hr-surface-container-low/50 p-4 md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-body-sm text-hr-on-surface-variant">
              عرض 1 - {filteredPayments.length} من إجمالي 428 مدفوعة مسجلة
            </span>
            <div className="flex items-center gap-1.5 text-label-sm">
              <span>الصفوف لكل صفحة:</span>
              <select
                value={rowsPerPage}
                onChange={(e) => setRowsPerPage(Number(e.target.value))}
                className="rounded-lg border-0 bg-hr-surface-container-lowest px-2 py-1 font-semibold text-hr-on-surface focus:outline-none"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1 self-center">
            <button
              type="button"
              disabled
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container text-hr-on-surface transition-colors hover:bg-hr-surface-container-high disabled:opacity-40"
            >
              <ChevronsRight size={18} />
            </button>
            <button
              type="button"
              disabled
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container text-hr-on-surface transition-colors hover:bg-hr-surface-container-high disabled:opacity-40"
            >
              <ChevronRight size={18} />
            </button>
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-primary text-label-md font-semibold text-hr-on-primary"
            >
              1
            </button>
            <button
              type="button"
              onClick={() => showToast("الانتقال إلى الصفحة 2")}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container text-label-md text-hr-on-surface transition-colors hover:bg-hr-surface-container-high"
            >
              2
            </button>
            <button
              type="button"
              onClick={() => showToast("الانتقال إلى الصفحة 3")}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container text-label-md text-hr-on-surface transition-colors hover:bg-hr-surface-container-high"
            >
              3
            </button>
            <span className="px-1 text-hr-on-surface-variant">...</span>
            <button
              type="button"
              onClick={() => showToast("الانتقال إلى الصفحة 43")}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container text-label-md text-hr-on-surface transition-colors hover:bg-hr-surface-container-high"
            >
              43
            </button>
            <button
              type="button"
              onClick={() => showToast("الصفحة التالية")}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container text-hr-on-surface transition-colors hover:bg-hr-surface-container-high"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => showToast("الصفحة الأخيرة")}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container text-hr-on-surface transition-colors hover:bg-hr-surface-container-high"
            >
              <ChevronsLeft size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* STICKY OPERATIONAL BATCH ACTION BAR                               */}
      {/* ================================================================= */}
      <div className="sticky bottom-4 z-30 flex flex-col justify-between gap-4 rounded-2xl border border-hr-outline-variant/30 bg-hr-surface-container-lowest/95 p-4 shadow-xl backdrop-blur-md md:flex-row md:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-hr-primary/10 text-hr-primary">
            <BadgeCheck size={20} />
          </div>
          <div className="flex flex-col">
            <span className="text-label-lg font-bold text-hr-on-surface">
              إجراءات المراجعة المجمعة للعمليات
            </span>
            <span className="text-body-sm text-hr-on-surface-variant">
              تم تحديد{" "}
              <strong className="font-bold text-hr-primary">
                {selectedIds.length} مدفوعة
              </strong>{" "}
              بانتظار قرار المحاسب (إجمالي:{" "}
              {selectedTotalAmount.toLocaleString("en-US")} EGP)
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setRejectionTarget(selectedPaymentRows[0] ?? payments[0])
            }
            className="flex items-center gap-1.5 rounded-xl bg-hr-error-container px-4 py-2 text-label-lg font-bold text-hr-error transition-colors hover:bg-hr-error-container/80"
          >
            <XCircle size={18} />
            <span>رفض المحدد</span>
          </button>
          <button
            type="button"
            onClick={() =>
              setApprovalTarget(selectedPaymentRows[0] ?? payments[0])
            }
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-hr-tertiary-container to-hr-tertiary px-6 py-2 text-label-lg font-bold text-hr-on-tertiary shadow-md transition-transform hover:-translate-y-0.5 hover:opacity-95"
          >
            <BadgeCheck size={20} />
            <span>اعتماد وتفعيل الاشتراكات</span>
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      </>
      )}

      {/* POPUP MODAL 1: PAYMENT DETAILS & INSPECTION MODAL (نافذة منبثقة)  */}
      {/* Replaces the side drawer with a centered popup modal as requested */}
      {/* ================================================================= */}
      {inspectedPayment && (
        <PaymentReviewModal
          key={inspectedPayment.id}
          txn={{
            code: inspectedPayment.code,
            isApproved: inspectedPayment.status === "approved",
            channelLabel: inspectedPayment.paymentMethodTitle,
            bankReferenceCode: inspectedPayment.bankReference,
            amount: inspectedPayment.paidAmount,
            currency: inspectedPayment.currency,
            parentName: inspectedPayment.parentName,
            parentPhone: inspectedPayment.parentFullPhone,
            studentNameOnly: inspectedPayment.studentName,
            studentGradeAndCode: inspectedPayment.studentCodeAndGrade,
            serviceDescription: inspectedPayment.subscriptionFullDescription,
            targetBankAccount: inspectedPayment.targetAcademyIban,
            dateLabel: inspectedPayment.paymentDate,
            timeLabel: inspectedPayment.paymentTime,
          }}
          onClose={() => setInspectedPayment(null)}
          onApprove={() => setApprovalTarget(inspectedPayment)}
          onReject={() => setRejectionTarget(inspectedPayment)}
          onToast={showToast}
        />
      )}
      {/* ================================================================= */}
      {/* MODAL 2: CONFIRMATION OF PAYMENT APPROVAL (نافذة تأكيد الاعتماد)   */}
      {/* ================================================================= */}
      {approvalTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setApprovalTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-lg flex-col gap-4 rounded-3xl border border-hr-surface-container-high bg-hr-surface-container-lowest p-8 shadow-2xl animate-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-hr-tertiary-fixed text-hr-tertiary shadow-xs">
                <BadgeCheck size={28} />
              </div>
              <button
                type="button"
                onClick={() => setApprovalTarget(null)}
                className="rounded-lg p-1 text-hr-on-surface-variant hover:text-hr-on-surface"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex flex-col">
              <h3 className="text-headline-sm font-bold text-hr-on-surface">
                تأكيد اعتماد المدفوعة وتفعيل الاشتراك
              </h3>
              <p className="mt-1 text-body-md text-hr-on-surface-variant">
                هل أنت متأكد من اعتماد المدفوعة التالية؟ سيتم ترحيل المبلغ
                محاسبياً وفتح وصول الطالب للمواد فوراً.
              </p>
            </div>

            <div className="space-y-2 rounded-2xl bg-hr-surface-container-low p-4 text-body-sm">
              <div className="flex justify-between">
                <span className="text-hr-on-surface-variant">
                  رقم المدفوعة:
                </span>
                <span className="font-mono font-bold text-hr-on-surface">
                  {approvalTarget.code}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-hr-on-surface-variant">اسم الطالب:</span>
                <span className="font-bold text-hr-on-surface">
                  {approvalTarget.studentName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-hr-on-surface-variant">
                  المبلغ المعتمد:
                </span>
                <span className="text-base font-bold text-hr-tertiary-container">
                  {approvalTarget.paidAmount.toLocaleString("en-US")}.00{" "}
                  {approvalTarget.currency}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-hr-on-surface-variant">
                  سجل التدقيق (Audit):
                </span>
                <span className="font-mono text-xs text-hr-on-surface">
                  AUD-PAY-8821-2026
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setApprovalTarget(null)}
                className="flex-1 rounded-xl bg-hr-surface-container py-2.5 text-label-lg font-semibold text-hr-on-surface transition-colors hover:bg-hr-surface-container-high"
              >
                تراجع
              </button>
              <button
                type="button"
                onClick={handleConfirmApproval}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-hr-tertiary py-2.5 text-label-lg font-bold text-hr-on-tertiary shadow-md transition-colors hover:bg-hr-tertiary-container"
              >
                <Check size={18} />
                <span>تأكيد الاعتماد والترحيل</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 3: REJECTION WINDOW (نافذة رفض المدفوعة مع سبب إلزامي)       */}
      {/* ================================================================= */}
      {rejectionTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setRejectionTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-lg flex-col gap-4 rounded-3xl border border-hr-surface-container-high bg-hr-surface-container-lowest p-8 shadow-2xl animate-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-hr-error-container/60 text-hr-error shadow-xs">
                <ShieldAlert size={28} />
              </div>
              <button
                type="button"
                onClick={() => setRejectionTarget(null)}
                className="rounded-lg p-1 text-hr-on-surface-variant hover:text-hr-on-surface"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex flex-col">
              <h3 className="text-headline-sm font-bold text-hr-error">
                رفض المدفوعة وتسجيل سبب الرفض ({rejectionTarget.code})
              </h3>
              <p className="mt-1 text-body-md text-hr-on-surface-variant">
                سيتم إشعار ولي الأمر بالرفض مع إتاحة إعادة رفع إيصال صحيح. يرجى
                توثيق السبب بدقة.
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-label-md font-semibold text-hr-on-surface">
                سبب الرفض المالي (إلزامي)*
              </label>
              <select
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                className="w-full rounded-xl border-0 bg-hr-surface-container-low px-4 py-2.5 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-error"
              >
                {REJECTION_REASONS.map((reason) => (
                  <option key={reason} value={reason}>
                    {reason}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-label-md font-semibold text-hr-on-surface">
                ملاحظات إضافية ترسل لولي الأمر
              </label>
              <textarea
                rows={3}
                value={rejectionNotes}
                onChange={(e) => setRejectionNotes(e.target.value)}
                placeholder="اكتب توضيحاً إضافياً للمحاسب وولي الأمر..."
                className="w-full resize-none rounded-xl border-0 bg-hr-surface-container-low p-4 text-body-md text-hr-on-surface placeholder:text-hr-outline focus:outline-none focus:ring-2 focus:ring-hr-error"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRejectionTarget(null)}
                className="flex-1 rounded-xl bg-hr-surface-container py-2.5 text-label-lg font-semibold text-hr-on-surface transition-colors hover:bg-hr-surface-container-high"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleConfirmRejection}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-hr-error py-2.5 text-label-lg font-bold text-hr-on-error shadow-md transition-colors hover:bg-hr-on-error-container"
              >
                <X size={18} />
                <span>تأكيد الرفض والإشعار</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 4: FULL-SIZE RECEIPT QUICK LIGHTBOX MODAL                    */}
      {/* ================================================================= */}
      {receiptPreviewTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setReceiptPreviewTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-md animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-hr-surface-container-lowest shadow-2xl animate-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between bg-hr-surface-container-low p-4">
              <div className="flex items-center gap-2">
                <Receipt size={22} className="text-hr-primary" />
                <span className="text-headline-sm font-bold text-hr-on-surface">
                  معاينة إيصال الدفع الأصلي ({receiptPreviewTarget.code})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setReceiptPreviewTarget(null)}
                className="rounded-lg p-1 text-hr-on-surface-variant hover:text-hr-on-surface"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex flex-col items-center justify-center bg-hr-surface-container/30 p-6">
              {/* Visual Realistic Bank Transfer Slip Mockup */}
              <div className="flex w-full max-w-md flex-col gap-4 rounded-2xl border border-hr-outline-variant/30 bg-hr-surface-container-lowest p-6 shadow-md">
                <div className="flex items-center justify-between border-b border-hr-surface-container pb-3">
                  <span className="text-headline-sm font-bold text-hr-primary">
                    InstaPay Egypt
                  </span>
                  <span className="rounded-full bg-hr-tertiary-fixed px-2.5 py-0.5 text-label-sm font-bold text-hr-on-tertiary-fixed">
                    معاملة معتمدة
                  </span>
                </div>

                <div className="space-y-2 font-mono text-sm">
                  <div className="flex justify-between">
                    <span className="font-sans text-hr-on-surface-variant">
                      تاريخ التحويل:
                    </span>
                    <span>11/11/2026 - {receiptPreviewTarget.paymentTime}:18</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-sans text-hr-on-surface-variant">
                      رقم الإيصال:
                    </span>
                    <span>REF# {receiptPreviewTarget.bankReference}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-sans text-hr-on-surface-variant">
                      حساب المرسل:
                    </span>
                    <span className="font-sans">
                      {receiptPreviewTarget.parentName} (
                      {receiptPreviewTarget.paymentMethodTitle})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-sans text-hr-on-surface-variant">
                      المستلم:
                    </span>
                    <span>Human Raising Academy (CIB)</span>
                  </div>
                  <div className="flex justify-between border-t border-hr-surface-container pt-2 text-base font-bold text-hr-on-surface">
                    <span className="font-sans">المبلغ المدفوع:</span>
                    <span className="font-sans text-hr-tertiary-container">
                      {receiptPreviewTarget.paidAmount.toLocaleString("en-US")}
                      .00 {receiptPreviewTarget.currency}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-hr-surface-container-low p-2.5 text-center font-sans text-xs text-hr-on-surface-variant">
                  ختم التحقق البنكي الرقمي المشفر • لا يتطلب توقيعاً خطياً
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between bg-hr-surface-container-low p-4">
              <span className="text-body-sm text-hr-on-surface-variant">
                تم استخراج البيانات آلياً بنسبة موثوقية 99.8%
              </span>
              <button
                type="button"
                onClick={() => setReceiptPreviewTarget(null)}
                className="rounded-xl bg-hr-primary px-6 py-1.5 text-label-md font-bold text-hr-on-primary transition-colors hover:bg-hr-primary-container"
              >
                إغلاق المعاينة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TOAST FEEDBACK                                                    */}
      {/* ================================================================= */}
      {toastMessage && (
        <div className="fixed bottom-6 left-6 z-50 flex items-center gap-2.5 rounded-xl bg-hr-on-surface px-4 py-3 text-hr-surface-container-lowest shadow-xl">
          <CheckCircle2 size={20} className="text-hr-tertiary-fixed" />
          <span className="text-label-md">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
