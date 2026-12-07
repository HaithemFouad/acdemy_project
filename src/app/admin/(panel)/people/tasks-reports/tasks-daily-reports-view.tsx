"use client";
// app/admin/(panel)/hr/tasks-daily-reports/tasks-daily-reports-view.tsx
// HR Tasks & Daily Reports Management (إدارة المهام والتقارير اليومية) matching the reference HTML & visual screenshot.

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  AlertOctagon,
  AlertTriangle,
  ArrowUp,
  BadgeCheck,
  BellRing,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FileWarning,
  Gavel,
  Gauge,
  Hourglass,
  Info,
  ListChecks,
  MailOpen,
  NotebookPen,
  PlusCircle,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  X,
} from "lucide-react";
import { hrApiFetch } from "@/services/hr-api";
import {
  DEPARTMENT_TEAMS,
  type AssignableStaffMember,
  type AvatarTone,
  type BranchKey,
  type ComplianceRow,
  type DailyReportRow,
  type DeptFilterKey,
  type OverdueAlertTask,
  type ReportStatus,
  type StaffTaskRow,
  type TaskStatus,
} from "./data";

type MainTab = "reports" | "tasks" | "compliance";
type GovernanceOption = "compensatory" | "violation" | "deduction";
type TaskFilterTab = "all" | TaskStatus;
type TaskPriority = "normal" | "high" | "urgent";

const AVATAR_TONE_CLASS: Record<AvatarTone, string> = {
  primary: "bg-hr-primary-fixed text-hr-on-primary-fixed",
  secondary: "bg-hr-secondary-fixed text-hr-on-secondary-fixed",
  tertiary: "bg-hr-tertiary-fixed text-hr-on-tertiary-fixed",
  error: "bg-hr-error-container text-hr-on-error-container",
};

