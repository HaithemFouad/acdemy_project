"use client";
// app/admin/(panel)/finance/refund-requests/refund-requests-view.tsx
// Accountant Refunds & Withdrawals (طلبات الاسترداد والسحب - قسم الشؤون المالية والحسابات)

import { useEffect, useMemo, useState } from "react";
import { financeApi } from "@/services/finance-api";
import {
  AlertTriangle,
  Asterisk,
  BadgeCheck,
  Banknote,
  Ban,
  BellRing,
  Calculator,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  CreditCard,
  DoorOpen,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  FolderCheck,
  GraduationCap,
  Landmark,
  ListChecks,
  Printer,
  Receipt,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sigma,
  SlidersHorizontal,
  Undo2,
  User,
  Wallet,
  X,
} from "lucide-react";
import {
  INITIAL_EXECUTED_LOG,
  INITIAL_REFUND_REQUESTS,
  INITIAL_WALLET_WITHDRAWALS,
  type ExecutedSettlementLogItem,
  type RefundRequestRecord,
  type RefundStatusKey,
  type WalletWithdrawalRecord,
} from "./data";

type MainTabKey = "refunds" | "withdrawals" | "executed";

export function RefundRequestsView() {
  const [activeTab, setActiveTab] = useState<MainTabKey>("refunds");

  // Stateful lists so actions update UI in real time
  const [refunds, setRefunds] = useState<RefundRequestRecord[]>(
    INITIAL_REFUND_REQUESTS,
  );
  const [withdrawals, setWithdrawals] = useState<WalletWithdrawalRecord[]>(
    INITIAL_WALLET_WITHDRAWALS,
  );
  const [executedLog, setExecutedLog] = useState<ExecutedSettlementLogItem[]>(
    INITIAL_EXECUTED_LOG,
  );

  useEffect(() => {
    let active = true;
    Promise.all([financeApi.listRefunds(), financeApi.listWithdrawals()])
      .then(([refRes, wthRes]) => {
        if (!active) return;
        if (Array.isArray(refRes.items)) {
          const mappedRefs: RefundRequestRecord[] = refRes.items.map((raw) => {
            const st = String(raw.status ?? "Requested") as RefundStatusKey;
            const cons = raw.consumptionEgp != null ? Number(raw.consumptionEgp) : null;
            const refAmt = Number(raw.refundAmountEgp ?? 0);
            return {
              id: String(raw.id ?? raw._id ?? ""),
              requestNumber: String(raw.requestNumber ?? ""),
              guardianName: String(raw.guardianName ?? ""),
              guardianPhone: String(raw.guardianPhone ?? ""),
              studentName: String(raw.studentName ?? ""),
              studentCodeAndTrack: `${String(raw.studentCode ?? "")}${raw.programTitle ? ` • ${String(raw.programTitle)}` : ""}`,
              originalPaidEgp: Number(raw.originalPaidEgp ?? 0),
              consumptionEgp: cons,
              consumptionLabel: cons != null ? `${cons.toLocaleString("en-US")} EGP` : "قيد الاحتساب",
              refundAmountEgp: refAmt,
              refundAmountLabel: `${refAmt.toLocaleString("en-US")} EGP`,
              submittedDate: raw.createdAt ? new Date(String(raw.createdAt)).toLocaleDateString("ar-EG") : "",
              executionWindowLabel: String(raw.executionWindowLabel ?? "10 - 15"),
              status: st,
              monthGroup: String(raw.monthGroup ?? ""),
              bankSettlementRef: raw.bankSettlementRef ? String(raw.bankSettlementRef) : undefined,
              breakdown: {
                guardianFullName: String(raw.guardianName ?? ""),
                guardianPhoneDisplay: String(raw.guardianPhone ?? ""),
                guardianEmail: String(raw.guardianEmail ?? ""),
                linkedWalletLabel: String(raw.linkedWalletId ?? ""),
                studentFullName: String(raw.studentName ?? ""),
                programTitle: String(raw.programTitle ?? ""),
                subscriptionTypeLabel: String(raw.subscriptionTypeLabel ?? ""),
                studyStartDate: String(raw.studyStartDate ?? ""),
                originalReceiptId: String(raw.originalReceiptId ?? ""),
                originalPaymentMethod: String(raw.originalPaymentMethod || "تحويل بنكي"),
                originalPaymentDate: String(raw.originalPaymentDate ?? ""),
                totalDurationDays: Number(raw.totalDurationDays ?? 30),
                dailyRateEgp: Number(raw.dailyRateEgp ?? 0),
                consumedDays: Number(raw.consumedDays ?? 0),
                consumedPeriodNote: "",
                materialsValueEgp: Number(raw.materialsValueEgp ?? 0),
                materialsNote: "",
                payoutWindowRange: String(raw.executionWindowLabel ?? ""),
              },
            };
          });
          setRefunds(mappedRefs);
        }
        if (Array.isArray(wthRes.items)) {
          const mappedWths: WalletWithdrawalRecord[] = wthRes.items.map((raw) => ({
            id: String(raw.id ?? raw._id ?? ""),
            withdrawalNumber: String(raw.withdrawalNumber ?? ""),
            guardianName: String(raw.guardianName ?? ""),
            walletCodeAndPhone: `${String(raw.walletId ?? "")} • ${String(raw.phone ?? "")}`,
            availableBalanceEgp: Number(raw.availableBalanceEgp ?? 0),
            requestedAmountEgp: Number(raw.requestedAmountEgp ?? 0),
            bankAccountHolderName: String(raw.bankAccountHolderName ?? ""),
            isHolderMatched: Boolean(raw.isHolderMatched),
            ibanMasked: String(raw.ibanMasked ?? ""),
            requestDate: raw.createdAt ? new Date(String(raw.createdAt)).toLocaleDateString("ar-EG") : "",
            verificationStatus:
              raw.verificationStatus === "rejected_corporate_iban"
                ? "rejected_corporate_iban"
                : raw.verificationStatus === "scheduled"
                  ? "scheduled"
                  : "verified",
            verificationLabel:
              raw.verificationStatus === "rejected_corporate_iban"
                ? "مرفوض"
                : raw.verificationStatus === "executed"
                  ? "تم التنفيذ"
                  : "متحقق وجاهز",
          }));
          setWithdrawals(mappedWths);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Partial payment (<30%) exception state
  const [partialExceptionRefunded, setPartialExceptionRefunded] =
    useState(false);

  // Filters for Tab 1 (Refund Requests)
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | RefundStatusKey>(
    "ALL",
  );
  const [monthFilter, setMonthFilter] = useState("الشهر الحالي: نوفمبر 2026");

  // Export dropdown state
  const [exportOpen, setExportOpen] = useState(false);

  // Detailed Inspection & Calculation Modal state
  const [inspectedRefundId, setInspectedRefundId] = useState<string | null>(
    null,
  );

  // Bank Notice Modal for Executed items
  const [settlementNoticeRefund, setSettlementNoticeRefund] =
    useState<RefundRequestRecord | null>(null);

  // Confirmation Modal for direct refund execution
  const [confirmExecuteRefund, setConfirmExecuteRefund] =
    useState<RefundRequestRecord | null>(null);

  // Toast notification
  const [toast, setToast] = useState<{
    message: string;
    tone: "success" | "warning" | "info";
  } | null>(null);

  const showToast = (
    message: string,
    tone: "success" | "warning" | "info" = "success",
  ) => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3600);
  };

  const inspectedRefund = useMemo(() => {
    if (!inspectedRefundId) return null;
    return refunds.find((r) => r.id === inspectedRefundId) ?? null;
  }, [refunds, inspectedRefundId]);

  const filteredRefunds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return refunds.filter((item) => {
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (q) {
        const hay =
          `${item.requestNumber} ${item.guardianName} ${item.guardianPhone} ${item.studentName} ${item.studentCodeAndTrack} ${item.status}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [refunds, searchQuery, statusFilter]);

  // Handlers
  const handleImmediatePartialRefund = () => {
    if (partialExceptionRefunded) return;
    setPartialExceptionRefunded(true);
    setExecutedLog((prev) => [
      {
        id: `exec-${Date.now()}`,
        operationNumber: "PAY-8912",
        typeLabel: "رد فوري استثنائي (<30%)",
        beneficiaryName: "ولي أمر الطالب عمر سامي (STU-4411)",
        refundedAmountEgp: 600,
        originalChannelLabel: "تحويل بنكي - البنك الأهلي (****4411)",
        bankArnRef: "NBE-REF-991042",
        executedDate: "04 نوفمبر 2026",
        accountantName: "أ. كريم الشافعي",
      },
      ...prev,
    ]);
    showToast(
      "تم تنفيذ رد المبلغ الاستثنائي فوراً (600 EGP) عبر التحويل البنكي وإغلاق القيد.",
      "success",
    );
  };

  const handleScheduleRefundDecision = (refund: RefundRequestRecord) => {
    const consumedValue =
      refund.breakdown.consumedDays * refund.breakdown.dailyRateEgp +
      refund.breakdown.materialsValueEgp;
    const finalRefund = refund.originalPaidEgp - consumedValue;

    setRefunds((prev) =>
      prev.map((item) =>
        item.id === refund.id
          ? {
              ...item,
              status: "Scheduled",
              consumptionEgp: consumedValue,
              consumptionLabel: `${consumedValue.toLocaleString("en-US")} EGP`,
              refundAmountEgp: finalRefund,
              refundAmountLabel: `${finalRefund.toLocaleString("en-US")} EGP`,
              isApproximateRefund: false,
              isExecutedWindowText: false,
            }
          : item,
      ),
    );
    setInspectedRefundId(null);
    showToast(
      `تم اعتماد الحسبة المالية بنجاح للطلب ${refund.requestNumber} وجدولة التنفيذ لنافذة صرف ${refund.executionWindowLabel}.`,
      "success",
    );
  };

  const handleExecuteRefundConfirmed = (refund: RefundRequestRecord) => {
    const generatedArn = `ARN-TX-${Math.floor(100000 + Math.random() * 900000)}`;
    setRefunds((prev) =>
      prev.map((item) =>
        item.id === refund.id
          ? {
              ...item,
              status: "Executed",
              executionWindowLabel: "نُفذت في 04 نوفمبر",
              isCurrentWindow: false,
              isExecutedWindowText: true,
              bankSettlementRef: generatedArn,
            }
          : item,
      ),
    );
    setExecutedLog((prev) => [
      {
        id: `exec-${Date.now()}`,
        operationNumber: refund.requestNumber,
        typeLabel: "استرداد اشتراك",
        beneficiaryName: refund.guardianName,
        refundedAmountEgp: refund.refundAmountEgp,
        originalChannelLabel: refund.breakdown.originalPaymentMethod,
        bankArnRef: generatedArn,
        executedDate: "04 نوفمبر 2026",
        accountantName: "أ. كريم الشافعي",
      },
      ...prev,
    ]);
    setConfirmExecuteRefund(null);
    showToast(
      `تم إرسال أمر الرد بنجاح إلى البوابة البنكية للطلب ${refund.requestNumber}. رقم إشعار الحوالة: ${generatedArn}`,
      "success",
    );
  };

  const handleScheduleWithdrawal = (wth: WalletWithdrawalRecord) => {
    setWithdrawals((prev) =>
      prev.map((w) =>
        w.id === wth.id
          ? {
              ...w,
              verificationStatus: "scheduled",
              verificationLabel: "مجدول لدورة الصرف (10-15)",
            }
          : w,
      ),
    );
    showToast(
      `تم إدراج طلب السحب ${wth.withdrawalNumber} في ملف الحوالات البنكية المباشرة لفترة 10-15.`,
      "success",
    );
  };

  const handleRequestPersonalIban = (wth: WalletWithdrawalRecord) => {
    showToast(
      `تم إرسال إشعار رسمي لولي الأمر (${wth.guardianName}) لتصحيح رقم الآيبان البنكي الشخصي.`,
      "warning",
    );
  };

  return (
    <div
      className="flex flex-col w-full space-y-6 text-text-primary"
      onClick={() => {
        if (exportOpen) setExportOpen(false);
      }}
    >
      {/* Floating Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 left-6 z-[80] flex items-center gap-3 rounded-xl bg-surface-elevated border border-[color:var(--glass-border)] px-4 py-3 text-white shadow-2xl border border-white/10 animate-in fade-in slide-in-from-bottom-4 duration-200">
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
              toast.tone === "warning"
                ? "bg-danger-soft text-[#ffdad6]"
                : toast.tone === "info"
                  ? "bg-secondary-soft text-[#49ddff]"
                  : "bg-success-soft text-[#6df9bc]"
            }`}
          >
            {toast.tone === "warning" ? (
              <AlertTriangle size={16} />
            ) : toast.tone === "info" ? (
              <RefreshCw size={16} />
            ) : (
              <CheckCircle2 size={16} />
            )}
          </span>
          <span className="text-[13px] font-medium">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="mr-2 text-white/60 hover:text-white"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Breadcrumbs & Live Session Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 bg-hr-surface-container-low p-4 rounded-xl shadow-sm">
        <div className="flex items-center gap-1.5 text-[12px] font-medium text-text-secondary">
          <Landmark size={18} className="text-text-secondary" />
          <span>قسم الشؤون المالية والحسابات</span>
          <ChevronLeft size={16} className="text-text-muted" />
          <span className="text-[color:var(--accent-text)] font-bold">
            طلبات الاسترداد والسحب (Refunds &amp; Withdrawals)
          </span>
        </div>

        <div className="flex items-center gap-4 text-[11px] font-semibold flex-wrap">
          <div className="flex items-center gap-1.5 bg-hr-surface-container-low px-3 py-1.5 rounded-lg text-text-primary">
            <span className="w-2 h-2 rounded-full bg-[#00573a] animate-pulse" />
            <span>السنة المالية: 2026 / الربع الأخير</span>
          </div>
          <div className="flex items-center gap-1.5 text-text-secondary">
            <Clock size={15} />
            <span>توقيت الخادم المالي: 04 نوفمبر 2026 - 11:42 ص</span>
          </div>
        </div>
      </div>

      {/* Main Hero & Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-[28px] leading-[38px] font-bold text-text-primary">
              طلبات الاسترداد والسحب
            </h1>
            <span className="bg-[#540cd8]/10 text-[color:var(--accent-text)] px-2.5 py-0.5 rounded-full text-[11px] font-semibold">
              بوابة الاعتمادات المالية
            </span>
          </div>
          <p className="text-[14px] leading-[22px] text-text-secondary max-w-3xl">
            مراجعة طلبات استرداد الاشتراكات، وحساب مبالغ الاستهلاك والرد آلياً
            وفق السياسات المعتمدة، ومتابعة تنفيذ سحوبات أرصدة المحافظ للمغادرين
            نهائياً.
          </p>
        </div>

        {/* Quick Toolbelt */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() =>
              showToast(
                "تم تحديث القيود وحالة بوابات الدفع البنكية بنجاح.",
                "info",
              )
            }
            className="flex items-center gap-1.5 bg-hr-surface-container-low text-text-primary hover:bg-hr-surface-container px-4 py-2.5 rounded-xl text-[12px] font-medium shadow-sm transition-all"
          >
            <RefreshCw size={17} />
            <span>تحديث البيانات</span>
          </button>

          <div
            className="relative inline-block text-right"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setExportOpen((prev) => !prev)}
              className="flex items-center gap-1.5 bg-hr-surface-container-low text-text-primary hover:bg-hr-surface-container px-4 py-2.5 rounded-xl text-[12px] font-medium shadow-sm transition-all"
            >
              <Download size={17} />
              <span>تصدير كشف العمليات</span>
              <ChevronDown size={15} />
            </button>

            {exportOpen && (
              <div className="absolute left-0 mt-2 w-52 rounded-xl bg-hr-surface-container-low shadow-xl z-20 p-1.5 border border-[#e7eefe]">
                <button
                  type="button"
                  onClick={() => {
                    setExportOpen(false);
                    showToast(
                      "جاري تصدير ملف العمليات المالي بصيغة Excel (.xlsx)...",
                      "success",
                    );
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-[12px] font-medium rounded-lg hover:bg-hr-surface-container-low text-text-primary text-right"
                >
                  <FileSpreadsheet size={17} className="text-success" />
                  <span>ملف مالي Excel (.xlsx)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportOpen(false);
                    showToast(
                      "جاري تجهيز التقرير الرسمي المعتمد بصيغة PDF...",
                      "success",
                    );
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-[12px] font-medium rounded-lg hover:bg-hr-surface-container-low text-text-primary text-right"
                >
                  <FileText size={17} className="text-danger" />
                  <span>تقرير رسمي PDF معتمد</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* KPI Metrics Grid (5 Cards) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Card 1 */}
        <div className="bg-hr-surface-container-low rounded-xl p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-text-secondary">
              إجمالي طلبات الاسترداد
            </span>
            <div className="w-9 h-9 rounded-lg bg-hr-surface-container-low flex items-center justify-center text-[color:var(--accent-text)]">
              <FileText size={19} />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-1">
              <span className="text-[28px] leading-[38px] font-bold text-text-primary">
                {refunds.length}
              </span>
              <span className="text-[11px] font-semibold text-text-secondary">
                طلباً مسجلاً
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between text-[13px]">
              <span className="text-text-secondary font-medium">
                {refunds
                  .reduce((s, r) => s + r.originalPaidEgp, 0)
                  .toLocaleString("en-US")}{" "}
                EGP
              </span>
              <span className="text-[color:var(--accent-text)] font-semibold text-[11px]">
                الإجمالي
              </span>
            </div>
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-hr-surface-container-low rounded-xl p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-text-secondary">
              طلبات قيد المعالجة
            </span>
            <div className="w-9 h-9 rounded-lg bg-danger-soft flex items-center justify-center text-danger">
              <ClipboardList size={19} />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-1">
              <span className="text-[28px] leading-[38px] font-bold text-danger">
                {refunds.filter((r) => r.status !== "Executed").length}
              </span>
              <span className="text-[11px] font-semibold text-danger">
                تحتاج قراراً
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between text-[13px]">
              <span className="text-text-secondary font-medium">
                {refunds
                  .filter((r) => r.status !== "Executed")
                  .reduce((s, r) => s + r.refundAmountEgp, 0)
                  .toLocaleString("en-US")}{" "}
                EGP
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-danger font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-[#ba1a1a]" />
                قيد المراجعة
              </span>
            </div>
          </div>
        </div>

        {/* Card 3 */}
        <div className="bg-hr-surface-container-low rounded-xl p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-text-secondary">
              استردادات مكتملة منفذة
            </span>
            <div className="w-9 h-9 rounded-lg bg-success-soft flex items-center justify-center text-success">
              <BadgeCheck size={19} />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-1">
              <span className="text-[28px] leading-[38px] font-bold text-success">
                {refunds
                  .filter((r) => r.status === "Executed")
                  .reduce((s, r) => s + r.refundAmountEgp, 0)
                  .toLocaleString("en-US")}
              </span>
              <span className="text-[11px] text-success font-bold">EGP</span>
            </div>
            <div className="mt-1 flex items-center justify-between text-[13px]">
              <span className="text-text-secondary">
                {refunds.filter((r) => r.status === "Executed").length} عملية مُعادة
              </span>
              <span className="text-success text-[11px] font-semibold">
                منفذة
              </span>
            </div>
          </div>
        </div>

        {/* Card 4 */}
        <div className="bg-hr-surface-container-low rounded-xl p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-text-secondary">
              طلبات سحب المحافظ
            </span>
            <div className="w-9 h-9 rounded-lg bg-secondary-soft flex items-center justify-center text-[color:var(--teal-text)]">
              <Wallet size={19} />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-1">
              <span className="text-[28px] leading-[38px] font-bold text-text-primary">
                {withdrawals.length}
              </span>
              <span className="text-[11px] font-semibold text-text-secondary">
                طلب سحب
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between text-[13px]">
              <span className="text-text-secondary">سحوبات المحافظ</span>
              <span className="text-[color:var(--teal-text)] text-[11px] font-semibold">
                متابعة
              </span>
            </div>
          </div>
        </div>

        {/* Card 5 */}
        <div className="bg-hr-surface-container-low rounded-xl p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-text-secondary">
              إجمالي سحوبات المحافظ
            </span>
            <div className="w-9 h-9 rounded-lg bg-primary-soft flex items-center justify-center text-[color:var(--accent-text)]">
              <Banknote size={19} />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-1">
              <span className="text-[28px] leading-[38px] font-bold text-[color:var(--accent-text)]">
                {withdrawals
                  .reduce((s, w) => s + w.requestedAmountEgp, 0)
                  .toLocaleString("en-US")}
              </span>
              <span className="text-[11px] text-[color:var(--accent-text)] font-bold">EGP</span>
            </div>
            <div className="mt-1 flex items-center justify-between text-[13px]">
              <span className="text-text-secondary">تحويلات بنكية مباشرة</span>
              <span className="text-[color:var(--accent-text)] text-[11px] font-semibold">
                IBAN مؤكد
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Operational Special Banner: Partial Payment Exception (<30%) */}
      <div className="glass rounded-xl p-4 shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-danger-soft flex items-center justify-center text-danger shrink-0">
            <Asterisk size={26} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[14px] font-semibold text-danger">
                استثناء نظامي فوري: مدفوعات جزئية دون الحد الأدنى (أقل من 30%)
              </span>
              <span className="bg-[#ba1a1a] text-white text-[11px] font-semibold px-2 py-0.5 rounded-full">
                {partialExceptionRefunded
                  ? "تم الرد الفوري وإغلاق القيد"
                  : "معالجة استثنائية"}
              </span>
            </div>
            <p className="text-[14px] leading-[22px] text-text-secondary mt-1">
              تنص لائحة الأكاديمية على أن المبالغ المسددة بنسبة أقل من 30% تُرفض
              وتُرد تلقائياً إلى وسيلة الدفع الأصلية دون احتساب أي استهلاك ولا
              تضاف للمحفظة.
            </p>
            <div className="mt-2 flex items-center gap-4 text-[13px] text-text-primary flex-wrap">
              <span className="bg-hr-surface-container px-2 py-1 rounded">
                العملية: <strong>PAY-8912</strong>
              </span>
              <span>
                الطالب: <strong>عمر سامي (STU-4411)</strong>
              </span>
              <span>
                المبلغ المسدد:{" "}
                <strong className="text-danger">600 EGP</strong> من أصل 3,000
                EGP (20%)
              </span>
              <span className="text-text-secondary">
                وسيلة الدفع: تحويل بنكي - البنك الأهلي (****4411)
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {partialExceptionRefunded ? (
            <span className="inline-flex items-center gap-1.5 bg-success-soft text-success px-4 py-2.5 rounded-xl text-[12px] font-bold">
              <CheckCircle2 size={17} />
              <span>تم تنفيذ الرد المباشر (600 EGP)</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={handleImmediatePartialRefund}
              className="bg-[#ba1a1a] text-white hover:bg-[#93000a] px-4 py-2.5 rounded-xl text-[12px] font-medium shadow-sm transition-colors flex items-center gap-1.5"
            >
              <Undo2 size={17} />
              <span>تنفيذ الرد الفوري المباشر</span>
            </button>
          )}
        </div>
      </div>

      {/* Navigation Tabs Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex w-full items-center gap-2 overflow-x-auto bg-hr-surface-container-low p-1.5 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab("refunds")}
            className={`flex shrink-0 whitespace-nowrap items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-semibold transition-all ${
              activeTab === "refunds"
                ? "bg-primary-soft text-[color:var(--accent-text)] shadow-sm"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            <Receipt size={17} />
            <span>طلبات استرداد الاشتراكات (Refund Requests)</span>
            <span className="bg-[#540cd8]/15 text-[color:var(--accent-text)] text-[11px] font-bold px-2 py-0.5 rounded-full">
              {refunds.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("withdrawals")}
            className={`flex shrink-0 whitespace-nowrap items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-semibold transition-all ${
              activeTab === "withdrawals"
                ? "bg-primary-soft text-[color:var(--accent-text)] shadow-sm"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            <Wallet size={17} />
            <span>طلبات سحب أرصدة المحفظة (Wallet Withdrawals)</span>
            <span className="bg-hr-surface-container text-text-secondary text-[11px] font-bold px-2 py-0.5 rounded-full">
              {withdrawals.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("executed")}
            className={`flex shrink-0 whitespace-nowrap items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-semibold transition-all ${
              activeTab === "executed"
                ? "bg-primary-soft text-[color:var(--accent-text)] shadow-sm"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            <FolderCheck size={17} />
            <span>سجل التسويات المنفذة (Executed Log)</span>
            <span className="bg-success-soft text-success text-[11px] font-bold px-2 py-0.5 rounded-full">
              {executedLog.length}
            </span>
          </button>
        </div>
      </div>

      {/* TAB 1 CONTENT: Refund Requests */}
      {activeTab === "refunds" && (
        <div className="flex flex-col space-y-4">
          {/* Filters & Search Toolbar */}
          <div className="bg-hr-surface-container-low rounded-xl p-4 shadow-sm flex flex-col lg:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 w-full lg:w-auto flex-1 flex-wrap">
              <div className="relative w-full max-w-md">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث برقم الطلب (REF-XXXX)، اسم الطالب، ولي الأمر..."
                  className="w-full bg-hr-surface-container-low text-text-primary placeholder:text-text-muted rounded-xl px-10 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#540cd8]/20"
                />
                <Search
                  size={19}
                  className="absolute right-3 top-3 text-text-muted"
                />
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as "ALL" | RefundStatusKey)
                  }
                  className="bg-hr-surface-container-low text-text-primary font-medium text-[12px] px-3 py-2.5 rounded-xl focus:outline-none"
                >
                  <option value="ALL">جميع الحالات</option>
                  <option value="Requested">Requested - تم التقديم (1)</option>
                  <option value="Calculated">
                    Calculated - تم الحساب آلياً (1)
                  </option>
                  <option value="Scheduled">Scheduled - مجدول للصرف (2)</option>
                  <option value="Executed">Executed - تم الرد (2)</option>
                </select>

                <select
                  value={monthFilter}
                  onChange={(e) => setMonthFilter(e.target.value)}
                  className="bg-hr-surface-container-low text-text-primary font-medium text-[12px] px-3 py-2.5 rounded-xl focus:outline-none"
                >
                  <option>الشهر الحالي: نوفمبر 2026</option>
                  <option>أكتوبر 2026</option>
                  <option>سبتمبر 2026</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end lg:self-center">
              <span className="text-[13px] text-text-secondary">
                النتائج المعروضة: <strong>{filteredRefunds.length}</strong> من
                أصل <strong>28</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("ALL");
                }}
                title="إعادة ضبط الفلاتر"
                className="p-2 text-text-secondary hover:text-[color:var(--accent-text)] rounded-lg bg-hr-surface-container-low"
              >
                <SlidersHorizontal size={17} />
              </button>
            </div>
          </div>

          {/* Refunds Table Container */}
          <div className="bg-hr-surface-container-low rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right">
                <thead>
                  <tr className="bg-hr-surface-container-low text-text-secondary text-[12px]">
                    <th className="py-3.5 px-4 font-semibold">رقم الطلب</th>
                    <th className="py-3.5 px-4 font-semibold">
                      ولي الأمر والتواصل
                    </th>
                    <th className="py-3.5 px-4 font-semibold">الطالب والمسار</th>
                    <th className="py-3.5 px-4 font-semibold">
                      المدفوع الأصلي
                    </th>
                    <th className="py-3.5 px-4 font-semibold">
                      الاستهلاك المحسوب
                    </th>
                    <th className="py-3.5 px-4 font-semibold">مبلغ الاسترداد</th>
                    <th className="py-3.5 px-4 font-semibold">تاريخ التقديم</th>
                    <th className="py-3.5 px-4 font-semibold">موعد التنفيذ</th>
                    <th className="py-3.5 px-4 font-semibold">الحالة</th>
                    <th className="py-3.5 px-4 font-semibold text-center">
                      الإجراءات
                    </th>
                  </tr>
                </thead>
                <tbody className="text-text-primary text-[13px]">
                  {filteredRefunds.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-hr-surface-container-low transition-colors border-b border-[color:var(--glass-border)] last:border-b-0"
                    >
                      <td className="py-4 px-4 font-semibold text-[color:var(--accent-text)]">
                        <div className="flex items-center gap-1.5">
                          <Receipt size={15} className="shrink-0" />
                          <span>{row.requestNumber}</span>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <div className="flex flex-col">
                          <span className="text-[12px] font-semibold text-text-primary">
                            {row.guardianName}
                          </span>
                          <span className="text-[11px] text-text-secondary font-mono">
                            {row.guardianPhone}
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <div className="flex flex-col">
                          <span className="font-medium">{row.studentName}</span>
                          <span className="text-[11px] text-text-secondary">
                            {row.studentCodeAndTrack}
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-4 font-semibold text-text-primary">
                        {row.originalPaidEgp.toLocaleString("en-US")} EGP
                      </td>

                      <td className="py-4 px-4 text-text-muted">
                        {row.consumptionLabel}
                      </td>

                      <td
                        className={`py-4 px-4 font-bold text-[15px] ${
                          row.status === "Calculated"
                            ? "text-[color:var(--accent-text)]"
                            : row.status === "Scheduled"
                              ? "text-success"
                              : row.status === "Requested"
                                ? "text-text-secondary"
                                : "text-text-primary"
                        }`}
                      >
                        {row.refundAmountLabel}
                      </td>

                      <td className="py-4 px-4 text-text-secondary">
                        {row.submittedDate}
                      </td>

                      <td className="py-4 px-4">
                        {row.isCurrentWindow ? (
                          <span className="inline-flex items-center whitespace-nowrap bg-success-soft text-success px-2.5 py-1 rounded-md text-[11px] font-semibold">
                            {row.executionWindowLabel}
                          </span>
                        ) : row.isExecutedWindowText ? (
                          <span className="whitespace-nowrap text-text-secondary">
                            {row.executionWindowLabel}
                          </span>
                        ) : (
                          <span className="inline-flex items-center whitespace-nowrap bg-hr-surface-container px-2.5 py-1 rounded-md text-[11px] text-text-primary font-medium">
                            {row.executionWindowLabel}
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-4">
                        {row.status === "Calculated" && (
                          <span className="inline-flex items-center gap-1.5 bg-secondary-soft text-[#004e5d] px-2.5 py-1 rounded-full text-[11px] font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#00687a]" />
                            Calculated (تم الحساب)
                          </span>
                        )}
                        {row.status === "Scheduled" && (
                          <span className="inline-flex items-center gap-1.5 bg-primary-soft text-[color:var(--accent-text)] px-2.5 py-1 rounded-full text-[11px] font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#540cd8]" />
                            Scheduled (مجدول)
                          </span>
                        )}
                        {row.status === "Executed" && (
                          <span className="inline-flex items-center gap-1.5 bg-hr-surface-container text-text-primary px-2.5 py-1 rounded-full text-[11px] font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#00573a]" />
                            Executed (تم الرد بنجاح)
                          </span>
                        )}
                        {row.status === "Requested" && (
                          <span className="inline-flex items-center gap-1.5 bg-danger-soft text-[#93000a] px-2.5 py-1 rounded-full text-[11px] font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#ba1a1a]" />
                            Requested (جديد)
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-4 text-center">
                        {row.status === "Calculated" && (
                          <button
                            type="button"
                            onClick={() => setInspectedRefundId(row.id)}
                            className="inline-flex items-center gap-1 bg-[#540cd8] text-white hover:bg-[#6d3af0] px-3 py-1.5 rounded-lg text-[11px] font-semibold shadow-sm transition-all"
                          >
                            <Eye size={15} />
                            <span>تدقيق الحسبة</span>
                          </button>
                        )}

                        {row.status === "Scheduled" && (
                          <button
                            type="button"
                            onClick={() => setConfirmExecuteRefund(row)}
                            className="inline-flex items-center gap-1 bg-[#00573a] text-white hover:opacity-90 px-3 py-1.5 rounded-lg text-[11px] font-semibold shadow-sm transition-all"
                          >
                            <Send size={14} />
                            <span>تنفيذ الاسترداد</span>
                          </button>
                        )}

                        {row.status === "Executed" && (
                          <button
                            type="button"
                            onClick={() => setSettlementNoticeRefund(row)}
                            className="inline-flex items-center gap-1 bg-hr-surface-container-low text-text-primary hover:bg-hr-surface-container px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all"
                          >
                            <Receipt size={15} />
                            <span>إشعار الرد</span>
                          </button>
                        )}

                        {row.status === "Requested" && (
                          <button
                            type="button"
                            onClick={() => setInspectedRefundId(row.id)}
                            className="inline-flex items-center gap-1 bg-hr-surface-container-low text-[color:var(--accent-text)] hover:bg-primary-soft px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all"
                          >
                            <Calculator size={15} />
                            <span>احتساب وتدقيق</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Toolbar */}
            <div className="bg-hr-surface-container-low p-4 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-[color:var(--glass-border)]">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-text-secondary">
                <span>عرض صفحة 1 من 3</span>
                <span className="mx-1">•</span>
                <span>إجمالي 28 طلب استرداد مسجل</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled
                  className="w-8 h-8 rounded-lg bg-hr-surface-container-low text-text-secondary flex items-center justify-center opacity-50"
                >
                  <ChevronRight size={17} />
                </button>
                <button
                  type="button"
                  className="w-8 h-8 rounded-lg bg-[#540cd8] text-white font-bold text-[11px]"
                >
                  1
                </button>
                <button
                  type="button"
                  onClick={() =>
                    showToast("عرض الصفحة 2 من سجل طلبات الاسترداد", "info")
                  }
                  className="w-8 h-8 rounded-lg bg-hr-surface-container-low text-text-primary hover:bg-hr-surface-container text-[11px] font-semibold"
                >
                  2
                </button>
                <button
                  type="button"
                  onClick={() =>
                    showToast("عرض الصفحة 3 من سجل طلبات الاسترداد", "info")
                  }
                  className="w-8 h-8 rounded-lg bg-hr-surface-container-low text-text-primary hover:bg-hr-surface-container text-[11px] font-semibold"
                >
                  3
                </button>
                <button
                  type="button"
                  onClick={() =>
                    showToast("الانتقال للصفحة التالية", "info")
                  }
                  className="w-8 h-8 rounded-lg bg-hr-surface-container-low text-text-secondary flex items-center justify-center hover:bg-hr-surface-container"
                >
                  <ChevronLeft size={17} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2 CONTENT: Wallet Withdrawals */}
      {activeTab === "withdrawals" && (
        <div className="flex flex-col space-y-4">
          {/* Institutional Compliance Notice Card */}
          <div className="bg-hr-surface-container-low rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-2 text-[color:var(--accent-text)] text-[14px] font-semibold mb-2">
              <ShieldCheck size={20} />
              <span>
                ضوابط وسياسات سحب المحافظ المعتمدة من الإدارة المالية
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2 text-[13px] text-text-secondary">
              <div className="flex items-start gap-2 bg-hr-surface-container-low p-3 rounded-lg">
                <DoorOpen
                  size={18}
                  className="text-[color:var(--accent-text)] shrink-0 mt-0.5"
                />
                <span>
                  1. السحب النقدي مسموح{" "}
                  <strong>فقط عند مغادرة ولي الأمر للأكاديمية نهائياً</strong>{" "}
                  وإغلاق الملف.
                </span>
              </div>
              <div className="flex items-start gap-2 bg-hr-surface-container-low p-3 rounded-lg">
                <Ban size={18} className="text-danger shrink-0 mt-0.5" />
                <span>
                  2. <strong>يُمنع منعاً باتاً</strong> سحب الرصيد مع استمرار
                  الطلاب في مساراتهم أو تأجيل دراستهم.
                </span>
              </div>
              <div className="flex items-start gap-2 bg-hr-surface-container-low p-3 rounded-lg">
                <BadgeCheck
                  size={18}
                  className="text-success shrink-0 mt-0.5"
                />
                <span>
                  3. الحساب البنكي المحول إليه يجب أن يكون{" "}
                  <strong>مطابقاً تماماً لاسم ولي الأمر</strong> المسجل.
                </span>
              </div>
              <div className="flex items-start gap-2 bg-hr-surface-container-low p-3 rounded-lg">
                <Calendar
                  size={18}
                  className="text-[color:var(--teal-text)] shrink-0 mt-0.5"
                />
                <span>
                  4. فترة الصرف المالي محددة شهرياً بين{" "}
                  <strong>يوم 10 ويوم 15</strong> حصراً للمحافظ.
                </span>
              </div>
            </div>
          </div>

          {/* Withdrawals Table */}
          <div className="bg-hr-surface-container-low rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right">
                <thead>
                  <tr className="bg-hr-surface-container-low text-text-secondary text-[12px]">
                    <th className="py-3.5 px-4 font-semibold">رقم طلب السحب</th>
                    <th className="py-3.5 px-4 font-semibold">
                      ولي الأمر والمحفظة
                    </th>
                    <th className="py-3.5 px-4 font-semibold">الرصيد المتاح</th>
                    <th className="py-3.5 px-4 font-semibold">
                      المبلغ المطلوب (إخلاء طرف)
                    </th>
                    <th className="py-3.5 px-4 font-semibold">
                      اسم صاحب الحساب البنكي
                    </th>
                    <th className="py-3.5 px-4 font-semibold">
                      الآيبان البنكي (IBAN)
                    </th>
                    <th className="py-3.5 px-4 font-semibold">تاريخ الطلب</th>
                    <th className="py-3.5 px-4 font-semibold">حالة التحقق</th>
                    <th className="py-3.5 px-4 font-semibold text-center">
                      الإجراء المالي
                    </th>
                  </tr>
                </thead>
                <tbody className="text-text-primary text-[13px]">
                  {withdrawals.map((wth) => (
                    <tr
                      key={wth.id}
                      className="hover:bg-hr-surface-container-low transition-colors border-b border-[color:var(--glass-border)] last:border-b-0"
                    >
                      <td className="py-4 px-4 font-semibold text-[color:var(--accent-text)]">
                        {wth.withdrawalNumber}
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-text-primary">
                            {wth.guardianName}
                          </span>
                          <span className="font-mono text-[11px] text-text-muted">
                            {wth.walletCodeAndPhone}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4 font-semibold">
                        {wth.availableBalanceEgp.toLocaleString("en-US")} EGP
                      </td>
                      <td className="py-4 px-4 font-bold text-[color:var(--accent-text)] text-[15px]">
                        {wth.requestedAmountEgp.toLocaleString("en-US")} EGP
                      </td>
                      <td className="py-4 px-4">
                        {wth.isHolderMatched ? (
                          <div className="flex items-center gap-1.5 text-success">
                            <CheckCircle2 size={15} />
                            <span>{wth.bankAccountHolderName}</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-danger">
                            <AlertTriangle size={15} />
                            <span>{wth.bankAccountHolderName}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4 font-mono text-[11px]">
                        {wth.ibanMasked}
                      </td>
                      <td className="py-4 px-4 text-text-secondary">
                        {wth.requestDate}
                      </td>
                      <td className="py-4 px-4">
                        {wth.verificationStatus ===
                        "rejected_corporate_iban" ? (
                          <span className="inline-flex items-center gap-1 bg-danger-soft text-[#93000a] px-2.5 py-1 rounded-full text-[11px] font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#ba1a1a]" />
                            {wth.verificationLabel}
                          </span>
                        ) : wth.verificationStatus === "scheduled" ? (
                          <span className="inline-flex items-center gap-1 bg-primary-soft text-[color:var(--accent-text)] px-2.5 py-1 rounded-full text-[11px] font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#540cd8]" />
                            {wth.verificationLabel}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-success-soft text-success px-2.5 py-1 rounded-full text-[11px] font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#00573a]" />
                            {wth.verificationLabel}
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-center">
                        {wth.verificationStatus ===
                        "rejected_corporate_iban" ? (
                          <button
                            type="button"
                            onClick={() => handleRequestPersonalIban(wth)}
                            className="bg-hr-surface-container-low text-danger hover:bg-danger-soft px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all"
                          >
                            طلب آيبان شخصي
                          </button>
                        ) : wth.verificationStatus === "scheduled" ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-success">
                            <CheckCircle2 size={14} />
                            <span>مُدرج بملف الصرف</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleScheduleWithdrawal(wth)}
                            className="bg-[#540cd8] text-white hover:bg-[#6d3af0] px-3 py-1.5 rounded-lg text-[11px] font-semibold shadow-sm transition-all"
                          >
                            جدولة التحويل البنكي
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3 CONTENT: Executed Log */}
      {activeTab === "executed" && (
        <div className="flex flex-col space-y-4">
          <div className="bg-hr-surface-container-low rounded-xl p-4 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={21} className="text-success" />
                <span className="text-[18px] font-semibold text-text-primary">
                  سجل العمليات المنفذة بنجاح - الربع الرابع 2026
                </span>
              </div>
              <span className="text-[11px] text-text-secondary font-medium">
                مجموع المبالغ المنفذة: 111,150 EGP عبر بوابة البنك المركزي
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right text-[13px]">
                <thead>
                  <tr className="bg-hr-surface-container-low text-text-secondary text-[12px]">
                    <th className="py-3 px-4 font-semibold">رقم العملية</th>
                    <th className="py-3 px-4 font-semibold">النوع</th>
                    <th className="py-3 px-4 font-semibold">المستفيد</th>
                    <th className="py-3 px-4 font-semibold">المبلغ المُعاد</th>
                    <th className="py-3 px-4 font-semibold">
                      وسيلة الرد الأصلية
                    </th>
                    <th className="py-3 px-4 font-semibold">
                      مرجع البنك (ARN/Ref)
                    </th>
                    <th className="py-3 px-4 font-semibold">تاريخ التنفيذ</th>
                    <th className="py-3 px-4 font-semibold">المحاسب المنفذ</th>
                  </tr>
                </thead>
                <tbody>
                  {executedLog.map((log) => (
                    <tr
                      key={log.id}
                      className="hover:bg-hr-surface-container-low border-b border-[color:var(--glass-border)] last:border-b-0"
                    >
                      <td className="py-3.5 px-4 font-mono text-[color:var(--accent-text)] font-semibold">
                        {log.operationNumber}
                      </td>
                      <td className="py-3.5 px-4">{log.typeLabel}</td>
                      <td className="py-3.5 px-4 font-medium">
                        {log.beneficiaryName}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-success">
                        {log.refundedAmountEgp.toLocaleString("en-US")} EGP
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px]">
                        {log.originalChannelLabel}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-text-muted">
                        {log.bankArnRef}
                      </td>
                      <td className="py-3.5 px-4 text-text-secondary">
                        {log.executedDate}
                      </td>
                      <td className="py-3.5 px-4">{log.accountantName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* DETAILED MODAL: Inspection & Calculation Breakdown */}
      {inspectedRefund && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-surface-elevated border border-[color:var(--glass-border)]/40 backdrop-blur-sm p-4"
          onClick={() => setInspectedRefundId(null)}
        >
          <div
            className="bg-hr-surface-container-low rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-6 bg-hr-surface-container-low flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#540cd8] text-white flex items-center justify-center shadow-md shrink-0">
                  <Calculator size={21} />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-[18px] font-semibold text-text-primary">
                      تفاصيل وتدقيق طلب الاسترداد:{" "}
                      {inspectedRefund.requestNumber}
                    </h2>
                    <span className="bg-secondary-soft text-[#004e5d] px-2.5 py-0.5 rounded-full text-[11px] font-semibold">
                      {inspectedRefund.status === "Requested"
                        ? "Requested - مراجعة واحتساب آلي"
                        : "Calculated - تم الحساب آلياً"}
                    </span>
                  </div>
                  <p className="text-[13px] text-text-secondary">
                    طلب إلغاء اشتراك سنوي ومراجعة احتساب المبالغ المستردة للمسار
                    الدراسي
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectedRefundId(null)}
                className="w-9 h-9 rounded-full bg-hr-surface-container hover:bg-hr-surface-container text-text-primary flex items-center justify-center transition-all"
              >
                <X size={19} />
              </button>
            </div>

            {/* Modal Body Content */}
            <div className="p-6 space-y-6">
              {/* Top Overview: Guardian & Student Metadata */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Guardian Profile */}
                <div className="bg-hr-surface-container-low p-4 rounded-xl space-y-2">
                  <span className="text-[12px] text-[color:var(--accent-text)] font-semibold flex items-center gap-1.5">
                    <User size={17} />
                    بيانات ولي الأمر
                  </span>
                  <div className="text-[13px] space-y-1">
                    <div className="flex justify-between">
                      <span className="text-text-secondary">الاسم الكامل:</span>
                      <span className="font-semibold text-text-primary">
                        {inspectedRefund.breakdown.guardianFullName}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-secondary">رقم الهاتف:</span>
                      <span className="font-mono text-text-primary" dir="ltr">
                        {inspectedRefund.breakdown.guardianPhoneDisplay}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-secondary">البريد المسجل:</span>
                      <span className="text-text-primary">
                        {inspectedRefund.breakdown.guardianEmail}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-secondary">المحفظة المرتبطة:</span>
                      <span className="font-mono text-[color:var(--accent-text)] font-semibold">
                        {inspectedRefund.breakdown.linkedWalletLabel}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Student & Subscription Info */}
                <div className="bg-hr-surface-container-low p-4 rounded-xl space-y-2">
                  <span className="text-[12px] text-[color:var(--accent-text)] font-semibold flex items-center gap-1.5">
                    <GraduationCap size={17} />
                    بيانات الطالب والاشتراك
                  </span>
                  <div className="text-[13px] space-y-1">
                    <div className="flex justify-between">
                      <span className="text-text-secondary">اسم الطالب:</span>
                      <span className="font-semibold text-text-primary">
                        {inspectedRefund.breakdown.studentFullName}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-secondary">البرنامج / المسار:</span>
                      <span className="text-text-primary">
                        {inspectedRefund.breakdown.programTitle}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-secondary">نوع الاشتراك:</span>
                      <span className="text-text-primary">
                        {inspectedRefund.breakdown.subscriptionTypeLabel}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-secondary">
                        تاريخ بدء الدراسة:
                      </span>
                      <span className="text-text-primary">
                        {inspectedRefund.breakdown.studyStartDate}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Original Payment Details */}
              <div className="bg-hr-surface-container-low p-4 rounded-xl shadow-sm border border-[color:var(--glass-border)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[14px] font-semibold text-text-primary flex items-center gap-1.5">
                    <BadgeCheck size={19} className="text-success" />
                    تفاصيل عملية السداد الأصلية
                  </span>
                  <span className="text-[11px] text-success bg-success-soft px-2 py-0.5 rounded font-semibold">
                    مؤكدة بنكياً
                  </span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-[13px] pt-2">
                  <div>
                    <span className="text-text-secondary block text-[11px]">
                      رقم إيصال الدفع
                    </span>
                    <span className="font-mono font-bold text-text-primary">
                      {inspectedRefund.breakdown.originalReceiptId}
                    </span>
                  </div>
                  <div>
                    <span className="text-text-secondary block text-[11px]">
                      المبلغ المدفوع فعلياً
                    </span>
                    <span className="font-bold text-text-primary text-[15px]">
                      {inspectedRefund.originalPaidEgp.toLocaleString("en-US")}{" "}
                      EGP
                    </span>
                  </div>
                  <div>
                    <span className="text-text-secondary block text-[11px]">
                      طريقة الدفع الأصلية
                    </span>
                    <span className="font-medium text-text-primary">
                      {inspectedRefund.breakdown.originalPaymentMethod}
                    </span>
                  </div>
                  <div>
                    <span className="text-text-secondary block text-[11px]">
                      تاريخ عملية الدفع
                    </span>
                    <span className="text-text-primary">
                      {inspectedRefund.breakdown.originalPaymentDate}
                    </span>
                  </div>
                </div>
              </div>

              {/* Visual Mathematical Breakdown */}
              {(() => {
                const b = inspectedRefund.breakdown;
                const daysConsumption = b.consumedDays * b.dailyRateEgp;
                const totalConsumption = daysConsumption + b.materialsValueEgp;
                const netRefund =
                  inspectedRefund.originalPaidEgp - totalConsumption;

                return (
                  <div className="bg-hr-surface-container-low p-4 rounded-xl space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <Sigma size={21} className="text-[color:var(--accent-text)]" />
                        <span className="text-[18px] font-semibold text-text-primary">
                          معادلة حساب الاسترداد النظامية الآلية
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-[color:var(--accent-text)] bg-primary-soft px-2.5 py-1 rounded-full">
                        نظامية 100% غير قابلة للتعديل اليدوي
                      </span>
                    </div>

                    {/* Formula Steps Matrix */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="bg-hr-surface-container-low p-4 rounded-xl shadow-sm">
                        <span className="text-[11px] text-text-secondary font-medium">
                          1. إجمالي مدة الاشتراك
                        </span>
                        <div className="text-[22px] font-semibold text-text-primary mt-1">
                          {b.totalDurationDays} يوماً
                        </div>
                        <p className="text-[13px] text-text-secondary mt-1">
                          القيمة اليومية:{" "}
                          <strong>{b.dailyRateEgp.toFixed(2)} EGP / يوم</strong>{" "}
                          ({inspectedRefund.originalPaidEgp.toLocaleString("en-US")}{" "}
                          ÷ {b.totalDurationDays})
                        </p>
                      </div>

                      <div className="bg-hr-surface-container-low p-4 rounded-xl shadow-sm">
                        <span className="text-[11px] text-text-secondary font-medium">
                          2. الأيام المستهلكة الفعلية
                        </span>
                        <div className="text-[22px] font-semibold text-danger mt-1">
                          {b.consumedDays} يوماً
                        </div>
                        <p className="text-[13px] text-text-secondary mt-1">
                          {b.consumedPeriodNote}
                        </p>
                      </div>

                      <div className="bg-hr-surface-container-low p-4 rounded-xl shadow-sm">
                        <span className="text-[11px] text-text-secondary font-medium">
                          3. قيمة المواد المستلمة
                        </span>
                        <div className="text-[22px] font-semibold text-text-primary mt-1">
                          {b.materialsValueEgp.toLocaleString("en-US")} EGP
                        </div>
                        <p className="text-[13px] text-text-secondary mt-1">
                          {b.materialsNote}
                        </p>
                      </div>
                    </div>

                    {/* Formula Calculation Box */}
                    <div className="bg-hr-surface-container-low p-4 rounded-xl shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="text-[12px] font-medium text-text-secondary">
                          المعادلة التفصيلية المطبقة:
                        </div>
                        <div
                          className="font-mono text-[14px] text-text-primary font-semibold text-right"
                          dir="ltr"
                        >
                          {`Refund = Paid [${inspectedRefund.originalPaidEgp.toLocaleString("en-US")}] - ( [${b.consumedDays} days × ${b.dailyRateEgp.toFixed(2)} EGP] + Materials [${b.materialsValueEgp}] )`}
                        </div>
                        <p className="text-[13px] text-success font-medium">
                          قيمة الاستهلاك الإجمالي ={" "}
                          {daysConsumption.toLocaleString("en-US")} +{" "}
                          {b.materialsValueEgp.toLocaleString("en-US")} ={" "}
                          {totalConsumption.toLocaleString("en-US")} EGP | لا
                          توجد أي رسوم إدارية إضافية مقتطعة.
                        </p>
                      </div>

                      <div className="bg-[#540cd8]/5 p-4 rounded-xl text-center md:text-left flex flex-col justify-center min-w-[200px]">
                        <span className="text-[11px] text-[color:var(--accent-text)] font-bold">
                          المبلغ النهائي المستحق للاسترداد:
                        </span>
                        <span className="text-[28px] leading-[38px] text-[color:var(--accent-text)] font-black mt-0.5">
                          {netRefund.toLocaleString("en-US")} EGP
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* System Execution Controls & Destination */}
              <div className="bg-hr-surface-container-low p-4 rounded-xl shadow-sm border border-[color:var(--glass-border)] space-y-2">
                <span className="text-[14px] font-semibold text-text-primary flex items-center gap-1.5">
                  <CreditCard size={19} className="text-[color:var(--accent-text)]" />
                  ضوابط وقناة تنفيذ الاسترداد
                </span>
                <div className="space-y-1.5 text-[13px] text-text-secondary">
                  <p className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#540cd8] shrink-0" />
                    <span>
                      <strong>وجهة التحويل:</strong> حصراً إلى وسيلة الدفع
                      الأصلية:{" "}
                      <strong>
                        {inspectedRefund.breakdown.originalPaymentMethod}
                      </strong>{" "}
                      عملاً بقوانين مكافحة غسيل الأموال ومنع تسييل البطاقات.
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#540cd8] shrink-0" />
                    <span>
                      <strong>فترة الصرف النظامية:</strong> تبدأ النافذة من{" "}
                      <strong>
                        {inspectedRefund.breakdown.payoutWindowRange}
                      </strong>
                      .
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#ba1a1a] shrink-0" />
                    <span>
                      <strong>الأثر الأكاديمي:</strong> عند الاعتماد، يتم
                      تلقائياً إلغاء تسجيل الطالب من كافة القاعات الافتراضية
                      وحرمانه من شهادة المسار.
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {/* Modal Footer Action Buttons */}
            <div className="p-6 bg-hr-surface-container-low flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-1.5 bg-hr-surface-container-low text-text-primary hover:bg-hr-surface-container px-4 py-2.5 rounded-xl text-[12px] font-medium shadow-sm transition-all"
              >
                <Printer size={17} />
                <span>طباعة كشف التسوية المالي</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInspectedRefundId(null)}
                  className="bg-hr-surface-container hover:bg-hr-surface-container text-text-primary px-4 py-2.5 rounded-xl text-[12px] font-medium transition-all"
                >
                  إغلاق
                </button>
                <button
                  type="button"
                  onClick={() => handleScheduleRefundDecision(inspectedRefund)}
                  className="bg-gradient-to-r from-[#540cd8] to-[#6d3af0] text-white hover:opacity-95 px-6 py-2.5 rounded-xl text-[14px] font-semibold shadow-md transition-all flex items-center gap-2"
                >
                  <CalendarCheck2 size={18} />
                  <span>اعتماد الحسبة وجدولة الصرف (Scheduled)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Scheduled Refund Execution */}
      {confirmExecuteRefund && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-surface-elevated border border-[color:var(--glass-border)]/40 backdrop-blur-sm p-4"
          onClick={() => setConfirmExecuteRefund(null)}
        >
          <div
            className="bg-hr-surface-container-low rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-success-soft text-success flex items-center justify-center">
                <Send size={21} />
              </div>
              <div>
                <h3 className="text-[17px] font-bold text-text-primary">
                  تأكيد تنفيذ الاسترداد المالي المباشر
                </h3>
                <p className="text-[12px] text-text-secondary">
                  الطلب رقم {confirmExecuteRefund.requestNumber}
                </p>
              </div>
            </div>

            <p className="text-[13px] leading-[21px] text-text-secondary bg-hr-surface-container-low p-3.5 rounded-xl">
              هل أنت متأكد من تنفيذ الاسترداد المالي المباشر للطلب{" "}
              <strong className="text-text-primary">
                {confirmExecuteRefund.requestNumber}
              </strong>{" "}
              بمبلغ{" "}
              <strong className="text-success">
                {confirmExecuteRefund.refundAmountLabel}
              </strong>{" "}
              إلى وسيلة الدفع الأصلية (
              {confirmExecuteRefund.breakdown.originalPaymentMethod})؟
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmExecuteRefund(null)}
                className="px-4 py-2 rounded-xl bg-hr-surface-container-low text-text-primary text-[12px] font-medium hover:bg-hr-surface-container"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() =>
                  handleExecuteRefundConfirmed(confirmExecuteRefund)
                }
                className="px-5 py-2 rounded-xl bg-[#00573a] text-white text-[12px] font-semibold hover:opacity-90 flex items-center gap-1.5"
              >
                <CheckCircle2 size={16} />
                <span>تأكيد وإرسال للبوابة البنكية</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bank Settlement Notice Modal for Executed Refunds */}
      {settlementNoticeRefund && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-surface-elevated border border-[color:var(--glass-border)]/40 backdrop-blur-sm p-4"
          onClick={() => setSettlementNoticeRefund(null)}
        >
          <div
            className="bg-hr-surface-container-low rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-primary-soft text-[color:var(--accent-text)] flex items-center justify-center">
                  <Receipt size={20} />
                </div>
                <div>
                  <h3 className="text-[16px] font-bold text-text-primary">
                    إشعار التسوية البنكي المعتمد
                  </h3>
                  <span className="text-[11px] text-success font-semibold">
                    تم الرد بنجاح عبر البوابة المصرفية
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSettlementNoticeRefund(null)}
                className="w-8 h-8 rounded-full bg-hr-surface-container-low flex items-center justify-center text-text-secondary"
              >
                <X size={16} />
              </button>
            </div>

            <div className="bg-hr-surface-container-low rounded-xl p-4 space-y-2.5 text-[13px]">
              <div className="flex justify-between">
                <span className="text-text-secondary">رقم عملية الاسترداد:</span>
                <span className="font-mono font-bold text-[color:var(--accent-text)]">
                  {settlementNoticeRefund.requestNumber}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">المستفيد (ولي الأمر):</span>
                <span className="font-semibold text-text-primary">
                  {settlementNoticeRefund.guardianName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">المبلغ المُعاد:</span>
                <span className="font-bold text-success">
                  {settlementNoticeRefund.refundAmountLabel}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">وسيلة الرد الأصلية:</span>
                <span className="font-mono text-text-primary">
                  {settlementNoticeRefund.breakdown.originalPaymentMethod}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">رمز الحوالة (ARN/Ref):</span>
                <span className="font-mono font-semibold text-text-primary">
                  {settlementNoticeRefund.bankSettlementRef ??
                    "BNK-EG-99812 / ARN-992182019"}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-hr-surface-container-low text-text-primary text-[12px] font-medium hover:bg-hr-surface-container flex items-center gap-1.5"
              >
                <Printer size={15} />
                <span>طباعة الإشعار</span>
              </button>
              <button
                type="button"
                onClick={() => setSettlementNoticeRefund(null)}
                className="px-5 py-2 rounded-xl bg-[#540cd8] text-white text-[12px] font-semibold"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
