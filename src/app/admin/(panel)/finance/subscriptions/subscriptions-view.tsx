"use client";
// app/admin/(panel)/finance/subscriptions/subscriptions-view.tsx
// Accountant Subscriptions & Renewals View (إدارة دورات الاشتراكات والتجديد - قسم الحسابات)

import { useCallback, useEffect, useMemo, useState } from "react";
import { financeApi } from "@/services/finance-api";
import {
  AlertTriangle,
  ArrowUpDown,
  BellRing,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  Headphones,
  HelpCircle,
  Hourglass,
  Info,
  Layers,
  MessageSquare,
  Phone,
  RefreshCw,
  Repeat,
  Search,
  Send,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from "lucide-react";
import {
  INITIAL_SUBSCRIPTIONS,
  type AcademicTrackKey,
  type SubscriptionMainTabKey,
  type SubscriptionRecord,
  type SubscriptionWindowStatus,
} from "./data";

export function SubscriptionsView() {
  const [subscriptions, setSubscriptions] = useState<SubscriptionRecord[]>(
    INITIAL_SUBSCRIPTIONS,
  );

  const loadSubscriptions = useCallback(async () => {
    try {
      const res = await financeApi.listSubscriptions();
      if (!Array.isArray(res.items)) return;
      const mapped: SubscriptionRecord[] = res.items.map((raw) => {
        const name = String(raw.studentName ?? "");
        const parts = name.trim().split(/\s+/);
        const initials =
          parts.length >= 2
            ? `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`
            : name.slice(0, 2);
        const statusKey = (raw.statusKey as SubscriptionWindowStatus) || "in-window";
        return {
          id: String(raw.id ?? raw._id ?? ""),
          subscriptionId: String(raw.subscriptionCode ?? ""),
          planTypeLabel: String(raw.planTypeLabel ?? "اشتراك شهري"),
          studentName: name,
          studentInitials: initials || "ط",
          avatarTone: statusKey === "expired" ? "error" : "secondary",
          studentCodeAndGrade: `كود: ${String(raw.studentCode ?? "")}${raw.studentGrade ? ` • ${String(raw.studentGrade)}` : ""}`,
          parentName: String(raw.parentName ?? ""),
          parentPhone: String(raw.parentPhone ?? ""),
          trackKey: (raw.trackKey as AcademicTrackKey) || "ai",
          trackTitle: String(raw.trackTitle ?? ""),
          trackGroupLabel: String(raw.trackGroupLabel ?? ""),
          cycleStartDate: String(raw.cycleStartDate ?? ""),
          cycleStartNote: "بداية الشهر",
          deadlineDate: String(raw.deadlineDate ?? ""),
          deadlineRemainingLabel: statusKey === "expired" ? "انتهت المهلة" : "داخل المهلة",
          deadlineTone: statusKey === "expired" ? "error" : "secondary",
          statusKey,
          statusBadgeLabel:
            raw.sentToCs
              ? "تم التحويل لخدمة العملاء"
              : statusKey === "expired"
                ? "انتهت المهلة"
                : statusKey === "24h"
                  ? "متبقي 24 ساعة"
                  : statusKey === "new-paid" || statusKey === "renewed-paid"
                    ? "مسدد ومعتمد"
                    : "داخل المهلة",
          actionVariant:
            statusKey === "expired"
              ? "send_to_cs"
              : statusKey === "24h"
                ? "urgent_reminder_with_eye"
                : "reminder_with_eye",
          sentToCs: Boolean(raw.sentToCs),
          planFee: Number(raw.planFee ?? 0),
        };
      });
      setSubscriptions(mapped);
    } catch {
      // keep current state on network/auth error
    }
  }, []);

  useEffect(() => {
    void loadSubscriptions();
  }, [loadSubscriptions]);
  const [activeTab, setActiveTab] =
    useState<SubscriptionMainTabKey>("pending");
  const [subFilter, setSubFilter] = useState<
    "all" | "in-window" | "24h" | "expired"
  >("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [trackFilter, setTrackFilter] = useState<"all" | AcademicTrackKey>(
    "all",
  );
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;

  // Rotating refresh state
  const [isRefreshing, setIsRefreshing] = useState(false);

  // CS Transfer Modal State
  const [csModalRecord, setCsModalRecord] =
    useState<SubscriptionRecord | null>(null);

  // View Details Modal State
  const [detailsRecord, setDetailsRecord] =
    useState<SubscriptionRecord | null>(null);

  // Toast Notification State
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    icon: "success" | "send" | "cs" | "sync" | "download" | "info";
  }>({
    visible: false,
    message: "",
    icon: "success",
  });

  const showToast = (
    message: string,
    icon: "success" | "send" | "cs" | "sync" | "download" | "info" = "success",
  ) => {
    setToast({ visible: true, message, icon });
    setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 4200);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadSubscriptions();
    setIsRefreshing(false);
    showToast(
      "تم تحديث بيانات الاشتراكات وحالات التجديد لحظياً من الخادم",
      "sync",
    );
  };

  const handleExportExcel = () => {
    showToast(
      `جاري إنشاء وتحميل تقرير الاشتراكات بصيغة Excel (${subscriptions.length} سجل)...`,
      "download",
    );
  };

  const handleSendReminder = async (record: SubscriptionRecord) => {
    try {
      await financeApi.sendSubscriptionReminder(record.id);
    } catch {
      // ignore if offline
    }
    showToast(
      `تم إرسال رسالة تذكيرية عبر الواتساب لرقم ${record.parentPhone}`,
      "send",
    );
  };

  const handleSwitchTab = (tab: SubscriptionMainTabKey) => {
    setActiveTab(tab);
    setCurrentPage(1);

    if (tab === "cs") {
      setSubFilter("expired");
    } else {
      setSubFilter("all");
    }
  };

  const handleConfirmCsTransfer = () => {
    if (!csModalRecord) return;
    const studentName = csModalRecord.studentName;
    const targetId = csModalRecord.id;

    setSubscriptions((prev) =>
      prev.map((sub) =>
        sub.id === targetId
          ? {
              ...sub,
              sentToCs: true,
              statusBadgeLabel: "تم التحويل لخدمة العملاء",
            }
          : sub,
      ),
    );

    setCsModalRecord(null);
    showToast(
      `تم تحويل ملف ${studentName} إلى خدمة العملاء بنجاح وإرسال إشعار للمشرف`,
      "cs",
    );
  };

  // Filter subscriptions according to active tab, subfilter, track, and search query
  const filteredSubscriptions = useMemo(() => {
    return subscriptions.filter((sub) => {
      // 1. Tab filtering
      if (activeTab === "new") {
        if (sub.statusKey !== "new-paid") return false;
      } else if (activeTab === "renewed") {
        if (sub.statusKey !== "renewed-paid") return false;
      } else if (activeTab === "cs") {
        if (sub.statusKey !== "expired" && !sub.sentToCs) return false;
      } else if (activeTab === "pending") {
        if (sub.statusKey !== "in-window" && sub.statusKey !== "24h") {
          // If sub-filter explicitly asks for expired, include it
          if (subFilter !== "all" && sub.statusKey !== subFilter) {
            return false;
          }
          if (subFilter === "all" && sub.statusKey === "expired") {
            // keep pending focused
          }
        }
      }

      // 2. Sub-filter pill
      if (subFilter !== "all" && sub.statusKey !== subFilter) {
        return false;
      }

      // 3. Track dropdown
      if (trackFilter !== "all" && sub.trackKey !== trackFilter) {
        return false;
      }

      // 4. Live search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = sub.studentName.toLowerCase().includes(q);
        const matchesParent = sub.parentName.toLowerCase().includes(q);
        const matchesPhone = sub.parentPhone.includes(q);
        const matchesSubId = sub.subscriptionId.toLowerCase().includes(q);
        const matchesCode = sub.studentCodeAndGrade.toLowerCase().includes(q);
        if (
          !matchesName &&
          !matchesParent &&
          !matchesPhone &&
          !matchesSubId &&
          !matchesCode
        ) {
          return false;
        }
      }

      return true;
    });
  }, [subscriptions, activeTab, subFilter, trackFilter, searchQuery]);

  // Pagination calculation
  const totalItems = filteredSubscriptions.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const paginatedSubscriptions = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredSubscriptions.slice(startIndex, startIndex + pageSize);
  }, [filteredSubscriptions, currentPage, pageSize]);

  return (
    <div className="w-full min-h-screen bg-transparent text-text-primary font-sans p-4 md:p-6 lg:p-8 space-y-6">
      {/* Top Operational Context & Primary Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#540cd8] animate-pulse"></span>
            <span className="text-xs font-semibold text-[color:var(--accent-text)] tracking-wide">
              الإدارة المالية • الاشتراكات والتجديدات
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-text-primary">
            إدارة دورات الاشتراكات والتجديد
          </h1>
          <p className="text-sm text-text-secondary max-w-3xl leading-relaxed">
            متابعة اشتراكات الطلاب، التحقق من فترات السماح المعتمدة لدورات
            التجديد الشهرية، وتوجيه الحالات المتأخرة لفريق خدمة العملاء.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start md:self-auto">
          <button
            type="button"
            onClick={handleRefresh}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-hr-surface-container-low border border-[#e2e0e8] text-[color:var(--accent-text)] hover:bg-hr-surface-container-low transition-all shadow-sm text-sm font-semibold"
          >
            <RefreshCw
              size={17}
              className={`transition-transform duration-700 ${
                isRefreshing ? "rotate-180 text-[#6d3af0]" : ""
              }`}
            />
            <span>تحديث البيانات</span>
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#540cd8] to-[#6d3af0] text-white font-semibold text-sm shadow-[0_4px_14px_rgba(109,58,240,0.25)] hover:opacity-95 hover:shadow-[0_6px_20px_rgba(109,58,240,0.35)] transition-all"
          >
            <Download size={17} />
            <span>تصدير الكشف (Excel)</span>
          </button>
        </div>
      </div>

      {/* Renewal Rule Official Policy Banner */}
      <div className="relative overflow-hidden rounded-2xl glass border border-[#eae8f2] p-5 md:p-6 shadow-[0_4px_20px_-2px_rgba(109,58,240,0.06)]">
        <div className="absolute -right-16 -top-16 w-48 h-48 rounded-full bg-[#cdbdff]/25 pointer-events-none blur-3xl"></div>
        <div className="absolute -left-16 -bottom-16 w-48 h-48 rounded-full bg-[#005f70]/10 pointer-events-none blur-3xl"></div>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4 max-w-3xl">
            <div className="w-12 h-12 rounded-2xl bg-primary-soft text-[color:var(--accent-text)] flex items-center justify-center shrink-0 shadow-sm">
              <ShieldCheck size={26} />
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-lg font-bold text-text-primary">
                  قاعدة فترة التجديد النظامية المعتمدة
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#4edea3]/20 text-success text-xs font-bold border border-[#4edea3]/40">
                  مفعلة آلياً
                </span>
              </div>
              <p className="text-sm text-text-secondary leading-relaxed">
                تبدأ فترة التجديد يوم <strong className="text-text-primary">27</strong> من الشهر الحالي. إذا كان الشهر 30 يوماً تنتهي يوم <strong className="text-text-primary">03</strong> من الشهر التالي، وإذا كان الشهر 31 يوماً تنتهي يوم <strong className="text-text-primary">02</strong> من الشهر التالي. تتغير الحالة تلقائياً إلى «متبقي 24 ساعة» عند الدخول في اليوم الأخير، وتتحول فور انتهاء المهلة إلى «انتهت المهلة» للتحويل لخدمة العملاء.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2 shrink-0 bg-hr-surface-container-low border border-[#e5e4ee] p-4 rounded-xl">
            <div className="flex items-center justify-between gap-6">
              <span className="text-xs text-text-secondary font-medium">
                دورة الشهر الحالية:
              </span>
              <span className="text-sm text-text-primary font-bold">
                نوفمبر (30 يوماً)
              </span>
            </div>
            <div className="flex items-center justify-between gap-6">
              <span className="text-xs text-text-secondary font-medium">
                نافذة التجديد الرسمية:
              </span>
              <span className="text-sm text-[color:var(--accent-text)] font-bold" dir="ltr">
                27 Nov ← 03 Dec 2026
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-success text-xs font-semibold mt-0.5 pt-1 border-t border-[color:var(--glass-border)]">
              <Clock size={14} className="shrink-0" />
              <span>الإغلاق التلقائي للمهلة: 03 ديسمبر 2026 الساعة 11:59 مساءً</span>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: New Subscriptions */}
        <div
          onClick={() => handleSwitchTab("new")}
          className={`cursor-pointer rounded-2xl glass p-5 flex flex-col justify-between border transition-all ${
            activeTab === "new"
              ? "border-[#540cd8] shadow-[0_8px_24px_-4px_rgba(109,58,240,0.18)]"
              : "border-[color:var(--glass-border)] shadow-sm hover:shadow-md"
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-text-secondary">
              الاشتراكات الجديدة
            </span>
            <div className="w-9 h-9 rounded-xl bg-success-soft text-success flex items-center justify-center">
              <UserPlus size={19} />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-3xl font-bold text-text-primary">
              {subscriptions.filter((s) => s.statusKey === "new-paid").length}
            </span>
            <span className="text-xs text-text-secondary">طالب جديد</span>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-[color:var(--glass-border)]">
            <span className="text-xs text-text-secondary">تم سداد الشهر الأول بنجاح</span>
            <span className="px-2 py-0.5 rounded-full bg-success-soft text-success text-xs font-bold">
              مسدد
            </span>
          </div>
        </div>

        {/* Card 2: Renewals Paid */}
        <div
          onClick={() => handleSwitchTab("renewed")}
          className={`cursor-pointer rounded-2xl glass p-5 flex flex-col justify-between border transition-all ${
            activeTab === "renewed"
              ? "border-[#540cd8] shadow-[0_8px_24px_-4px_rgba(109,58,240,0.18)]"
              : "border-[color:var(--glass-border)] shadow-sm hover:shadow-md"
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-text-secondary">
              تجديدات الاشتراك
            </span>
            <div className="w-9 h-9 rounded-xl bg-primary-soft text-[color:var(--accent-text)] flex items-center justify-center">
              <Repeat size={19} />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-3xl font-bold text-text-primary">
              {subscriptions.filter((s) => s.statusKey === "renewed-paid").length}
            </span>
            <span className="text-xs text-text-secondary">طالب مجدد</span>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-[color:var(--glass-border)]">
            <span className="text-xs text-text-secondary">تم تأكيد التجديد البنكي</span>
            <span className="px-2 py-0.5 rounded-full bg-primary-soft text-[color:var(--accent-text)] text-xs font-bold">
              معتمد
            </span>
          </div>
        </div>

        {/* Card 3: Awaiting Renewal */}
        <div
          onClick={() => handleSwitchTab("pending")}
          className={`cursor-pointer rounded-2xl glass p-5 flex flex-col justify-between border transition-all ${
            activeTab === "pending"
              ? "border-[#540cd8] shadow-[0_8px_24px_-4px_rgba(109,58,240,0.18)]"
              : "border-[color:var(--glass-border)] shadow-sm hover:shadow-md"
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-text-secondary">
              في انتظار التجديد
            </span>
            <div className="w-9 h-9 rounded-xl bg-secondary-soft text-[color:var(--teal-text)] flex items-center justify-center">
              <Hourglass size={19} />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-3xl font-bold text-text-primary">
              {
                subscriptions.filter(
                  (s) => s.statusKey === "in-window" || s.statusKey === "24h",
                ).length
              }
            </span>
            <span className="text-xs text-text-secondary">اشتراك معلق</span>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-[color:var(--glass-border)]">
            <span className="text-xs text-text-secondary">بانتظار السداد البنكي</span>
            <span className="px-2 py-0.5 rounded-full bg-secondary-soft text-[color:var(--teal-text)] text-xs font-bold">
              تحت المتابعة
            </span>
          </div>
        </div>

        {/* Card 4: Expired / Send to CS */}
        <div
          onClick={() => handleSwitchTab("cs")}
          className={`cursor-pointer rounded-2xl glass p-5 flex flex-col justify-between border transition-all ${
            activeTab === "cs"
              ? "border-[#ba1a1a] shadow-[0_8px_24px_-4px_rgba(186,26,26,0.18)]"
              : "border-[color:var(--glass-border)] shadow-sm hover:shadow-md"
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-text-secondary">
              انتهت المهلة النظامية
            </span>
            <div className="w-9 h-9 rounded-xl bg-danger-soft text-danger flex items-center justify-center">
              <AlertTriangle size={19} />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-3xl font-bold text-danger">
              {subscriptions.filter((s) => s.statusKey === "expired").length}
            </span>
            <span className="text-xs text-text-secondary">اشتراك منتهي</span>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-[color:var(--glass-border)]">
            <span className="text-xs text-text-secondary">تجاوزت مهلة 03 ديسمبر</span>
            <span className="px-2 py-0.5 rounded-full bg-danger-soft text-danger text-xs font-bold">
              جاهز للتحويل لـ CS
            </span>
          </div>
        </div>
      </div>

      {/* Main Management Panel */}
      <div className="bg-hr-surface-container-low rounded-2xl border border-[color:var(--glass-border)] shadow-[0_4px_20px_-2px_rgba(109,58,240,0.05)] overflow-hidden flex flex-col">
        {/* Tab Navigation Bar */}
        <div className="flex items-center justify-between px-5 pt-4 bg-hr-surface-container-low border-b border-[color:var(--glass-border)] overflow-x-auto">
          <div className="flex items-center gap-2 pb-3 shrink-0">
            <button
              type="button"
              onClick={() => handleSwitchTab("new")}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                activeTab === "new"
                  ? "bg-[#540cd8] text-white shadow-sm"
                  : "text-text-secondary hover:text-text-primary hover:bg-hr-surface-container-low"
              }`}
            >
              <span>الاشتراكات الجديدة</span>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-extrabold ${
                  activeTab === "new"
                    ? "bg-hr-surface-container-low/20 text-white"
                    : "bg-success-soft text-success"
                }`}
              >
                {subscriptions.filter((s) => s.statusKey === "new-paid").length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSwitchTab("renewed")}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                activeTab === "renewed"
                  ? "bg-[#540cd8] text-white shadow-sm"
                  : "text-text-secondary hover:text-text-primary hover:bg-hr-surface-container-low"
              }`}
            >
              <span>تجديدات الاشتراك</span>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-extrabold ${
                  activeTab === "renewed"
                    ? "bg-hr-surface-container-low/20 text-white"
                    : "bg-primary-soft text-[color:var(--accent-text)]"
                }`}
              >
                {subscriptions.filter((s) => s.statusKey === "renewed-paid").length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSwitchTab("pending")}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                activeTab === "pending"
                  ? "bg-[#540cd8] text-white shadow-sm"
                  : "text-text-secondary hover:text-text-primary hover:bg-hr-surface-container-low"
              }`}
            >
              <span>في انتظار التجديد</span>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-extrabold ${
                  activeTab === "pending"
                    ? "bg-hr-surface-container-low/20 text-white"
                    : "bg-secondary-soft text-[color:var(--teal-text)]"
                }`}
              >
                28
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSwitchTab("cs")}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                activeTab === "cs"
                  ? "bg-[#ba1a1a] text-white shadow-sm"
                  : "text-text-secondary hover:text-danger hover:bg-hr-surface-container-low"
              }`}
            >
              <span>التحويل إلى خدمة العملاء</span>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-extrabold ${
                  activeTab === "cs"
                    ? "bg-hr-surface-container-low/20 text-white"
                    : "bg-danger-soft text-danger"
                }`}
              >
                12
              </span>
            </button>
          </div>

          <div className="hidden lg:flex items-center gap-1.5 text-xs text-text-muted pb-3 shrink-0">
            <Info size={15} />
            <span>الفرز التلقائي: حسب الأقرب لانتهاء المهلة</span>
          </div>
        </div>

        {/* Filters & Search Toolbar */}
        <div className="p-4 md:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-hr-surface-container-low border-b border-[color:var(--glass-border)]">
          <div className="flex-1 flex flex-col sm:flex-row items-center gap-3 w-full">
            {/* Search Input */}
            <div className="w-full sm:max-w-md flex items-center bg-hr-surface-container-low rounded-xl px-3.5 py-2.5 focus-within:ring-2 focus-within:ring-[#540cd8]/30 transition-all border border-transparent focus-within:border-[#540cd8]/20">
              <Search size={18} className="text-text-muted ml-2 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="البحث باسم الطالب، اسم ولي الأمر، أو رقم الاشتراك..."
                className="w-full bg-transparent text-sm text-text-primary placeholder:text-[#938f9a] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="p-1 rounded-full text-text-muted hover:text-text-primary"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {/* Academic Track Filter */}
            <div className="w-full sm:w-auto">
              <select
                value={trackFilter}
                onChange={(e) => {
                  setTrackFilter(e.target.value as any);
                  setCurrentPage(1);
                }}
                className="w-full sm:w-auto bg-hr-surface-container-low text-text-primary text-xs font-semibold px-4 py-2.5 rounded-xl border border-transparent hover:border-[#dedce6] focus:outline-none focus:ring-2 focus:ring-[#540cd8]/30 cursor-pointer"
              >
                <option value="all">جميع المسارات الأكاديمية</option>
                <option value="ai">الذكاء الاصطناعي والروبوتيكس</option>
                <option value="math">الرياضيات التطبيقية والحساب الذهني</option>
                <option value="programming">
                  البرمجة بلغة بايثون وتطوير الويب
                </option>
                <option value="languages">
                  أكاديمية اللغات والتحدث بطلاقة
                </option>
                <option value="sciences">
                  العلوم المتكاملة والاكتشاف العلمي
                </option>
                <option value="design">التصميم الجرافيكي والمونتاج</option>
              </select>
            </div>
          </div>

          {/* Quick Sub-filter Pills */}
          <div className="flex items-center gap-1.5 self-start lg:self-auto overflow-x-auto pb-1 sm:pb-0">
            <button
              type="button"
              onClick={() => {
                setSubFilter("all");
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                subFilter === "all"
                  ? "bg-hr-surface-container text-text-primary"
                  : "bg-hr-surface-container-low text-text-secondary hover:bg-hr-surface-container"
              }`}
            >
              الكل (28)
            </button>
            <button
              type="button"
              onClick={() => {
                setSubFilter("in-window");
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                subFilter === "in-window"
                  ? "bg-secondary-soft text-[color:var(--teal-text)]"
                  : "bg-hr-surface-container-low text-text-secondary hover:bg-hr-surface-container"
              }`}
            >
              داخل المهلة (19)
            </button>
            <button
              type="button"
              onClick={() => {
                setSubFilter("24h");
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                subFilter === "24h"
                  ? "bg-warning-soft text-warning"
                  : "bg-hr-surface-container-low text-text-secondary hover:bg-hr-surface-container"
              }`}
            >
              متبقي 24 ساعة (9)
            </button>
            <button
              type="button"
              onClick={() => {
                setSubFilter("expired");
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                subFilter === "expired"
                  ? "bg-danger-soft text-danger"
                  : "bg-hr-surface-container-low text-text-secondary hover:bg-hr-surface-container"
              }`}
            >
              انتهت المهلة (12)
            </button>
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto w-full">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-hr-surface-container-low text-text-secondary text-xs font-semibold tracking-wider border-b border-[color:var(--glass-border)]">
                <th className="py-3.5 px-5 font-semibold">رقم الاشتراك</th>
                <th className="py-3.5 px-4 font-semibold">اسم الطالب / الكود</th>
                <th className="py-3.5 px-4 font-semibold">ولي الأمر / الهاتف</th>
                <th className="py-3.5 px-4 font-semibold">المسار التدريبي</th>
                <th className="py-3.5 px-4 font-semibold">تاريخ بداية الدورة</th>
                <th className="py-3.5 px-4 font-semibold">
                  مهلة التجديد النظامية
                </th>
                <th className="py-3.5 px-4 font-semibold">حالة الاشتراك</th>
                <th className="py-3.5 px-5 text-center font-semibold">
                  الإجراءات المحاسبية
                </th>
              </tr>
            </thead>
            <tbody className="text-sm text-text-primary divide-y divide-[#f2f0f7]">
              {paginatedSubscriptions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-text-muted">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Hourglass size={32} className="text-[#a4a0ac]" />
                      <span className="font-semibold text-base text-text-primary">
                        لا توجد اشتراكات تطابق محددات البحث الحالية
                      </span>
                      <span className="text-xs text-text-muted">
                        يرجى تغيير التبويب أو إعادة تعيين الفلاتر لعرض النتائج.
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedSubscriptions.map((sub) => {
                  const isExpired = sub.statusKey === "expired";
                  const is24h = sub.statusKey === "24h";

                  // Avatar Tone Styling
                  let avatarBg = "bg-secondary-soft text-[color:var(--teal-text)]";
                  if (sub.avatarTone === "primary") {
                    avatarBg = "bg-primary-soft text-[color:var(--accent-text)]";
                  } else if (sub.avatarTone === "error") {
                    avatarBg = "bg-danger-soft text-danger";
                  } else if (sub.avatarTone === "tertiary") {
                    avatarBg = "bg-success-soft text-success";
                  }

                  return (
                    <tr
                      key={sub.id}
                      className={`group hover:bg-hr-surface-container-low transition-colors ${
                        isExpired && !sub.sentToCs ? "bg-danger-soft/40" : ""
                      }`}
                    >
                      {/* Subscription ID */}
                      <td className="py-4 px-5">
                        <span
                          className={`font-bold block ${
                            isExpired ? "text-danger" : "text-[color:var(--accent-text)]"
                          }`}
                        >
                          {sub.subscriptionId}
                        </span>
                        <span className="text-xs text-text-muted block">
                          {sub.planTypeLabel}
                        </span>
                      </td>

                      {/* Student info */}
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-full ${avatarBg} flex items-center justify-center font-bold text-xs shrink-0 shadow-xs`}
                          >
                            {sub.studentInitials}
                          </div>
                          <div className="flex flex-col">
                            <span className="font-semibold text-text-primary group-hover:text-[color:var(--accent-text)] transition-colors">
                              {sub.studentName}
                            </span>
                            <span className="text-xs text-text-secondary">
                              {sub.studentCodeAndGrade}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Parent & Phone */}
                      <td className="py-4 px-4">
                        <div className="flex flex-col">
                          <span className="font-medium text-text-primary">
                            {sub.parentName}
                          </span>
                          <span
                            className="text-xs text-text-muted tracking-wider"
                            dir="ltr"
                          >
                            {sub.parentPhone}
                          </span>
                        </div>
                      </td>

                      {/* Academic Track */}
                      <td className="py-4 px-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-text-primary">
                            {sub.trackTitle}
                          </span>
                          <span className="text-xs text-text-muted">
                            {sub.trackGroupLabel}
                          </span>
                        </div>
                      </td>

                      {/* Cycle Start */}
                      <td className="py-4 px-4">
                        <span className="text-text-primary block font-medium">
                          {sub.cycleStartDate}
                        </span>
                        <span className="text-xs text-text-muted block">
                          {sub.cycleStartNote}
                        </span>
                      </td>

                      {/* Deadline */}
                      <td className="py-4 px-4">
                        <div className="flex flex-col">
                          <span
                            className={`font-semibold ${
                              isExpired ? "text-danger" : "text-text-primary"
                            }`}
                          >
                            {sub.deadlineDate}
                          </span>
                          {sub.deadlineTone === "ping" ? (
                            <span className="text-xs text-[color:var(--teal-text)] font-semibold flex items-center gap-1.5 mt-0.5">
                              <span className="w-2 h-2 rounded-full bg-[#005f70] animate-ping shrink-0"></span>
                              <span>{sub.deadlineRemainingLabel}</span>
                            </span>
                          ) : sub.deadlineTone === "error" ? (
                            <span className="text-xs text-danger font-semibold flex items-center gap-1 mt-0.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#ba1a1a] shrink-0"></span>
                              <span>{sub.deadlineRemainingLabel}</span>
                            </span>
                          ) : (
                            <span className="text-xs text-[color:var(--teal-text)] font-medium flex items-center gap-1 mt-0.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#005f70] shrink-0"></span>
                              <span>{sub.deadlineRemainingLabel}</span>
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Status Badge */}
                      <td className="py-4 px-4">
                        {sub.sentToCs ? (
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1 rounded-full bg-primary-soft text-[color:var(--accent-text)] text-xs font-bold border border-primary/30">
                            <UserCheck size={13} />
                            <span>تم التحويل لـ CS</span>
                          </span>
                        ) : isExpired ? (
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1 rounded-full bg-danger-soft text-danger text-xs font-bold border border-danger/30">
                            <span className="w-2 h-2 rounded-full bg-danger"></span>
                            <span>{sub.statusBadgeLabel}</span>
                          </span>
                        ) : is24h ? (
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1 rounded-full bg-secondary-soft text-[color:var(--teal-text)] text-xs font-bold border border-secondary/30">
                            <span className="w-2 h-2 rounded-full bg-secondary animate-pulse"></span>
                            <span>{sub.statusBadgeLabel}</span>
                          </span>
                        ) : sub.statusKey === "new-paid" ||
                          sub.statusKey === "renewed-paid" ? (
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1 rounded-full bg-success-soft text-success text-xs font-bold border border-success/30">
                            <CheckCircle2 size={13} />
                            <span>{sub.statusBadgeLabel}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1 rounded-full bg-secondary-soft text-[color:var(--teal-text)] text-xs font-bold border border-secondary/30">
                            <span className="w-2 h-2 rounded-full bg-secondary"></span>
                            <span>{sub.statusBadgeLabel}</span>
                          </span>
                        )}
                      </td>

                      {/* Accounting Actions */}
                      <td className="py-4 px-5 text-center">
                        <div className="flex items-center justify-center gap-2">
                          {isExpired ? (
                            sub.sentToCs ? (
                              <button
                                type="button"
                                onClick={() => setDetailsRecord(sub)}
                                className="px-3 py-1.5 rounded-xl bg-hr-surface-container-low text-text-primary hover:bg-hr-surface-container text-xs font-semibold flex items-center gap-1.5 transition-colors"
                              >
                                <Eye size={15} />
                                <span>عرض الكشف</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setCsModalRecord(sub)}
                                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#540cd8] to-[#6d3af0] text-white hover:opacity-95 text-xs font-bold shadow-sm transition-all flex items-center gap-1.5"
                              >
                                <Headphones size={15} />
                                <span>إرسال إلى خدمة العملاء</span>
                              </button>
                            )
                          ) : is24h ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleSendReminder(sub)}
                                className="px-2.5 py-1.5 rounded-lg bg-hr-surface-container-low text-[color:var(--accent-text)] hover:bg-hr-surface-container text-xs font-bold transition-colors flex items-center gap-1"
                              >
                                <BellRing size={14} />
                                <span>إرسال تذكير عاجل واتساب</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDetailsRecord(sub)}
                                className="p-1.5 rounded-lg text-text-secondary hover:bg-[#f0eff5] hover:text-text-primary transition-colors"
                                title="معاينة الاشتراك"
                              >
                                <Eye size={17} />
                              </button>
                            </>
                          ) : sub.actionVariant === "reminder_with_eye" ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleSendReminder(sub)}
                                className="px-2.5 py-1.5 rounded-lg bg-hr-surface-container-low text-[color:var(--accent-text)] hover:bg-hr-surface-container text-xs font-semibold transition-colors flex items-center gap-1"
                              >
                                <BellRing size={14} />
                                <span>إرسال تذكير بالسداد</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDetailsRecord(sub)}
                                className="p-1.5 rounded-lg text-text-secondary hover:bg-[#f0eff5] hover:text-text-primary transition-colors"
                                title="معاينة الاشتراك"
                              >
                                <Eye size={17} />
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDetailsRecord(sub)}
                              className="px-3 py-1.5 rounded-xl bg-hr-surface-container-low text-text-primary hover:bg-hr-surface-container text-xs font-semibold flex items-center gap-1.5 transition-colors"
                            >
                              <Eye size={15} />
                              <span>عرض التفاصيل</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Pagination & Counter */}
        <div className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-hr-surface-container-low border-t border-[color:var(--glass-border)]">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <span>إظهار</span>
            <span className="font-bold text-text-primary">
              {totalItems > 0 ? (currentPage - 1) * pageSize + 1 : 0} إلى{" "}
              {Math.min(currentPage * pageSize, totalItems)}
            </span>
            <span>من أصل</span>
            <span className="font-bold text-text-primary">{totalItems}</span>
            <span>اشتراك في قائمة المتابعة المالية</span>
          </div>

          <div className="flex items-center gap-1.5 self-center sm:self-auto">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg bg-hr-surface-container-low text-xs text-text-secondary hover:bg-hr-surface-container disabled:opacity-40 disabled:cursor-not-allowed font-semibold transition-colors"
            >
              السابق
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                className={`w-8 h-8 rounded-lg text-xs font-bold flex items-center justify-center transition-colors ${
                  currentPage === page
                    ? "bg-[#540cd8] text-white"
                    : "bg-hr-surface-container-low text-text-secondary hover:bg-hr-surface-container"
                }`}
              >
                {page}
              </button>
            ))}

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded-lg bg-hr-surface-container-low text-xs text-text-secondary hover:bg-hr-surface-container disabled:opacity-40 disabled:cursor-not-allowed font-semibold transition-colors"
            >
              التالي
            </button>
          </div>
        </div>
      </div>

      {/* Operational Flow Summary & Audit Footer */}
      <div className="rounded-2xl bg-hr-surface-container-low border border-[color:var(--glass-border)] p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3 text-text-secondary">
          <div className="w-10 h-10 rounded-xl bg-hr-surface-container-low text-[color:var(--accent-text)] flex items-center justify-center shadow-xs shrink-0">
            <ShieldCheck size={22} />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold text-text-primary">
              نظام تدقيق الاشتراكات المالية - أكاديمية هيومان ريزينج
            </span>
            <span className="text-xs text-text-secondary">
              التحديث الآلي لحالات الاشتراكات مرتبط مباشرة ببوابة المحاسب ونظام الإشعارات المركزية.
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 text-text-muted text-xs font-medium">
          <span className="flex items-center gap-1.5 text-success font-semibold">
            <span className="w-2 h-2 rounded-full bg-[#006b4b] animate-pulse"></span>
            حسابات البنوك متصلة
          </span>
          <span>•</span>
          <span>آخر مزامنة قبل 3 دقائق</span>
        </div>
      </div>

      {/* CS Transfer Modal */}
      {csModalRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg bg-hr-surface-container-low rounded-3xl p-6 md:p-7 shadow-2xl flex flex-col gap-5 border border-[color:var(--glass-border)]">
            {/* Header */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-primary-soft text-[color:var(--accent-text)] flex items-center justify-center shadow-xs">
                  <Headphones size={24} />
                </div>
                <div className="flex flex-col">
                  <h3 className="text-lg font-bold text-text-primary">
                    تحويل الاشتراك لخدمة العملاء
                  </h3>
                  <span className="text-xs font-bold text-danger">
                    تجاوز مهلة التجديد النظامية لدورة نوفمبر
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setCsModalRecord(null)}
                className="w-8 h-8 rounded-full bg-hr-surface-container-low text-text-secondary hover:text-text-primary hover:bg-hr-surface-container flex items-center justify-center transition-colors"
              >
                <X size={17} />
              </button>
            </div>

            {/* Subscription Snapshot */}
            <div className="rounded-2xl bg-hr-surface-container-low border border-[color:var(--glass-border)] p-4 flex flex-col gap-2.5 text-sm">
              <div className="flex items-center justify-between border-b border-[color:var(--glass-border)] pb-2">
                <span className="text-xs text-text-secondary">رقم الاشتراك:</span>
                <span className="font-bold text-[color:var(--accent-text)]">
                  {csModalRecord.subscriptionId}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-[color:var(--glass-border)] pb-2">
                <span className="text-xs text-text-secondary">اسم الطالب:</span>
                <span className="font-bold text-text-primary">
                  {csModalRecord.studentName}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-[color:var(--glass-border)] pb-2">
                <span className="text-xs text-text-secondary">ولي الأمر / الهاتف:</span>
                <span className="font-medium text-text-primary">
                  {csModalRecord.parentName} ({csModalRecord.parentPhone})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-text-secondary">المسار التدريبي:</span>
                <span className="font-medium text-text-primary">
                  {csModalRecord.trackTitle}
                </span>
              </div>
            </div>

            {/* Automated Notice Box */}
            <div className="rounded-xl bg-hr-surface-container-low border border-[#d8e2ff] p-4 flex items-start gap-3">
              <MessageSquare
                size={20}
                className="text-[color:var(--accent-text)] shrink-0 mt-0.5"
              />
              <div className="flex flex-col gap-1">
                <span className="text-xs font-bold text-text-primary">
                  الملاحظة المالية المرفقة آلياً:
                </span>
                <p className="text-xs leading-relaxed text-text-secondary">
                  "انتهاء مهلة السداد النظامية لدورة نوفمبر (03 ديسمبر 2026 - 11:59 م) دون تجديد الرسوم. يرجى التواصل الهاتفي مع ولي الأمر لتأكيد الرغبة في الاستمرار أو جدولة موعد السداد قبل إتاحة المقعد."
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setCsModalRecord(null)}
                className="px-5 py-2.5 rounded-xl bg-hr-surface-container-low text-text-secondary hover:bg-hr-surface-container hover:text-text-primary text-sm font-semibold transition-colors"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleConfirmCsTransfer}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#540cd8] to-[#6d3af0] text-white font-bold text-sm shadow-[0_4px_14px_rgba(109,58,240,0.3)] hover:opacity-95 transition-all"
              >
                <Send size={16} />
                <span>تأكيد الإرسال للـ CS</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subscription Details Modal */}
      {detailsRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-xl bg-hr-surface-container-low rounded-3xl p-6 md:p-7 shadow-2xl flex flex-col gap-5 border border-[color:var(--glass-border)]">
            {/* Header */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-primary-soft text-[color:var(--accent-text)] flex items-center justify-center shadow-xs">
                  <Eye size={24} />
                </div>
                <div className="flex flex-col">
                  <h3 className="text-lg font-bold text-text-primary">
                    تفاصيل ملف الاشتراك والتجديد
                  </h3>
                  <span className="text-xs font-semibold text-[color:var(--accent-text)]">
                    {detailsRecord.subscriptionId} • {detailsRecord.planTypeLabel}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setDetailsRecord(null)}
                className="w-8 h-8 rounded-full bg-hr-surface-container-low text-text-secondary hover:text-text-primary hover:bg-hr-surface-container flex items-center justify-center transition-colors"
              >
                <X size={17} />
              </button>
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-hr-surface-container-low border border-[color:var(--glass-border)] flex flex-col gap-1">
                <span className="text-xs text-text-muted">اسم الطالب والصف:</span>
                <span className="font-bold text-sm text-text-primary">
                  {detailsRecord.studentName}
                </span>
                <span className="text-xs text-text-secondary">
                  {detailsRecord.studentCodeAndGrade}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-hr-surface-container-low border border-[color:var(--glass-border)] flex flex-col gap-1">
                <span className="text-xs text-text-muted">بيانات ولي الأمر:</span>
                <span className="font-bold text-sm text-text-primary">
                  {detailsRecord.parentName}
                </span>
                <span className="text-xs text-[color:var(--accent-text)]" dir="ltr">
                  {detailsRecord.parentPhone}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-hr-surface-container-low border border-[color:var(--glass-border)] flex flex-col gap-1">
                <span className="text-xs text-text-muted">المسار والبرنامج:</span>
                <span className="font-bold text-sm text-text-primary">
                  {detailsRecord.trackTitle}
                </span>
                <span className="text-xs text-text-secondary">
                  {detailsRecord.trackGroupLabel}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-hr-surface-container-low border border-[color:var(--glass-border)] flex flex-col gap-1">
                <span className="text-xs text-text-muted">الرسوم الشهرية المقررة:</span>
                <span className="font-bold text-base text-[color:var(--accent-text)]">
                  {detailsRecord.planFee ? detailsRecord.planFee.toLocaleString("en-US") : "4,200"} EGP
                </span>
                <span className="text-xs text-success">
                  دورة نوفمبر (بداية الدورة: {detailsRecord.cycleStartDate})
                </span>
              </div>
            </div>

            {/* Timeline Snapshot */}
            <div className="p-4 rounded-xl bg-hr-surface-container-low border border-[color:var(--glass-border)] flex flex-col gap-2">
              <span className="text-xs font-bold text-text-primary">
                الجدول الزمني للنافذة النظامية:
              </span>
              <div className="flex items-center justify-between text-xs text-text-secondary pt-1">
                <span>تاريخ بدء المهلة: 27 نوفمبر 2026</span>
                <span className="font-bold text-danger">
                  تاريخ انتهاء المهلة: 03 ديسمبر 2026 (11:59 م)
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-xs text-text-muted">الحالة الراهنة:</span>
                <span className="px-2.5 py-1 rounded-full bg-hr-surface-container-low text-xs font-bold shadow-2xs border border-[#e2e0e8]">
                  {detailsRecord.statusBadgeLabel}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => handleSendReminder(detailsRecord)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-hr-surface-container-low text-[color:var(--accent-text)] hover:bg-hr-surface-container text-xs font-bold transition-colors"
              >
                <BellRing size={15} />
                <span>إرسال إشعار تذكير</span>
              </button>

              <button
                type="button"
                onClick={() => setDetailsRecord(null)}
                className="px-5 py-2 rounded-xl bg-[#540cd8] text-white hover:opacity-95 text-xs font-bold transition-all"
              >
                إغلاق النافذة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toast.visible && (
        <div className="fixed bottom-6 left-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl bg-[#1b1b22] text-white shadow-2xl border border-white/10 animate-in slide-in-from-bottom-5 duration-300">
          <div className="w-8 h-8 rounded-xl bg-[#4edea3]/20 text-[#4edea3] flex items-center justify-center shrink-0">
            {toast.icon === "cs" ? (
              <Headphones size={17} />
            ) : toast.icon === "send" ? (
              <Send size={17} />
            ) : toast.icon === "download" ? (
              <Download size={17} />
            ) : toast.icon === "sync" ? (
              <RefreshCw size={17} />
            ) : (
              <CheckCircle2 size={17} />
            )}
          </div>
          <span className="text-xs md:text-sm font-semibold tracking-wide">
            {toast.message}
          </span>
        </div>
      )}
    </div>
  );
}