export function TasksDailyReportsView({
  initialTasks,
  initialReports,
  initialStaff,
  initialCompliance,
  initialOverdue,
}: {
  initialTasks?: StaffTaskRow[];
  initialReports?: DailyReportRow[];
  initialStaff?: AssignableStaffMember[];
  initialCompliance?: ComplianceRow[];
  initialOverdue?: OverdueAlertTask[];
} = {}) {
  const [mainTab, setMainTab] = useState<MainTab>("reports");
  const [staffTasks, setStaffTasks] = useState<StaffTaskRow[]>(
    initialTasks ?? [],
  );
  const assignableStaff = initialStaff ?? [];
  const dailyReportsList = initialReports ?? [];
  const complianceList = initialCompliance ?? [];
  const overdueList = initialOverdue ?? [];

  const todayIso = useMemo(
    () =>
      new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(
        new Date(),
      ),
    [],
  );
  const todayArabic = useMemo(
    () =>
      new Intl.DateTimeFormat("ar-EG", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Africa/Cairo",
      }).format(new Date()),
    [],
  );

  const totalTasksCount = staffTasks.length;
  const newTasksCount = staffTasks.filter((t) => t.status === "new").length;
  const inProgressTasksCount = staffTasks.filter(
    (t) => t.status === "in_progress",
  ).length;
  const completedTasksCount = staffTasks.filter(
    (t) => t.status === "completed",
  ).length;
  const overdueTasksCount = staffTasks.filter(
    (t) => t.status === "overdue",
  ).length;
  const completionRate =
    totalTasksCount > 0
      ? Math.round((completedTasksCount / totalTasksCount) * 100)
      : 0;
  const reportsReceivedCount = dailyReportsList.filter(
    (r) => r.status === "received" || r.status === "review",
  ).length;
  const reportsTargetCount = assignableStaff.length;
  const reportsRate =
    reportsTargetCount > 0
      ? Math.round((reportsReceivedCount / reportsTargetCount) * 100)
      : 0;

  useEffect(() => {
    if (initialTasks) setStaffTasks(initialTasks);
  }, [initialTasks]);

  // Reports section filters
  const [reportSearch, setReportSearch] = useState("");
  const [reportDept, setReportDept] = useState<"" | DeptFilterKey>("");
  const [reportBranch, setReportBranch] = useState<"" | BranchKey>("");
  const [reportStatus, setReportStatus] = useState<"" | ReportStatus>("");

  // Tasks section filters
  const [taskStatusTab, setTaskStatusTab] = useState<TaskFilterTab>("all");
  const [taskSearch, setTaskSearch] = useState("");
  const [taskDeptFilter, setTaskDeptFilter] = useState("all");
  const [taskAssigneeFilter, setTaskAssigneeFilter] = useState("all");

  // Modal 1: Assign New Task (`+ إرسال مهمة جديدة`) with Department, Team, and Staff Selection
  const [newTaskModalOpen, setNewTaskModalOpen] = useState(false);
  const [assignDept, setAssignDept] = useState<DeptFilterKey>("tech");
  const [assignTeam, setAssignTeam] = useState<string>("جميع الفرق");
  const [selectedStaffIds, setSelectedStaffIds] = useState<string[]>(["st-1"]);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDesc, setNewTaskDesc] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>("high");
  const [newTaskDueDate, setNewTaskDueDate] = useState(() =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(
      new Date(),
    ),
  );
  const [newTaskDueTime, setNewTaskDueTime] = useState("16:00");

  // Modal 2: View Daily Report (`modal-view-report`)
  const [activeReportModal, setActiveReportModal] = useState<{
    employeeName: string;
    employeeCode: string;
    departmentLabel: string;
    timeLabel: string;
    progressLabel: string;
  } | null>(null);
  const [hrAuditNote, setHrAuditNote] = useState(
    "تم مراجعة المخرجات من قبل إدارة الموارد البشرية والتحقق من ساعات الحضور والانصراف، التقرير مستوفٍ للمعايير.",
  );

  // Modal 3: Governance Action on Overdue Task (`اتخاذ إجراء حيال المهمة المتأخرة`)
  const [activeOverdueAction, setActiveOverdueAction] = useState<{
    employeeName: string;
    employeeCode: string;
    departmentOnly: string;
    branchOnly: string;
    taskCode: string;
    taskTitle: string;
    delayPeriod: string;
    originalDueDetailed: string;
  } | null>(null);
  const [overdueChoice, setOverdueChoice] =
    useState<GovernanceOption>("compensatory");
  const [compTitle, setCompTitle] = useState(
    "إنجاز النسخة المصغرة للكتيب التدريبي لمعرض الرياض",
  );
  const [compDesc, setCompDesc] = useState(
    "تسليم ملفات الـ PDF الجاهزة للطباعة الرقمية بحجم A5 متضمنة الجداول التدريبية والباركود التفاعلي لشهادات الحضور بدقة 300DPI، مع الالتزام بالهوية البصرية الرسمية لهيومان ريزينج.",
  );
  const [compDate, setCompDate] = useState(() =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(
      new Date(),
    ),
  );
  const [compTime, setCompTime] = useState("14:00");
  const [violationType, setViolationType] = useState(
    "تأخير تسليم مخرجات تشغيلية هامة (تنبيه كتابي أول)",
  );
  const [violationPoints, setViolationPoints] = useState("-2 نقطة انضباط");
  const [violationWarningNote, setViolationWarningNote] = useState(
    "نلفت عنايتكم إلى تجاوز الموعد النهائي المحدد لتسليم المهمة المكلفين بها دون عذر مسبق معتمد. يُرجى سرعة رفع المخرجات المطلوبة أو التقرير اليومي فوراً، علماً بأنه تم توثيق هذا التنبيه في سجل الانضباط الوظيفي.",
  );
  const [deductionProposal, setDeductionProposal] = useState(
    "خصم نصف يوم (0.5 يوم عمل)",
  );
  const [deductionCycle, setDeductionCycle] = useState(
    "مسير رواتب الشهر الحالي (نوفمبر 2026)",
  );
  const [deductionJustification, setDeductionJustification] = useState(
    "تأخير حرج في تسليم المخرجات التشغيلية بعد انقضاء مهلة التنبيه الأولي، مما أثر على الجدول الزمني للفريق.",
  );

  // Side Drawer: Task Details & Timeline (`drawer-task-details`)
  const [activeTaskDrawer, setActiveTaskDrawer] = useState<{
    code: string;
    title: string;
    employee: string;
    dept: string;
    startDate: string;
    dueDate: string;
    status: string;
    desc: string;
  } | null>(null);

  // Live Toast Notification (`live-toast`)
  const [toastText, setToastText] = useState<string | null>(null);

  const triggerToast = (text: string) => {
    setToastText(text);
    window.setTimeout(() => {
      setToastText((prev) => (prev === text ? null : prev));
    }, 3800);
  };

  // Filtered staff in New Task Modal based on selected Department & Team
  const assignableStaffForDeptAndTeam = useMemo(() => {
    return assignableStaff.filter((member) => {
      if (member.deptKey !== assignDept) return false;
      if (assignTeam !== "جميع الفرق" && member.teamLabel !== assignTeam) {
        return false;
      }
      return true;
    });
  }, [assignableStaff, assignDept, assignTeam]);

  const handleDeptChangeInModal = (newDept: DeptFilterKey) => {
    setAssignDept(newDept);
    setAssignTeam("جميع الفرق");
    const firstInDept = assignableStaff.find((m) => m.deptKey === newDept);
    setSelectedStaffIds(firstInDept ? [firstInDept.id] : []);
  };

  const handleTeamChangeInModal = (newTeam: string) => {
    setAssignTeam(newTeam);
    const matching = assignableStaff.filter(
      (m) =>
        m.deptKey === assignDept &&
        (newTeam === "جميع الفرق" || m.teamLabel === newTeam),
    );
    setSelectedStaffIds(matching[0] ? [matching[0].id] : []);
  };

  const toggleStaffMemberSelection = (id: string) => {
    setSelectedStaffIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleSelectAllFilteredStaff = () => {
    const visibleIds = assignableStaffForDeptAndTeam.map((m) => m.id);
    const allSelected =
      visibleIds.length > 0 &&
      visibleIds.every((id) => selectedStaffIds.includes(id));
    if (allSelected) {
      setSelectedStaffIds([]);
    } else {
      setSelectedStaffIds(visibleIds);
    }
  };

  const handleCreateNewTaskSubmit = async () => {
    const selectedMembers = assignableStaff.filter((m) =>
      selectedStaffIds.includes(m.id),
    );
    if (selectedMembers.length === 0) {
      triggerToast("يُرجى اختيار موظف واحد على الأقل لإسناد المهمة إليه");
      return;
    }
    const titleToUse =
      newTaskTitle.trim() ||
      "مراجعة وتحديث تقارير الأداء والمخرجات التشغيلية للقسم";
    const descToUse =
      newTaskDesc.trim() ||
      "إنجاز المخرجات المحددة وفق معايير الجودة المعتمدة ورفع التقرير النهائي عبر البوابة قبل الموعد المحدد.";

    try {
      const res = await hrApiFetch<{ items: StaffTaskRow[] }>(
        "/tasks-reports/tasks",
        {
          method: "POST",
          body: JSON.stringify({
            employeeIds: selectedMembers.map((m) => m.id),
            title: titleToUse,
            description: descToUse,
            priority: newTaskPriority,
            dueDate: newTaskDueDate,
            dueTime: newTaskDueTime,
          }),
        },
      );
      if (Array.isArray(res.items)) {
        setStaffTasks((prev) => [...res.items, ...prev]);
      }
      setNewTaskModalOpen(false);
      setNewTaskTitle("");
      setNewTaskDesc("");
      triggerToast(
        `تم إرسال وتكليف المهمة الجديدة بنجاح إلى ${selectedMembers.length} موظف/ـة وإشعارهم عبر النظام`,
      );
    } catch (err) {
      triggerToast(
        err instanceof Error ? err.message : "تعذر إرسال المهمة الجديدة.",
      );
    }
  };

  // Filtered Daily Reports
  const filteredReports = useMemo(() => {
    const q = reportSearch.trim().toLowerCase();
    return dailyReportsList.filter((r) => {
      if (reportDept && r.departmentKey !== reportDept) return false;
      if (reportBranch && r.branchKey !== reportBranch) return false;
      if (reportStatus && r.status !== reportStatus) return false;
      if (q) {
        const hay =
          `${r.employeeName} ${r.employeeCode} ${r.departmentLabel} ${r.branchLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [reportSearch, reportDept, reportBranch, reportStatus]);

  // Filtered Staff Tasks
  const filteredTasks = useMemo(() => {
    const q = taskSearch.trim().toLowerCase();
    return staffTasks.filter((t) => {
      if (taskStatusTab !== "all" && t.status !== taskStatusTab) return false;
      if (q) {
        const hay = `${t.code} ${t.title} ${t.employeeName} ${t.departmentFull}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [staffTasks, taskStatusTab, taskSearch]);

  const handleExportCsv = () => {
    triggerToast("جاري تصدير سجل التقارير والمهام اليومية بصيغة Excel...");
    const headers = [
      "الموظف",
      "الرمز الوظيفي",
      "القسم",
      "الفرع",
      "تاريخ التقرير",
      "وقت الإرسال",
      "نسبة الإنجاز",
      "الحالة",
    ];
    const rows = filteredReports.map((r) => [
      r.employeeName,
      r.employeeCode,
      r.departmentLabel,
      r.branchLabel,
      r.reportDate,
      r.sentTime,
      r.progressPercent !== null ? `${r.progressPercent}%` : "-",
      r.statusLabel,
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "daily-reports-tasks.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const openReportModal = (row: DailyReportRow) => {
    setActiveReportModal({
      employeeName: row.employeeName,
      employeeCode: row.employeeCode,
      departmentLabel: row.departmentLabel,
      timeLabel: row.modalTimeLabel,
      progressLabel: row.progressPercent !== null ? `${row.progressPercent}%` : "0%",
    });
  };

  const openActionModal = (
    employeeName: string,
    taskCode: string,
    taskTitle: string,
    delayPeriod: string,
  ) => {
    const matchedCard = overdueList.find(
      (c) => c.code === taskCode || c.employeeName === employeeName,
    );
    const matchedStaff = assignableStaff.find((s) => s.name === employeeName);

    setOverdueChoice("compensatory");
    setCompTitle(
      taskTitle.includes("المعرض")
        ? "إنجاز النسخة المصغرة للكتيب التدريبي لمعرض الرياض"
        : `مهمة تعويضية عاجلة: ${taskTitle}`,
    );
    setActiveOverdueAction({
      employeeName,
      employeeCode:
        matchedCard?.employeeCode ?? matchedStaff?.code ?? "EMP-0108",
      departmentOnly:
        matchedCard?.departmentOnly ??
        (matchedStaff
          ? `قسم ${DEPARTMENT_TEAMS[matchedStaff.deptKey].label}`
          : "قسم النمو والتسويق"),
      branchOnly:
        matchedCard?.branchOnly ?? matchedStaff?.branchLabel ?? "العمل عن بُعد",
      taskCode,
      taskTitle,
      delayPeriod: delayPeriod.startsWith("متأخرة")
        ? delayPeriod
        : `متأخرة ${delayPeriod}`,
      originalDueDetailed:
        matchedCard?.originalDueDetailed ?? "08 نوفمبر 2026 (09:00 صباحاً)",
    });
  };

  const openTaskDrawer = (row: StaffTaskRow) => {
    setActiveTaskDrawer({
      code: row.code,
      title: row.title,
      employee: row.employeeFullWithCode,
      dept: row.departmentFull,
      startDate: row.sentDate,
      dueDate: row.dueDateShort,
      status: row.drawerStatusLabel,
      desc: row.description,
    });
  };

  return (
    <div className="flex w-full flex-col">
      {/* Top Utility Bar: Page Header & Quick Navigation */}
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="flex flex-col text-right">
          <div className="mb-1 flex items-center gap-2 text-label-md text-hr-on-surface-variant">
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
            <span className="font-semibold text-hr-primary">
              إدارة المهام والتقارير اليومية
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-headline-lg tracking-tight text-hr-on-surface">
              إدارة المهام والتقارير اليومية
            </h1>
            <span className="rounded-full bg-hr-primary-fixed px-2.5 py-0.5 text-label-sm text-hr-on-primary-fixed">
              الربع الرابع 2026
            </span>
          </div>
          <p className="mt-0.5 text-body-md text-hr-on-surface-variant">
            متابعة وإسناد مهام الموظفين، التدقيق في التقارير الإنجازية اليومية، وحوكمة
            المتأخرات الإدارية
          </p>
        </div>

        {/* Header Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              triggerToast("تم فتح نافذة الفلترة المتقدمة وتخصيص الأعمدة")
            }
            className="flex h-11 items-center gap-2 rounded-xl bg-hr-surface-container-lowest px-4 text-label-lg text-hr-on-surface shadow-sm transition-all hover:bg-hr-surface-container"
          >
            <SlidersHorizontal size={19} className="text-hr-on-surface-variant" />
            <span>فلترة متقدمة</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="flex h-11 items-center gap-2 rounded-xl bg-hr-surface-container-lowest px-4 text-label-lg text-hr-on-surface shadow-sm transition-all hover:bg-hr-surface-container"
          >
            <FileSpreadsheet size={19} className="text-hr-tertiary" />
            <span>تصدير السجل اليومي (Excel)</span>
          </button>

          <button
            type="button"
            onClick={() => setNewTaskModalOpen(true)}
            className="flex h-11 items-center gap-2 rounded-xl bg-hr-primary px-5 text-label-lg font-semibold text-hr-on-primary shadow-sm transition-colors hover:bg-hr-primary/90 cursor-pointer"
          >
            <PlusCircle size={18} strokeWidth={1.5} />
            <span>إرسال مهمة جديدة</span>
          </button>
        </div>
      </div>

      {/* KPI Metric Overview Cards */}
      <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {/* Total Tasks */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-border-subtle bg-hr-surface-container-lowest p-4 shadow-sm transition-colors">
          <div className="absolute inset-x-0 top-0 h-1 bg-hr-primary" />
          <div className="mb-2 flex items-center justify-between">
            <span className="text-label-md text-hr-on-surface-variant">إجمالي المهام</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container-low text-hr-primary">
              <ClipboardList size={18} />
            </div>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-display-xl text-hr-on-surface">{totalTasksCount}</span>
            <span className="inline-flex items-center gap-1 text-label-sm font-semibold text-hr-tertiary">
              <ArrowUp size={14} />
              إجمالي المسند
            </span>
          </div>
          <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-hr-surface-container-low">
            <div className="h-full rounded-full bg-hr-primary" style={{ width: totalTasksCount > 0 ? "100%" : "0%" }} />
          </div>
        </div>

        {/* New Tasks */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-border-subtle bg-hr-surface-container-lowest p-4 shadow-sm transition-colors">
          <div className="absolute inset-x-0 top-0 h-1 bg-hr-secondary" />
          <div className="mb-2 flex items-center justify-between">
            <span className="text-label-md text-hr-on-surface-variant">مهام جديدة</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-secondary-fixed/50 text-hr-secondary">
              <MailOpen size={18} />
            </div>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-display-xl text-hr-on-surface">{newTasksCount}</span>
            <span className="text-label-sm font-medium text-hr-secondary">
              بانتظار البدء
            </span>
          </div>
          <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-hr-surface-container-low">
            <div
              className="h-full rounded-full bg-hr-secondary-container"
              style={{ width: `${totalTasksCount > 0 ? Math.round((newTasksCount / totalTasksCount) * 100) : 0}%` }}
            />
          </div>
        </div>

        {/* In Progress */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-border-subtle bg-hr-surface-container-lowest p-4 shadow-sm transition-colors">
          <div className="absolute inset-x-0 top-0 h-1 bg-hr-primary" />
          <div className="mb-2 flex items-center justify-between">
            <span className="text-label-md text-hr-on-surface-variant">قيد التنفيذ</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-primary-fixed/60 text-hr-primary-container">
              <Hourglass size={18} />
            </div>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-display-xl text-hr-on-surface">{inProgressTasksCount}</span>
            <span className="text-label-sm text-hr-on-surface-variant">
              جاري العمل
            </span>
          </div>
          <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-hr-surface-container-low">
            <div
              className="h-full rounded-full bg-hr-primary-container"
              style={{ width: `${totalTasksCount > 0 ? Math.round((inProgressTasksCount / totalTasksCount) * 100) : 0}%` }}
            />
          </div>
        </div>

        {/* Completed Tasks */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-border-subtle bg-hr-surface-container-lowest p-4 shadow-sm transition-colors">
          <div className="absolute inset-x-0 top-0 h-1 bg-hr-tertiary-container" />
          <div className="mb-2 flex items-center justify-between">
            <span className="text-label-md text-hr-on-surface-variant">تم تسليمها</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-tertiary-fixed/60 text-hr-tertiary">
              <BadgeCheck size={18} />
            </div>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-display-xl text-hr-on-surface">{completedTasksCount}</span>
            <span className="rounded bg-hr-tertiary-fixed/40 px-1.5 py-0.5 text-label-sm font-bold text-hr-tertiary">
              {completionRate}% إنجاز
            </span>
          </div>
          <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-hr-surface-container-low">
            <div
              className="h-full rounded-full bg-hr-tertiary"
              style={{ width: `${completionRate}%` }}
            />
          </div>
        </div>

        {/* Overdue Tasks (Warning State) */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-border-subtle bg-hr-surface-container-lowest p-4 shadow-sm transition-colors">
          <div className="absolute inset-x-0 top-0 h-1 bg-hr-error" />
          <div className="mb-2 flex items-center justify-between">
            <span className="text-label-md font-semibold text-hr-error">مهام متأخرة</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-error-container/70 text-hr-error">
              <AlertTriangle size={18} />
            </div>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-display-xl font-bold text-hr-error">{overdueTasksCount}</span>
            <span className="rounded bg-hr-error-container/50 px-1.5 py-0.5 text-label-sm font-bold text-hr-error">
              {overdueTasksCount > 0 ? "تدخل عاجل" : "لا يوجد تأخير"}
            </span>
          </div>
          <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-hr-error-container">
            <div className="h-full rounded-full bg-hr-error" style={{ width: `${totalTasksCount > 0 ? Math.round((overdueTasksCount / totalTasksCount) * 100) : 0}%` }} />
          </div>
        </div>

        {/* Daily Reports Received */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-border-subtle bg-hr-surface-container-lowest p-4 shadow-sm transition-colors">
          <div className="absolute inset-x-0 top-0 h-1 bg-hr-secondary" />
          <div className="mb-2 flex items-center justify-between">
            <span className="text-label-md text-hr-on-surface-variant">
              التقارير اليومية
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-secondary-fixed text-hr-secondary">
              <FileCheck2 size={18} />
            </div>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-display-xl text-hr-on-surface">
              {reportsReceivedCount}
              <span className="text-body-md font-normal text-hr-on-surface-variant">
                /{reportsTargetCount}
              </span>
            </span>
            <span className="text-label-sm font-bold text-hr-primary">{reportsRate}%</span>
          </div>
          <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-hr-surface-container-low">
            <div
              className="h-full rounded-full bg-hr-secondary"
              style={{ width: `${reportsRate}%` }}
            />
          </div>
        </div>
      </section>

      {/* High Attention Container: Overdue Tasks Requiring Action */}
      {overdueList.length > 0 && (
      <section className="mb-8 rounded-xl bg-hr-surface-container-lowest p-6 shadow-sm">
        <div className="mb-4 flex flex-col items-start justify-between gap-2 pb-4 lg:flex-row lg:items-center">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-hr-error-container text-hr-error">
              <AlertOctagon size={24} />
            </div>
            <div>
              <h2 className="flex flex-wrap items-center gap-2 text-headline-sm font-bold text-hr-on-surface">
                <span>المهام التي لم يتم تسليمها (تجاوزت الموعد النهائي)</span>
                <span className="rounded-full bg-hr-error px-2 py-0.5 text-label-sm text-hr-on-error">
                  {overdueList.length} تتطلب قرارك
                </span>
              </h2>
              <p className="text-body-sm text-hr-on-surface-variant">
                تأخيرات حرجة تجاوزت الإشعار التلقائي وتتطلب إجراء تعويضي أو جزاء
                إداري/مالي نظامي.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-label-sm text-hr-on-surface-variant">
            <span className="inline-block h-2 w-2 animate-ping rounded-full bg-hr-error" />
            <span>يتم تحديث المؤشرات آلياً كل 15 دقيقة</span>
          </div>
        </div>

        {/* Overdue Tasks Cards Mosaic */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {overdueList.map((card: OverdueAlertTask) => (
            <div
              key={card.code}
              className="flex flex-col justify-between rounded-xl bg-hr-surface-container-low p-4 transition-all hover:bg-hr-surface-container"
            >
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <span className="flex items-center gap-1 rounded-full bg-hr-error-container px-2 py-0.5 text-label-sm font-bold text-hr-on-error-container">
                    <span className="h-1.5 w-1.5 rounded-full bg-hr-error" />
                    {card.delayBadge}
                  </span>
                  <span className="text-label-sm text-hr-on-surface-variant">
                    {card.code}
                  </span>
                </div>
                <h3 className="mb-1 text-label-lg font-bold text-hr-on-surface">
                  {card.title}
                </h3>
                <p className="mb-2 line-clamp-2 text-body-sm text-hr-on-surface-variant">
                  {card.description}
                </p>
                <div className="flex items-center gap-2 py-2">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-label-md font-bold ${AVATAR_TONE_CLASS[card.avatarTone]}`}
                  >
                    {card.employeeInitials}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-label-md font-semibold text-hr-on-surface">
                      {card.employeeName}
                    </span>
                    <span className="text-label-sm text-hr-on-surface-variant">
                      {card.departmentAndBranch}
                    </span>
                  </div>
                </div>
                <div className="mt-1 flex items-center justify-between rounded-lg bg-hr-surface-container-lowest/80 p-2 text-label-sm text-hr-on-surface-variant">
                  <span>الموعد المحدد:</span>
                  <span className="font-semibold text-hr-error">{card.dueLabel}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  openActionModal(
                    card.employeeName,
                    card.code,
                    card.title,
                    card.delayPeriod,
                  )
                }
                className="mt-4 flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-hr-error text-label-md font-bold text-hr-on-error shadow-sm transition-all hover:opacity-90"
              >
                <Gavel size={18} />
                <span>اتخاذ إجراء فوري</span>
              </button>
            </div>
          ))}
        </div>
      </section>
      )}

      {/* Interactive Section Tabs Navigation */}
      <div className="mb-6 flex items-center justify-between overflow-x-auto rounded-xl bg-hr-surface-container-lowest p-1.5 shadow-sm">
        <div className="flex min-w-max items-center gap-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mainTab === "reports"}
            onClick={() => setMainTab("reports")}
            className={`flex h-10 items-center gap-2 rounded-lg px-5 text-label-lg transition-all ${
              mainTab === "reports"
                ? "bg-hr-primary-container font-bold text-hr-on-primary"
                : "font-semibold text-hr-on-surface-variant hover:bg-hr-surface-container hover:text-hr-on-surface"
            }`}
          >
            <ClipboardCheck size={20} />
            <span>التقارير اليومية الواردة</span>
            <span
              className={`rounded-full px-2 py-0.5 text-label-sm font-bold ${
                mainTab === "reports"
                  ? "bg-hr-surface-container-lowest text-hr-primary"
                  : "bg-hr-surface-container text-hr-on-surface-variant"
              }`}
            >
              {dailyReportsList.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mainTab === "tasks"}
            onClick={() => setMainTab("tasks")}
            className={`flex h-10 items-center gap-2 rounded-lg px-5 text-label-lg transition-all ${
              mainTab === "tasks"
                ? "bg-hr-primary-container font-bold text-hr-on-primary"
                : "font-semibold text-hr-on-surface-variant hover:bg-hr-surface-container hover:text-hr-on-surface"
            }`}
          >
            <ListChecks size={20} />
            <span>مهام الموظفين</span>
            <span
              className={`rounded-full px-2 py-0.5 text-label-sm ${
                mainTab === "tasks"
                  ? "bg-hr-surface-container-lowest font-bold text-hr-primary"
                  : "bg-hr-surface-container text-hr-on-surface-variant"
              }`}
            >
              {totalTasksCount}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mainTab === "compliance"}
            onClick={() => setMainTab("compliance")}
            className={`flex h-10 items-center gap-2 rounded-lg px-5 text-label-lg transition-all ${
              mainTab === "compliance"
                ? "bg-hr-primary-container font-bold text-hr-on-primary"
                : "font-semibold text-hr-on-surface-variant hover:bg-hr-surface-container hover:text-hr-on-surface"
            }`}
          >
            <TrendingUp size={20} />
            <span>سجل أداء والتزام الموظفين</span>
          </button>
        </div>

        {/* Quick Date Scope Indicator */}
        <div className="hidden items-center gap-2 rounded-lg bg-hr-surface-container-low px-3 py-1.5 text-label-md text-hr-on-surface xl:flex">
          <Calendar size={18} className="text-hr-primary" />
          <span>دورة العمل الحالية: {todayArabic}</span>
        </div>
      </div>

      {/* ========================================== */}
      {/* SECTION A: التقارير اليومية الواردة (REPORTS) */}
      {/* ========================================== */}
      {mainTab === "reports" && (
        <section className="flex w-full flex-col">
          {/* Reports Filter Toolbar */}
          <div className="mb-4 flex flex-col items-center justify-between gap-4 rounded-xl bg-hr-surface-container-lowest p-4 shadow-sm lg:flex-row">
            <div className="flex w-full flex-1 flex-wrap items-center gap-2 lg:w-auto">
              {/* Search */}
              <div className="relative min-w-[240px] flex-1">
                <Search
                  size={20}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-hr-on-surface-variant"
                />
                <input
                  type="text"
                  value={reportSearch}
                  onChange={(e) => setReportSearch(e.target.value)}
                  placeholder="بحث بالاسم أو الكود الوظيفي (مثال: داليا أو EMP-1094)..."
                  className="h-11 w-full rounded-xl bg-hr-surface-container-low pr-10 pl-3 text-body-md text-hr-on-surface placeholder:text-hr-on-surface-variant focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                />
              </div>

              {/* Department Filter */}
              <select
                aria-label="القسم"
                value={reportDept}
                onChange={(e) =>
                  setReportDept(e.target.value as "" | DeptFilterKey)
                }
                className="h-11 rounded-xl bg-hr-surface-container-low px-4 text-label-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
              >
                <option value="">جميع الأقسام</option>
                <option value="tech">التقنية والحلول البرمجية</option>
                <option value="acad">الشؤون الأكاديمية والتدريب</option>
                <option value="marketing">النمو والتسويق</option>
                <option value="cs">خدمة العملاء والطلاب</option>
                <option value="finance">المالية والحسابات</option>
              </select>

              {/* Branch Filter */}
              <select
                aria-label="الفرع"
                value={reportBranch}
                onChange={(e) =>
                  setReportBranch(e.target.value as "" | BranchKey)
                }
                className="h-11 rounded-xl bg-hr-surface-container-low px-4 text-label-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
              >
                <option value="">جميع الفروع</option>
                <option value="riyadh">المقر الرئيسي - الرياض</option>
                <option value="remote">العمل عن بُعد</option>
                <option value="jeddah">فرع جدة</option>
              </select>

              {/* Status Filter */}
              <select
                aria-label="حالة التقرير"
                value={reportStatus}
                onChange={(e) =>
                  setReportStatus(e.target.value as "" | ReportStatus)
                }
                className="h-11 rounded-xl bg-hr-surface-container-low px-4 text-label-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
              >
                <option value="">كافة الحالات</option>
                <option value="received">تم الاستلام (أخضر)</option>
                <option value="not_sent">لم يتم الإرسال (أحمر)</option>
                <option value="late">متأخر (كهرماني)</option>
                <option value="review">يحتاج إلى مراجعة (بنفسجي)</option>
              </select>
            </div>

            {/* Quick Counter Badge */}
            <div className="flex w-full items-center justify-end gap-2 text-label-md text-hr-on-surface-variant lg:w-auto">
              <span>
                المعروض: <strong>{filteredReports.length + 1}</strong> من أصل{" "}
                <strong>64</strong> موظف
              </span>
            </div>
          </div>

          {/* Daily Reports Table Container */}
          <div className="mb-8 overflow-hidden rounded-xl bg-hr-surface-container-lowest shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-right">
                <thead>
                  <tr className="bg-hr-surface-container-low text-label-md text-hr-on-surface-variant">
                    <th className="px-4 py-3.5">الموظف والرمز</th>
                    <th className="px-4 py-3.5">القسم</th>
                    <th className="px-4 py-3.5">الفرع</th>
                    <th className="px-4 py-3.5">تاريخ التقرير</th>
                    <th className="px-4 py-3.5">وقت الإرسال</th>
                    <th className="px-4 py-3.5">نسبة إنجاز اليوم</th>
                    <th className="px-4 py-3.5">حالة التقرير</th>
                    <th className="px-4 py-3.5 text-left">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hr-surface-container text-body-md">
                  {filteredReports.map((row) => (
                    <tr
                      key={row.id}
                      className="transition-colors hover:bg-hr-surface-container-low/60"
                    >
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-9 w-9 items-center justify-center rounded-full text-label-md font-bold ${AVATAR_TONE_CLASS[row.avatarTone]}`}
                          >
                            {row.employeeInitials}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-label-lg font-bold text-hr-on-surface">
                              {row.employeeName}
                            </span>
                            <span className="text-label-sm text-hr-on-surface-variant">
                              {row.employeeCode}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4 text-hr-on-surface">
                        {row.departmentLabel}
                      </td>

                      <td className="px-4 py-4">
                        <span className="rounded bg-hr-surface-container px-2 py-0.5 text-label-sm text-hr-on-surface">
                          {row.branchLabel}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-hr-on-surface-variant">
                        {row.reportDate}
                      </td>

                      <td
                        className={`px-4 py-4 font-semibold ${
                          row.sentTimeTone === "error"
                            ? "text-hr-error"
                            : row.sentTimeTone === "secondary"
                              ? "text-hr-secondary"
                              : "text-hr-on-surface"
                        }`}
                      >
                        {row.sentTime}
                      </td>

                      <td className="px-4 py-4">
                        {row.progressPercent !== null ? (
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-16 overflow-hidden rounded-full bg-hr-surface-container-low">
                              <div
                                className={`h-full rounded-full ${
                                  row.progressTone === "tertiary"
                                    ? "bg-hr-tertiary"
                                    : row.progressTone === "primary"
                                      ? "bg-hr-primary"
                                      : "bg-hr-secondary"
                                }`}
                                style={{ width: `${row.progressPercent}%` }}
                              />
                            </div>
                            <span
                              className={`text-label-sm font-bold ${
                                row.progressTone === "tertiary"
                                  ? "text-hr-tertiary"
                                  : row.progressTone === "primary"
                                    ? "text-hr-primary"
                                    : "text-hr-secondary"
                              }`}
                            >
                              {row.progressPercent}%
                            </span>
                          </div>
                        ) : (
                          <span className="text-label-sm text-hr-on-surface-variant">
                            -
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-4">
                        {row.status === "received" && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-hr-tertiary-fixed px-3 py-1 text-label-sm font-bold text-hr-on-tertiary-fixed">
                            <span className="h-1.5 w-1.5 rounded-full bg-hr-tertiary" />
                            {row.statusLabel}
                          </span>
                        )}
                        {row.status === "review" && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-hr-primary-fixed px-3 py-1 text-label-sm font-bold text-hr-on-primary-fixed">
                            <span className="h-1.5 w-1.5 rounded-full bg-hr-primary" />
                            {row.statusLabel}
                          </span>
                        )}
                        {row.status === "not_sent" && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-hr-error-container px-3 py-1 text-label-sm font-bold text-hr-on-error-container">
                            <span className="h-1.5 w-1.5 rounded-full bg-hr-error" />
                            {row.statusLabel}
                          </span>
                        )}
                        {row.status === "late" && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-hr-secondary-fixed px-3 py-1 text-label-sm font-bold text-hr-on-secondary-fixed">
                            <span className="h-1.5 w-1.5 rounded-full bg-hr-secondary" />
                            {row.statusLabel}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-4 text-left">
                        {row.status === "not_sent" ? (
                          <button
                            type="button"
                            onClick={() =>
                              openActionModal(
                                row.employeeName,
                                `REP-DELAY-${row.employeeCode.replace("EMP-", "")}`,
                                "عدم تسليم التقرير اليومي الإلزامي",
                                "اليوم كاملاً",
                              )
                            }
                            className="inline-flex h-9 items-center gap-1 rounded-lg bg-hr-error-container px-3 text-label-md text-hr-error transition-all hover:bg-hr-error hover:text-hr-on-error"
                          >
                            <Send size={16} />
                            <span>إشعار/إجراء</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openReportModal(row)}
                            className="inline-flex h-9 items-center gap-1 rounded-lg bg-hr-surface-container px-3 text-label-md text-hr-primary transition-all hover:bg-hr-primary-container hover:text-hr-on-primary"
                          >
                            <Eye size={16} />
                            <span>عرض التقرير</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Table Footer / Pagination */}
            <div className="flex items-center justify-between border-t border-hr-surface-container bg-hr-surface-container-low/40 px-4 py-3">
              <span className="text-label-sm text-hr-on-surface-variant">
                إظهار 1 إلى {filteredReports.length} من 56 تقريراً معتمداً
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="السابق"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container-lowest text-label-sm font-bold text-hr-on-surface-variant hover:text-hr-on-surface"
                >
                  <ChevronRight size={18} />
                </button>
                <button
                  type="button"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-primary-container text-label-sm font-bold text-hr-on-primary"
                >
                  1
                </button>
                <button
                  type="button"
                  onClick={() => triggerToast("تم الانتقال إلى الصفحة 2 من التقارير")}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container-lowest text-label-sm font-semibold text-hr-on-surface"
                >
                  2
                </button>
                <button
                  type="button"
                  onClick={() => triggerToast("تم الانتقال إلى الصفحة 3 من التقارير")}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container-lowest text-label-sm font-semibold text-hr-on-surface"
                >
                  3
                </button>
                <button
                  type="button"
                  aria-label="التالي"
                  onClick={() => triggerToast("تم الانتقال إلى الصفحة التالية")}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container-lowest text-label-sm font-bold text-hr-on-surface-variant hover:text-hr-on-surface"
                >
                  <ChevronLeft size={18} />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ========================================== */}
      {/* SECTION B: مهام الموظفين (TASKS MANAGEMENT) */}
      {/* ========================================== */}
      {mainTab === "tasks" && (
        <section className="flex w-full flex-col">
          {/* Tasks Filters & Scope */}
          <div className="mb-4 flex flex-col gap-4 rounded-xl bg-hr-surface-container-lowest p-4 shadow-sm">
            <div className="flex items-center gap-2 overflow-x-auto border-b border-hr-surface-container pb-2">
              {(
                [
                  { key: "all", label: `الكل (${totalTasksCount})`, isError: false },
                  { key: "new", label: `جديدة (${newTasksCount})`, isError: false },
                  { key: "in_progress", label: `قيد التنفيذ (${inProgressTasksCount})`, isError: false },
                  { key: "completed", label: `تم التسليم (${completedTasksCount})`, isError: false },
                  { key: "overdue", label: `متأخرة (${overdueTasksCount})`, isError: true },
                ] as const
              ).map((tab) => {
                const active = taskStatusTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setTaskStatusTab(tab.key)}
                    className={
                      active
                        ? "rounded-lg bg-hr-primary px-3.5 py-1.5 text-label-md font-bold text-hr-on-primary"
                        : tab.isError
                          ? "rounded-lg bg-hr-error-container px-3.5 py-1.5 text-label-md font-bold text-hr-error"
                          : "rounded-lg bg-hr-surface-container-low px-3.5 py-1.5 text-label-md text-hr-on-surface-variant hover:text-hr-on-surface"
                    }
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col items-center justify-between gap-2 md:flex-row">
              <div className="relative w-full md:w-80">
                <Search
                  size={20}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-hr-on-surface-variant"
                />
                <input
                  type="text"
                  value={taskSearch}
                  onChange={(e) => setTaskSearch(e.target.value)}
                  placeholder="بحث برقم المهمة أو العنوان..."
                  className="h-10 w-full rounded-xl bg-hr-surface-container-low pr-9 pl-3 text-body-sm text-hr-on-surface placeholder:text-hr-on-surface-variant focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                />
              </div>

              <div className="flex w-full items-center gap-2 md:w-auto">
                <select
                  aria-label="الإدارة"
                  value={taskDeptFilter}
                  onChange={(e) => setTaskDeptFilter(e.target.value)}
                  className="h-10 rounded-xl bg-hr-surface-container-low px-3 text-label-sm text-hr-on-surface"
                >
                  <option value="all">جميع الإدارات</option>
                  <option value="acad">الشؤون التعليمية</option>
                  <option value="tech">التطوير والحلول</option>
                </select>
                <select
                  aria-label="الموظف المكلف"
                  value={taskAssigneeFilter}
                  onChange={(e) => setTaskAssigneeFilter(e.target.value)}
                  className="h-10 rounded-xl bg-hr-surface-container-low px-3 text-label-sm text-hr-on-surface"
                >
                  <option value="all">جميع الموظفين</option>
                  {assignableStaff.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Staff Tasks Table */}
          <div className="mb-8 overflow-hidden rounded-xl bg-hr-surface-container-lowest shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-right">
                <thead>
                  <tr className="bg-hr-surface-container-low text-label-md text-hr-on-surface-variant">
                    <th className="px-4 py-3.5">رقم المهمة</th>
                    <th className="px-4 py-3.5">عنوان المهمة</th>
                    <th className="px-4 py-3.5">الموظف المكلف</th>
                    <th className="px-4 py-3.5">القسم والفرع</th>
                    <th className="px-4 py-3.5">تاريخ الإرسال</th>
                    <th className="px-4 py-3.5">موعد التسليم النهائي</th>
                    <th className="px-4 py-3.5">حالة المهمة</th>
                    <th className="px-4 py-3.5 text-left">التفاصيل</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hr-surface-container text-body-md">
                  {filteredTasks.map((t) => (
                    <tr
                      key={t.code}
                      className="transition-colors hover:bg-hr-surface-container-low/60"
                    >
                      <td className="px-4 py-4 font-bold text-hr-primary">
                        {t.code}
                      </td>
                      <td className="px-4 py-4 font-semibold text-hr-on-surface">
                        {t.title}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <div
                            className={`flex h-8 w-8 items-center justify-center rounded-full text-label-sm font-bold ${AVATAR_TONE_CLASS[t.avatarTone]}`}
                          >
                            {t.employeeInitials}
                          </div>
                          <span className="text-label-md text-hr-on-surface">
                            {t.employeeName}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-label-sm text-hr-on-surface-variant">
                        {t.deptAndBranch}
                      </td>
                      <td className="px-4 py-4 text-hr-on-surface-variant">
                        {t.sentDate}
                      </td>
                      <td
                        className={`px-4 py-4 font-semibold ${
                          t.dueTone === "error"
                            ? "text-hr-error"
                            : t.dueTone === "tertiary"
                              ? "text-hr-tertiary"
                              : "text-hr-on-surface"
                        }`}
                      >
                        {t.dueDateLabel}
                      </td>
                      <td className="px-4 py-4">
                        {t.status === "in_progress" && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-hr-primary-fixed px-2.5 py-1 text-label-sm font-bold text-hr-on-primary-fixed">
                            <span className="h-1.5 w-1.5 rounded-full bg-hr-primary" />
                            {t.statusBadgeLabel}
                          </span>
                        )}
                        {t.status === "overdue" && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-hr-error-container px-2.5 py-1 text-label-sm font-bold text-hr-on-error-container">
                            <span className="h-1.5 w-1.5 rounded-full bg-hr-error" />
                            {t.statusBadgeLabel}
                          </span>
                        )}
                        {t.status === "new" && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-hr-secondary-fixed px-2.5 py-1 text-label-sm font-bold text-hr-on-secondary-fixed">
                            <span className="h-1.5 w-1.5 rounded-full bg-hr-secondary" />
                            {t.statusBadgeLabel}
                          </span>
                        )}
                        {t.status === "completed" && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-hr-tertiary-fixed px-2.5 py-1 text-label-sm font-bold text-hr-on-tertiary-fixed">
                            <span className="h-1.5 w-1.5 rounded-full bg-hr-tertiary" />
                            {t.statusBadgeLabel}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-left">
                        <div className="flex items-center justify-end gap-1">
                          {t.status === "overdue" && (
                            <button
                              type="button"
                              onClick={() =>
                                openActionModal(
                                  t.employeeName,
                                  t.code,
                                  t.title,
                                  t.delayPeriod ?? "24 ساعة",
                                )
                              }
                              className="h-9 rounded-lg bg-hr-error-container px-2.5 text-label-md text-hr-error transition-all hover:bg-hr-error hover:text-hr-on-error"
                            >
                              إجراء
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openTaskDrawer(t)}
                            className="h-9 rounded-lg bg-hr-surface-container px-3 text-label-md text-hr-on-surface transition-all hover:bg-hr-primary-container hover:text-hr-on-primary"
                          >
                            {t.status === "overdue" ? "تفاصيل" : "تفاصيل المهمة"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* ================================================= */}
      {/* SECTION C: سجل أداء والتزام الموظفين (COMPLIANCE) */}
      {/* ================================================= */}
      {mainTab === "compliance" && (
        <section className="flex w-full flex-col">
          {/* Compliance Overview & Metric Highlights */}
          <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="flex items-center gap-4 rounded-xl bg-hr-surface-container-lowest p-4 shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-hr-tertiary-fixed text-hr-tertiary">
                <ShieldCheck size={26} />
              </div>
              <div className="flex flex-col">
                <span className="text-label-sm text-hr-on-surface-variant">
                  متوسط الالتزام العام بالأكاديمية
                </span>
                <span className="text-headline-md font-bold text-hr-on-surface">
                  92.4%
                </span>
                <span className="text-label-sm font-semibold text-hr-tertiary">
                  +3.1% مقارنة بالشهر السابق
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-xl bg-hr-surface-container-lowest p-4 shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-hr-secondary-fixed text-hr-secondary">
                <Gauge size={26} />
              </div>
              <div className="flex flex-col">
                <span className="text-label-sm text-hr-on-surface-variant">
                  أعلى قسم انضباطاً بالتسليم
                </span>
                <span className="text-headline-md font-bold text-hr-on-surface">
                  التقنية والحلول
                </span>
                <span className="text-label-sm text-hr-on-surface-variant">
                  نسبة تسليم دقيقة 98%
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-xl bg-hr-surface-container-lowest p-4 shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-hr-error-container text-hr-error">
                <FileWarning size={26} />
              </div>
              <div className="flex flex-col">
                <span className="text-label-sm text-hr-on-surface-variant">
                  الموظفون تحت الملاحظة الإدارية
                </span>
                <span className="text-headline-md font-bold text-hr-error">
                  3 موظفين
                </span>
                <span className="text-label-sm font-semibold text-hr-error">
                  تأخيرات متكررة في التقارير
                </span>
              </div>
            </div>
          </div>

          {/* Staff Compliance Table */}
          <div className="mb-8 overflow-hidden rounded-xl bg-hr-surface-container-lowest shadow-sm">
            <div className="flex items-center justify-between bg-hr-surface-container-low/40 px-4 py-3">
              <h3 className="text-label-lg font-bold text-hr-on-surface">
                مؤشر أداء وتسليم المهام حسب الموظف
              </h3>
              <span className="text-label-sm text-hr-on-surface-variant">
                البيانات تشمل دورة الـ 30 يوماً الأخيرة
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-right">
                <thead>
                  <tr className="bg-hr-surface-container-low text-label-md text-hr-on-surface-variant">
                    <th className="px-4 py-3.5">اسم الموظف</th>
                    <th className="px-4 py-3.5">القسم والفرع</th>
                    <th className="px-4 py-3.5">إجمالي المهام</th>
                    <th className="px-4 py-3.5">المسلمة في الوقت</th>
                    <th className="px-4 py-3.5">مهام متأخرة</th>
                    <th className="px-4 py-3.5">لم يتم التسليم</th>
                    <th className="px-4 py-3.5">نسبة الالتزام %</th>
                    <th className="px-4 py-3.5 text-left">سجل القرارات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hr-surface-container text-body-md">
                  {complianceList.map((row) => (
                    <tr
                      key={row.employeeCode}
                      className="transition-colors hover:bg-hr-surface-container-low/60"
                    >
                      <td className="px-4 py-4 font-bold text-hr-on-surface">
                        {row.employeeDisplay}
                      </td>
                      <td className="px-4 py-4 text-hr-on-surface-variant">
                        {row.deptAndBranch}
                      </td>
                      <td className="px-4 py-4 font-bold">{row.totalTasks}</td>
                      <td className="px-4 py-4 font-bold text-hr-tertiary">
                        {row.onTimeTasks}
                      </td>
                      <td
                        className={`px-4 py-4 ${
                          row.needsAction
                            ? "font-bold text-hr-error"
                            : "text-hr-on-surface-variant"
                        }`}
                      >
                        {row.lateTasks}
                      </td>
                      <td
                        className={`px-4 py-4 ${
                          row.needsAction
                            ? "font-bold text-hr-error"
                            : "text-hr-on-surface-variant"
                        }`}
                      >
                        {row.notSubmittedTasks}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-label-sm font-bold ${
                            row.complianceTone === "tertiary"
                              ? "bg-hr-tertiary-fixed text-hr-on-tertiary-fixed"
                              : row.complianceTone === "secondary"
                                ? "bg-hr-secondary-fixed text-hr-on-secondary-fixed"
                                : "bg-hr-error-container text-hr-on-error-container"
                          }`}
                        >
                          {row.complianceLabel}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-left">
                        {row.needsAction ? (
                          <button
                            type="button"
                            onClick={() =>
                              openActionModal(
                                row.employeeNameOnly,
                                row.actionTaskCode ?? "AUDIT-1018",
                                row.actionTitle ?? "مراجعة دورية للأداء المتأخر",
                                row.actionDelayLabel ?? "تكرار التأخير",
                              )
                            }
                            className="text-label-md font-bold text-hr-error hover:underline"
                          >
                            اتخاذ إجراء
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              triggerToast(
                                `تم فتح السجل الأرشيفي للموظف/ـة ${row.employeeNameOnly}`,
                              )
                            }
                            className="text-label-md text-hr-primary hover:underline"
                          >
                            عرض السجل
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* ======================================================== */}
      {/* MODAL 1: إرسال وتكليف مهمة جديدة (ASSIGN NEW TASK)         */}
      {/* ======================================================== */}
      {newTaskModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setNewTaskModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-hr-surface-container bg-hr-surface-container-low p-6">
              <div className="flex items-start gap-2.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-hr-primary-fixed text-hr-primary shadow-sm">
                  <PlusCircle size={26} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-headline-sm font-bold text-hr-on-surface">
                      إرسال وتكليف مهمة جديدة للموظفين
                    </h3>
                    <span className="rounded-full bg-hr-primary-fixed px-2.5 py-0.5 text-label-sm font-bold text-hr-on-primary-fixed">
                      إسناد مباشر عبر البوابة
                    </span>
                  </div>
                  <p className="mt-1 text-body-sm text-hr-on-surface-variant">
                    حدد الإدارة والفريق، ثم اختر الموظف أو مجموعة الموظفين المكلفين وأدخل
                    معايير وموعد التسليم النهائي.
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => setNewTaskModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-hr-on-surface-variant transition-colors hover:bg-hr-surface-container hover:text-hr-on-surface"
              >
                <X size={22} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {/* Step 1: Department & Team Selection */}
              <div className="space-y-3 rounded-xl border border-hr-surface-container bg-hr-surface-container-low/50 p-4">
                <div className="flex items-center justify-between border-b border-hr-surface-container pb-2">
                  <span className="text-label-lg font-bold text-hr-on-surface">
                    1) تحديد الإدارة والفريق والموظفين المكلفين
                  </span>
                  <span className="rounded-full bg-hr-primary-fixed px-2.5 py-0.5 text-label-sm font-bold text-hr-primary">
                    تم اختيار: {selectedStaffIds.length} موظف
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                      القسم / الإدارة المستهدفة:
                    </label>
                    <select
                      value={assignDept}
                      onChange={(e) =>
                        handleDeptChangeInModal(e.target.value as DeptFilterKey)
                      }
                      className="h-11 w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest px-3 text-body-md font-semibold text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                    >
                      {(Object.keys(DEPARTMENT_TEAMS) as DeptFilterKey[]).map(
                        (deptKey) => (
                          <option key={deptKey} value={deptKey}>
                            {DEPARTMENT_TEAMS[deptKey].label}
                          </option>
                        ),
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                      الفريق التخصصي داخل القسم:
                    </label>
                    <select
                      value={assignTeam}
                      onChange={(e) => handleTeamChangeInModal(e.target.value)}
                      className="h-11 w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest px-3 text-body-md font-semibold text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                    >
                      {DEPARTMENT_TEAMS[assignDept].teams.map((teamName) => (
                        <option key={teamName} value={teamName}>
                          {teamName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Staff Checkboxes List */}
                <div className="pt-1">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-label-sm font-semibold text-hr-on-surface-variant">
                      اختر الموظف أو أكثر من القائمة أدناه:
                    </span>
                    <button
                      type="button"
                      onClick={toggleSelectAllFilteredStaff}
                      className="text-label-sm font-bold text-hr-primary hover:underline"
                    >
                      {assignableStaffForDeptAndTeam.length > 0 &&
                      assignableStaffForDeptAndTeam.every((m) =>
                        selectedStaffIds.includes(m.id),
                      )
                        ? "إلغاء تحديد الكل"
                        : "تحديد كافة موظفي الفريق"}
                    </button>
                  </div>

                  <div className="grid max-h-48 grid-cols-1 gap-2 overflow-y-auto pr-0.5 md:grid-cols-2">
                    {assignableStaffForDeptAndTeam.map((member) => {
                      const isChecked = selectedStaffIds.includes(member.id);
                      return (
                        <label
                          key={member.id}
                          className={`flex cursor-pointer items-center justify-between rounded-xl p-2.5 transition-all ${
                            isChecked
                              ? "border-2 border-hr-primary bg-hr-primary-fixed/25 shadow-xs"
                              : "border border-hr-surface-container bg-hr-surface-container-lowest hover:bg-hr-surface-container-low"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() =>
                                toggleStaffMemberSelection(member.id)
                              }
                              className="h-4 w-4 cursor-pointer rounded accent-hr-primary"
                            />
                            <div
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-label-sm font-bold ${AVATAR_TONE_CLASS[member.avatarTone]}`}
                            >
                              {member.initials}
                            </div>
                            <div className="flex flex-col leading-tight">
                              <span className="text-label-md font-bold text-hr-on-surface">
                                {member.name}
                              </span>
                              <span className="text-label-sm text-hr-on-surface-variant">
                                {member.jobTitle} • {member.teamLabel}
                              </span>
                            </div>
                          </div>
                          <span className="rounded bg-hr-surface-container px-2 py-0.5 text-label-sm text-hr-on-surface-variant">
                            {member.code}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Step 2: Task Details & Delivery Criteria */}
              <div className="space-y-4 rounded-xl border border-hr-primary/20 bg-hr-surface-container-low/60 p-4">
                <div className="flex items-center justify-between border-b border-hr-surface-container pb-2">
                  <span className="text-label-lg font-bold text-hr-primary">
                    2) تفاصيل المهمة ومعايير التسليم والموعد النهائي
                  </span>
                  <span className="rounded bg-hr-secondary-fixed px-2 py-0.5 text-label-sm font-semibold text-hr-on-secondary-fixed">
                    تظهر في بوابة الموظف فوراً
                  </span>
                </div>

                <div>
                  <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                    عنوان المهمة:
                  </label>
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="مثال: إعداد ومراجعة التقرير التشغيلي الأسبوعي..."
                    className="h-11 w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest px-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                    الوصف التفصيلي والمخرجات المطلوبة:
                  </label>
                  <textarea
                    rows={3}
                    value={newTaskDesc}
                    onChange={(e) => setNewTaskDesc(e.target.value)}
                    placeholder="اكتب خطوات التنفيذ المطلوبة، معايير الجودة، وطريقة رفع المخرجات مع التقرير اليومي..."
                    className="w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest p-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                      مستوى الأولوية:
                    </label>
                    <select
                      value={newTaskPriority}
                      onChange={(e) =>
                        setNewTaskPriority(e.target.value as TaskPriority)
                      }
                      className="h-10 w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest px-3 text-body-sm font-semibold text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                    >
                      <option value="normal">عادية (جدولة قياسية)</option>
                      <option value="high">عالية الأهمية</option>
                      <option value="urgent">عاجلة وحرجة</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                      تاريخ التسليم النهائي:
                    </label>
                    <input
                      type="date"
                      value={newTaskDueDate}
                      onChange={(e) => setNewTaskDueDate(e.target.value)}
                      className="h-10 w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest px-3 text-body-sm font-semibold text-hr-primary focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                      وقت التسليم المحدد:
                    </label>
                    <input
                      type="time"
                      value={newTaskDueTime}
                      onChange={(e) => setNewTaskDueTime(e.target.value)}
                      className="h-10 w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest px-3 text-body-sm font-semibold text-hr-primary focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex flex-col items-center justify-between gap-4 border-t border-hr-surface-container bg-hr-surface-container-low p-6 sm:flex-row">
              <div className="flex items-center gap-2 text-label-sm text-hr-on-surface-variant">
                <BellRing size={18} className="text-hr-primary" />
                <span>
                  سيتم إرسال إشعار فوري للموظفين المختارين وربط المهمة بتقريرهم اليومي.
                </span>
              </div>
              <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
                <button
                  type="button"
                  onClick={() => setNewTaskModalOpen(false)}
                  className="h-11 rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest px-5 text-label-lg text-hr-on-surface transition-all hover:bg-hr-surface-container"
                >
                  إلغاء الأمر
                </button>
                <button
                  type="button"
                  onClick={handleCreateNewTaskSubmit}
                  className="flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-hr-primary-container to-hr-secondary px-6 text-label-lg font-bold text-hr-on-primary shadow-md transition-all hover:shadow-lg"
                >
                  <Send size={19} />
                  <span>اعتماد وإرسال المهمة ({selectedStaffIds.length})</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================== */}
      {/* MODAL 2: عرض التقرير اليومي المفصل (VIEW DAILY REPORT)     */}
      {/* ========================================================== */}
      {activeReportModal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveReportModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-hr-surface-container-lowest shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-hr-surface-container-low p-6">
              <div className="flex items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-hr-secondary text-hr-on-secondary">
                  <FileText size={22} />
                </div>
                <div>
                  <h3 className="flex items-center gap-2 text-headline-sm font-bold text-hr-on-surface">
                    <span>{activeReportModal.employeeName}</span>
                    <span className="rounded bg-hr-surface-container px-2 py-0.5 text-label-sm font-normal text-hr-on-surface-variant">
                      {activeReportModal.employeeCode}
                    </span>
                  </h3>
                  <div className="flex items-center gap-2 text-label-sm text-hr-on-surface-variant">
                    <span>{activeReportModal.departmentLabel}</span>
                    <span>•</span>
                    <span>{activeReportModal.timeLabel}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => setActiveReportModal(null)}
                className="text-hr-on-surface-variant hover:text-hr-on-surface"
              >
                <X size={24} />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              {/* Key Metrics Strip */}
              <div className="grid grid-cols-3 gap-2 rounded-xl bg-hr-surface-container-low p-4">
                <div>
                  <span className="block text-label-sm text-hr-on-surface-variant">
                    ساعات العمل المسجلة
                  </span>
                  <span className="text-label-lg font-bold text-hr-on-surface">
                    8 ساعات و15 دقيقة
                  </span>
                </div>
                <div>
                  <span className="block text-label-sm text-hr-on-surface-variant">
                    المهام المنجزة اليوم
                  </span>
                  <span className="text-label-lg font-bold text-hr-tertiary">
                    3 من أصل 3 مهام
                  </span>
                </div>
                <div>
                  <span className="block text-label-sm text-hr-on-surface-variant">
                    معدل الإنجاز الذاتي
                  </span>
                  <span className="text-label-lg font-bold text-hr-primary">
                    {activeReportModal.progressLabel}
                  </span>
                </div>
              </div>

              {/* Section 1: Accomplishments */}
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-label-lg font-bold text-hr-primary">
                  <CheckCircle2 size={19} />
                  الإنجازات والأنشطة المنفذة اليوم:
                </h4>
                <ul className="space-y-2 rounded-xl bg-hr-surface-container-low/40 p-4 text-body-sm text-hr-on-surface">
                  <li className="flex items-start gap-2">
                    <CheckCircle2
                      size={18}
                      className="mt-0.5 shrink-0 text-hr-tertiary"
                    />
                    <span>
                      اكتمال ربط واجهة الدفع الرقمي مع بوابة أكاديمية هيومان ريزينج،
                      واختبار عمليتي شراء تجريبيتين بنجاح تام.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2
                      size={18}
                      className="mt-0.5 shrink-0 text-hr-tertiary"
                    />
                    <span>
                      حل مشكلة تزامن مواعيد جلسات الزوم للمدربين في تقويم الطلاب عبر
                      بروتوكول الـ Webhook.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2
                      size={18}
                      className="mt-0.5 shrink-0 text-hr-tertiary"
                    />
                    <span>
                      رفع التحديث البرمجي الجديد للإصدار 2.4.1 إلى خوادم الإنتاج
                      (Production Server).
                    </span>
                  </li>
                </ul>
              </div>

              {/* Section 2: Obstacles */}
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-label-lg font-bold text-hr-error">
                  <AlertCircle size={19} />
                  المعوقات أو الاحتياجات التي تعترض سير العمل:
                </h4>
                <div className="rounded-xl bg-hr-surface-container-low/40 p-4 text-body-sm text-hr-on-surface">
                  <p>
                    لا توجد معوقات تقنية حالية، تم استلام كافة اعتمادات الـ API المطلوبة
                    من قسم المالية في الوقت المناسب.
                  </p>
                </div>
              </div>

              {/* Section 3: HR Notes Feedback */}
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-label-lg font-bold text-hr-on-surface">
                  <NotebookPen size={19} />
                  ملاحظات التدقيق الإداري (HR Audit Note):
                </h4>
                <textarea
                  rows={2}
                  value={hrAuditNote}
                  onChange={(e) => setHrAuditNote(e.target.value)}
                  placeholder="أضف ملاحظة أو توجيه للموظف يظهر في سجله..."
                  className="w-full rounded-xl bg-hr-surface-container-low p-2.5 text-body-sm text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between bg-hr-surface-container-low p-4">
              <button
                type="button"
                onClick={() => setActiveReportModal(null)}
                className="h-10 rounded-xl px-4 text-label-md text-hr-on-surface transition-all hover:bg-hr-surface-container"
              >
                إغلاق
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    triggerToast("تم توجيه استفسار توضيحي للموظف")
                  }
                  className="h-10 rounded-xl bg-hr-surface-container-lowest px-4 text-label-md text-hr-on-surface transition-all hover:bg-hr-surface-container"
                >
                  طلب توضيح
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveReportModal(null);
                    triggerToast(
                      "تم اعتماد التقرير اليومي وتوثيقه في ملف الحضور والإنجاز",
                    );
                  }}
                  className="flex h-10 items-center gap-1.5 rounded-xl bg-hr-tertiary px-5 text-label-md font-bold text-hr-on-tertiary transition-all hover:opacity-90"
                >
                  <BadgeCheck size={18} />
                  <span>اعتماد التقرير رسمياً</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 3: اتخاذ إجراء حيال المهمة المتأخرة (GOVERNANCE)     */}
      {/* ======================================================== */}
      {activeOverdueAction && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveOverdueAction(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-hr-surface-container bg-hr-surface-container-low p-6">
              <div className="flex items-start gap-2.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-hr-error-container text-hr-error shadow-sm">
                  <AlertOctagon size={26} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-headline-sm font-bold text-hr-on-surface">
                      اتخاذ إجراء حيال المهمة المتأخرة
                    </h3>
                    <span className="flex items-center gap-1 rounded-full bg-hr-error px-2.5 py-0.5 text-label-sm font-bold text-hr-on-error">
                      <span className="h-1.5 w-1.5 animate-ping rounded-full bg-hr-surface-container-lowest" />
                      {activeOverdueAction.delayPeriod}
                    </span>
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-1.5 text-body-sm text-hr-on-surface-variant">
                    <span>
                      الموظف:{" "}
                      <strong className="font-semibold text-hr-on-surface">
                        {activeOverdueAction.employeeName}
                      </strong>{" "}
                      ({activeOverdueAction.employeeCode})
                    </span>
                    <span>•</span>
                    <span>{activeOverdueAction.departmentOnly}</span>
                    <span>•</span>
                    <span>{activeOverdueAction.branchOnly}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => setActiveOverdueAction(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-hr-on-surface-variant transition-colors hover:bg-hr-surface-container hover:text-hr-on-surface"
              >
                <X size={22} />
              </button>
            </div>

            {/* Original Task Banner */}
            <div className="px-6 pt-4 pb-0">
              <div className="flex flex-col items-start justify-between gap-2 rounded-xl border border-hr-error-container bg-hr-error-container/30 p-4 md:flex-row md:items-center">
                <div className="flex items-start gap-2.5">
                  <FileWarning
                    size={22}
                    className="mt-0.5 shrink-0 text-hr-error"
                  />
                  <div className="flex flex-col text-right leading-tight">
                    <span className="text-label-md font-bold text-hr-on-surface">
                      المهمة الأصلية: {activeOverdueAction.taskTitle}
                    </span>
                    <span className="mt-0.5 text-body-sm text-hr-on-surface-variant">
                      موعد التسليم كان:{" "}
                      <span className="font-semibold text-hr-error">
                        {activeOverdueAction.originalDueDetailed}
                      </span>
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5 rounded-lg border border-hr-error-container bg-hr-surface-container-lowest/90 px-3 py-1.5 text-label-sm font-bold text-hr-error">
                  <span className="h-2 w-2 rounded-full bg-hr-error" />
                  <span>تظل مسجلة بحالة: لم يتم التسليم</span>
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <div className="space-y-2">
                <label className="block text-label-lg font-bold text-hr-on-surface">
                  حدد نوع الإجراء الإداري والنظامي المطلوب:
                </label>
                <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
                  {(
                    [
                      {
                        key: "compensatory",
                        num: "1",
                        title: "إضافة مهمة تعويضية جديدة",
                        desc: 'تكليف بمهمة إضافية تكميلية للموظف مع الاحتفاظ بالمهمة الأصلية بحالة "لم يتم التسليم" في السجل دون استبدالها.',
                      },
                      {
                        key: "violation",
                        num: "2",
                        title: "تسجيل مخالفة إدارية",
                        desc: "توثيق مخالفة عدم الالتزام بتسليم المهام وفق لائحة الانضباط الداخلي والسياسات المعتمدة.",
                      },
                      {
                        key: "deduction",
                        num: "3",
                        title: "تسجيل خصم مالي",
                        desc: "رفع طلب تسجيل خصم للمراجعة والاعتماد وفق لائحة الجزاءات (لا يوجد خصم آلي أو مبالغ ثابتة).",
                      },
                    ] as const
                  ).map((opt) => {
                    const selected = overdueChoice === opt.key;
                    return (
                      <label
                        key={opt.key}
                        className={`relative flex cursor-pointer flex-col rounded-xl p-4 transition-all ${
                          selected
                            ? "border-2 border-hr-primary bg-hr-primary-fixed/30 shadow-sm"
                            : "border border-hr-surface-container bg-hr-surface-container-lowest hover:bg-hr-surface-container-low"
                        }`}
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <span
                            className={`flex h-7 w-7 items-center justify-center rounded-full text-label-sm font-bold ${
                              selected
                                ? "bg-hr-primary text-hr-on-primary"
                                : "bg-hr-surface-container-high text-hr-on-surface-variant"
                            }`}
                          >
                            {opt.num}
                          </span>
                          <input
                            type="radio"
                            name="overdue-action-option"
                            checked={selected}
                            onChange={() => setOverdueChoice(opt.key)}
                            className="h-4 w-4 cursor-pointer accent-hr-primary"
                          />
                        </div>
                        <span className="mb-1 text-label-lg font-bold text-hr-on-surface">
                          {opt.title}
                        </span>
                        <span className="text-body-sm leading-relaxed text-hr-on-surface-variant">
                          {opt.desc}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Dynamic Form Section Based on Selected Option */}
              <div className="space-y-4 pt-2">
                {/* OPTION 1: COMPENSATORY TASK */}
                {overdueChoice === "compensatory" && (
                  <div className="space-y-4 rounded-xl border border-hr-primary/20 bg-hr-surface-container-low/60 p-4">
                    <div className="flex items-center justify-between border-b border-hr-surface-container pb-2">
                      <span className="flex items-center gap-1.5 text-label-md font-bold text-hr-primary">
                        <PlusCircle size={19} />
                        بيانات المهمة التعويضية المقترحة
                      </span>
                      <span className="rounded bg-hr-primary-fixed px-2 py-0.5 text-label-sm font-semibold text-hr-on-primary-fixed">
                        مهمة إضافية منفصلة
                      </span>
                    </div>

                    <div>
                      <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                        عنوان المهمة الإضافية:
                      </label>
                      <input
                        type="text"
                        value={compTitle}
                        onChange={(e) => setCompTitle(e.target.value)}
                        className="h-11 w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest px-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                        الوصف التفصيلي ومعايير التسليم:
                      </label>
                      <textarea
                        rows={3}
                        value={compDesc}
                        onChange={(e) => setCompDesc(e.target.value)}
                        className="w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest p-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                          تاريخ التسليم الجديد:
                        </label>
                        <input
                          type="date"
                          value={compDate}
                          onChange={(e) => setCompDate(e.target.value)}
                          className="h-10 w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest px-3 text-body-sm font-semibold text-hr-primary focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                          وقت التسليم المحدد:
                        </label>
                        <input
                          type="time"
                          value={compTime}
                          onChange={(e) => setCompTime(e.target.value)}
                          className="h-10 w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest px-3 text-body-sm font-semibold text-hr-primary focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                        />
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 rounded-xl border border-hr-surface-container bg-hr-surface-container-low p-3">
                      <Info
                        size={20}
                        className="mt-0.5 shrink-0 text-hr-primary"
                      />
                      <p className="text-body-sm leading-relaxed text-hr-on-surface-variant">
                        <strong className="font-semibold text-hr-on-surface">
                          تنويه نظامي:
                        </strong>{" "}
                        إضافة هذه المهمة تعتبر مهمة إضافية منفصلة ولا تلغي المهمة
                        المتأخرة في سجل التزام الموظف، ويتم احتساب نقاط التأخير بصورة
                        مستقلة.
                      </p>
                    </div>
                  </div>
                )}

                {/* OPTION 2: ADMINISTRATIVE VIOLATION & WARNING */}
                {overdueChoice === "violation" && (
                  <div className="space-y-4 rounded-xl border border-hr-error/25 bg-hr-surface-container-low/60 p-4">
                    <div className="flex items-center justify-between border-b border-hr-surface-container pb-2">
                      <span className="flex items-center gap-1.5 text-label-md font-bold text-hr-error">
                        <Gavel size={19} />
                        بيانات المخالفة الإدارية والإنذار الموجه للموظف
                      </span>
                      <span className="rounded bg-hr-error-container px-2 py-0.5 text-label-sm font-semibold text-hr-on-error-container">
                        توثيق في سجل الانضباط
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                          تصنيف المخالفة وفق لائحة الجزاءات:
                        </label>
                        <select
                          value={violationType}
                          onChange={(e) => setViolationType(e.target.value)}
                          className="h-11 w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest px-3 text-body-sm font-semibold text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                        >
                          <option>
                            تأخير تسليم مخرجات تشغيلية هامة (تنبيه كتابي أول)
                          </option>
                          <option>
                            إهمال غير مبرر في التقرير اليومي (إنذار إداري ثانٍ)
                          </option>
                          <option>
                            تعطيل سير مهام الإدارات المرتبطة (مخالفة جسيمة)
                          </option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                          الأثر على رصيد نقاط الانضباط:
                        </label>
                        <select
                          value={violationPoints}
                          onChange={(e) => setViolationPoints(e.target.value)}
                          className="h-11 w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest px-3 text-body-sm font-bold text-hr-error focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                        >
                          <option value="-1 نقطة انضباط">
                            خصم نقطة واحدة (-1 نقطة انضباط)
                          </option>
                          <option value="-2 نقطة انضباط">
                            خصم نقطتين (-2 نقطة انضباط)
                          </option>
                          <option value="-3 نقاط انضباط">
                            خصم 3 نقاط (-3 نقاط انضباط)
                          </option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                        نص التحذير والتنبيه الرسمي (يصل للموظف مع إشعار المطالبة
                        بالتقرير/المهمة):
                      </label>
                      <textarea
                        rows={3}
                        value={violationWarningNote}
                        onChange={(e) =>
                          setViolationWarningNote(e.target.value)
                        }
                        className="w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest p-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                      />
                    </div>

                    <div className="flex items-start gap-2.5 rounded-xl border border-hr-error-container bg-hr-error-container/25 p-3">
                      <AlertTriangle
                        size={20}
                        className="mt-0.5 shrink-0 text-hr-error"
                      />
                      <p className="text-body-sm leading-relaxed text-hr-on-surface-variant">
                        <strong className="font-semibold text-hr-on-surface">
                          تنويه نظامي:
                        </strong>{" "}
                        يُرسل هذا التحذير الرسمي فوراً إلى حساب الموظف مرفقاً بإشعار
                        مطالبة التسليم، ويُدرج تلقائياً في صفحة{" "}
                        <strong className="text-hr-error">
                          المخالفات ونقاط الانضباط
                        </strong>
                        .
                      </p>
                    </div>
                  </div>
                )}

                {/* OPTION 3: FINANCIAL DEDUCTION PROPOSAL */}
                {overdueChoice === "deduction" && (
                  <div className="space-y-4 rounded-xl border border-hr-secondary/30 bg-hr-surface-container-low/60 p-4">
                    <div className="flex items-center justify-between border-b border-hr-surface-container pb-2">
                      <span className="flex items-center gap-1.5 text-label-md font-bold text-hr-secondary">
                        <FileWarning size={19} />
                        بيانات مقترح الخصم المالي (للمراجعة والاعتماد)
                      </span>
                      <span className="rounded bg-hr-secondary-fixed px-2 py-0.5 text-label-sm font-semibold text-hr-on-secondary-fixed">
                        يُحال لوحدة الرواتب
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                          مقترح الأثر المالي المعروض على الإدارة:
                        </label>
                        <select
                          value={deductionProposal}
                          onChange={(e) => setDeductionProposal(e.target.value)}
                          className="h-11 w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest px-3 text-body-sm font-semibold text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                        >
                          <option>خصم نصف يوم (0.5 يوم عمل)</option>
                          <option>خصم يوم كامل (1.0 يوم عمل)</option>
                          <option>خصم يومين عمل (2.0 يوم عمل)</option>
                          <option>
                            حرمان نسبي من حافز الإنجاز الأسبوعي (15%)
                          </option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                          دورة الاستقطاع المقترحة:
                        </label>
                        <select
                          value={deductionCycle}
                          onChange={(e) => setDeductionCycle(e.target.value)}
                          className="h-11 w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest px-3 text-body-sm font-semibold text-hr-primary focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                        >
                          <option>مسير رواتب الشهر الحالي (نوفمبر 2026)</option>
                          <option>مسير رواتب الشهر القادم (ديسمبر 2026)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                        مذكرة التسبيب الإداري للخصم (تُعرض لمدير الموارد البشرية
                        والمالية وتُحفظ في ملف الموظف):
                      </label>
                      <textarea
                        rows={3}
                        value={deductionJustification}
                        onChange={(e) =>
                          setDeductionJustification(e.target.value)
                        }
                        className="w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest p-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                      />
                    </div>

                    <div className="flex items-start gap-2.5 rounded-xl border border-hr-surface-container bg-hr-surface-container-low p-3">
                      <ShieldCheck
                        size={20}
                        className="mt-0.5 shrink-0 text-hr-primary"
                      />
                      <p className="text-body-sm leading-relaxed text-hr-on-surface-variant">
                        <strong className="font-semibold text-hr-on-surface">
                          حوكمة وفصل الصلاحيات:
                        </strong>{" "}
                        لا يتم تنفيذ خصم مالي عشوائي فوري؛ يتطلب هذا المقترح اعتماد
                        مدير الموارد البشرية والمدير المالي قبل انعكاسه في مسير الرواتب،
                        مع إرسال إشعار رسمي للموظف.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex flex-col items-center justify-between gap-4 border-t border-hr-surface-container bg-hr-surface-container-low p-6 sm:flex-row">
              <div className="flex items-center gap-2 text-label-sm text-hr-on-surface-variant">
                <ShieldCheck size={18} className="text-hr-primary" />
                <span>
                  يتطلب أي إجراء إداري أو مالي تأكيداً رسمياً وإشعاراً للموظف عبر النظام.
                </span>
              </div>
              <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
                <button
                  type="button"
                  onClick={() => setActiveOverdueAction(null)}
                  className="h-11 rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest px-5 text-label-lg text-hr-on-surface transition-all hover:bg-hr-surface-container"
                >
                  إلغاء الأمر
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const targetEmp = activeOverdueAction.employeeName;
                    if (overdueChoice === "compensatory") {
                      const newCompRow: StaffTaskRow = {
                        code: `TSK-2026-${String(staffTasks.length + 70).padStart(3, "0")}`,
                        title: compTitle.trim() || "مهمة تعويضية عاجلة",
                        employeeName: targetEmp,
                        employeeFullWithCode: `${targetEmp} (${activeOverdueAction.employeeCode})`,
                        employeeInitials: targetEmp
                          .split(" ")
                          .map((w) => w[0])
                          .join("")
                          .slice(0, 2),
                        avatarTone: "primary",
                        deptAndBranch: `${activeOverdueAction.departmentOnly} - ${activeOverdueAction.branchOnly}`,
                        departmentFull: activeOverdueAction.departmentOnly,
                        sentDate: "10 نوفمبر 2026",
                        dueDateLabel: `${compDate} (${compTime})`,
                        dueDateShort: compDate,
                        dueTone: "normal",
                        status: "new",
                        statusBadgeLabel: "مهمة تعويضية",
                        drawerStatusLabel: "تعويضية جديدة - بانتظار التنفيذ",
                        description: compDesc,
                      };
                      setStaffTasks((prev) => [newCompRow, ...prev]);
                      triggerToast(
                        `تم اعتماد وتكليف المهمة التعويضية للموظف/ـة ${targetEmp} وإشعاره رسمياً`,
                      );
                    } else if (overdueChoice === "violation") {
                      triggerToast(
                        `تم تسجيل المخالفة الإدارية (${violationPoints}) وإرسال التحذير الرسمي إلى ${targetEmp}`,
                      );
                    } else {
                      triggerToast(
                        `تم رفع مقترح الخصم المالي (${deductionProposal}) على ${targetEmp} للاعتماد المالي`,
                      );
                    }
                    setActiveOverdueAction(null);
                  }}
                  className="flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-hr-primary-container to-hr-secondary px-6 text-label-lg font-bold text-hr-on-primary shadow-md transition-all hover:shadow-lg"
                >
                  <BadgeCheck size={20} />
                  <span>
                    {overdueChoice === "compensatory"
                      ? "اعتماد وتكليف المهمة التعويضية"
                      : overdueChoice === "violation"
                        ? "اعتماد وتسجيل المخالفة الإدارية"
                        : "رفع مقترح الخصم للاعتماد"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* SIDE DRAWER: تفاصيل المهمة والخط الزمني (TASK TIMELINE DRAWER) */}
      {/* ============================================================= */}
      {activeTaskDrawer && (
        <div className="fixed inset-0 z-50">
          {/* Backdrop */}
          <div
            onClick={() => setActiveTaskDrawer(null)}
            className="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
          />

          {/* Drawer Panel */}
          <aside className="absolute top-0 left-0 z-10 flex h-full w-full max-w-md flex-col bg-hr-surface-container-lowest shadow-2xl transition-transform">
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-hr-surface-container bg-hr-surface-container-low p-6">
              <div>
                <span className="text-label-sm font-bold text-hr-primary">
                  {activeTaskDrawer.code}
                </span>
                <h3 className="mt-0.5 text-headline-sm font-bold text-hr-on-surface">
                  {activeTaskDrawer.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => setActiveTaskDrawer(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container text-hr-on-surface-variant hover:text-hr-on-surface"
              >
                <X size={20} />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              {/* Status & Meta */}
              <div>
                <span className="mb-1 block text-label-sm text-hr-on-surface-variant">
                  الحالة الراهنة:
                </span>
                <div className="inline-flex rounded-full bg-hr-primary-fixed px-3 py-1 text-label-sm font-bold text-hr-on-primary-fixed">
                  {activeTaskDrawer.status}
                </div>
              </div>

              <div className="space-y-2 rounded-xl bg-hr-surface-container-low p-4">
                <div>
                  <span className="block text-label-sm text-hr-on-surface-variant">
                    الموظف المسؤول:
                  </span>
                  <span className="text-label-md font-bold text-hr-on-surface">
                    {activeTaskDrawer.employee}
                  </span>
                </div>
                <div>
                  <span className="block text-label-sm text-hr-on-surface-variant">
                    الإدارة التابعة:
                  </span>
                  <span className="text-label-md text-hr-on-surface">
                    {activeTaskDrawer.dept}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 border-t border-hr-surface-container pt-2">
                  <div>
                    <span className="block text-label-sm text-hr-on-surface-variant">
                      تاريخ الإرسال:
                    </span>
                    <span className="text-label-sm font-semibold text-hr-on-surface">
                      {activeTaskDrawer.startDate}
                    </span>
                  </div>
                  <div>
                    <span className="block text-label-sm text-hr-on-surface-variant">
                      تاريخ الاستحقاق:
                    </span>
                    <span className="text-label-sm font-semibold text-hr-primary">
                      {activeTaskDrawer.dueDate}
                    </span>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <span className="mb-1 block text-label-md font-bold text-hr-on-surface">
                  نطاق المخرجات ومواصفات المهمة:
                </span>
                <p className="rounded-lg bg-hr-surface-container-low/50 p-2.5 text-body-sm leading-relaxed text-hr-on-surface-variant">
                  {activeTaskDrawer.desc}
                </p>
              </div>

              {/* Vertical Timeline Audit */}
              <div>
                <span className="mb-2 block text-label-md font-bold text-hr-on-surface">
                  سجل التدفق والخط الزمني (Timeline Audit):
                </span>
                <div className="relative space-y-6 pr-6 pl-2 before:absolute before:top-2 before:right-2 before:bottom-2 before:w-0.5 before:bg-hr-surface-container-highest">
                  {/* Step 1 */}
                  <div className="relative">
                    <div className="absolute top-0.5 -right-6 h-4 w-4 rounded-full bg-hr-primary ring-4 ring-hr-primary-fixed" />
                    <span className="block text-label-sm text-hr-on-surface-variant">
                      08 نوفمبر 2026 - 09:30
                    </span>
                    <span className="block text-label-md font-bold text-hr-on-surface">
                      تم الإنشاء والإرسال بواسطة HR
                    </span>
                    <p className="text-body-sm text-hr-on-surface-variant">
                      تم إشعار الموظف عبر المنصة والبريد الأكاديمي.
                    </p>
                  </div>
                  {/* Step 2 */}
                  <div className="relative">
                    <div className="absolute top-0.5 -right-6 h-4 w-4 rounded-full bg-hr-primary ring-4 ring-hr-primary-fixed" />
                    <span className="block text-label-sm text-hr-on-surface-variant">
                      08 نوفمبر 2026 - 11:15
                    </span>
                    <span className="block text-label-md font-bold text-hr-on-surface">
                      استلام المهمة وبدء التنفيذ
                    </span>
                    <p className="text-body-sm text-hr-on-surface-variant">
                      سجل الموظف بدء العمل عبر بوابة الأنشطة.
                    </p>
                  </div>
                  {/* Step 3 */}
                  <div className="relative">
                    <div className="absolute top-0.5 -right-6 h-4 w-4 rounded-full bg-hr-secondary ring-4 ring-hr-secondary-fixed" />
                    <span className="block text-label-sm text-hr-on-surface-variant">
                      10 نوفمبر 2026 - 14:00
                    </span>
                    <span className="block text-label-md font-bold text-hr-on-surface">
                      تحديث الإنجاز (75%)
                    </span>
                    <p className="text-body-sm text-hr-on-surface-variant">
                      تم إرفاق ملف الفحص الأولي لاختبار الربط.
                    </p>
                  </div>
                  {/* Step 4 (Upcoming) */}
                  <div className="relative opacity-60">
                    <div className="absolute top-0.5 -right-6 h-4 w-4 rounded-full bg-hr-surface-container-highest" />
                    <span className="block text-label-sm text-hr-on-surface-variant">
                      الموعد المستهدف: 12 نوفمبر
                    </span>
                    <span className="block text-label-md font-semibold text-hr-on-surface">
                      المراجعة والاعتماد النهائي
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Drawer Footer */}
            <div className="flex items-center justify-between border-t border-hr-surface-container bg-hr-surface-container-low p-4">
              <button
                type="button"
                onClick={() => setActiveTaskDrawer(null)}
                className="h-10 rounded-xl px-4 text-label-md text-hr-on-surface transition-all hover:bg-hr-surface-container"
              >
                إغلاق
              </button>
              <button
                type="button"
                onClick={() => triggerToast("تم إرسال تذكير للموظف بنجاح")}
                className="flex h-10 items-center gap-1.5 rounded-xl bg-hr-primary-container px-4 text-label-md font-bold text-hr-on-primary transition-all hover:shadow-md"
              >
                <BellRing size={18} />
                <span>إرسال تذكير للموظف</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Notification Toast Container */}
      {toastText && (
        <div
          role="status"
          className="fixed bottom-6 left-6 z-50 flex items-center gap-3 rounded-xl bg-hr-on-surface px-5 py-3.5 text-white shadow-2xl transition-all"
        >
          <CheckCircle2 size={22} className="text-hr-secondary-fixed" />
          <span className="text-body-md font-semibold">{toastText}</span>
        </div>
      )}
    </div>
  );
}
