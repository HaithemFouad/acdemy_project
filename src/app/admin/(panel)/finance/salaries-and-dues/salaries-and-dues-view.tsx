"use client";

import { useEffect, useMemo, useState } from "react";
import { financeApi } from "@/services/finance-api";
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Eye,
  FilePenLine,
  FileSpreadsheet,
  Info,
  Lock,
  Receipt,
  RefreshCw,
  Search,
  ShieldCheck,
  Table2,
  TrendingDown,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import {
  INITIAL_DISBURSEMENT_HISTORY,
  INITIAL_FINANCE_AUDIT,
  INITIAL_TEACHER_PAYROLL,
  type DisbursementHistoryRow,
  type DisbursementStatus,
  type FinanceAuditItem,
  type TeacherPayrollRow,
} from "./data";

const STATUS_BADGE: Record<DisbursementStatus, string> = {
  Prepared: "bg-hr-primary-container text-hr-on-primary",
  Pending: "bg-hr-surface-container-high text-hr-on-surface-variant",
  Paid: "bg-hr-primary text-hr-on-primary",
  "On Hold": "bg-hr-secondary-fixed text-hr-on-secondary-fixed",
  Failed: "bg-hr-error-container text-hr-on-error-container",
};

export function SalariesAndDuesView() {
  const [payroll, setPayroll] = useState<TeacherPayrollRow[]>(
    INITIAL_TEACHER_PAYROLL,
  );
  const [history, setHistory] = useState<DisbursementHistoryRow[]>(
    INITIAL_DISBURSEMENT_HISTORY,
  );
  const [auditLog, setAuditLog] = useState<FinanceAuditItem[]>(
    INITIAL_FINANCE_AUDIT,
  );

  // Filters
  const [periodFilter, setPeriodFilter] = useState("oct-2023");
  const [hrStatusFilter, setHrStatusFilter] = useState("approved");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currencyFilter, setCurrencyFilter] = useState("EGP");
  const [searchQuery, setSearchQuery] = useState("");

  // Selected Teacher
  const [selectedCode, setSelectedCode] = useState("");

  // Bank Transfer Preparation
  const [selectedForTransfer, setSelectedForTransfer] = useState<string[]>([]);
  const [showExcelPreview, setShowExcelPreview] = useState(true);

  // Disbursement Modal
  const [disbursementModalOpen, setDisbursementModalOpen] = useState(false);
  const [disbTeacherCode, setDisbTeacherCode] = useState("");

  useEffect(() => {
    let active = true;
    financeApi
      .listTeacherDues()
      .then((res) => {
        if (!active || !Array.isArray(res.items)) return;
        const mapped: TeacherPayrollRow[] = res.items.map((raw) => ({
          code: String(raw.teacherCode ?? ""),
          name: String(raw.teacherName ?? ""),
          subject: String(raw.subject ?? ""),
          sessionsCount: Number(raw.sessionsCount ?? 0),
          baseDues: Number(raw.baseDues ?? 0),
          bonuses: Number(raw.bonuses ?? 0),
          deductions: Number(raw.deductions ?? 0),
          loansDeducted: Number(raw.loansDeducted ?? 0),
          loansNote: raw.loansNote ? String(raw.loansNote) : undefined,
          leaveImpact: Number(raw.leaveImpact ?? 0),
          netSalary: Number(raw.netSalary ?? 0),
          currency: (raw.currency as "EGP" | "SAR" | "USD") || "EGP",
          hrApproved: Boolean(raw.hrApproved),
          disbursementStatus: (raw.disbursementStatus as DisbursementStatus) || "Pending",
          bankComplete: Boolean(raw.bankComplete),
          bankHolder: String(raw.bankHolder ?? ""),
          bankName: String(raw.bankName ?? ""),
          accountMasked: String(raw.accountMasked ?? ""),
          iban: String(raw.iban ?? ""),
          swift: String(raw.swift ?? ""),
        }));
        setPayroll(mapped);
        if (mapped[0]) {
          setSelectedCode(mapped[0].code);
          setDisbTeacherCode(mapped[0].code);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const [disbDate, setDisbDate] = useState("2023-11-01");
  const [disbRef, setDisbRef] = useState("");
  const [disbNotes, setDisbNotes] = useState("");

  // Toast
  const [notice, setNotice] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const filteredPayroll = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return payroll.filter((row) => {
      if (statusFilter !== "all" && row.disbursementStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        row.code.toLowerCase().includes(q) ||
        row.name.toLowerCase().includes(q) ||
        row.subject.toLowerCase().includes(q)
      );
    });
  }, [payroll, statusFilter, searchQuery]);

  const selectedTeacher = useMemo(
    () => payroll.find((t) => t.code === selectedCode) ?? payroll[0],
    [payroll, selectedCode],
  );

  const selectedTransferTotal = useMemo(() => {
    return payroll
      .filter((t) => selectedForTransfer.includes(t.code))
      .reduce((acc, t) => acc + t.netSalary, 0);
  }, [payroll, selectedForTransfer]);

  const toggleTransferTeacher = (code: string) => {
    setSelectedForTransfer((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  };

  const handleExportExcel = () => {
    const targets = payroll.filter((t) =>
      selectedForTransfer.includes(t.code),
    );
    if (targets.length === 0) {
      showToast("يرجى تحديد مدرس واحد على الأقل للتصدير.");
      return;
    }
    const headers = [
      "Employee Code",
      "Beneficiary Name",
      "Bank Name",
      "Account Number",
      "IBAN",
      "SWIFT Code",
      "Currency",
      "Net Salary Amount",
      "Payroll Period",
    ];
    const rows = targets.map((t) => [
      t.code,
      t.bankHolder,
      t.bankName,
      t.accountMasked,
      t.iban,
      t.swift,
      t.currency,
      t.netSalary.toFixed(2),
      periodFilter,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `Payroll_${periodFilter}_${currencyFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    setPayroll((prev) =>
      prev.map((t) =>
        selectedForTransfer.includes(t.code) && t.disbursementStatus !== "Paid"
          ? { ...t, disbursementStatus: "Prepared" }
          : t,
      ),
    );
    setAuditLog((prev) => [
      {
        id: `fa-${crypto.randomUUID()}`,
        icon: "download",
        title: `تصدير ملف البنك (XLSX) لعدد ${targets.length} مدرسين`,
        subtitle: "بواسطة: أ. طارق المنصور (محاسب مالي معتمد)",
        timestamp: "الآن",
      },
      ...prev,
    ]);
    showToast(
      `تم تصدير ملف البنك وتحديث حالة ${targets.length} مدرسين إلى Prepared.`,
    );
  };

  const handleRecordDisbursement = (e: React.FormEvent) => {
    e.preventDefault();
    const target = payroll.find((t) => t.code === disbTeacherCode);
    if (!target) return;
    const ref = disbRef.trim() || `TRX-${Math.floor(10000000 + Math.random() * 89999999)}`;

    setPayroll((prev) =>
      prev.map((t) =>
        t.code === target.code ? { ...t, disbursementStatus: "Paid" } : t,
      ),
    );
    setHistory((prev) => [
      {
        id: `disb-${crypto.randomUUID()}`,
        teacherName: target.name,
        period: "أكتوبر 2023",
        netSalary: target.netSalary,
        currency: target.currency,
        paidDate: disbDate || "01 نوفمبر 2023",
        bankName: target.bankName,
        referenceCode: ref,
        accountant: "أ. طارق المنصور",
        status: "Paid",
      },
      ...prev,
    ]);
    setAuditLog((prev) => [
      {
        id: `fa-${crypto.randomUUID()}`,
        icon: "paid",
        title: `تسجيل عملية صرف فعلية (${target.name} - ${target.netSalary.toLocaleString("en-US")} ${target.currency})`,
        subtitle: `بواسطة: أ. طارق المنصور • مرجع: ${ref}`,
        timestamp: "الآن",
      },
      ...prev,
    ]);
    setDisbursementModalOpen(false);
    setDisbRef("");
    setDisbNotes("");
    showToast(`تم تسجيل صرف مرتب ${target.name} بنجاح (${ref}).`);
  };

  return (
    <div className="flex w-full flex-col space-y-6">
      {/* Toast Notification */}
      {notice && (
        <div
          role="status"
          className="fixed bottom-6 left-6 z-50 flex items-center gap-2 rounded-xl bg-hr-on-surface px-4 py-3 text-body-sm font-medium text-hr-surface-container-lowest shadow-lg"
        >
          <CheckCircle2 size={18} className="shrink-0 text-hr-tertiary-fixed" />
          <span>{notice}</span>
        </div>
      )}

      {/* 1. PAGE HEADER & FILTERS */}
      <section className="flex flex-col gap-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-headline-lg font-bold text-hr-on-surface">
                المرتبات والمستحقات
              </h1>
              <span className="rounded-full bg-hr-primary-fixed px-3 py-1 text-label-md font-semibold text-hr-primary">
                دورة أكتوبر 2023
              </span>
            </div>
            <p className="text-body-md text-hr-on-surface-variant">
              مراجعة صافي مستحقات المدرسين وتجهيز ملفات صرف المرتبات والتحويلات
              البنكية.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              showToast("تم تحديث بيانات كشوف المرتبات المعتمدة من HR بنجاح.")
            }
            className="inline-flex items-center gap-2 self-start rounded-xl bg-hr-primary-container px-4 py-2.5 text-label-lg font-semibold text-hr-on-primary shadow-sm transition-all hover:opacity-95 active:scale-95 md:self-auto"
          >
            <RefreshCw size={18} />
            <span>تحديث البيانات</span>
          </button>
        </div>

        {/* Filter Bar */}
        <div className="grid grid-cols-1 items-end gap-4 rounded-2xl bg-hr-surface-container-lowest p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6">
          <div className="flex flex-col gap-1">
            <label className="text-label-md text-hr-on-surface-variant">
              فترة المرتبات
            </label>
            <select
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
              className="h-10 rounded-xl bg-hr-surface-container-low px-3 text-body-sm text-hr-on-surface focus:outline-none"
            >
              <option value="oct-2023">أكتوبر 2023 - الدورة الشهرية</option>
              <option value="sep-2023">سبتمبر 2023 - الدورة الشهرية</option>
              <option value="aug-2023">أغسطس 2023 - الدورة الشهرية</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-label-md text-hr-on-surface-variant">
              حالة كشف المرتبات (HR)
            </label>
            <select
              value={hrStatusFilter}
              onChange={(e) => setHrStatusFilter(e.target.value)}
              className="h-10 rounded-xl bg-hr-surface-container-low px-3 text-body-sm text-hr-on-surface focus:outline-none"
            >
              <option value="all">الكل</option>
              <option value="approved">معتمد من HR</option>
              <option value="review">قيد المراجعة</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-label-md text-hr-on-surface-variant">
              حالة الصرف
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 rounded-xl bg-hr-surface-container-low px-3 text-body-sm text-hr-on-surface focus:outline-none"
            >
              <option value="all">الكل</option>
              <option value="Pending">Pending (لم يتم الصرف)</option>
              <option value="Prepared">Prepared (تم تجهيز ملف البنك)</option>
              <option value="Paid">Paid (تم الصرف)</option>
              <option value="Failed">Failed (فشل التحويل)</option>
              <option value="On Hold">On Hold (بيانات بنكية ناقصة)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-label-md text-hr-on-surface-variant">
              العملة (فصل العملات)
            </label>
            <select
              value={currencyFilter}
              onChange={(e) => setCurrencyFilter(e.target.value)}
              className="h-10 rounded-xl bg-hr-surface-container-low px-3 text-body-sm font-semibold text-hr-on-surface focus:outline-none"
            >
              <option value="EGP">EGP - جنيه مصري</option>
              <option value="SAR">SAR - ريال سعودي</option>
              <option value="USD">USD - دولار أمريكي</option>
            </select>
          </div>

          <div className="flex flex-col gap-1 lg:col-span-2">
            <label className="text-label-md text-hr-on-surface-variant">
              بحث بالمدرس أو الكود
            </label>
            <div className="relative flex items-center">
              <Search
                size={18}
                className="pointer-events-none absolute right-3 text-hr-on-surface-variant"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث باسم المدرس أو كود الموظف (مثال: TCH-104)..."
                className="h-10 w-full rounded-xl bg-hr-surface-container-low pl-3 pr-10 text-body-sm text-hr-on-surface placeholder:text-hr-outline focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. SUMMARY KPI CARDS (6 Cards) */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div className="flex flex-col justify-between gap-2 rounded-2xl bg-hr-surface-container-lowest p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-hr-on-surface-variant">
              إجمالي المدرسين المستحقين
            </span>
            <div className="grid size-8 place-items-center rounded-lg bg-hr-primary-fixed text-hr-primary">
              <Users size={16} />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-headline-md font-bold text-hr-on-surface">
              {payroll.length} مدرساً
            </span>
            <span className="text-label-sm text-hr-primary">
              نظام النسبة فقط
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-2 rounded-2xl bg-hr-surface-container-lowest p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-hr-on-surface-variant">
              إجمالي صافي المستحقات
            </span>
            <div className="grid size-8 place-items-center rounded-lg bg-hr-primary-fixed text-hr-primary">
              <Wallet size={16} />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-headline-md font-bold text-hr-on-surface">
              {payroll
                .reduce((s, r) => s + r.netSalary, 0)
                .toLocaleString("en-US")}{" "}
              <span className="text-label-md text-hr-on-surface-variant">
                EGP
              </span>
            </span>
            <span className="text-label-sm text-hr-on-surface-variant">
              معتمد من الموارد البشرية
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-2 rounded-2xl bg-hr-surface-container-lowest p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-hr-on-surface-variant">
              إجمالي الخصومات والسلف
            </span>
            <div className="grid size-8 place-items-center rounded-lg bg-hr-secondary-fixed text-hr-on-secondary-fixed">
              <TrendingDown size={16} />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-headline-md font-bold text-hr-on-surface">
              {payroll
                .reduce(
                  (s, r) =>
                    s +
                    Math.abs(r.deductions) +
                    Math.abs(r.loansDeducted) +
                    Math.abs(r.leaveImpact),
                  0,
                )
                .toLocaleString("en-US")}{" "}
              <span className="text-label-md text-hr-on-surface-variant">
                EGP
              </span>
            </span>
            <span className="text-label-sm text-hr-on-surface-variant">
              سلف + خصومات + إجازات
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-2 rounded-2xl bg-hr-surface-container-lowest p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-hr-on-surface-variant">
              المبالغ التي تم صرفها
            </span>
            <div className="grid size-8 place-items-center rounded-lg bg-hr-tertiary-fixed text-hr-on-tertiary-fixed-variant">
              <CheckCircle2 size={16} />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-headline-md font-bold text-hr-primary">
              {payroll
                .filter((r) => r.disbursementStatus === "Paid")
                .reduce((s, r) => s + r.netSalary, 0)
                .toLocaleString("en-US")}{" "}
              <span className="text-label-md text-hr-on-surface-variant">
                EGP
              </span>
            </span>
            <span className="text-label-sm text-hr-on-surface-variant">
              تم الصرف
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-2 rounded-2xl bg-hr-surface-container-lowest p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-hr-on-surface-variant">
              المبالغ التي لم تُصرف
            </span>
            <div className="grid size-8 place-items-center rounded-lg bg-hr-surface-container-high text-hr-on-surface-variant">
              <Clock size={16} />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-headline-md font-bold text-hr-on-surface">
              106,500{" "}
              <span className="text-label-md text-hr-on-surface-variant">
                EGP
              </span>
            </span>
            <span className="text-label-sm text-hr-on-surface-variant">
              قيد التجهيز أو الانتظار
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-2 rounded-2xl bg-hr-error-container p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-label-md font-semibold text-hr-on-error-container">
              حسابات بنكية غير مكتملة
            </span>
            <div className="grid size-8 place-items-center rounded-lg bg-hr-error text-hr-on-error">
              <AlertTriangle size={16} />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-headline-md font-bold text-hr-on-error-container">
              3 حسابات
            </span>
            <span className="text-label-sm text-hr-on-error-container">
              مستبعدة تلقائياً من التحويل
            </span>
          </div>
        </div>
      </section>

      {/* 3 & 4. MAIN TABLE + SALARY DETAILS & BANK DATA PANEL */}
      <section className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* Main Table (8 cols) */}
        <div className="flex flex-col overflow-hidden rounded-2xl bg-hr-surface-container-lowest shadow-sm xl:col-span-8">
          <div className="flex flex-col justify-between gap-3 p-6">
            <h2 className="text-headline-md font-bold text-hr-on-surface">
              جدول مستحقات المدرسين (نظام النسبة فقط - Percentage Only)
            </h2>
            <div className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-hr-primary-fixed px-3 py-1.5 text-label-md text-hr-on-primary-fixed">
              <ShieldCheck size={16} className="text-hr-primary" />
              <span>
                يعرض هذا الكشف المدرسين بنظام النسبة فقط (Percentage Only) وفق
                الكشوف المعتمدة من HR
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-right">
              <thead>
                <tr className="bg-hr-surface-container-low text-label-sm text-hr-on-surface-variant">
                  <th className="whitespace-nowrap px-4 py-3">كود المدرس</th>
                  <th className="whitespace-nowrap px-4 py-3">اسم المدرس</th>
                  <th className="whitespace-nowrap px-4 py-3">
                    القسم / المادة
                  </th>
                  <th className="whitespace-nowrap px-4 py-3">الحصص</th>
                  <th className="whitespace-nowrap px-4 py-3">
                    إجمالي المستحقات
                  </th>
                  <th className="whitespace-nowrap px-4 py-3">المكافآت</th>
                  <th className="whitespace-nowrap px-4 py-3">الخصومات</th>
                  <th className="whitespace-nowrap px-4 py-3">
                    السلف المخصومة
                  </th>
                  <th className="whitespace-nowrap px-4 py-3">تأثير الإجازات</th>
                  <th className="whitespace-nowrap px-4 py-3">صافي المرتب</th>
                  <th className="whitespace-nowrap px-4 py-3">العملة</th>
                  <th className="whitespace-nowrap px-4 py-3">اعتماد HR</th>
                  <th className="whitespace-nowrap px-4 py-3">حالة الصرف</th>
                  <th className="whitespace-nowrap px-4 py-3">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hr-surface-container-low text-body-md text-hr-on-surface">
                {filteredPayroll.map((row) => {
                  const isSelected = row.code === selectedTeacher.code;
                  return (
                    <tr
                      key={row.code}
                      onClick={() => setSelectedCode(row.code)}
                      className={cn(
                        "cursor-pointer transition-colors",
                        isSelected
                          ? "bg-hr-primary-fixed/40 hover:bg-hr-primary-fixed/60"
                          : "hover:bg-hr-surface-container-low",
                      )}
                    >
                      <td className="whitespace-nowrap px-4 py-3.5 text-label-md font-semibold text-hr-primary">
                        {row.code}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-semibold">
                        {row.name}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-hr-on-surface-variant">
                        {row.subject}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        {row.sessionsCount} حصة
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        {row.baseDues.toLocaleString("en-US")}
                      </td>
                      <td
                        className={cn(
                          "whitespace-nowrap px-4 py-3.5",
                          row.bonuses > 0
                            ? "text-hr-primary"
                            : "text-hr-on-surface-variant",
                        )}
                      >
                        {row.bonuses > 0 ? `+${row.bonuses}` : "0"}
                      </td>
                      <td
                        className={cn(
                          "whitespace-nowrap px-4 py-3.5",
                          row.deductions < 0
                            ? "text-hr-error"
                            : "text-hr-on-surface-variant",
                        )}
                      >
                        {row.deductions}
                      </td>
                      <td
                        className={cn(
                          "whitespace-nowrap px-4 py-3.5",
                          row.loansDeducted < 0
                            ? "text-hr-error"
                            : "text-hr-on-surface-variant",
                        )}
                      >
                        {row.loansDeducted.toLocaleString("en-US")}
                      </td>
                      <td
                        className={cn(
                          "whitespace-nowrap px-4 py-3.5",
                          row.leaveImpact < 0
                            ? "text-hr-error"
                            : "text-hr-on-surface-variant",
                        )}
                      >
                        {row.leaveImpact}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-bold text-hr-on-surface">
                        {row.netSalary.toLocaleString("en-US")}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-label-md">
                        {row.currency}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span className="rounded-full bg-hr-primary-fixed px-2.5 py-1 text-label-sm text-hr-on-primary-fixed">
                          معتمد من HR
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-1 text-label-sm font-semibold",
                            STATUS_BADGE[row.disbursementStatus],
                          )}
                        >
                          {row.disbursementStatus}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <button
                          type="button"
                          title="عرض التفاصيل"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCode(row.code);
                          }}
                          className="rounded-lg p-1.5 text-hr-primary hover:bg-hr-surface-container-high"
                        >
                          <Eye size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* 4. SALARY DETAILS & BANK DATA PANEL (4 cols) */}
        <div className="flex flex-col gap-4 xl:col-span-4">
          {selectedTeacher ? (
            <>
              <div className="flex flex-col gap-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col">
                <span className="text-label-sm font-semibold text-hr-primary">
                  معاينة تفاصيل المرتب
                </span>
                <h3 className="text-headline-md font-bold text-hr-on-surface">
                  {selectedTeacher.name}
                </h3>
                <span className="text-body-sm text-hr-on-surface-variant">
                  {selectedTeacher.code} • {selectedTeacher.subject} •
                  Percentage Only
                </span>
              </div>
              <span
                className={cn(
                  "rounded-full px-3 py-1 text-label-sm font-semibold",
                  STATUS_BADGE[selectedTeacher.disbursementStatus],
                )}
              >
                {selectedTeacher.disbursementStatus}
              </span>
            </div>

            <div className="flex flex-col gap-2.5 rounded-xl bg-hr-surface-container-low p-4 text-body-md">
              <div className="flex justify-between">
                <span className="text-hr-on-surface-variant">
                  عدد الحصص (أكتوبر 2023)
                </span>
                <span className="font-semibold text-hr-on-surface">
                  {selectedTeacher.sessionsCount} حصة
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-hr-on-surface-variant">
                  إجمالي المستحقات الأساسية
                </span>
                <span className="font-semibold text-hr-on-surface">
                  {selectedTeacher.baseDues.toLocaleString("en-US")}{" "}
                  {selectedTeacher.currency}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-hr-on-surface-variant">المكافآت</span>
                <span className="font-semibold text-hr-primary">
                  {selectedTeacher.bonuses > 0
                    ? `+${selectedTeacher.bonuses}`
                    : "0"}{" "}
                  {selectedTeacher.currency}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-hr-on-surface-variant">الخصومات</span>
                <span className="font-semibold text-hr-error">
                  {selectedTeacher.deductions} {selectedTeacher.currency}
                </span>
              </div>
              <div className="flex items-start justify-between">
                <div className="flex flex-col">
                  <span className="text-hr-on-surface-variant">
                    السلف المخصومة
                  </span>
                  {selectedTeacher.loansNote && (
                    <span className="text-label-sm text-hr-on-surface-variant">
                      {selectedTeacher.loansNote}
                    </span>
                  )}
                </div>
                <span className="font-semibold text-hr-error">
                  {selectedTeacher.loansDeducted.toLocaleString("en-US")}{" "}
                  {selectedTeacher.currency}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-hr-on-surface-variant">
                  تأثير الإجازات
                </span>
                <span className="font-semibold text-hr-error">
                  {selectedTeacher.leaveImpact} {selectedTeacher.currency}
                </span>
              </div>

              <div className="mt-1 flex items-center justify-between rounded-xl bg-hr-surface-container-lowest p-3">
                <span className="text-headline-sm font-bold text-hr-on-surface">
                  صافي المرتب النهائي
                </span>
                <span className="text-headline-md font-bold text-hr-primary">
                  {selectedTeacher.netSalary.toLocaleString("en-US")}{" "}
                  {selectedTeacher.currency}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 rounded-xl bg-hr-surface-container-low p-3 text-body-sm text-hr-on-surface-variant">
              <div className="flex justify-between">
                <span>تاريخ التجهيز:</span>
                <span className="font-medium text-hr-on-surface">
                  28 أكتوبر 2023
                </span>
              </div>
              <div className="flex justify-between">
                <span>تاريخ اعتماد HR:</span>
                <span className="font-medium text-hr-on-surface">
                  30 أكتوبر 2023
                </span>
              </div>
              <div className="flex justify-between">
                <span>المسؤول المعتمد:</span>
                <span className="font-medium text-hr-on-surface">
                  أ. ريم القحطاني - مدير HR
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 rounded-xl bg-hr-secondary-fixed/50 p-3.5">
              <div className="flex items-start gap-2 text-body-sm text-hr-on-secondary-fixed-variant">
                <Lock size={16} className="mt-0.5 shrink-0" />
                <span>
                  البيانات المالية معتمدة من HR ولا يمكن تعديلها من المحاسب.
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  showToast(
                    `تم إرسال طلب مراجعة HR لكشف ${selectedTeacher.name}.`,
                  )
                }
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-hr-surface-container-lowest px-3 py-2 text-label-md font-semibold text-hr-on-surface shadow-xs transition-colors hover:bg-hr-surface-container-high"
              >
                <FilePenLine size={16} />
                <span>طلب مراجعة من HR</span>
              </button>
            </div>
          </div>

          {/* Bank Account Details Card */}
          <div className="flex flex-col gap-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-headline-sm font-bold text-hr-on-surface">
                بيانات الحساب البنكي
              </h3>
              {selectedTeacher.bankComplete ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-hr-primary-fixed px-2.5 py-1 text-label-sm font-semibold text-hr-on-primary-fixed">
                  <CheckCircle2 size={14} />
                  مكتمل وجاهز للتحويل
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-hr-error-container px-2.5 py-1 text-label-sm font-semibold text-hr-on-error-container">
                  <AlertTriangle size={14} />
                  بيانات بنكية ناقصة
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-body-sm">
              <div className="col-span-2 flex flex-col gap-0.5 rounded-xl bg-hr-surface-container-low p-3">
                <span className="text-label-sm text-hr-on-surface-variant">
                  اسم صاحب الحساب
                </span>
                <span className="font-semibold text-hr-on-surface">
                  {selectedTeacher.bankHolder}
                </span>
              </div>
              <div className="flex flex-col gap-0.5 rounded-xl bg-hr-surface-container-low p-3">
                <span className="text-label-sm text-hr-on-surface-variant">
                  اسم البنك
                </span>
                <span className="font-semibold text-hr-on-surface">
                  {selectedTeacher.bankName}
                </span>
              </div>
              <div className="flex flex-col gap-0.5 rounded-xl bg-hr-surface-container-low p-3">
                <span className="text-label-sm text-hr-on-surface-variant">
                  رقم الحساب
                </span>
                <span className="font-semibold text-hr-on-surface" dir="ltr">
                  {selectedTeacher.accountMasked}
                </span>
              </div>
              <div className="col-span-2 flex flex-col gap-0.5 rounded-xl bg-hr-surface-container-low p-3">
                <span className="text-label-sm text-hr-on-surface-variant">
                  IBAN
                </span>
                <span className="font-semibold text-hr-on-surface" dir="ltr">
                  {selectedTeacher.iban}
                </span>
              </div>
              <div className="flex flex-col gap-0.5 rounded-xl bg-hr-surface-container-low p-3">
                <span className="text-label-sm text-hr-on-surface-variant">
                  SWIFT Code
                </span>
                <span className="font-semibold text-hr-on-surface" dir="ltr">
                  {selectedTeacher.swift}
                </span>
              </div>
              <div className="flex flex-col gap-0.5 rounded-xl bg-hr-surface-container-low p-3">
                <span className="text-label-sm text-hr-on-surface-variant">
                  نوع الحساب / العملة
                </span>
                <span className="font-semibold text-hr-on-surface">
                  جاري • {selectedTeacher.currency}
                </span>
              </div>
            </div>
          </div>
            </>
          ) : (
            <div className="rounded-2xl bg-hr-surface-container-lowest p-6 text-center text-body-md text-hr-on-surface-variant shadow-sm">
              لا توجد مستحقات مدرسين مسجلة حاليًا لعرض تفاصيلها.
            </div>
          )}
        </div>
      </section>

      {/* 5. BANK TRANSFER PREPARATION & EXCEL PREVIEW */}
      <section className="flex flex-col gap-5 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex flex-col gap-1">
            <h2 className="text-headline-md font-bold text-hr-on-surface">
              تجهيز ملف البنك (Bank Transfer Preparation)
            </h2>
            <p className="text-body-md text-hr-on-surface-variant">
              حدد المدرسين المؤهلين للتحويل البنكي. يتم استبعاد الحسابات غير
              المكتملة أو المدفوعة مسبقاً تلقائياً.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowExcelPreview((v) => !v)}
              className="flex items-center gap-2 rounded-xl bg-hr-surface-container-low px-4 py-2.5 text-label-lg text-hr-on-surface transition-colors hover:bg-hr-surface-container-high"
            >
              <Table2 size={18} />
              <span>معاينة ملف البنك</span>
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="flex items-center gap-2 rounded-xl bg-hr-primary-container px-4 py-2.5 text-label-lg font-semibold text-hr-on-primary shadow-sm transition-all hover:opacity-95 active:scale-95"
            >
              <Download size={18} />
              <span>تصدير Excel (XLSX)</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 rounded-xl bg-hr-surface-container-low p-4 md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-2">
              <span className="text-label-md text-hr-on-surface-variant">
                عدد التحويلات المحددة:
              </span>
              <span className="text-headline-sm font-bold text-hr-primary">
                {selectedForTransfer.length}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-label-md text-hr-on-surface-variant">
                الإجمالي المحدد:
              </span>
              <span className="text-headline-sm font-bold text-hr-on-surface">
                {selectedTransferTotal.toLocaleString("en-US")} {currencyFilter}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-hr-error-container px-3.5 py-2 text-label-md text-hr-on-error-container">
            <Info size={18} className="shrink-0" />
            <span>
              تنبيه: تم استبعاد 3 حسابات بنكية غير مكتملة تلقائياً (منها أ. نورة
              السديري).
            </span>
          </div>
        </div>

        {/* Eligible Teachers Checkboxes */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {payroll
            .filter((t) => t.disbursementStatus !== "Paid")
            .map((t) => {
              if (!t.bankComplete) {
                return (
                  <div
                    key={t.code}
                    className="flex items-center gap-3 rounded-xl bg-hr-error-container/60 p-3 opacity-80"
                  >
                    <input type="checkbox" disabled className="size-4" />
                    <div className="flex flex-col">
                      <span className="text-body-md font-semibold text-hr-on-error-container">
                        {t.name} ({t.code})
                      </span>
                      <span className="text-label-sm text-hr-on-error-container">
                        مستبعد - بيانات بنكية ناقصة
                      </span>
                    </div>
                  </div>
                );
              }
              const checked = selectedForTransfer.includes(t.code);
              return (
                <label
                  key={t.code}
                  className="flex cursor-pointer items-center gap-3 rounded-xl bg-hr-surface-container-low p-3 transition-colors hover:bg-hr-surface-container"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleTransferTeacher(t.code)}
                    className="size-4 accent-hr-primary"
                  />
                  <div className="flex flex-col">
                    <span className="text-body-md font-semibold text-hr-on-surface">
                      {t.name} ({t.code})
                    </span>
                    <span
                      className={cn(
                        "text-label-sm",
                        t.disbursementStatus === "Failed"
                          ? "text-hr-error"
                          : t.disbursementStatus === "Prepared"
                            ? "text-hr-primary"
                            : "text-hr-on-surface-variant",
                      )}
                    >
                      {t.netSalary.toLocaleString("en-US")} {t.currency} •{" "}
                      {t.disbursementStatus}
                    </span>
                  </div>
                </label>
              );
            })}
        </div>

        {/* Compact Excel Preview Card */}
        {showExcelPreview && (
          <div className="flex flex-col gap-3 rounded-xl bg-hr-surface-container-low p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileSpreadsheet size={18} className="text-hr-primary" />
                <span className="text-label-lg font-semibold text-hr-on-surface">
                  معاينة هيكل ملف البنك (Payroll_Oct_2023_EGP.xlsx)
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="rounded-lg bg-hr-primary px-2.5 py-1 text-label-sm text-hr-on-primary">
                  Transfers Sheet
                </span>
                <span className="rounded-lg bg-hr-surface-container-lowest px-2.5 py-1 text-label-sm text-hr-on-surface-variant">
                  Summary Tab
                </span>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl bg-hr-surface-container-lowest p-2">
              <table className="w-full text-left text-body-sm" dir="ltr">
                <thead>
                  <tr className="bg-hr-surface-container-low text-label-sm text-hr-on-surface-variant">
                    <th className="whitespace-nowrap px-3 py-2">
                      Employee Code
                    </th>
                    <th className="whitespace-nowrap px-3 py-2">
                      Beneficiary Name
                    </th>
                    <th className="whitespace-nowrap px-3 py-2">Bank Name</th>
                    <th className="whitespace-nowrap px-3 py-2">
                      Account Number
                    </th>
                    <th className="whitespace-nowrap px-3 py-2">IBAN</th>
                    <th className="whitespace-nowrap px-3 py-2">SWIFT Code</th>
                    <th className="whitespace-nowrap px-3 py-2">Currency</th>
                    <th className="whitespace-nowrap px-3 py-2">
                      Net Salary Amount
                    </th>
                    <th className="whitespace-nowrap px-3 py-2">
                      Payroll Period
                    </th>
                  </tr>
                </thead>
                <tbody className="text-hr-on-surface">
                  <tr>
                    <td className="whitespace-nowrap px-3 py-2">TCH-104</td>
                    <td className="whitespace-nowrap px-3 py-2">
                      Ahmed Mohamed Ali
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      National Bank of Egypt
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      100000004821
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      EG380003004810000000048219012
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">NBEGEGCX</td>
                    <td className="whitespace-nowrap px-3 py-2">EGP</td>
                    <td className="whitespace-nowrap px-3 py-2 font-semibold">
                      10000.00
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">2023-10</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* 6. RECORD DISBURSEMENT & DISBURSEMENT HISTORY */}
      <section className="flex flex-col gap-5 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex flex-col gap-1">
            <h2 className="text-headline-md font-bold text-hr-on-surface">
              تسجيل عملية الصرف وسجل التحويلات
            </h2>
            <div className="inline-flex items-center gap-1.5 text-body-sm text-hr-on-surface-variant">
              <Info size={16} className="text-hr-primary" />
              <span>
                تصدير ملف Excel يغيّر الحالة إلى Prepared فقط؛ يجب تسجيل الصرف
                الفعلي بعد التحويل لتحويلها إلى Paid.
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDisbursementModalOpen(true)}
            className="inline-flex items-center gap-2 self-start rounded-xl bg-hr-primary-container px-4 py-2.5 text-label-lg font-semibold text-hr-on-primary shadow-sm transition-all hover:opacity-95 active:scale-95 md:self-auto"
          >
            <CreditCard size={18} />
            <span>تسجيل عملية صرف جديدة</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-right">
            <thead>
              <tr className="bg-hr-surface-container-low text-label-sm text-hr-on-surface-variant">
                <th className="whitespace-nowrap px-4 py-3">اسم المدرس</th>
                <th className="whitespace-nowrap px-4 py-3">فترة المرتب</th>
                <th className="whitespace-nowrap px-4 py-3">صافي المرتب</th>
                <th className="whitespace-nowrap px-4 py-3">العملة</th>
                <th className="whitespace-nowrap px-4 py-3">تاريخ الصرف</th>
                <th className="whitespace-nowrap px-4 py-3">البنك</th>
                <th className="whitespace-nowrap px-4 py-3">رقم مرجع التحويل</th>
                <th className="whitespace-nowrap px-4 py-3">المحاسب</th>
                <th className="whitespace-nowrap px-4 py-3">حالة الصرف</th>
                <th className="whitespace-nowrap px-4 py-3">إثبات التحويل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hr-surface-container-low text-body-md text-hr-on-surface">
              {history.map((h) => (
                <tr
                  key={h.id}
                  className="transition-colors hover:bg-hr-surface-container-low"
                >
                  <td className="whitespace-nowrap px-4 py-3.5 font-semibold">
                    {h.teacherName}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">{h.period}</td>
                  <td className="whitespace-nowrap px-4 py-3.5 font-bold">
                    {h.netSalary.toLocaleString("en-US")}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    {h.currency}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    {h.paidDate}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    {h.bankName}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-label-md" dir="ltr">
                    {h.referenceCode}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    {h.accountant}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <span className="rounded-full bg-hr-primary px-2.5 py-1 text-label-sm text-hr-on-primary">
                      {h.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        showToast(`عرض إثبات التحويل للمرجع ${h.referenceCode}.`)
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-hr-surface-container-low px-3 py-1 text-label-md text-hr-primary hover:bg-hr-surface-container-high"
                    >
                      <Receipt size={15} />
                      <span>عرض إثبات التحويل</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 7. IMMUTABLE AUDIT LOG */}
      <section className="flex flex-col gap-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-headline-md font-bold text-hr-on-surface">
            سجل التدقيق المالي (Immutable Audit Log)
          </h2>
          <span className="rounded-full bg-hr-surface-container-low px-3 py-1 text-label-sm text-hr-on-surface-variant">
            للقراءة فقط
          </span>
        </div>

        <div className="flex flex-col gap-2.5">
          {auditLog.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-hr-surface-container-low p-3.5"
            >
              <div className="flex items-center gap-3">
                {item.icon === "download" ? (
                  <Download size={18} className="text-hr-primary" />
                ) : item.icon === "paid" ? (
                  <Banknote size={18} className="text-hr-primary" />
                ) : (
                  <FilePenLine
                    size={18}
                    className="text-hr-on-surface-variant"
                  />
                )}
                <div className="flex flex-col">
                  <span className="text-body-md font-semibold text-hr-on-surface">
                    {item.title}
                  </span>
                  <span className="text-label-sm text-hr-on-surface-variant">
                    {item.subtitle}
                  </span>
                </div>
              </div>
              <span
                className="text-label-sm text-hr-on-surface-variant"
                dir="ltr"
              >
                {item.timestamp}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* MODAL: Record New Disbursement */}
      {disbursementModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleRecordDisbursement}
            className="flex w-full max-w-lg flex-col gap-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-headline-md font-bold text-hr-on-surface">
                تسجيل عملية صرف جديدة
              </h3>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => setDisbursementModalOpen(false)}
                className="rounded-lg p-1 text-hr-on-surface-variant hover:bg-hr-surface-container-low"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1 sm:col-span-2">
                <label className="text-label-md text-hr-on-surface-variant">
                  المدرس
                </label>
                <select
                  value={disbTeacherCode}
                  onChange={(e) => setDisbTeacherCode(e.target.value)}
                  className="h-10 rounded-xl bg-hr-surface-container-low px-3 text-body-md text-hr-on-surface focus:outline-none"
                >
                  {payroll
                    .filter((t) => t.bankComplete && t.disbursementStatus !== "Paid")
                    .map((t) => (
                      <option key={t.code} value={t.code}>
                        {t.name} ({t.code}) - {t.netSalary.toLocaleString("en-US")}{" "}
                        {t.currency}
                      </option>
                    ))}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-label-md text-hr-on-surface-variant">
                  تاريخ التحويل
                </label>
                <input
                  type="date"
                  value={disbDate}
                  onChange={(e) => setDisbDate(e.target.value)}
                  className="h-10 rounded-xl bg-hr-surface-container-low px-3 text-body-md text-hr-on-surface focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-label-md text-hr-on-surface-variant">
                  رقم مرجع التحويل
                </label>
                <input
                  type="text"
                  value={disbRef}
                  onChange={(e) => setDisbRef(e.target.value)}
                  placeholder="TRX-000000"
                  className="h-10 rounded-xl bg-hr-surface-container-low px-3 text-body-md text-hr-on-surface focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-1 sm:col-span-2">
                <label className="text-label-md text-hr-on-surface-variant">
                  ملاحظات
                </label>
                <textarea
                  rows={2}
                  value={disbNotes}
                  onChange={(e) => setDisbNotes(e.target.value)}
                  placeholder="أدخل أي ملاحظات إضافية..."
                  className="rounded-xl bg-hr-surface-container-low p-3 text-body-md text-hr-on-surface focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDisbursementModalOpen(false)}
                className="rounded-xl bg-hr-surface-container-low px-4 py-2 text-label-lg text-hr-on-surface"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="rounded-xl bg-hr-primary-container px-4 py-2 text-label-lg font-semibold text-hr-on-primary hover:opacity-95"
              >
                حفظ وتأكيد الصرف
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
