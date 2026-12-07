"use client";
// app/admin/(panel)/hr/advance-requests/advance-requests-view.tsx
// HR Advance Requests view (طلبات السلف المالية) matching the reference HTML & visual screenshot.

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRightLeft,
  BadgeCheck,
  Banknote,
  BookOpen,
  Check,
  CheckCheck,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSearch,
  FolderInput,
  Inbox,
  Info,
  Landmark,
  MailOpen,
  MessageSquare,
  Plus,
  ReceiptText,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import { hrApiFetch, type ApiEmployee } from "@/services/hr-api";
import {
  type AdvanceRequest,
  type AdvanceStatus,
  type DepartmentKey,
} from "./data";

type QuickTab = "all" | "hr-action" | "accounting" | "approved";
type SortMode = "date-desc" | "date-asc" | "amount-desc" | "amount-asc";

const AVATAR_TONE: Record<AdvanceRequest["avatarTone"], string> = {
  primary: "bg-hr-primary-fixed text-hr-on-primary-fixed",
  secondary: "bg-hr-secondary-fixed text-hr-on-secondary-fixed",
  neutral: "bg-hr-surface-container-high text-hr-on-surface",
  tertiary: "bg-hr-tertiary-fixed text-hr-on-tertiary-fixed",
  error: "bg-hr-error-container text-hr-on-error-container",
};

const ACTION_CHIP_TONE: Record<
  NonNullable<AdvanceRequest["actionStatusChip"]>["tone"],
  string
> = {
  secondary: "bg-hr-surface-container text-hr-secondary",
  tertiary: "bg-hr-tertiary-fixed/40 text-hr-tertiary",
  error: "bg-hr-error-container/40 text-hr-on-error-container",
  neutral: "bg-hr-surface-container-low text-hr-on-surface-variant",
};

function renderStatusBadge(status: AdvanceStatus) {
  switch (status) {
    case "new":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-hr-primary-fixed/80 px-3 py-1 text-label-sm font-semibold text-hr-on-primary-fixed">
          <span className="h-1.5 w-1.5 rounded-full bg-hr-primary" />
          جديد
        </span>
      );
    case "review":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-label-sm font-semibold text-amber-800">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-600" />
          قيد المراجعة
        </span>
      );
    case "accounting":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-hr-secondary-fixed px-3 py-1 text-label-sm font-semibold text-hr-on-secondary-fixed">
          <span className="h-1.5 w-1.5 rounded-full bg-hr-secondary" />
          لدى الحسابات
        </span>
      );
    case "approved":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-hr-tertiary-fixed px-3 py-1 text-label-sm font-semibold text-hr-on-tertiary-fixed">
          <span className="h-1.5 w-1.5 rounded-full bg-hr-tertiary" />
          تمت الموافقة
        </span>
      );
    case "rejected":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-hr-error-container px-3 py-1 text-label-sm font-semibold text-hr-on-error-container">
          <span className="h-1.5 w-1.5 rounded-full bg-hr-error" />
          مرفوض مالياً
        </span>
      );
    case "received":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-hr-surface-container-highest px-3 py-1 text-label-sm font-semibold text-hr-on-surface-variant">
          <span className="h-1.5 w-1.5 rounded-full bg-hr-on-surface-variant" />
          تم الصرف والاستلام
        </span>
      );
  }
}

function getDrawerBadgeMeta(status: AdvanceStatus) {
  switch (status) {
    case "new":
      return {
        label: "جديد (New)",
        className:
          "rounded-full bg-hr-primary-fixed px-2.5 py-0.5 text-label-sm font-bold text-hr-on-primary-fixed",
        canSend: true,
        buttonLabel: "إرسال الطلب إلى الحسابات",
      };
    case "review":
      return {
        label: "قيد المراجعة",
        className:
          "rounded-full bg-amber-100 px-2.5 py-0.5 text-label-sm font-bold text-amber-800",
        canSend: true,
        buttonLabel: "إرسال الطلب إلى الحسابات",
      };
    case "accounting":
      return {
        label: "لدى الحسابات",
        className:
          "rounded-full bg-hr-secondary-fixed px-2.5 py-0.5 text-label-sm font-bold text-hr-on-secondary-fixed",
        canSend: false,
        buttonLabel: "أُحيل بالفعل لقسم المالية",
      };
    case "approved":
      return {
        label: "تمت الموافقة",
        className:
          "rounded-full bg-hr-tertiary-fixed px-2.5 py-0.5 text-label-sm font-bold text-hr-on-tertiary-fixed",
        canSend: false,
        buttonLabel: "طلب معتمد ومكتمل",
      };
    case "rejected":
      return {
        label: "مرفوض مالياً",
        className:
          "rounded-full bg-hr-error-container px-2.5 py-0.5 text-label-sm font-bold text-hr-on-error-container",
        canSend: false,
        buttonLabel: "مرفوض من الحسابات",
      };
    case "received":
      return {
        label: "تم الصرف",
        className:
          "rounded-full bg-hr-surface-container-highest px-2.5 py-0.5 text-label-sm font-bold text-hr-on-surface-variant",
        canSend: false,
        buttonLabel: "تم الاستلام والصرف",
      };
  }
}

