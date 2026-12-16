"use client";
// app/admin/(panel)/finance/wallet-management/wallet-management-view.tsx
// Wallet Management (إدارة المحافظ - قسم الحسابات) matching the reference HTML & visual screenshot.

import { useEffect, useMemo, useState } from "react";
import { financeApi } from "@/services/finance-api";
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  BadgeCheck,
  Banknote,
  Ban,
  Calendar,
  CalendarSync,
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  Eye,
  HeartHandshake,
  IdCard,
  Info,
  Lock,
  LockOpen,
  PauseCircle,
  Printer,
  Receipt,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Table2,
  TrendingUp,
  Users,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import {
  INITIAL_PARENT_WALLETS,
  type LastTransactionIconType,
  type LedgerTxType,
  type ParentWalletRecord,
  type WalletStatusKey,
} from "./data";

export function WalletManagementView() {
  const [wallets, setWallets] = useState<ParentWalletRecord[]>(
    INITIAL_PARENT_WALLETS,
  );
  const [selectedWalletId, setSelectedWalletId] = useState<string>("");

  useEffect(() => {
    let active = true;
    financeApi
      .listWallets()
      .then((res) => {
        if (!active || !Array.isArray(res.items)) return;
        const mapped: ParentWalletRecord[] = res.items.map((raw) => {
          const studentsRaw = Array.isArray(raw.students)
            ? (raw.students as Array<Record<string, unknown>>)
            : [];
          return {
            id: String(raw.id ?? raw._id ?? ""),
            walletId: String(raw.walletId ?? ""),
            parentName: String(raw.parentName ?? ""),
            phone: String(raw.phone ?? ""),
            childrenCountBadge: `${studentsRaw.length} أبناء`,
            childrenSummaryLabel: studentsRaw.map((s) => String(s.name ?? "")).join("، "),
            balance: Number(raw.balance ?? 0),
            totalCreditLabel: `+${Number(raw.totalCredit ?? 0).toLocaleString("en-US")} EGP`,
            totalDebitLabel: `-${Number(raw.totalDebit ?? 0).toLocaleString("en-US")} EGP`,
            status: raw.status === "disabled" ? "disabled" : "active",
            lastTxTitle: String(raw.lastTxTitle ?? "لا توجد حركات"),
            lastTxDate: String(raw.lastTxDate ?? ""),
            lastTxIcon: "payments",
            lastTxTone: "secondary",
            students: studentsRaw.map((s, idx) => ({
              id: `st-${idx}`,
              order: idx + 1,
              name: String(s.name ?? ""),
              gradeAndGroup: String(s.gradeAndGroup ?? ""),
              studentCode: String(s.studentCode ?? ""),
              badgeTone: "primary",
            })),
            ledger: [],
          };
        });
        setWallets(mapped);
        if (mapped[0]) setSelectedWalletId(mapped[0].id);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Search & Status Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | WalletStatusKey>(
    "all",
  );
  const [monthFilter, setMonthFilter] = useState("هذا الشهر (نوفمبر 2026)");

  // Slide-over Side Drawer for Wallet Details & Ledger
  const [drawerWallet, setDrawerWallet] = useState<ParentWalletRecord | null>(
    null,
  );
  const [drawerTab, setDrawerTab] = useState<"overview" | "ledger">("overview");
  const [ledgerFilter, setLedgerFilter] = useState<"all" | LedgerTxType>("all");

  // Interactive Modal Dialogs: Disable & Reactivate Wallet Confirmation
  const [disableModalWallet, setDisableModalWallet] =
    useState<ParentWalletRecord | null>(null);
  const [reactivateModalWallet, setReactivateModalWallet] =
    useState<ParentWalletRecord | null>(null);

  // Toast feedback
  const [toast, setToast] = useState<{
    message: string;
    tone: "success" | "warning" | "sync";
  } | null>(null);

  const showToast = (
    message: string,
    tone: "success" | "warning" | "sync" = "success",
  ) => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3400);
  };

  // Filtered wallets
  const filteredWallets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return wallets.filter((w) => {
      if (statusFilter !== "all" && w.status !== statusFilter) return false;
      if (q) {
        const hay =
          `${w.walletId} ${w.parentName} ${w.phone} ${w.childrenSummaryLabel} ${w.lastTxTitle}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [wallets, statusFilter, searchQuery]);

  // Keep drawerWallet synced when status toggles
  const activeDrawerWallet = useMemo(() => {
    if (!drawerWallet) return null;
    return wallets.find((w) => w.id === drawerWallet.id) ?? drawerWallet;
  }, [wallets, drawerWallet]);

  // Filtered ledger inside drawer
  const filteredLedger = useMemo(() => {
    if (!activeDrawerWallet) return [];
    if (ledgerFilter === "all") return activeDrawerWallet.ledger;
    return activeDrawerWallet.ledger.filter((tx) => tx.type === ledgerFilter);
  }, [activeDrawerWallet, ledgerFilter]);

  const openWalletDrawer = (wallet: ParentWalletRecord) => {
    setSelectedWalletId(wallet.id);
    setDrawerWallet(wallet);
    setDrawerTab("overview");
    setLedgerFilter("all");
  };

  const handleConfirmDisable = () => {
    if (!disableModalWallet) return;
    const target = disableModalWallet;
    setWallets((prev) =>
      prev.map((w) => (w.id === target.id ? { ...w, status: "disabled" } : w)),
    );
    setDisableModalWallet(null);
    showToast(
      `تم تعطيل المحفظة (${target.walletId}) مؤقتاً بنجاح وحظر استخدامها في سداد الفواتير.`,
      "warning",
    );
  };

  const handleConfirmReactivate = () => {
    if (!reactivateModalWallet) return;
    const target = reactivateModalWallet;
    setWallets((prev) =>
      prev.map((w) => (w.id === target.id ? { ...w, status: "active" } : w)),
    );
    setReactivateModalWallet(null);
    showToast(
      `تمت إعادة تفعيل المحفظة (${target.walletId}) بنجاح، وأصبح الرصيد جاهزاً للسداد.`,
      "success",
    );
  };

  const handleExportExcel = () => {
    showToast("جاري تصدير كشف محافظ أولياء الأمور (Excel)...", "success");
    const headers = [
      "رقم المحفظة",
      "ولي الأمر",
      "رقم الهاتف",
      "الأبناء المرتبطون",
      "الرصيد الحالي (EGP)",
      "الحالة",
      "آخر حركة مالية",
      "تاريخ آخر حركة",
    ];
    const rows = filteredWallets.map((w) => [
      w.walletId,
      w.parentName,
      w.phone,
      `${w.childrenCountBadge} ${w.childrenSummaryLabel}`,
      w.balance,
      w.status === "active" ? "نشطة" : "معطّلة مؤقتاً",
      w.lastTxTitle,
      w.lastTxDate,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "parent-wallets-statement.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderLastTxIcon = (
    iconType: LastTransactionIconType,
    tone: "tertiary" | "secondary" | "error",
  ) => {
    const colorClass =
      tone === "tertiary"
        ? "text-hr-tertiary"
        : tone === "secondary"
          ? "text-hr-secondary"
          : "text-hr-error";

    switch (iconType) {
      case "arrow_downward":
        return <ArrowDown size={18} className={colorClass} />;
      case "payments":
        return <Banknote size={18} className={colorClass} />;
      case "outbox":
        return <Send size={18} className={colorClass} />;
      case "arrow_upward":
        return <ArrowUp size={18} className={colorClass} />;
      case "price_change":
        return <TrendingUp size={18} className={colorClass} />;
      case "event_repeat":
        return <CalendarSync size={18} className={colorClass} />;
    }
  };

  return (
    <div className="flex w-full flex-col space-y-6 pb-8">
      {/* ================================================================= */}
      {/* PAGE HEADER & OPERATIONAL BAR                                     */}
      {/* ================================================================= */}
      <section className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div className="flex flex-col space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-hr-primary" />
            <h1 className="text-headline-lg font-bold tracking-tight text-hr-on-surface">
              إدارة المحافظ - قسم الحسابات
            </h1>
            <span className="rounded-full bg-hr-surface-container-high px-2.5 py-0.5 text-label-sm font-semibold text-hr-primary">
              Wallet Management v2.4
            </span>
          </div>
          <p className="max-w-3xl text-body-md text-hr-on-surface-variant">
            متابعة وإدارة الأرصدة الرقمية المركزية، تدقيق الحركات المالية، وحالة
            محافظ أولياء الأمور المشتركة لكافة الأبناء داخل أكاديمية هيومان
            ريزينج.
          </p>
        </div>

        {/* QUICK ACTIONS & GLOBAL EXPORT */}
        <div className="flex flex-wrap items-center gap-2 self-start xl:self-auto">
          <button
            type="button"
            onClick={() =>
              showToast("تم تحديث وتدقيق أرصدة المحافظ بنجاح.", "sync")
            }
            className="flex items-center gap-1.5 rounded-xl bg-hr-surface-container-lowest px-4 py-2.5 text-label-md font-medium text-hr-on-surface-variant shadow-xs transition-all hover:text-hr-primary"
          >
            <RefreshCw size={18} />
            <span>تحديث البيانات</span>
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 rounded-xl bg-hr-surface-container-lowest px-4 py-2.5 text-label-md font-medium text-hr-on-surface shadow-xs transition-all hover:bg-hr-surface-container"
          >
            <Table2 size={18} className="text-hr-tertiary" />
            <span>تصدير الكشف (Excel)</span>
          </button>

          <div className="flex items-center gap-1.5 rounded-xl bg-hr-surface-container-lowest px-4 py-2.5 shadow-xs">
            <ShieldCheck size={18} className="text-hr-outline" />
            <span className="text-label-sm text-hr-on-surface-variant">
              المدقق:
            </span>
            <span className="text-label-md font-semibold text-hr-primary">
              أ. كريم الشافعي
            </span>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* METRIC KPI CARDS (4 CARDS GRID)                                   */}
      {/* ================================================================= */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Total Wallets */}
        <div className="flex flex-col justify-between rounded-2xl border border-hr-surface-container-low bg-hr-surface-container-lowest p-4 shadow-xs transition-transform duration-200 hover:-translate-y-0.5">
          <div className="flex items-center justify-between text-hr-on-surface-variant">
            <span className="text-label-md font-medium">إجمالي المحافظ</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-hr-surface-container-low text-hr-primary">
              <Wallet size={20} />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-display-xl font-bold tracking-tight text-hr-on-surface">
              {wallets.length}
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 rounded-full bg-hr-primary" />
              <span className="text-label-sm text-hr-on-surface-variant">
                محفظة أولياء أمور مسجلة
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Active Wallets */}
        <div className="flex flex-col justify-between rounded-2xl border border-hr-surface-container-low bg-hr-surface-container-lowest p-4 shadow-xs transition-transform duration-200 hover:-translate-y-0.5">
          <div className="flex items-center justify-between text-hr-on-surface-variant">
            <span className="text-label-md font-medium">المحافظ النشطة</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-hr-tertiary-fixed/30 text-hr-tertiary-container">
              <CheckCircle2 size={20} />
            </div>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-display-xl font-bold tracking-tight text-hr-tertiary-container">
                {wallets.filter((w) => w.status === "active").length}
              </span>
              <span className="rounded-full bg-hr-tertiary-fixed/40 px-2 py-0.5 text-label-sm font-bold text-hr-on-tertiary-fixed-variant">
                {wallets.length > 0
                  ? `${Math.round((wallets.filter((w) => w.status === "active").length / wallets.length) * 100)}%`
                  : "0%"}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-hr-tertiary">
              <Zap size={14} />
              <span className="text-label-sm font-medium">
                نشطة في النظام
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Disabled Wallets */}
        <div className="flex flex-col justify-between rounded-2xl border border-hr-surface-container-low bg-hr-surface-container-lowest p-4 shadow-xs transition-transform duration-200 hover:-translate-y-0.5">
          <div className="flex items-center justify-between text-hr-on-surface-variant">
            <span className="text-label-md font-medium">المحافظ المعطّلة</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-hr-error-container/60 text-hr-error">
              <PauseCircle size={20} />
            </div>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-display-xl font-bold tracking-tight text-hr-error">
                {wallets.filter((w) => w.status === "disabled").length}
              </span>
              <span className="rounded-full bg-hr-error-container px-2 py-0.5 text-label-sm font-bold text-hr-on-error-container">
                {wallets.length > 0
                  ? `${Math.round((wallets.filter((w) => w.status === "disabled").length / wallets.length) * 100)}%`
                  : "0%"}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-hr-outline">
              <Clock size={14} />
              <span className="text-label-sm">معطلة احترازياً أو مؤقتاً</span>
            </div>
          </div>
        </div>

        {/* Card 4: Total Wallets Balance */}
        <div className="flex flex-col justify-between rounded-2xl border border-hr-surface-container-low bg-hr-surface-container-lowest p-4 shadow-xs transition-transform duration-200 hover:-translate-y-0.5">
          <div className="flex items-center justify-between text-hr-on-surface-variant">
            <span className="text-label-md font-medium">
              إجمالي أرصدة المحافظ
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-hr-primary-fixed text-hr-primary">
              <Banknote size={20} />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-headline-lg font-bold tracking-tight text-hr-primary">
              {wallets
                .reduce((s, w) => s + w.balance, 0)
                .toLocaleString("en-US")}{" "}
              <span className="text-label-md font-normal text-hr-on-surface-variant">
                EGP
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-hr-on-surface-variant">
              <ArrowLeftRight size={14} className="text-hr-tertiary" />
              <span className="text-label-sm">رصيد دائن مستحق للطلاب</span>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* SYSTEM RULE INFORMATIONAL BANNER                                  */}
      {/* ================================================================= */}
      <div className="flex items-start gap-4 rounded-2xl bg-hr-surface-container-low p-4 shadow-xs">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-hr-primary-fixed text-hr-primary">
          <Users size={22} />
        </div>
        <div className="flex flex-col space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-label-lg font-semibold text-hr-on-surface">
              محددات المحفظة الموحدة للأسرة (Family Shared Balance):
            </span>
            <span className="rounded-md bg-hr-primary/10 px-2 py-0.5 text-label-sm font-medium text-hr-primary">
              قاعدة غير قابلة للتعديل
            </span>
          </div>
          <p className="text-body-sm leading-relaxed text-hr-on-surface-variant">
            لكل ولي أمر محفظة مالية رقمية واحدة فقط مشتركة لجميع أبنائه
            الملتحقين بالأكاديمية. لا يمكن فتح محفظة منفصلة لكل طالب. تُقيد جميع
            حركات التعديل (فروق الترقية، مبالغ الدفع الزائد، والردود) في هذه
            المحفظة، ويحق لولي الأمر استخدام الرصيد في سداد اشتراكات أيٍّ من
            أبنائه بحرية تامة دون تدخل بشري يدوي.
          </p>
        </div>
      </div>

      {/* ================================================================= */}
      {/* CONTROL TOOLBAR: SEARCH & FILTERS                                 */}
      {/* ================================================================= */}
      <section className="flex flex-col items-stretch justify-between gap-4 rounded-2xl bg-hr-surface-container-lowest p-4 shadow-xs lg:flex-row lg:items-center">
        {/* Search Bar */}
        <div className="relative max-w-xl flex-1">
          <Search
            size={20}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-hr-outline"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="البحث باسم ولي الأمر، رقم الهاتف، أو رقم المحفظة (WAL-XXXX)..."
            className="h-11 w-full rounded-xl bg-hr-surface-container-low pr-11 pl-4 text-body-md text-hr-on-surface placeholder:text-hr-outline transition-all focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
          />
        </div>

        {/* Filter Tabs & Date Filter */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Tabs */}
          <div className="flex items-center rounded-xl bg-hr-surface-container-low p-1">
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={`rounded-lg px-3.5 py-1.5 text-label-md transition-all ${
                statusFilter === "all"
                  ? "bg-hr-primary text-hr-on-primary shadow-xs"
                  : "text-hr-on-surface-variant hover:text-hr-on-surface"
              }`}
            >
              الكل (156)
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("active")}
              className={`rounded-lg px-3.5 py-1.5 text-label-md transition-all ${
                statusFilter === "active"
                  ? "bg-hr-primary text-hr-on-primary shadow-xs"
                  : "text-hr-on-surface-variant hover:text-hr-on-surface"
              }`}
            >
              نشطة (148)
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("disabled")}
              className={`rounded-lg px-3.5 py-1.5 text-label-md transition-all ${
                statusFilter === "disabled"
                  ? "bg-hr-primary text-hr-on-primary shadow-xs"
                  : "text-hr-on-surface-variant hover:text-hr-on-surface"
              }`}
            >
              معطّلة (8)
            </button>
          </div>

          {/* Time Filter Dropdown Mock */}
          <button
            type="button"
            onClick={() =>
              setMonthFilter((prev) =>
                prev === "هذا الشهر (نوفمبر 2026)"
                  ? "الربع الرابع 2026"
                  : "هذا الشهر (نوفمبر 2026)",
              )
            }
            className="flex h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-hr-surface-container-low px-4 text-hr-on-surface transition-colors hover:bg-hr-surface-container"
          >
            <Calendar size={18} className="text-hr-outline" />
            <span className="text-label-md">{monthFilter}</span>
            <ChevronDown size={16} className="text-hr-outline" />
          </button>

          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
            }}
            title="إعادة ضبط المرشحات"
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-hr-surface-container-low text-hr-on-surface-variant transition-colors hover:text-hr-primary"
          >
            <SlidersHorizontal size={20} />
          </button>
        </div>
      </section>

      {/* ================================================================= */}
      {/* WALLETS MASTER DATA TABLE                                         */}
      {/* ================================================================= */}
      <div className="flex w-full flex-col space-y-4">
        <div className="overflow-hidden rounded-2xl border border-hr-surface-container-low bg-hr-surface-container-lowest shadow-xs">
          {/* Table Header & Context Bar */}
          <div className="flex flex-col justify-between gap-1 border-b border-hr-surface-container bg-hr-surface-container-low/50 px-6 py-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-1.5">
              <span className="text-label-lg font-semibold text-hr-on-surface">
                سجل محافظ أولياء الأمور المعتمدة
              </span>
              <span className="text-label-sm text-hr-on-surface-variant">
                (عرض 1 إلى {filteredWallets.length} من أصل 156 محفظة)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-hr-tertiary-fixed" />
              <span className="text-label-sm text-hr-on-surface-variant">
                تحديث فوري للحركات والقيود المحاسبية
              </span>
            </div>
          </div>

          {/* Master Table with 7 Refined Columns */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-right">
              <thead>
                <tr className="border-b border-hr-surface-container bg-hr-surface-container-low/80 text-label-md text-hr-on-surface-variant">
                  <th className="px-4 py-3.5 font-semibold">رقم المحفظة</th>
                  <th className="px-4 py-3.5 font-semibold">
                    ولي الأمر وبيانات الاتصال
                  </th>
                  <th className="px-4 py-3.5 font-semibold">
                    الأبناء المرتبطون
                  </th>
                  <th className="px-4 py-3.5 font-semibold">الرصيد الحالي</th>
                  <th className="px-4 py-3.5 font-semibold">الحالة</th>
                  <th className="px-4 py-3.5 font-semibold">آخر حركة مالية</th>
                  <th className="px-4 py-3.5 text-center font-semibold">
                    الإجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hr-surface-container-low text-body-sm text-hr-on-surface">
                {filteredWallets.map((w, idx) => {
                  const isSelected = selectedWalletId === w.id;
                  const isActive = w.status === "active";
                  const isPrimaryHighlight = idx === 0 && statusFilter === "all";

                  return (
                    <tr
                      key={w.id}
                      onClick={() => openWalletDrawer(w)}
                      className={`group cursor-pointer transition-colors hover:bg-hr-surface-container-low/60 ${
                        isSelected
                          ? "bg-hr-primary-fixed/15"
                          : !isActive
                            ? "bg-hr-surface-container-low/40"
                            : ""
                      }`}
                    >
                      {/* 1. رقم المحفظة */}
                      <td
                        className={`px-4 py-4 font-mono font-semibold ${
                          isPrimaryHighlight || isSelected
                            ? "text-hr-primary"
                            : !isActive
                              ? "text-hr-outline"
                              : "text-hr-on-surface-variant"
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          {isActive ? (
                            <CreditCard
                              size={18}
                              className={
                                isPrimaryHighlight || isSelected
                                  ? "text-hr-primary"
                                  : "text-hr-outline"
                              }
                            />
                          ) : (
                            <Lock size={18} className="text-hr-error" />
                          )}
                          <span>{w.walletId}</span>
                        </div>
                      </td>

                      {/* 2. ولي الأمر وبيانات الاتصال */}
                      <td className="px-4 py-4">
                        <div className="text-label-lg font-bold text-hr-on-surface transition-colors group-hover:text-hr-primary">
                          {w.parentName}
                        </div>
                        <div
                          className="inline-block font-mono text-[12px] text-hr-on-surface-variant"
                          dir="ltr"
                        >
                          {w.phone}
                        </div>
                      </td>

                      {/* 3. الأبناء المرتبطون */}
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                              w.childrenCountBadge.startsWith("2")
                                ? "bg-hr-primary/10 text-hr-primary"
                                : "bg-hr-surface-container text-hr-on-surface"
                            }`}
                          >
                            {w.childrenCountBadge}
                          </span>
                          <span className="text-[12px] text-hr-on-surface-variant">
                            {w.childrenSummaryLabel}
                          </span>
                        </div>
                      </td>

                      {/* 4. الرصيد الحالي */}
                      <td className="px-4 py-4">
                        <span
                          className={`text-headline-sm font-bold ${
                            !isActive
                              ? "text-hr-outline"
                              : w.balance === 0
                                ? "text-hr-on-surface"
                                : "text-hr-tertiary-container"
                          }`}
                        >
                          {w.balance.toLocaleString("en-US")}
                        </span>
                        <span className="mr-1 text-label-sm text-hr-on-surface-variant">
                          EGP
                        </span>
                      </td>

                      {/* 5. الحالة */}
                      <td className="px-4 py-4">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-hr-tertiary-fixed px-2.5 py-1 text-label-sm font-semibold text-hr-on-tertiary-fixed">
                            <span className="h-1.5 w-1.5 rounded-full bg-hr-tertiary" />
                            نشطة
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-hr-error-container px-2.5 py-1 text-label-sm font-semibold text-hr-on-error-container">
                            <span className="h-1.5 w-1.5 rounded-full bg-hr-error" />
                            معطّلة مؤقتاً
                          </span>
                        )}
                      </td>

                      {/* 6. آخر حركة مالية */}
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          {renderLastTxIcon(w.lastTxIcon, w.lastTxTone)}
                          <div>
                            <div className="font-medium text-hr-on-surface">
                              {w.lastTxTitle}
                            </div>
                            <div className="text-label-sm text-hr-on-surface-variant">
                              {w.lastTxDate}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* 7. الإجراءات */}
                      <td
                        className="px-4 py-4 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openWalletDrawer(w)}
                            title="عرض تفاصيل المحفظة"
                            className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-label-sm shadow-xs transition-colors ${
                              isSelected
                                ? "bg-hr-primary text-hr-on-primary hover:bg-hr-primary-container"
                                : "bg-hr-surface-container-low text-hr-on-surface-variant hover:bg-hr-primary hover:text-hr-on-primary"
                            }`}
                          >
                            <Eye size={16} />
                            <span>عرض التفاصيل</span>
                          </button>

                          {isActive ? (
                            <button
                              type="button"
                              onClick={() => setDisableModalWallet(w)}
                              title="تعطيل المحفظة مؤقتاً"
                              className="rounded-lg bg-hr-surface-container-low p-1.5 text-hr-error transition-colors hover:bg-hr-error hover:text-hr-on-error"
                            >
                              <Ban size={18} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setReactivateModalWallet(w)}
                              title="إعادة تفعيل المحفظة"
                              className="rounded-lg bg-hr-tertiary-fixed p-1.5 text-hr-on-tertiary-fixed transition-colors hover:bg-hr-tertiary-container hover:text-hr-on-tertiary"
                            >
                              <LockOpen size={18} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          <div className="flex flex-col items-center justify-between gap-2 border-t border-hr-surface-container bg-hr-surface-container-low/40 p-4 sm:flex-row">
            <span className="text-body-sm text-hr-on-surface-variant">
              إظهار السجلات من{" "}
              <span className="font-bold text-hr-on-surface">1</span> إلى{" "}
              <span className="font-bold text-hr-on-surface">10</span> من إجمالي{" "}
              <span className="font-bold text-hr-on-surface">156</span> محفظة
              مسجلة
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled
                className="rounded-lg bg-hr-surface-container-lowest px-3 py-1.5 text-label-md text-hr-outline transition-colors hover:text-hr-on-surface disabled:opacity-40"
              >
                السابق
              </button>
              <button
                type="button"
                className="h-8 w-8 rounded-lg bg-hr-primary text-label-md font-bold text-hr-on-primary"
              >
                1
              </button>
              <button
                type="button"
                onClick={() => showToast("الانتقال إلى الصفحة 2")}
                className="h-8 w-8 rounded-lg bg-hr-surface-container-lowest text-label-md text-hr-on-surface transition-colors hover:bg-hr-surface-container"
              >
                2
              </button>
              <button
                type="button"
                onClick={() => showToast("الانتقال إلى الصفحة 3")}
                className="h-8 w-8 rounded-lg bg-hr-surface-container-lowest text-label-md text-hr-on-surface transition-colors hover:bg-hr-surface-container"
              >
                3
              </button>
              <span className="px-1 text-hr-outline">...</span>
              <button
                type="button"
                onClick={() => showToast("الانتقال إلى الصفحة 16")}
                className="h-8 w-8 rounded-lg bg-hr-surface-container-lowest text-label-md text-hr-on-surface transition-colors hover:bg-hr-surface-container"
              >
                16
              </button>
              <button
                type="button"
                onClick={() => showToast("الانتقال إلى الصفحة التالية")}
                className="rounded-lg bg-hr-surface-container-lowest px-3 py-1.5 text-label-md text-hr-on-surface transition-colors hover:bg-hr-surface-container"
              >
                التالي
              </button>
            </div>
          </div>
        </div>

        {/* AUDIT QUICK INSIGHT / NOTICE */}
        <div className="flex items-center justify-between rounded-2xl border border-hr-surface-container-low bg-hr-surface-container-lowest p-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-hr-tertiary-fixed/30 text-hr-tertiary">
              <ShieldCheck size={20} />
            </div>
            <div>
              <div className="text-label-md font-semibold text-hr-on-surface">
                قاعدة الأمان المالي: منع التعديل اليدوي العشوائي
              </div>
              <div className="text-body-sm text-hr-on-surface-variant">
                لا توجد صلاحية لأي مستخدم بتعديل الأرصدة يدوياً؛ كل حركة تنشأ
                آلياً عبر حدث مالي مثبت ومقترن بإيصال مدفوعات رسمي.
              </div>
            </div>
          </div>
          <BadgeCheck size={22} className="shrink-0 text-hr-outline" />
        </div>
      </div>

      {/* ================================================================= */}
      {/* SLIDE-OVER SIDE DRAWER FOR WALLET DETAILS & LEDGER                */}
      {/* ================================================================= */}
      {activeDrawerWallet && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 overflow-hidden"
        >
          {/* Backdrop Overlay */}
          <div
            onClick={() => setDrawerWallet(null)}
            className="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
          />

           <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
            onClick={() => setDrawerWallet(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="wallet-details-title"
              onClick={(event) => event.stopPropagation()}
              className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-hr-surface-container-high bg-hr-surface-container-lowest shadow-2xl"
            >
              {/* Drawer Header */}
              <div className="flex items-start justify-between border-b border-hr-surface-container bg-hr-surface-container-low/60 p-4 sm:p-6">
                <div className="flex flex-col space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-label-sm font-bold uppercase tracking-wider text-hr-primary">
                      تفاصيل المحفظة الرقمية الموحدة
                    </span>
                    {activeDrawerWallet.status === "active" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-hr-tertiary-fixed px-2.5 py-0.5 text-label-sm font-bold text-hr-on-tertiary-fixed">
                        <span className="h-1.5 w-1.5 rounded-full bg-hr-tertiary" />
                        نشطة (Active)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-hr-error-container px-2.5 py-0.5 text-label-sm font-bold text-hr-on-error-container">
                        <span className="h-1.5 w-1.5 rounded-full bg-hr-error" />
                        معطّلة مؤقتاً
                      </span>
                    )}
                  </div>
                  <h2 id="wallet-details-title" className="text-headline-md font-bold text-hr-on-surface">
                    {activeDrawerWallet.parentName}
                  </h2>
                  <div className="flex items-center gap-2 font-mono text-[13px] text-hr-on-surface-variant">
                    <span className="font-bold text-hr-primary">
                      {activeDrawerWallet.walletId}
                    </span>
                    <span className="h-1 w-1 rounded-full bg-hr-outline" />
                    <span dir="ltr">{activeDrawerWallet.phone}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setDrawerWallet(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-hr-surface-container text-hr-on-surface-variant transition-colors hover:bg-hr-surface-container-high hover:text-hr-on-surface"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Drawer Navigation Tabs */}
              <div className="flex shrink-0 items-center gap-2 border-b border-hr-surface-container bg-hr-surface-container-lowest px-4 pt-2 sm:px-6">
                <button
                  type="button"
                  onClick={() => setDrawerTab("overview")}
                  className={`flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-label-md font-semibold transition-all ${
                    drawerTab === "overview"
                      ? "border-hr-primary text-hr-primary"
                      : "border-transparent text-hr-on-surface-variant hover:text-hr-on-surface"
                  }`}
                >
                  <IdCard size={18} />
                  <span>بيانات المحفظة والأبناء</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerTab("ledger")}
                  className={`flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-label-md font-semibold transition-all ${
                    drawerTab === "ledger"
                      ? "border-hr-primary text-hr-primary"
                      : "border-transparent text-hr-on-surface-variant hover:text-hr-on-surface"
                  }`}
                >
                  <Receipt size={18} />
                  <span>سجل الحركات المالية (Ledger)</span>
                </button>
              </div>

              {/* Drawer Body Content */}
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
                {drawerTab === "overview" ? (
                  /* TAB 1: OVERVIEW & STUDENTS */
                  <div className="space-y-4">
                    {/* Balance Summary Card */}
                    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-hr-primary-container via-hr-primary to-hr-surface-tint p-5 text-hr-on-primary shadow-md">
                      <div className="pointer-events-none absolute -bottom-6 -left-6 h-32 w-32 rounded-full bg-hr-surface-container-low/10 blur-xl" />
                      <div className="relative z-10 flex flex-col space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-label-sm font-medium text-hr-on-primary-container">
                            الرصيد الكلي المتوفر للاستخدام
                          </span>
                          <Wallet
                            size={22}
                            className="text-hr-secondary-container"
                          />
                        </div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-display-xl font-bold tracking-tight">
                            {activeDrawerWallet.balance.toLocaleString("en-US")}
                          </span>
                          <span className="text-label-md font-semibold text-hr-secondary-container">
                            EGP
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 border-t border-white/15 pt-2">
                          <div>
                            <span className="block text-label-sm text-hr-on-primary-container">
                              إجمالي الإضافات
                            </span>
                            <span className="text-label-lg font-bold text-hr-tertiary-fixed">
                              {activeDrawerWallet.totalCreditLabel}
                            </span>
                          </div>
                          <div>
                            <span className="block text-label-sm text-hr-on-primary-container">
                              إجمالي الخصومات
                            </span>
                            <span className="text-label-lg font-bold text-white/90">
                              {activeDrawerWallet.totalDebitLabel}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons in Drawer */}
                    <div className="flex items-center gap-2">
                      {activeDrawerWallet.status === "active" ? (
                        <button
                          type="button"
                          onClick={() =>
                            setDisableModalWallet(activeDrawerWallet)
                          }
                          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-hr-error-container px-4 py-2.5 text-label-md font-bold text-hr-on-error-container shadow-xs transition-all hover:bg-hr-error hover:text-hr-on-error"
                        >
                          <Ban size={18} />
                          <span>تعطيل المحفظة مؤقتاً</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setReactivateModalWallet(activeDrawerWallet)
                          }
                          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-hr-tertiary-fixed px-4 py-2.5 text-label-md font-bold text-hr-on-tertiary-fixed shadow-xs transition-all hover:bg-hr-tertiary hover:text-hr-on-tertiary"
                        >
                          <LockOpen size={18} />
                          <span>إعادة تفعيل المحفظة</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          showToast(
                            `جاري تجهيز كشف حركات المحفظة (${activeDrawerWallet.walletId}) للطباعة...`,
                          )
                        }
                        title="طباعة كشف حركات المحفظة"
                        className="rounded-xl border border-hr-surface-container bg-hr-surface-container-low p-2.5 text-hr-on-surface-variant transition-colors hover:text-hr-primary"
                      >
                        <Printer size={20} />
                      </button>
                    </div>

                    {/* Family Associated Students Card */}
                    <div className="space-y-2.5 rounded-xl bg-hr-surface-container-low p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-label-md font-bold text-hr-on-surface">
                          الأبناء المشتركون في هذه المحفظة (
                          {activeDrawerWallet.students.length})
                        </span>
                        <HeartHandshake size={18} className="text-hr-primary" />
                      </div>
                      <div className="space-y-2">
                        {activeDrawerWallet.students.map((st) => (
                          <div
                            key={st.id}
                            className="flex items-center justify-between rounded-lg border border-hr-surface-container-low bg-hr-surface-container-lowest p-3 shadow-2xs"
                          >
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-bold ${
                                  st.badgeTone === "primary"
                                    ? "bg-hr-primary-fixed text-hr-primary"
                                    : "bg-hr-secondary-fixed text-hr-secondary"
                                }`}
                              >
                                {st.order}
                              </span>
                              <div>
                                <div className="text-label-md font-semibold text-hr-on-surface">
                                  {st.name}
                                </div>
                                <div className="text-label-sm text-hr-on-surface-variant">
                                  {st.gradeAndGroup}
                                </div>
                              </div>
                            </div>
                            <span
                              className={`rounded px-2 py-0.5 font-mono text-label-sm font-bold ${
                                st.badgeTone === "primary"
                                  ? "bg-hr-primary-fixed/40 text-hr-primary"
                                  : "bg-hr-secondary-fixed/40 text-hr-secondary"
                              }`}
                            >
                              {st.studentCode}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Strict Withdrawal Policy Notice */}
                    <div className="space-y-2 rounded-xl border border-hr-surface-container bg-hr-surface-container-low p-4">
                      <div className="flex items-center gap-2 text-label-md font-bold text-hr-on-secondary-container">
                        <Info size={18} className="text-hr-secondary" />
                        <span>ضوابط السحب النقدي والتحويل المصرفي:</span>
                      </div>
                      <p className="text-body-sm leading-relaxed text-hr-on-surface-variant">
                        • السحب النقدي مسموح{" "}
                        <strong className="text-hr-on-surface">فقط</strong> في
                        حال الانسحاب ومغادرة ولي الأمر للأكاديمية نهائياً.
                        <br />
                        • التحويل البنكي متاح حصراً لحساب مصرفي يحمل نفس اسم ولي
                        الأمر.
                        <br />• فترة تنفيذ طلبات السحب محددة نظامياً بين{" "}
                        <span className="rounded bg-hr-surface-container px-1.5 py-0.5 font-mono text-[12px] font-bold text-hr-primary">
                          يوم 10 ويوم 15
                        </span>{" "}
                        من كل شهر ميلادي بعد اعتماد المحاسب المالي العام.
                      </p>
                    </div>
                  </div>
                ) : (
                  /* TAB 2: DETAILED TRANSACTION LEDGER */
                  <div className="space-y-4">
                    {/* Ledger Filter Buttons */}
                    <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-hr-surface-container-low p-1">
                      {(
                        [
                          { key: "all", label: "الكل (14)" },
                          { key: "credit", label: "إضافات (+4)" },
                          { key: "debit", label: "خصومات (-8)" },
                          { key: "withdrawal", label: "سحب (1)" },
                          { key: "reversal", label: "عكس (1)" },
                        ] as const
                      ).map((tab) => {
                        const active = ledgerFilter === tab.key;
                        return (
                          <button
                            key={tab.key}
                            type="button"
                            onClick={() => setLedgerFilter(tab.key)}
                            className={`rounded-lg px-2.5 py-1 text-label-sm font-semibold transition-all ${
                              active
                                ? "bg-hr-primary text-hr-on-primary"
                                : "text-hr-on-surface-variant hover:text-hr-on-surface"
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Ledger Transactions List */}
                    <div className="space-y-2">
                      {filteredLedger.map((tx) => (
                        <div
                          key={tx.id}
                          className="flex flex-col space-y-1.5 rounded-xl border border-hr-surface-container-low bg-hr-surface-container-low/50 p-3"
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-label-sm font-semibold ${
                                tx.type === "credit"
                                  ? "bg-hr-tertiary-fixed text-hr-on-tertiary-fixed"
                                  : tx.type === "debit"
                                    ? "bg-hr-error-container text-hr-on-error-container"
                                    : tx.type === "withdrawal"
                                      ? "bg-hr-secondary-fixed text-hr-on-secondary-fixed"
                                      : "bg-hr-surface-container text-hr-on-surface-variant"
                              }`}
                            >
                              {tx.type === "credit" && <ArrowDown size={13} />}
                              {tx.type === "debit" && <ArrowUp size={13} />}
                              {tx.type === "withdrawal" && <Send size={13} />}
                              {tx.type === "reversal" && (
                                <RotateCcw size={13} />
                              )}
                              <span>{tx.badgeText}</span>
                            </span>
                            <span
                              className={`text-headline-sm font-bold ${
                                tx.amountTone === "tertiary"
                                  ? "text-hr-tertiary"
                                  : tx.amountTone === "error"
                                    ? "text-hr-error"
                                    : "text-hr-secondary"
                              }`}
                            >
                              {tx.amountFormatted}
                            </span>
                          </div>
                          <div className="text-body-sm font-medium text-hr-on-surface">
                            {tx.description}
                          </div>
                          <div className="flex items-center justify-between border-t border-hr-surface-container pt-1 text-[11px] text-hr-on-surface-variant">
                            <span className="font-mono">{tx.referenceMeta}</span>
                            <span>{tx.timestampLabel}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between rounded-xl bg-hr-surface-container-low/40 p-3 font-mono text-[11px] text-hr-on-surface-variant">
                      <span>تدقيق القيود مشفر تلقائياً</span>
                      <span>HRA-LEDGER: #98fa-223c</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Drawer Footer Actions */}
              <div className="flex items-center justify-between border-t border-hr-surface-container bg-hr-surface-container-low/60 p-4">
                <div className="flex items-center gap-1 text-[12px] text-hr-on-surface-variant">
                  <BadgeCheck size={16} className="text-hr-tertiary" />
                  <span>محفظة موثقة ومطابقة للنظام المالي</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerWallet(null)}
                  className="rounded-xl bg-hr-surface-container px-4 py-2 text-label-md text-hr-on-surface transition-colors hover:bg-hr-surface-container-high"
                >
                  إغلاق النافذة
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL DIALOG 1: DISABLE WALLET CONFIRMATION                       */}
      {/* ================================================================= */}
      {disableModalWallet && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setDisableModalWallet(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-lg flex-col space-y-4 rounded-2xl border border-hr-surface-container-high bg-hr-surface-container-lowest p-6 shadow-2xl"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-hr-error-container text-hr-error">
                <PauseCircle size={28} />
              </div>
              <div className="flex flex-col space-y-1">
                <h3 className="text-headline-sm font-bold text-hr-on-surface">
                  تأكيد تعطيل المحفظة مؤقتاً
                </h3>
                <p className="text-body-sm text-hr-on-surface-variant">
                  أنت على وشك تعطيل المحفظة المالية رقم{" "}
                  <span className="font-mono font-bold text-hr-on-surface">
                    {disableModalWallet.walletId}
                  </span>{" "}
                  التابعة لولي الأمر:
                </p>
              </div>
            </div>

            {/* Wallet Quick Info Box */}
            <div className="space-y-2 rounded-xl bg-hr-surface-container-low p-4">
              <div className="flex items-center justify-between text-hr-on-surface">
                <span className="text-label-md text-hr-on-surface-variant">
                  اسم ولي الأمر:
                </span>
                <span className="text-label-lg font-bold">
                  {disableModalWallet.parentName}
                </span>
              </div>
              <div className="flex items-center justify-between text-hr-on-surface">
                <span className="text-label-md text-hr-on-surface-variant">
                  الرصيد المالي الحالي:
                </span>
                <span className="text-headline-sm font-bold text-hr-tertiary-container">
                  {disableModalWallet.balance.toLocaleString("en-US")} EGP
                </span>
              </div>
              <div className="flex items-start gap-1.5 border-t border-hr-surface-container pt-2 text-[12px] leading-tight text-hr-error">
                <Info size={16} className="shrink-0" />
                <span>
                  تنبيه: لن يتم حذف الرصيد أو تصفيره إطلاقاً. التعطيل يمنع ولي
                  الأمر من استخدام المحفظة في سداد الاشتراكات وتجديدها حتى إعادة
                  تفعيلها يدوياً.
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDisableModalWallet(null)}
                className="rounded-xl px-4 py-2.5 text-label-md text-hr-on-surface-variant transition-colors hover:bg-hr-surface-container"
              >
                إلغاء الأمر
              </button>
              <button
                type="button"
                onClick={handleConfirmDisable}
                className="rounded-xl bg-hr-error px-6 py-2.5 text-label-md font-bold text-hr-on-error shadow-xs transition-colors hover:bg-hr-error/90"
              >
                تأكيد تعطيل المحفظة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL DIALOG 2: REACTIVATE WALLET CONFIRMATION                    */}
      {/* ================================================================= */}
      {reactivateModalWallet && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setReactivateModalWallet(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-lg flex-col space-y-4 rounded-2xl border border-hr-surface-container-high bg-hr-surface-container-lowest p-6 shadow-2xl"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-hr-tertiary-fixed text-hr-on-tertiary-fixed">
                <LockOpen size={28} />
              </div>
              <div className="flex flex-col space-y-1">
                <h3 className="text-headline-sm font-bold text-hr-on-surface">
                  إعادة تفعيل المحفظة المالية
                </h3>
                <p className="text-body-sm text-hr-on-surface-variant">
                  إعادة إتاحة استخدام المحفظة رقم{" "}
                  <span className="font-mono font-bold text-hr-on-surface">
                    {reactivateModalWallet.walletId}
                  </span>
                </p>
              </div>
            </div>

            <div className="space-y-2 rounded-xl bg-hr-surface-container-low p-4">
              <div className="flex items-center justify-between text-hr-on-surface">
                <span className="text-label-md text-hr-on-surface-variant">
                  اسم ولي الأمر:
                </span>
                <span className="text-label-lg font-bold">
                  {reactivateModalWallet.parentName}
                </span>
              </div>
              <div className="flex items-center justify-between text-hr-on-surface">
                <span className="text-label-md text-hr-on-surface-variant">
                  الرصيد المتاح للتشغيل:
                </span>
                <span className="text-headline-sm font-bold text-hr-tertiary-container">
                  {reactivateModalWallet.balance.toLocaleString("en-US")} EGP
                </span>
              </div>
              <p className="border-t border-hr-surface-container pt-2 text-body-sm text-hr-tertiary">
                سيتمكن ولي الأمر مباشرة من سداد رسوم الأبناء والتجديد واستقبال
                الفروق المالية فور الاعتماد.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setReactivateModalWallet(null)}
                className="rounded-xl px-4 py-2.5 text-label-md text-hr-on-surface-variant transition-colors hover:bg-hr-surface-container"
              >
                تراجع
              </button>
              <button
                type="button"
                onClick={handleConfirmReactivate}
                className="rounded-xl bg-hr-tertiary px-6 py-2.5 text-label-md font-bold text-hr-on-tertiary shadow-xs transition-colors hover:bg-hr-tertiary/90"
              >
                تأكيد إعادة التفعيل
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TOAST NOTIFICATION FOR REAL-TIME FEEDBACK                         */}
      {/* ================================================================= */}
      {toast && (
        <div className="fixed bottom-6 left-6 z-50 flex items-center gap-2.5 rounded-xl bg-hr-on-surface px-5 py-3 text-hr-surface-container-lowest shadow-xl">
          {toast.tone === "warning" ? (
            <PauseCircle size={20} className="text-amber-300" />
          ) : toast.tone === "sync" ? (
            <RefreshCw size={20} className="text-hr-tertiary-fixed" />
          ) : (
            <CheckCircle2 size={20} className="text-hr-tertiary-fixed" />
          )}
          <span className="text-label-md">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