export function AdvanceRequestsView({
  initialRequests,
}: {
  initialRequests: AdvanceRequest[];
}) {
  const [requests, setRequests] = useState<AdvanceRequest[]>(initialRequests);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | AdvanceStatus>("all");
  const [deptFilter, setDeptFilter] = useState<"all" | DepartmentKey>("all");
  const [sortMode, setSortMode] = useState<SortMode>("date-desc");
  const [quickTab, setQuickTab] = useState<QuickTab>("all");

  // Drawer & Modal states
  const [drawerRequestId, setDrawerRequestId] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<AdvanceRequest | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);

  // HR Checklist state inside drawer
  const [checklist, setChecklist] = useState({
    probationPassed: true,
    noDisciplinaryPenalties: true,
    withinHalfSalaryCap: true,
  });

  // Toast Notification state
  const [toast, setToast] = useState<{ title: string; message: string } | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [employees, setEmployees] = useState<ApiEmployee[]>([]);
  const [newAdv, setNewAdv] = useState({
    employeeId: "",
    amount: "3000",
    installmentMonths: "5",
    reason: "",
  });

  useEffect(() => {
    setRequests(initialRequests);
  }, [initialRequests]);

  useEffect(() => {
    if (!createOpen || employees.length > 0) return;
    hrApiFetch<{ items: ApiEmployee[] }>("/employees")
      .then((res) => {
        const list = (res.items ?? []).filter((e) => e.roleId !== "ceo");
        setEmployees(list);
        if (list[0]) {
          setNewAdv((p) => ({ ...p, employeeId: p.employeeId || list[0].id }));
        }
      })
      .catch(() => {});
  }, [createOpen, employees.length]);

  const showToast = (title: string, message: string) => {
    setToast({ title, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.title === title ? null : prev));
    }, 4000);
  };

  // Live KPIs computed directly from requests
  const kpiTotalCount = requests.length;
  const kpiTotalAmountFormatted = useMemo(() => {
    const sum = requests.reduce((acc, r) => acc + (r.amount || 0), 0);
    return `${sum.toLocaleString("en-US")} ج.م`;
  }, [requests]);
  const kpiNewCount = requests.filter((r) => r.status === "new").length;
  const kpiReviewCount = requests.filter((r) => r.status === "review").length;
  const kpiAccountingCount = requests.filter((r) => r.status === "accounting").length;
  const kpiApprovedCount = requests.filter((r) => r.status === "approved").length;
  const kpiRejectedCount = requests.filter((r) => r.status === "rejected").length;
  const kpiHrActionCount = kpiNewCount + kpiReviewCount;

  // Filtered + sorted rows
  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = requests.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (deptFilter !== "all" && r.departmentKey !== deptFilter) return false;
      if (quickTab === "hr-action" && r.status !== "new" && r.status !== "review") return false;
      if (quickTab === "accounting" && r.status !== "accounting") return false;
      if (quickTab === "approved" && r.status !== "approved") return false;
      if (q) {
        const hay =
          `${r.id} ${r.employeeName} ${r.employeeCode} ${r.jobTitle} ${r.departmentChip} ${r.reasonShort}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortMode === "date-desc") return list;
    return [...list].sort((a, b) => {
      if (sortMode === "date-asc") return a.submittedOrder - b.submittedOrder;
      if (sortMode === "amount-desc") return b.amount - a.amount;
      if (sortMode === "amount-asc") return a.amount - b.amount;
      return 0;
    });
  }, [requests, searchQuery, statusFilter, deptFilter, quickTab, sortMode]);

  const activeDrawerRequest = useMemo(
    () =>
      requests.find((r) => r.id === drawerRequestId) ??
      requests.find((r) => r.id === "ADV-2024-093") ??
      requests[0],
    [requests, drawerRequestId],
  );

  const openDetailsDrawer = (req: AdvanceRequest) => {
    setChecklist({
      probationPassed: true,
      noDisciplinaryPenalties: true,
      withinHalfSalaryCap: req.installmentNoteTone !== "error",
    });
    setDrawerRequestId(req.id);
  };

  const closeDetailsDrawer = () => setDrawerRequestId(null);

  const triggerSendToAccounting = (req: AdvanceRequest) => {
    setConfirmTarget(req);
  };

  const executeSendToAccounting = async () => {
    if (!confirmTarget || submitting) return;
    const target = confirmTarget;
    setSubmitting(true);
    try {
      const res = await hrApiFetch<{ item: AdvanceRequest }>(
        `/advances/${encodeURIComponent(target.id)}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status: "accounting" }),
        },
      );
      setRequests((prev) =>
        prev.map((r) => (r.id === target.id && res.item ? res.item : r)),
      );
      setConfirmTarget(null);
      setDrawerRequestId(null);
      showToast(
        `تم إرسال الطلب ${target.id} للحسابات`,
        `أُحيلت معاملة (${target.employeeName}) بنجاح للمالية للتحقق من السيولة والاعتماد.`,
      );
    } catch (err) {
      showToast(
        "تعذر تحديث حالة الطلب",
        err instanceof Error ? err.message : "حدث خطأ غير متوقع.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateAdvance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdv.employeeId || submitting) return;
    setSubmitting(true);
    try {
      const res = await hrApiFetch<{ item: AdvanceRequest }>("/advances", {
        method: "POST",
        body: JSON.stringify({
          employeeId: newAdv.employeeId,
          amount: Number(newAdv.amount),
          installmentMonths: Number(newAdv.installmentMonths),
          reason: newAdv.reason.trim(),
        }),
      });
      if (res.item) {
        setRequests((prev) => [res.item, ...prev]);
      }
      setCreateOpen(false);
      setNewAdv((p) => ({ ...p, reason: "" }));
      showToast("تم تسجيل طلب السلفة", "تم حفظ الطلب في قاعدة البيانات بنجاح.");
    } catch (err) {
      showToast(
        "تعذر تسجيل الطلب",
        err instanceof Error ? err.message : "حدث خطأ غير متوقع.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "رقم الطلب",
      "الموظف",
      "الوظيفة",
      "الرقم الوظيفي",
      "القسم",
      "المبلغ المطلوب (ر.س)",
      "الأقساط",
      "سبب السلفة",
      "تاريخ التقديم",
      "الحالة",
    ];
    const body = filteredRows.map((r) => [
      r.id,
      r.employeeName,
      r.jobTitle,
      r.employeeCode,
      r.departmentChip,
      r.amountFormatted,
      r.installmentNote,
      r.reasonShort,
      r.submittedAt,
      r.status,
    ]);
    const csv = [headers, ...body]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "advance-requests.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast("تم تصدير الكشف بنجاح", "تم تنزيل ملف كشف طلبات السلف المالية بصيغة CSV/Excel.");
  };

  const drawerBadge = activeDrawerRequest
    ? getDrawerBadgeMeta(activeDrawerRequest.status)
    : null;

  return (
    <div className="flex w-full flex-col">
      {/* Toast Notification Container */}
      {toast && (
        <div
          role="status"
          className="fixed top-20 left-8 z-[70] transition-all duration-300"
        >
          <div className="flex items-center gap-4 rounded-xl border border-hr-tertiary-container/30 bg-hr-surface-container-lowest px-6 py-4 text-hr-on-surface shadow-xl">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-hr-tertiary-fixed text-hr-on-tertiary-fixed">
              <CheckCircle2 size={20} />
            </div>
            <div className="flex flex-col text-right">
              <span className="text-label-lg font-semibold text-hr-on-surface">
                {toast.title}
              </span>
              <span className="text-body-sm text-hr-on-surface-variant">
                {toast.message}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Breadcrumbs & Quick Executive Header */}
      <div className="mb-8 flex flex-col gap-4">
        <nav
          aria-label="مسار التنقل"
          className="flex items-center gap-2 text-label-md text-hr-on-surface-variant"
        >
          <Link
            href="/admin/people/dashboard"
            className="transition-colors hover:text-hr-primary"
          >
            البوابة الإدارية
          </Link>
          <span>/</span>
          <Link
            href="/admin/people/dashboard"
            className="transition-colors hover:text-hr-primary"
          >
            الموارد البشرية
          </Link>
          <span>/</span>
          <span className="font-semibold text-hr-primary">طلبات السلف المالية</span>
        </nav>

        <div className="relative flex flex-col items-start justify-between gap-6 overflow-hidden rounded-xl bg-hr-surface-container-lowest p-8 shadow-sm xl:flex-row xl:items-center">
          {/* Decorative Atmospheric Glow */}
          <div className="pointer-events-none absolute -top-12 -left-12 h-64 w-64 rounded-full bg-hr-primary-container/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 left-48 h-56 w-56 rounded-full bg-hr-secondary-container/10 blur-2xl" />

          <div className="z-10 flex max-w-3xl flex-col gap-1">
            <div className="flex items-center gap-2">
              <Banknote size={28} className="text-hr-primary" />
              <h1 className="text-headline-lg text-hr-on-surface">
                طلبات السلف المالية (Advance Requests)
              </h1>
            </div>
            <p className="text-body-md leading-relaxed text-hr-on-surface-variant">
              مراجعة طلبات السلف المقدمة من كادر الأكاديمية والتحقق من الاستحقاق والبيانات
              تمهيداً لإحالتها لقسم الحسابات والمالية للبت فيها واعتماد جدول الأقساط.
            </p>
            <div className="mt-1 flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-hr-secondary-container" />
              <span className="text-label-sm font-semibold text-hr-secondary">
                تنبيه تنظيمي: صلاحية الصرف المالي والاعتماد النهائي أو الرفض مقتصرة حصرياً على
                الإدارة المالية والحسابات.
              </span>
            </div>
          </div>

          <div className="z-10 flex w-full flex-wrap items-center justify-end gap-4 xl:w-auto">
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="flex items-center gap-2 rounded-xl bg-hr-primary-container px-5 py-2.5 text-label-lg text-hr-on-primary shadow-sm transition-all hover:opacity-95 cursor-pointer"
            >
              <Plus size={20} />
              <span>طلب سلفة جديد</span>
            </button>
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="flex items-center gap-2 rounded-xl bg-hr-surface-container-low px-6 py-2.5 text-label-lg text-hr-primary transition-all hover:bg-hr-surface-container"
            >
              <BookOpen size={20} />
              <span>دليل وضوابط السلف</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="flex items-center gap-2 rounded-xl bg-hr-surface-container-low px-6 py-2.5 text-label-lg text-hr-on-surface transition-all hover:bg-hr-surface-container"
            >
              <Download size={20} />
              <span>تصدير الكشف (Excel/PDF)</span>
            </button>
          </div>
        </div>
      </div>

      {createOpen && (
        <form
          onSubmit={handleCreateAdvance}
          className="mb-6 grid grid-cols-1 gap-4 rounded-xl bg-hr-surface-container-lowest p-5 shadow-sm md:grid-cols-12"
        >
          <div className="md:col-span-4">
            <label className="mb-1 block text-label-sm font-semibold text-hr-on-surface-variant">
              الموظف
            </label>
            <select
              required
              value={newAdv.employeeId}
              onChange={(e) =>
                setNewAdv((p) => ({ ...p, employeeId: e.target.value }))
              }
              className="h-11 w-full rounded-xl bg-hr-surface-container-low px-3 text-body-md text-hr-on-surface"
            >
              {employees.length === 0 ? (
                <option value="">لا يوجد موظفون</option>
              ) : (
                employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.fullName} ({emp.code})
                  </option>
                ))
              )}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-label-sm font-semibold text-hr-on-surface-variant">
              المبلغ
            </label>
            <input
              type="number"
              min={1}
              required
              value={newAdv.amount}
              onChange={(e) =>
                setNewAdv((p) => ({ ...p, amount: e.target.value }))
              }
              className="h-11 w-full rounded-xl bg-hr-surface-container-low px-3 text-body-md text-hr-on-surface"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-label-sm font-semibold text-hr-on-surface-variant">
              عدد الأقساط (أشهر)
            </label>
            <input
              type="number"
              min={1}
              max={36}
              required
              value={newAdv.installmentMonths}
              onChange={(e) =>
                setNewAdv((p) => ({ ...p, installmentMonths: e.target.value }))
              }
              className="h-11 w-full rounded-xl bg-hr-surface-container-low px-3 text-body-md text-hr-on-surface"
            />
          </div>
          <div className="md:col-span-4">
            <label className="mb-1 block text-label-sm font-semibold text-hr-on-surface-variant">
              سبب السلفة
            </label>
            <input
              type="text"
              required
              value={newAdv.reason}
              onChange={(e) =>
                setNewAdv((p) => ({ ...p, reason: e.target.value }))
              }
              placeholder="اكتب سبب طلب السلفة..."
              className="h-11 w-full rounded-xl bg-hr-surface-container-low px-3 text-body-md text-hr-on-surface"
            />
          </div>
          <div className="flex justify-end gap-2 md:col-span-12">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="h-10 rounded-xl bg-hr-surface-container px-4 text-label-md font-semibold text-hr-on-surface"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={submitting || !newAdv.employeeId}
              className="h-10 rounded-xl bg-hr-primary-container px-5 text-label-md font-bold text-hr-on-primary disabled:opacity-50"
            >
              حفظ الطلب
            </button>
          </div>
        </form>
      )}
        {/* KPI Stats Cards (6 Bespoke Metric Panels) */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">

          {/* Card 1: Total Requests */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-xl bg-hr-surface-container-lowest p-6 shadow-sm transition-all hover:shadow-md">
             <div className="absolute top-0 right-0 left-0 h-1 bg-blue-600" />
             <div className="flex items-center justify-between">
               <span className="text-label-md font-medium text-hr-on-surface-variant">
                إجمالي طلبات السلف
               </span>
               <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-hr-surface-container-low text-blue-600">
               <Wallet size={20} />
              </div>
            </div>

            <div className="mt-4">
              <div className="text-display-xl leading-none font-bold text-hr-on-surface">
                {kpiTotalCount}
              </div>
              <div className="mt-2 flex items-center justify-between text-label-sm text-hr-on-surface-variant">
                <span>إجمالي المبالغ:</span>
                <span className="font-semibold text-blue-600">
                  {kpiTotalAmountFormatted}
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: New Requests */}
          <div className="group relative flex flex-col justify-between overflow-hidden rounded-xl bg-hr-surface-container-lowest p-6 shadow-sm transition-all hover:shadow-md">
            <div className="absolute top-0 right-0 left-0 h-1 bg-hr-primary" />
            <div className="flex items-center justify-between">
              <span className="text-label-md font-medium text-hr-on-surface-variant">
                الطلبات الجديدة
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-hr-primary-fixed text-hr-on-primary-fixed">
                <MailOpen size={20} />
              </div>
            </div>
            <div className="mt-4">
              <div className="flex items-baseline gap-2">
                <span className="text-display-xl leading-none font-semibold tabular-nums text-hr-primary">
                  {kpiNewCount}
                </span>
                <span className="h-2 w-2 rounded-full bg-hr-primary" />
              </div>
              <div className="mt-2 text-label-sm font-semibold text-hr-primary">
                تتطلب تدقيق HR المبدئي
              </div>
            </div>
          </div>

          {/* Card 3: Under Review */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-xl bg-hr-surface-container-lowest p-6 shadow-sm transition-all hover:shadow-md">
            <div className="absolute top-0 right-0 left-0 h-1 bg-amber-500" />
            <div className="flex items-center justify-between">
              <span className="text-label-md font-medium text-hr-on-surface-variant">
                قيد المراجعة
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                <FileSearch size={20} />
              </div>
            </div>
            <div className="mt-4">
              <div className="text-display-xl leading-none font-bold text-amber-700">
                {kpiReviewCount}
              </div>
              <div className="mt-2 text-label-sm text-hr-on-surface-variant">
                استكمال المستندات والشروط
              </div>
            </div>
          </div>

          {/* Card 4: Sent to Accounting */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-xl bg-hr-surface-container-lowest p-6 shadow-sm transition-all hover:shadow-md">
            <div className="absolute top-0 right-0 left-0 h-1 bg-hr-secondary" />
            <div className="flex items-center justify-between">
              <span className="text-label-md font-medium text-hr-on-surface-variant">
                لدى الحسابات
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-hr-secondary-fixed text-hr-on-secondary-fixed">
                <Landmark size={20} />
              </div>
            </div>
            <div className="mt-4">
              <div className="text-display-xl leading-none font-bold text-hr-secondary">
                {kpiAccountingCount}
              </div>
              <div className="mt-2 text-label-sm font-semibold text-hr-secondary">
                بانتظار تدقيق السيولة
              </div>
            </div>
          </div>

          {/* Card 5: Approved */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-xl bg-hr-surface-container-lowest p-6 shadow-sm transition-all hover:shadow-md">
            <div className="absolute top-0 right-0 left-0 h-1 bg-hr-tertiary" />
            <div className="flex items-center justify-between">
              <span className="text-label-md font-medium text-hr-on-surface-variant">
                تمت الموافقة
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-hr-tertiary-fixed text-hr-on-tertiary-fixed">
                <CheckCircle2 size={20} />
              </div>
            </div>
            <div className="mt-4">
              <div className="text-display-xl leading-none font-bold text-hr-tertiary">
                {kpiApprovedCount}
              </div>
              <div className="mt-2 text-label-sm font-semibold text-hr-tertiary-container">
                معتمدة للإدراج بالمسير
              </div>
            </div>
          </div>

          {/* Card 6: Rejected */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-xl bg-hr-surface-container-lowest p-6 shadow-sm transition-all hover:shadow-md">
            <div className="absolute top-0 right-0 left-0 h-1 bg-hr-error" />
            <div className="flex items-center justify-between">
              <span className="text-label-md font-medium text-hr-on-surface-variant">
                الطلبات المرفوضة
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-hr-error-container text-hr-on-error-container">
                <XCircle size={20} />
              </div>
            </div>
            <div className="mt-4">
              <div className="text-display-xl leading-none font-bold text-hr-error">
                {kpiRejectedCount}
              </div>
              <div className="mt-2 text-label-sm font-medium text-hr-on-error-container">
                رفض مالي من الإدارة
              </div>
            </div>
          </div>

        </div>
      {/* Search & Filter Controls Panel */}
      <div className="mb-6 flex flex-col gap-4 rounded-xl bg-hr-surface-container-lowest p-6 shadow-sm">
        <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-12">
          {/* Search Input */}
          <div className="relative md:col-span-4">
            <Search
              size={20}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-hr-on-surface-variant"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث بالاسم، الرقم الوظيفي، أو رقم الطلب..."
              className="h-11 w-full rounded-xl bg-hr-surface-container-low pr-10 pl-4 text-body-md text-hr-on-surface transition-all placeholder:text-hr-on-surface-variant focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
            />
          </div>

          {/* Status Filter */}
          <div className="md:col-span-3">
            <select
              aria-label="حالة الطلب"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "all" | AdvanceStatus)
              }
              className="h-11 w-full cursor-pointer rounded-xl bg-hr-surface-container-low px-4 text-body-md text-hr-on-surface transition-all focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
            >
              <option value="all">كافة الحالات (الكل)</option>
              <option value="new">جديد (New)</option>
              <option value="review">قيد المراجعة (Under Review)</option>
              <option value="accounting">لدى الحسابات (Sent to Accounting)</option>
              <option value="approved">تمت الموافقة (Approved)</option>
              <option value="rejected">مرفوض (Rejected)</option>
              <option value="received">تم الاستلام (Received)</option>
            </select>
          </div>

          {/* Department Filter */}
          <div className="md:col-span-3">
            <select
              aria-label="القسم"
              value={deptFilter}
              onChange={(e) =>
                setDeptFilter(e.target.value as "all" | DepartmentKey)
              }
              className="h-11 w-full cursor-pointer rounded-xl bg-hr-surface-container-low px-4 text-body-md text-hr-on-surface transition-all focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
            >
              <option value="all">كافة الأقسام والمسميات</option>
              <option value="tech">التقنية والحلول الرقمية</option>
              <option value="growth">النمو والتسويق</option>
              <option value="acad">الشؤون الأكاديمية والتعليم</option>
              <option value="support">خدمة العملاء والمساندة</option>
              <option value="finance">الشؤون المالية</option>
            </select>
          </div>

          {/* Sorting Filter */}
          <div className="md:col-span-2">
            <select
              aria-label="الترتيب"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="h-11 w-full cursor-pointer rounded-xl bg-hr-surface-container-low px-3 text-body-md text-hr-on-surface transition-all focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
            >
              <option value="date-desc">التاريخ (الأحدث أولاً)</option>
              <option value="date-asc">التاريخ (الأقدم أولاً)</option>
              <option value="amount-desc">المبلغ (الأعلى أولاً)</option>
              <option value="amount-asc">المبلغ (الأقل أولاً)</option>
            </select>
          </div>
        </div>

        {/* Active Pills / Fast Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pt-1 pb-1 text-label-md">
          <span className="ml-2 whitespace-nowrap font-medium text-hr-on-surface-variant">
            تصفية سريعة:
          </span>
          {(
            [
              {
                key: "all",
                label: `الكل (${kpiTotalCount})`,
              },
              {
                key: "hr-action",
                label: `تتطلب إجراء HR (${kpiHrActionCount})`,
              },
              {
                key: "accounting",
                label: `لدى المالية والحسابات (${kpiAccountingCount})`,
              },
              {
                key: "approved",
                label: `المعتمدة هذا الشهر (${kpiApprovedCount})`,
              },
            ] as const
          ).map((pill) => {
            const active = quickTab === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setQuickTab(pill.key)}
                className={
                  active
                    ? "whitespace-nowrap rounded-full bg-hr-primary-container px-3 py-1.5 font-semibold text-hr-on-primary shadow-sm transition-all"
                    : "whitespace-nowrap rounded-full bg-hr-surface-container-low px-3 py-1.5 text-hr-on-surface-variant transition-all hover:bg-hr-surface-container hover:text-hr-on-surface"
                }
              >
                {pill.label}
              </button>
            );
          })}

          <div className="mr-auto text-label-sm text-hr-on-surface-variant">
            عرض <span className="font-bold text-hr-on-surface">{filteredRows.length}</span>{" "}
            من أصل{" "}
            <span className="font-bold text-hr-on-surface">
              {kpiTotalCount}
            </span>{" "}
            طلباً
          </div>
        </div>
      </div>

      {/* Advance Requests Data Table Container */}
      <div className="mb-8 overflow-hidden rounded-xl bg-hr-surface-container-lowest shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-right">
            <thead>
              <tr className="border-b border-hr-surface-container-high bg-hr-surface-container-low text-label-md text-hr-on-surface-variant">
                <th className="px-6 py-4 font-semibold whitespace-nowrap">رقم الطلب</th>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">
                  الموظف والوظيفة
                </th>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">
                  الرقم الوظيفي
                </th>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">القسم</th>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">
                  المبلغ المطلوب
                </th>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">سبب السلفة</th>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">
                  تاريخ التقديم
                </th>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">حالة الطلب</th>
                <th className="px-6 py-4 text-left font-semibold whitespace-nowrap">
                  الإجراءات
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hr-surface-container-high/60 text-body-md text-hr-on-surface">
              {filteredRows.map((row) => {
                const canForward =
                  row.status === "new" || row.status === "review";
                const isSelectedHighlight = row.id === "ADV-2024-093";
                return (
                  <tr
                    key={row.id}
                    onClick={() => openDetailsDrawer(row)}
                    className={`group cursor-pointer transition-colors ${
                      isSelectedHighlight
                        ? "bg-hr-surface-container-low/40 hover:bg-hr-surface-container-low"
                        : "hover:bg-hr-surface-container-low/60"
                    }`}
                  >
                    <td className="px-6 py-4 text-label-lg font-bold whitespace-nowrap text-hr-primary">
                      {row.id}
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold ${AVATAR_TONE[row.avatarTone]}`}
                        >
                          {row.employeeInitials}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-label-lg font-semibold text-hr-on-surface transition-colors group-hover:text-hr-primary">
                            {row.employeeName}
                          </span>
                          <span className="text-label-sm text-hr-on-surface-variant">
                            {row.jobTitle}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4 text-label-md whitespace-nowrap text-hr-on-surface-variant">
                      {row.employeeCode}
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="rounded-md bg-hr-surface-container px-2.5 py-1 text-label-sm font-medium text-hr-on-surface">
                        {row.departmentChip}
                      </span>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-label-lg font-bold text-hr-on-surface">
                        {row.amountFormatted}{" "}
                        <span className="text-label-sm font-normal text-hr-on-surface-variant">
                          ر.س
                        </span>
                      </div>
                      <span
                        className={`text-label-sm ${
                          row.installmentNoteTone === "error"
                            ? "font-medium text-hr-error"
                            : "text-hr-on-surface-variant"
                        }`}
                      >
                        {row.installmentNote}
                      </span>
                    </td>

                    <td className="max-w-xs px-6 py-4">
                      <p
                        className="truncate text-body-sm text-hr-on-surface-variant"
                        title={row.reasonFull}
                      >
                        {row.reasonShort}
                      </p>
                    </td>

                    <td className="px-6 py-4 text-label-md whitespace-nowrap text-hr-on-surface-variant">
                      {row.submittedAt}
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      {renderStatusBadge(row.status)}
                    </td>

                    <td
                      className="px-6 py-4 text-left whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-2">
                        {!canForward && row.actionStatusChip && (
                          <span
                            className={`rounded-md px-2.5 py-1 text-label-sm ${ACTION_CHIP_TONE[row.actionStatusChip.tone]}`}
                          >
                            {row.actionStatusChip.label}
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => openDetailsDrawer(row)}
                          className="rounded-lg px-3 py-1.5 text-label-md text-hr-primary transition-colors hover:bg-hr-primary-fixed"
                        >
                          عرض التفاصيل
                        </button>

                        {canForward && (
                          <button
                            type="button"
                            onClick={() => triggerSendToAccounting(row)}
                            className="flex items-center gap-1 rounded-lg bg-gradient-to-l from-hr-primary-container to-hr-secondary px-3.5 py-1.5 text-label-md font-semibold text-hr-on-primary transition-all hover:shadow-md"
                          >
                            <span>إرسال للحسابات</span>
                            <Send size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredRows.length === 0 && (
                <tr>
                  <td
                    colSpan={9}
                    className="py-12 text-center text-body-md text-hr-on-surface-variant"
                  >
                    لا توجد طلبات سلف مطابقة لخيارات البحث أو التصفية الحالية.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Table Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-hr-surface-container-high/60 bg-hr-surface-container-lowest p-4">
          <div className="text-label-sm text-hr-on-surface-variant">
            يتم عرض الطلبات مرتبة حسب الأحدث. نظام الصرف المالي مرتبط دورياً بمسيرات نهاية
            الشهر.
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled
              aria-label="السابق"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container-low text-hr-on-surface-variant transition-colors hover:bg-hr-surface-container disabled:opacity-50"
            >
              <ChevronRight size={18} />
            </button>
            <span className="rounded-lg bg-hr-primary-container px-3 py-1 text-label-sm font-bold text-hr-on-primary">
              1
            </span>
            <button
              type="button"
              onClick={() =>
                showToast("الانتقال للصفحة 2", "عرض الدفعة التالية من طلبات السلف.")
              }
              className="rounded-lg bg-hr-surface-container-low px-3 py-1 text-label-sm text-hr-on-surface transition-colors hover:bg-hr-surface-container"
            >
              2
            </button>
            <button
              type="button"
              onClick={() =>
                showToast("الانتقال للصفحة 3", "عرض الدفعة الثالثة من طلبات السلف.")
              }
              className="rounded-lg bg-hr-surface-container-low px-3 py-1 text-label-sm text-hr-on-surface transition-colors hover:bg-hr-surface-container"
            >
              3
            </button>
            <button
              type="button"
              aria-label="التالي"
              onClick={() =>
                showToast("الانتقال للصفحة التالية", "عرض الدفعة التالية من طلبات السلف.")
              }
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container-low text-hr-on-surface-variant transition-colors hover:bg-hr-surface-container"
            >
              <ChevronLeft size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Operational Flow Chart & Policy Banner */}
      <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Policy Rules Summary */}
        <div className="flex flex-col justify-between rounded-xl bg-hr-surface-container-lowest p-6 shadow-sm">
          <div>
            <div className="mb-2 flex items-center gap-2 text-hr-primary">
              <ShieldCheck size={22} />
              <h3 className="text-headline-sm font-semibold text-hr-on-surface">
                ضوابط واشتراطات السلف المعتمدة
              </h3>
            </div>
            <p className="mb-4 text-body-sm text-hr-on-surface-variant">
              تحرص إدارة الموارد البشرية على تطبيق لائحة الأكاديمية لضمان الاستقرار المالي
              للموظف والمؤسسة:
            </p>
            <ul className="space-y-2.5 text-body-sm text-hr-on-surface">
              <li className="flex items-start gap-2">
                <Check size={18} className="mt-0.5 shrink-0 text-hr-tertiary" />
                <span>
                  الحد الأقصى للسلفة لا يتجاوز <strong>50%</strong> من إجمالي الراتب الشهري
                  الصافي.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check size={18} className="mt-0.5 shrink-0 text-hr-tertiary" />
                <span>
                  ألا تكون هناك سلفة نشطة أو مبالغ مستحقة قيد الاستقطاع لنفس الموظف.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check size={18} className="mt-0.5 shrink-0 text-hr-tertiary" />
                <span>
                  مدة سداد السلفة بحد أقصى <strong>6 أشهر</strong> عبر أقساط متساوية من
                  الراتب.
                </span>
              </li>
            </ul>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-hr-surface-container-high/60 pt-2 text-label-sm text-hr-on-surface-variant">
            <span>اللائحة محدثة بتاريخ: سبتمبر 2024</span>
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="font-semibold text-hr-primary hover:underline"
            >
              تحميل اللائحة كاملة
            </button>
          </div>
        </div>

        {/* Visual Sequence (HR to Finance Handover) */}
        <div className="flex flex-col justify-between rounded-xl bg-gradient-to-br from-hr-surface-container-low to-hr-surface-container-lowest p-6 shadow-sm lg:col-span-2">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ArrowRightLeft size={22} className="text-hr-secondary" />
                <h3 className="text-headline-sm font-semibold text-hr-on-surface">
                  مسار معالجة السلفة (Workflow)
                </h3>
              </div>
              <span className="rounded-full bg-hr-secondary-fixed px-2.5 py-0.5 text-label-sm font-semibold text-hr-on-secondary-fixed">
                فصل الصلاحيات المعتمد
              </span>
            </div>
            <p className="mb-6 text-body-sm text-hr-on-surface-variant">
              توضيح حدود دور مسؤول الموارد البشرية (مراجعة المستندات والاستحقاق) ونقل سلطة
              القرار للمالية:
            </p>
            <div className="relative grid grid-cols-1 gap-2 sm:grid-cols-4">
              {/* Step 1 */}
              <div className="flex flex-col items-center rounded-xl bg-hr-surface-container-lowest p-4 text-center shadow-sm">
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-hr-primary-fixed text-sm font-bold text-hr-on-primary-fixed">
                  1
                </div>
                <span className="text-label-md font-semibold text-hr-on-surface">
                  تقديم الطلب
                </span>
                <span className="mt-1 text-label-sm text-hr-on-surface-variant">
                  بواسطة الموظف عبر بوابته
                </span>
              </div>

              {/* Step 2 (HR Active) */}
              <div className="relative flex flex-col items-center rounded-xl bg-hr-surface-container-lowest p-4 text-center shadow-sm ring-2 ring-hr-primary/40">
                <span className="absolute -top-2.5 rounded-full bg-hr-primary px-2 py-0.5 text-label-sm font-bold text-hr-on-primary">
                  صلاحية HR
                </span>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-hr-primary-container text-sm font-bold text-hr-on-primary">
                  2
                </div>
                <span className="text-label-md font-semibold text-hr-primary">
                  مراجعة الاستحقاق
                </span>
                <span className="mt-1 text-label-sm text-hr-on-surface-variant">
                  فحص الراتب واللائحة ثم الإحالة
                </span>
              </div>

              {/* Step 3 (Finance Authority) */}
              <div className="relative flex flex-col items-center rounded-xl bg-hr-surface-container-lowest p-4 text-center shadow-sm ring-2 ring-hr-secondary/30">
                <span className="absolute -top-2.5 rounded-full bg-hr-secondary px-2 py-0.5 text-label-sm font-bold text-hr-on-secondary">
                  صلاحية الحسابات
                </span>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-hr-secondary-fixed text-sm font-bold text-hr-on-secondary-fixed">
                  3
                </div>
                <span className="text-label-md font-semibold text-hr-secondary">
                  الاعتماد المالي
                </span>
                <span className="mt-1 text-label-sm text-hr-on-surface-variant">
                  فحص السيولة وقبول/رفض الصرف
                </span>
              </div>

              {/* Step 4 */}
              <div className="flex flex-col items-center rounded-xl bg-hr-surface-container-lowest p-4 text-center shadow-sm">
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-hr-tertiary-fixed text-sm font-bold text-hr-on-tertiary-fixed">
                  4
                </div>
                <span className="text-label-md font-semibold text-hr-on-surface">
                  الصرف والجدولة
                </span>
                <span className="mt-1 text-label-sm text-hr-on-surface-variant">
                  تحويل بنكي والربط بالمسير
                </span>
              </div>
            </div>
          </div>
          <div className="mt-4 pt-2 text-center text-label-sm text-hr-on-surface-variant">
            * يتم إشعار الموظف آلياً عبر الرسائل القصيرة والبريد الإلكتروني عند انتقال الطلب
            لكل مرحلة.
          </div>
        </div>
      </div>

      {/* SLIDE-OVER DRAWER (تفاصيل طلب السلفة - Request Review & Action Panel) */}
      {/* Backdrop */}
      <div
        aria-hidden={!drawerRequestId}
        onClick={closeDetailsDrawer}
        className={`fixed inset-0 z-50 bg-black/40 backdrop-blur-xs transition-opacity duration-300 ${
          drawerRequestId
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      />

      {/* Drawer Canvas */}
      <aside
        aria-label="تفاصيل طلب السلفة"
        className={`fixed top-0 bottom-0 left-0 z-50 flex w-full max-w-[560px] flex-col justify-between overflow-hidden bg-hr-surface-container-lowest shadow-2xl transition-transform duration-300 ${
          drawerRequestId ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {activeDrawerRequest && drawerBadge && (
          <>
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-hr-surface-container-high/60 bg-hr-surface-container-low/40 p-6">
              <div className="flex items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-hr-primary-fixed text-hr-on-primary-fixed">
                  <ReceiptText size={24} />
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <h2 className="text-headline-sm font-bold text-hr-on-surface">
                      {activeDrawerRequest.id}
                    </h2>
                    <span className={drawerBadge.className}>
                      {drawerBadge.label}
                    </span>
                  </div>
                  <span className="text-label-sm text-hr-on-surface-variant">
                    طلب سلفة مالية - تدقيق استحقاق الموارد البشرية
                  </span>
                </div>
              </div>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={closeDetailsDrawer}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-hr-on-surface-variant transition-colors hover:bg-hr-surface-container hover:text-hr-on-surface"
              >
                <X size={22} />
              </button>
            </div>

            {/* Drawer Scrollable Body */}
            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              {/* HR Notice Alert Box */}
              <div className="flex items-start gap-2 rounded-xl border border-hr-primary/20 bg-hr-primary-fixed/30 p-4">
                <Info size={20} className="mt-0.5 shrink-0 text-hr-primary" />
                <div className="text-body-sm text-hr-on-surface">
                  <span className="font-semibold text-hr-primary">
                    ملاحظة تنظيمية لمسؤولي HR:{" "}
                  </span>
                  يقتصر دورك على فحص صحة البيانات والاستحقاق النظامي، ثم الضغط على &quot;إرسال
                  إلى الحسابات&quot;. الاعتماد المالي والصرف من صلاحية الإدارة المالية فقط.
                </div>
              </div>

              {/* Employee Information Card */}
              <div className="rounded-xl bg-hr-surface-container-low p-6">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-label-lg font-bold text-hr-on-surface">
                    بيانات الموظف والسجل الوظيفي
                  </span>
                  <span className="rounded bg-hr-surface-container px-2 py-0.5 text-label-sm font-semibold text-hr-primary">
                    {activeDrawerRequest.employeeCode}
                  </span>
                </div>
                <div className="mb-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-hr-primary-container to-hr-secondary text-lg font-bold text-hr-on-primary">
                      {activeDrawerRequest.employeeInitials}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-headline-sm font-semibold text-hr-on-surface">
                        {activeDrawerRequest.employeeName}
                      </span>
                      <span className="text-body-sm text-hr-on-surface-variant">
                        {activeDrawerRequest.jobTitleFull}
                      </span>
                    </div>
                  </div>
                  {activeDrawerRequest.employeeId && (
                    <Link
                      href={`/admin/people/employees/${activeDrawerRequest.employeeId}`}
                      className="rounded-lg bg-hr-surface-container-lowest px-3 py-1.5 text-label-sm font-semibold text-hr-primary shadow-2xs hover:bg-hr-primary-fixed"
                    >
                      ملف الموظف
                    </Link>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4 border-t border-hr-surface-container-high/60 pt-2">
                  <div>
                    <span className="block text-label-sm text-hr-on-surface-variant">
                      القسم / الإدارة
                    </span>
                    <span className="text-label-md font-semibold text-hr-on-surface">
                      {activeDrawerRequest.departmentFull}
                    </span>
                  </div>
                  <div>
                    <span className="block text-label-sm text-hr-on-surface-variant">
                      تاريخ التعيين
                    </span>
                    <span className="text-label-md font-semibold text-hr-on-surface">
                      {activeDrawerRequest.hireDateLabel}
                    </span>
                  </div>
                  <div>
                    <span className="block text-label-sm text-hr-on-surface-variant">
                      الراتب الشهري الأساسي
                    </span>
                    <span className="text-label-md font-semibold text-hr-on-surface">
                      {activeDrawerRequest.baseSalary}
                    </span>
                  </div>
                  <div>
                    <span className="block text-label-sm text-hr-on-surface-variant">
                      سجل السلف السابقة
                    </span>
                    <span
                      className={`text-label-md font-semibold ${
                        activeDrawerRequest.installmentNoteTone === "error"
                          ? "text-hr-error"
                          : "text-hr-tertiary"
                      }`}
                    >
                      {activeDrawerRequest.previousAdvancesNote}
                    </span>
                  </div>
                </div>
              </div>

              {/* Financial Request Details */}
              <div className="rounded-xl border border-hr-surface-container-high/60 bg-hr-surface-container-lowest p-6 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-label-lg font-bold text-hr-on-surface">
                    تفاصيل المبلغ المطلوب والجدولة
                  </span>
                  <span className="text-label-sm text-hr-on-surface-variant">
                    {activeDrawerRequest.submittedAt}
                  </span>
                </div>
                <div className="mb-4 flex items-center justify-between rounded-xl bg-hr-primary-fixed/20 p-4">
                  <div>
                    <span className="block text-label-sm text-hr-on-surface-variant">
                      المبلغ الإجمالي للسلفة
                    </span>
                    <div className="text-display-xl leading-tight font-bold text-hr-primary">
                      {activeDrawerRequest.amountFormatted}{" "}
                      <span className="text-headline-sm">ر.س</span>
                    </div>
                  </div>
                  <div className="text-left">
                    <span className="block text-label-sm text-hr-on-surface-variant">
                      نسبة المبلغ من الراتب
                    </span>
                    <span
                      className={`inline-block rounded-full px-2.5 py-1 text-label-md font-bold ${
                        activeDrawerRequest.installmentNoteTone === "error"
                          ? "bg-hr-error-container text-hr-on-error-container"
                          : "bg-hr-tertiary-fixed text-hr-on-tertiary-fixed"
                      }`}
                    >
                      {activeDrawerRequest.salaryPercentLabel}
                    </span>
                  </div>
                </div>

                <div className="mb-4 space-y-2 text-body-sm">
                  <div>
                    <span className="mb-1 block font-semibold text-hr-on-surface">
                      سبب ومبررات طلب السلفة:
                    </span>
                    <p className="rounded-xl bg-hr-surface-container-low p-3 leading-relaxed text-hr-on-surface-variant">
                      {activeDrawerRequest.reasonFull}
                    </p>
                  </div>
                  <div>
                    <span className="mb-1 block font-semibold text-hr-on-surface">
                      خطة الأقساط المقترحة من الموظف:
                    </span>
                    <div className="flex items-center justify-between rounded-xl bg-hr-surface-container-low p-3">
                      <span>
                        القسط الشهري:{" "}
                        <strong>{activeDrawerRequest.monthlyInstallment}</strong>
                      </span>
                      <span>
                        مدة الاستقطاع:{" "}
                        <strong>{activeDrawerRequest.installmentMonths}</strong> (بدءاً من
                        مسير نوفمبر)
                      </span>
                    </div>
                  </div>
                </div>

                {/* HR Verification Checklist */}
                <div className="border-t border-hr-surface-container-high/60 pt-4">
                  <span className="mb-2 block text-label-md font-semibold text-hr-on-surface">
                    تدقيق الموارد البشرية (Checklist):
                  </span>
                  <div className="space-y-2">
                    <label className="flex cursor-pointer items-center gap-2 text-body-sm">
                      <input
                        type="checkbox"
                        checked={checklist.probationPassed}
                        onChange={(e) =>
                          setChecklist({
                            ...checklist,
                            probationPassed: e.target.checked,
                          })
                        }
                        className="h-4 w-4 rounded accent-hr-primary"
                      />
                      <span>اجتياز فترة التجربة وتثبيت الموظف في السجلات الرسمية.</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-body-sm">
                      <input
                        type="checkbox"
                        checked={checklist.noDisciplinaryPenalties}
                        onChange={(e) =>
                          setChecklist({
                            ...checklist,
                            noDisciplinaryPenalties: e.target.checked,
                          })
                        }
                        className="h-4 w-4 rounded accent-hr-primary"
                      />
                      <span>عدم وجود عقوبات أو لفت نظر انضباطي ساري المفعول.</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-body-sm">
                      <input
                        type="checkbox"
                        checked={checklist.withinHalfSalaryCap}
                        onChange={(e) =>
                          setChecklist({
                            ...checklist,
                            withinHalfSalaryCap: e.target.checked,
                          })
                        }
                        className="h-4 w-4 rounded accent-hr-primary"
                      />
                      <span>المبلغ لا يتجاوز سقف 50% من صافي المرتب الشهري.</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Audit Timeline (المسار والخط الزمني للطلب) */}
              <div>
                <span className="mb-4 block text-label-lg font-bold text-hr-on-surface">
                  سجل مراحل وحالات الطلب (Audit Trail)
                </span>
                <div className="relative space-y-4 pr-6 before:absolute before:top-2 before:right-2.5 before:bottom-2 before:w-0.5 before:bg-hr-surface-container-high before:content-['']">
                  {/* Item 1: Submitted */}
                  <div className="relative">
                    <div className="absolute top-0.5 -right-6 flex h-5 w-5 items-center justify-center rounded-full bg-hr-tertiary-fixed text-hr-on-tertiary-fixed">
                      <Check size={13} />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-label-md font-semibold text-hr-on-surface">
                        تقديم الطلب عبر الخدمة الذاتية
                      </span>
                      <span className="text-label-sm text-hr-on-surface-variant">
                        {activeDrawerRequest.submittedAt} - 10:15 ص بواسطة الموظف
                      </span>
                    </div>
                  </div>

                  {/* Item 2: HR Reviewing */}
                  <div className="relative">
                    <div className="absolute top-0.5 -end-6 flex h-5 w-5 items-center justify-center rounded-full bg-hr-primary-container text-hr-on-primary">
                      <RefreshCw size={12} />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-label-md font-semibold text-hr-primary">
                        مراجعة الموارد البشرية وتدقيق الاستحقاق
                      </span>
                      <span className="text-label-sm text-hr-on-surface-variant">
                        {activeDrawerRequest.submittedAt} - 11:30 ص بواسطة سارة محمود (HR)
                      </span>
                    </div>
                  </div>

                  {/* Item 3: Pending Forwarding */}
                  <div
                    className={`relative ${
                      activeDrawerRequest.status === "new" ||
                      activeDrawerRequest.status === "review"
                        ? "opacity-60"
                        : ""
                    }`}
                  >
                    <div className="absolute top-0.5 -right-6 flex h-5 w-5 items-center justify-center rounded-full bg-hr-surface-container-high text-hr-on-surface-variant">
                      <Send size={12} />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-label-md font-semibold text-hr-on-surface">
                        الإحالة إلى قسم الحسابات والمالية
                      </span>
                      <span className="text-label-sm text-hr-on-surface-variant">
                        بانتظار تأكيد الإرسال من مسؤول الموارد البشرية
                      </span>
                    </div>
                  </div>

                  {/* Item 4: Accounting Decision */}
                  <div
                    className={`relative ${
                      activeDrawerRequest.status === "approved" ||
                      activeDrawerRequest.status === "rejected" ||
                      activeDrawerRequest.status === "received"
                        ? ""
                        : "opacity-60"
                    }`}
                  >
                    <div className="absolute top-0.5 -right-6 flex h-5 w-5 items-center justify-center rounded-full bg-hr-surface-container-high text-hr-on-surface-variant">
                      <Landmark size={12} />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-label-md font-semibold text-hr-on-surface">
                        دراسة السيولة النقدية واعتماد الحسابات
                      </span>
                      <span className="text-label-sm text-hr-on-surface-variant">
                        الموافقة / الرفض المالي المباشر
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Drawer Action Footer (Docked CTA) */}
            <div className="flex flex-col gap-2 border-t border-hr-surface-container-high/60 bg-hr-surface-container-lowest p-6 shadow-lg">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!drawerBadge.canSend}
                  onClick={() => triggerSendToAccounting(activeDrawerRequest)}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-hr-primary-container to-hr-secondary px-6 py-3 text-label-lg font-bold text-hr-on-primary transition-all hover:shadow-lg ${
                    !drawerBadge.canSend ? "pointer-events-none opacity-50" : ""
                  }`}
                >
                  {activeDrawerRequest.status === "accounting" ? (
                    <CheckCheck size={20} />
                  ) : activeDrawerRequest.status === "approved" ? (
                    <CheckCircle2 size={20} />
                  ) : activeDrawerRequest.status === "rejected" ? (
                    <XCircle size={20} />
                  ) : activeDrawerRequest.status === "received" ? (
                    <BadgeCheck size={20} />
                  ) : (
                    <Send size={20} />
                  )}
                  <span>{drawerBadge.buttonLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    showToast(
                      "تم إرسال طلب توضيح للموظف",
                      `تم فتح مراسلة داخلية مع ${activeDrawerRequest.employeeName} بشأن الطلب ${activeDrawerRequest.id}.`,
                    )
                  }
                  className="flex items-center gap-1 rounded-xl bg-hr-surface-container-low px-4 py-3 text-label-lg text-hr-on-surface transition-all hover:bg-hr-surface-container"
                >
                  <MessageSquare size={18} />
                  <span>طلب توضيح</span>
                </button>
              </div>
              <p className="text-center text-label-sm text-hr-on-surface-variant">
                * بمجرد الضغط، ستتم إحالة المعاملة إلى مكتب الحسابات وستتحول حالة الطلب إلى
                &quot;لدى الحسابات&quot;.
              </p>
            </div>
          </>
        )}
      </aside>

      {/* CONFIRMATION MODAL (نافذة تأكيد الإحالة إلى الحسابات) */}
      {confirmTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تأكيد الإحالة إلى الحسابات"
          onClick={() => setConfirmTarget(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg rounded-2xl border border-hr-surface-container-high/80 bg-hr-surface-container-lowest p-8 shadow-2xl"
          >
            <div className="mb-6 flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-hr-secondary-fixed text-hr-on-secondary-fixed">
                <Inbox size={26} />
              </div>
              <div className="flex flex-col text-right">
                <h3 className="text-headline-sm font-bold text-hr-on-surface">
                  إرسال طلب السلفة إلى قسم الحسابات؟
                </h3>
                <p className="mt-1 text-body-md text-hr-on-surface-variant">
                  سيتم إرسال طلب السلفة الخاص بالموظف/ـة إلى قسم الحسابات والمالية لمراجعة
                  المبلغ والسيولة النقدية المتاحة واتخاذ قرار الموافقة أو الرفض.
                </p>
              </div>
            </div>

            {/* Request Summary Box Inside Modal */}
            <div className="mb-6 space-y-2 rounded-xl bg-hr-surface-container-low p-4 text-body-sm">
              <div className="flex items-center justify-between">
                <span className="text-hr-on-surface-variant">الموظف المعني:</span>
                <span className="font-bold text-hr-on-surface">
                  {confirmTarget.employeeName} ({confirmTarget.employeeCode})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-hr-on-surface-variant">رقم الطلب:</span>
                <span className="font-semibold text-hr-primary">{confirmTarget.id}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-hr-on-surface-variant">مبلغ السلفة:</span>
                <span className="text-label-lg font-bold text-hr-secondary">
                  {confirmTarget.amountFormatted} ر.س
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-hr-on-surface-variant">الأقساط المقترحة:</span>
                <span className="font-semibold text-hr-on-surface">
                  {confirmTarget.installmentsSummary}
                </span>
              </div>
            </div>

            <div className="mb-6 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-label-sm text-amber-900">
              <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-700" />
              <span>
                تنبيه: ستتحول حالة الطلب تلقائياً إلى &quot;لدى الحسابات - Sent to
                Accounting&quot;، ولن يتمكن مسؤولو الموارد البشرية من تعديل الطلب لحين صدور
                قرار الاعتماد المالي.
              </span>
            </div>

            <div className="flex items-center justify-end gap-4">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="rounded-xl bg-hr-surface-container-low px-6 py-2.5 text-label-lg text-hr-on-surface transition-all hover:bg-hr-surface-container"
              >
                إلغاء وتراجع
              </button>
              <button
                type="button"
                onClick={executeSendToAccounting}
                className="flex items-center gap-2 rounded-xl bg-hr-primary px-8 py-2.5 text-label-lg font-semibold text-hr-on-primary transition-colors hover:bg-hr-primary/90 cursor-pointer"
              >
                <span>تأكيد الإرسال للحسابات</span>
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GUIDE MODAL (دليل وضوابط السلف) */}
      {guideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="دليل وضوابط السلف المعتمدة"
          onClick={() => setGuideOpen(false)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg space-y-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-hr-primary">
                <BookOpen size={22} />
                <h3 className="text-headline-sm font-bold text-hr-on-surface">
                  دليل وضوابط السلف المالية المعتمدة
                </h3>
              </div>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => setGuideOpen(false)}
                className="rounded-lg p-1.5 text-hr-on-surface-variant hover:bg-hr-surface-container"
              >
                <X size={18} />
              </button>
            </div>
            <ul className="space-y-3 rounded-xl bg-hr-surface-container-low p-4 text-body-sm text-hr-on-surface">
              <li className="flex items-start gap-2">
                <Check size={18} className="mt-0.5 shrink-0 text-hr-tertiary" />
                <span>
                  الحد الأقصى للسلفة لا يتجاوز 50% من صافي الراتب الشهري للموظف.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check size={18} className="mt-0.5 shrink-0 text-hr-tertiary" />
                <span>
                  يشترط إتمام فترة التجربة وعدم وجود سلفة نشطة قيد الاستقطاع.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check size={18} className="mt-0.5 shrink-0 text-hr-tertiary" />
                <span>
                  تتولى إدارة الموارد البشرية فحص الاستحقاق النظامي وإحالة الطلب لقسم
                  الحسابات والمالية للاعتماد النهائي.
                </span>
              </li>
            </ul>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="rounded-xl bg-hr-primary-container px-5 py-2 text-label-lg font-bold text-hr-on-primary"
              >
                حسناً، فهمت
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Docked Bottom Master Operational Action Bar */}
      <div className="sticky bottom-0 z-40 flex flex-col items-center justify-between gap-4 rounded-t-xl border-t border-hr-surface-container-high/80 bg-hr-surface-container-lowest/95 p-4 shadow-2xl backdrop-blur-md sm:flex-row">
        <div className="flex flex-wrap items-center gap-4 text-hr-on-surface">
          <div className="flex items-center gap-2">
            <Info size={22} className="text-hr-primary" />
            <span className="text-label-md font-semibold">ملخص المراجعة الإدارية:</span>
          </div>
          <div className="flex items-center gap-2 text-label-sm text-hr-on-surface-variant">
            <span>
              الطلبات الجاهزة للإحالة المالية:{" "}
              <strong className="font-bold text-hr-primary">
                {kpiHrActionCount} طلبات
              </strong>
            </span>
            <span>•</span>
            <span>
              المبالغ المعلقة:{" "}
              <strong className="font-bold text-hr-secondary">
                {`${requests
                  .filter((r) => r.status === "new" || r.status === "review" || r.status === "accounting")
                  .reduce((sum, r) => sum + (r.amount || 0), 0)
                  .toLocaleString("en-US")} ج.م`}
              </strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setQuickTab("hr-action");
              showToast(
                "تم تحديد الطلبات المستوفية للشروط",
                "تمت تصفية الجدول لعرض الطلبات الجديدة وقيد المراجعة الجاهزة للإحالة.",
              );
            }}
            className="flex items-center gap-1.5 rounded-xl bg-hr-surface-container-low px-4 py-2 text-label-md font-semibold text-hr-primary transition-all hover:bg-hr-surface-container"
          >
            <CheckSquare size={18} />
            <span>تحديد المستوفي للشروط</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const nextEligible =
                requests.find((r) => r.id === "ADV-2024-093" && r.status !== "accounting") ??
                requests.find((r) => r.status === "new" || r.status === "review") ??
                requests[1];
              if (nextEligible) triggerSendToAccounting(nextEligible);
            }}
            className="flex items-center gap-1.5 rounded-xl bg-hr-primary px-6 py-2 text-label-md font-bold text-hr-on-primary shadow-md transition-all hover:bg-hr-primary-container"
          >
            <FolderInput size={18} />
            <span>إرسال المعاملات المؤهلة للمالية</span>
          </button>
        </div>
      </div>
    </div>
  );
}
