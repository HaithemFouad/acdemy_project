"use client";
// app/admin/(panel)/hr/employee-evaluations/employee-evaluations-view.tsx
// HR Monthly Employee Performance Evaluation & Retention/Removal Decision Engine.

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  Award,
  BadgeCheck,
  BarChart3,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  FileSpreadsheet,
  Gavel,
  Info,
  ListChecks,
  RotateCcw,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
  UserCheck,
  UserMinus,
  UserX,
  Users,
  X,
} from "lucide-react";
import { hrApiFetch } from "@/services/hr-api";
import {
  DEFAULT_WEIGHTS,
  DEPARTMENT_EVAL_SUMMARIES,
  EMPLOYEE_EVALUATIONS,
  EVALUATION_CYCLES,
  RECOMMENDATION_META,
  type AvatarTone,
  type DecisionStatus,
  type EmployeeEvaluationRecord,
  type EvalBranchKey,
  type EvalDeptKey,
  type EvaluationWeights,
  type RecommendationCategory,
} from "./data";

type MainEvalTab = "matrix" | "departments" | "policy";
type SpotlightFilter = "all" | "terminate_remove" | "probation_pip" | "retain_promote";
type HrDecisionOption = "retain_reward" | "probation_pip" | "terminate_remove";

const AVATAR_TONE_CLASS: Record<AvatarTone, string> = {
  primary: "bg-hr-primary-fixed text-hr-on-primary-fixed",
  secondary: "bg-hr-secondary-fixed text-hr-on-secondary-fixed",
  tertiary: "bg-hr-tertiary-fixed text-hr-on-tertiary-fixed",
  error: "bg-hr-error-container text-hr-on-error-container",
};

const DECISION_STATUS_BADGE: Record<
  DecisionStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "بانتظار اعتماد القرار",
    className: "bg-hr-surface-container text-hr-on-surface-variant",
  },
  approved_retain: {
    label: "تم اعتماد البقاء",
    className: "bg-hr-tertiary-fixed text-hr-on-tertiary-fixed",
  },
  approved_pip: {
    label: "تحت خطة تحسين (PIP)",
    className: "bg-hr-secondary-fixed text-hr-on-secondary-fixed",
  },
  approved_terminate: {
    label: "تم رفع قرار الاستبعاد",
    className: "bg-hr-error-container text-hr-on-error-container",
  },
};

function scoreColorClass(score: number): string {
  if (score >= 85) return "text-hr-tertiary";
  if (score >= 70) return "text-hr-primary";
  if (score >= 55) return "text-hr-secondary";
  return "text-hr-error";
}

function scoreBarClass(score: number): string {
  if (score >= 85) return "bg-hr-tertiary";
  if (score >= 70) return "bg-hr-primary";
  if (score >= 55) return "bg-hr-secondary";
  return "bg-hr-error";
}

export function EmployeeEvaluationsView({
  initialEvaluations,
  initialCycles,
}: {
  initialEvaluations?: EmployeeEvaluationRecord[];
  initialCycles?: readonly { id: string; label: string; status: string }[];
} = {}) {
  const cyclesList =
    initialCycles && initialCycles.length > 0 ? initialCycles : EVALUATION_CYCLES;
  const [selectedCycle, setSelectedCycle] = useState<string>(
    cyclesList[0]?.id ?? EVALUATION_CYCLES[0].id,
  );
  const [mainTab, setMainTab] = useState<MainEvalTab>("matrix");
  const [spotlightFilter, setSpotlightFilter] =
    useState<SpotlightFilter>("all");

  // Evaluation records state + customizable weights
  const [baseRecords, setBaseRecords] = useState<EmployeeEvaluationRecord[]>(
    initialEvaluations ?? EMPLOYEE_EVALUATIONS,
  );

  useEffect(() => {
    if (initialEvaluations) {
      setBaseRecords(initialEvaluations);
    }
  }, [initialEvaluations]);
  const [weights, setWeights] = useState<EvaluationWeights>(DEFAULT_WEIGHTS);
  const [weightsModalOpen, setWeightsModalOpen] = useState(false);
  const [draftWeights, setDraftWeights] =
    useState<EvaluationWeights>(DEFAULT_WEIGHTS);

  // Filters for Matrix Table
  const [searchQuery, setSearchQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState<"" | EvalDeptKey>("");
  const [branchFilter, setBranchFilter] = useState<"" | EvalBranchKey>("");
  const [recFilter, setRecFilter] = useState<"" | RecommendationCategory>("");

  // Side Drawer: 360° Employee Scorecard
  const [activeScorecard, setActiveScorecard] =
    useState<EmployeeEvaluationRecord | null>(null);

  // Governance Decision Modal (Retain / PIP / Terminate)
  const [activeDecisionTarget, setActiveDecisionTarget] =
    useState<EmployeeEvaluationRecord | null>(null);
  const [decisionChoice, setDecisionChoice] =
    useState<HrDecisionOption>("retain_reward");

  // Option 1 (Retain & Reward) fields
  const [retainBonusType, setRetainBonusType] = useState(
    "مكافأة إجادة شهرية (850 ر.س) + شهادة تقدير",
  );
  const [retainCareerNote, setRetainCareerNote] = useState(
    "توصية بتثبيت الموظف ومنحه أولوية في الترقيات الداخلية للربع الأول 2027 نظراً لالتزامه القياسي بالحضور والتقارير اليومية.",
  );

  // Option 2 (Probation / PIP) fields
  const [pipDuration, setPipDuration] = useState("مهلة تصحيح 30 يوماً (حاسمة)");
  const [pipTargetScore, setPipTargetScore] = useState(
    "رفع المؤشر العام إلى 75% كحد أدنى وعدم تأخير أي تقرير يومي",
  );
  const [pipWarningMessage, setPipWarningMessage] = useState(
    "إشعار رسمي بوضع الموظف تحت الاختبار المشروط (خطة تحسين أداء PIP) لمدة 30 يوماً؛ يُشترط الانتظام الكامل في إرسال التقارير اليومية وتسليم المهام في موعدها لتفادي إنهاء التعاقد.",
  );

  // Option 3 (Terminate / Remove) fields
  const [terminationReasonType, setTerminationReasonType] = useState(
    "عدم الكفاءة وتكرار الإخلال بتسليم المهام والتقارير اليومية (تجاوز حد المخالفات)",
  );
  const [terminationEffectiveDate, setTerminationEffectiveDate] =
    useState("2026-11-30");
  const [replacementPlan, setReplacementPlan] = useState(
    "نقل المهام الجارية مؤقتاً لقائد الفريق وفتح طلب توظيف بديل عاجل",
  );
  const [terminationMemo, setTerminationMemo] = useState(
    "بناءً على نتائج التقييم الشهري الموثقة في نظام الموارد البشرية (تدنّي نسبة الالتزام بالحضور والتقارير اليومية وتراكم المهام غير المسلمة وتجاوز الحد الأقصى للمخالفات دون تصحيح)، نوصي بإنهاء التعاقد بنهاية الشهر الحالي وتصفية المستحقات وفق اللائحة.",
  );

  // Live Toast Notification
  const [toastText, setToastText] = useState<string | null>(null);

  const triggerToast = (text: string) => {
    setToastText(text);
    window.setTimeout(() => {
      setToastText((prev) => (prev === text ? null : prev));
    }, 4000);
  };

  // Dynamically compute overallScore based on active weights
  const evaluatedRecords = useMemo(() => {
    const totalWeight =
      weights.attendance + weights.reports + weights.tasks + weights.discipline || 100;

    return baseRecords.map((rec) => {
      const weightedSum =
        rec.attendanceScore * weights.attendance +
        rec.reportsScore * weights.reports +
        rec.tasksScore * weights.tasks +
        rec.disciplineScore * weights.discipline;
      const computedOverall = Math.round(weightedSum / totalWeight);
      const computedTrend = Number(
        (computedOverall - rec.previousMonthScore).toFixed(1),
      );

      // Determine recommendation if still pending
      let dynamicRec: RecommendationCategory = rec.recommendation;
      if (rec.decisionStatus === "pending") {
        if (computedOverall < 55 || rec.unresolvedViolations >= 3) {
          dynamicRec = "terminate_remove";
        } else if (computedOverall < 75) {
          dynamicRec = "probation_pip";
        } else if (computedOverall >= 90) {
          dynamicRec = "retain_promote";
        } else {
          dynamicRec = "retain_stable";
        }
      }

      return {
        ...rec,
        overallScore: computedOverall,
        trendDelta: computedTrend,
        recommendation: dynamicRec,
      };
    });
  }, [baseRecords, weights]);

  // Summary KPIs
  const kpiStats = useMemo(() => {
    const count = evaluatedRecords.length || 1;
    const avgScore = (
      evaluatedRecords.reduce((acc, r) => acc + r.overallScore, 0) / count
    ).toFixed(1);
    const promoteCount = evaluatedRecords.filter(
      (r) => r.recommendation === "retain_promote",
    ).length;
    const stableCount = evaluatedRecords.filter(
      (r) => r.recommendation === "retain_stable",
    ).length;
    const pipCount = evaluatedRecords.filter(
      (r) => r.recommendation === "probation_pip",
    ).length;
    const removeCount = evaluatedRecords.filter(
      (r) => r.recommendation === "terminate_remove",
    ).length;

    return {
      avgScore,
      promoteCount,
      stableCount,
      pipCount,
      removeCount,
    };
  }, [evaluatedRecords]);

  // Spotlight cards (prioritize terminate_remove, probation_pip, and top retain_promote)
  const spotlightCards = useMemo(() => {
    return evaluatedRecords.filter((rec) => {
      if (spotlightFilter === "all") {
        return (
          rec.recommendation === "terminate_remove" ||
          rec.recommendation === "probation_pip" ||
          rec.recommendation === "retain_promote"
        );
      }
      return rec.recommendation === spotlightFilter;
    });
  }, [evaluatedRecords, spotlightFilter]);

  // Filtered Matrix Rows
  const filteredMatrixRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return evaluatedRecords.filter((r) => {
      if (deptFilter && r.departmentKey !== deptFilter) return false;
      if (branchFilter && r.branchKey !== branchFilter) return false;
      if (recFilter && r.recommendation !== recFilter) return false;
      if (q) {
        const hay =
          `${r.employeeName} ${r.employeeCode} ${r.jobTitle} ${r.departmentLabel} ${r.teamLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [evaluatedRecords, searchQuery, deptFilter, branchFilter, recFilter]);

  const openDecisionModal = (rec: EmployeeEvaluationRecord) => {
    setActiveDecisionTarget(rec);
    if (rec.recommendation === "terminate_remove") {
      setDecisionChoice("terminate_remove");
    } else if (rec.recommendation === "probation_pip") {
      setDecisionChoice("probation_pip");
    } else {
      setDecisionChoice("retain_reward");
    }
  };

  const handleConfirmDecision = async () => {
    if (!activeDecisionTarget) return;

    const newStatus: DecisionStatus =
      decisionChoice === "retain_reward"
        ? "approved_retain"
        : decisionChoice === "probation_pip"
          ? "approved_pip"
          : "approved_terminate";

    const newRecCategory: RecommendationCategory =
      decisionChoice === "retain_reward"
        ? activeDecisionTarget.overallScore >= 90
          ? "retain_promote"
          : "retain_stable"
        : decisionChoice === "probation_pip"
          ? "probation_pip"
          : "terminate_remove";

    try {
      await hrApiFetch(
        `/performance/evaluations/${encodeURIComponent(activeDecisionTarget.id)}/decide`,
        {
          method: "PATCH",
          body: JSON.stringify({
            decisionStatus: newStatus,
            recommendation: newRecCategory,
          }),
        },
      );
    } catch {
      triggerToast("تعذر حفظ القرار في قاعدة البيانات.");
      return;
    }

    setBaseRecords((prev) =>
      prev.map((item) =>
        item.id === activeDecisionTarget.id
          ? {
              ...item,
              decisionStatus: newStatus,
              recommendation: newRecCategory,
            }
          : item,
      ),
    );

    if (decisionChoice === "retain_reward") {
      triggerToast(
        `تم اعتماد قرار بقاء الموظف/ـة ${activeDecisionTarget.employeeName} وتوثيق التوصية بالمكافأة في ملفه`,
      );
    } else if (decisionChoice === "probation_pip") {
      triggerToast(
        `تم إدراج ${activeDecisionTarget.employeeName} في خطة تحسين الأداء المشروطة (PIP) وإرسال الإنذار الرسمي`,
      );
    } else {
      triggerToast(
        `تم رفع قرار استبعاد / إنهاء تعاقد ${activeDecisionTarget.employeeName} للإدارة العليا وتوجيه خطة الإحلال`,
      );
    }

    setActiveDecisionTarget(null);
  };

  const handleBatchApproveAllRecommendations = async () => {
    try {
      await hrApiFetch("/performance/evaluations/batch-approve", {
        method: "POST",
        body: JSON.stringify({ cycleKey: selectedCycle }),
      });
    } catch {
      triggerToast("تعذر اعتماد التوصيات جماعياً.");
      return;
    }

    setBaseRecords((prev) =>
      prev.map((item) => {
        if (item.decisionStatus !== "pending") return item;
        if (item.recommendation === "terminate_remove") {
          return { ...item, decisionStatus: "approved_terminate" };
        }
        if (item.recommendation === "probation_pip") {
          return { ...item, decisionStatus: "approved_pip" };
        }
        return { ...item, decisionStatus: "approved_retain" };
      }),
    );
    triggerToast(
      "تم اعتماد كافة التوصيات الشهرية (بقاء، خطط تحسين، وقرارات استبعاد) وتحديث سجلات الموظفين",
    );
  };

  const handleExportCsv = () => {
    triggerToast("جاري تصدير مصفوفة تقييم الموظفين والتوصيات بصيغة Excel...");
    const headers = [
      "اسم الموظف",
      "الرمز الوظيفي",
      "المسمى الوظيفي",
      "القسم",
      "الفرع",
      "تقييم الحضور (30%)",
      "تقييم التقارير اليومية (25%)",
      "تقييم المهام (30%)",
      "تقييم الانضباط (15%)",
      "المؤشر الشهري العام (%)",
      "التغير عن الشهر السابق",
      "التوصية المقترحة",
      "القرار الإداري المقترح",
    ];
    const rows = filteredMatrixRows.map((r) => [
      r.employeeName,
      r.employeeCode,
      r.jobTitle,
      r.departmentLabel,
      r.branchLabel,
      `${r.attendanceScore}%`,
      `${r.reportsScore}%`,
      `${r.tasksScore}%`,
      `${r.disciplineScore}%`,
      `${r.overallScore}%`,
      `${r.trendDelta > 0 ? `+${r.trendDelta}` : r.trendDelta}%`,
      RECOMMENDATION_META[r.recommendation].label,
      r.suggestedHrDecision,
    ]);
    const csv = [headers, ...rows]
      .map((row) =>
        row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","),
      )
      .join("\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `hr-employee-evaluations-${selectedCycle}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const draftTotalWeight =
    draftWeights.attendance +
    draftWeights.reports +
    draftWeights.tasks +
    draftWeights.discipline;

  return (
    <div className="flex w-full flex-col">
      {/* Top Header & Quick Actions */}
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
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
              تقييم الموظفين وتحليل الأداء الشهري
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-headline-lg tracking-tight text-hr-on-surface">
              تقييم الموظفين وتوصيات الاستبقاء والاستبعاد
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-hr-primary-fixed px-3 py-0.5 text-label-sm font-bold text-hr-on-primary-fixed">
              <BarChart3 size={14} />
              محرك تحليل الأداء
            </span>
          </div>
          <p className="mt-1 text-body-md text-hr-on-surface-variant">
            تحليل شهري شامل لأداء الكادر بناءً على الالتزام بالحضور، تسليم التقارير
            اليومية، إنجاز المهام، وسجل الانضباط لتقديم توصيات دقيقة بالبقاء أو التحسين أو
            الاستبعاد
          </p>
        </div>

        {/* Header Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="دورة التقييم"
            value={selectedCycle}
            onChange={(e) => {
              setSelectedCycle(e.target.value);
              triggerToast(
                `تم التبديل إلى بيانات ${
                  EVALUATION_CYCLES.find((c) => c.id === e.target.value)?.label
                }`,
              );
            }}
            className="h-11 rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest px-3.5 text-label-md font-semibold text-hr-on-surface shadow-xs focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
          >
            {EVALUATION_CYCLES.map((cycle) => (
              <option key={cycle.id} value={cycle.id}>
                {cycle.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setDraftWeights(weights);
              setWeightsModalOpen(true);
            }}
            className="flex h-11 items-center gap-2 rounded-xl bg-hr-surface-container-lowest px-4 text-label-lg text-hr-on-surface shadow-sm transition-all hover:bg-hr-surface-container"
          >
            <SlidersHorizontal size={18} className="text-hr-primary" />
            <span>أوزان التقييم</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="flex h-11 items-center gap-2 rounded-xl bg-hr-surface-container-lowest px-4 text-label-lg text-hr-on-surface shadow-sm transition-all hover:bg-hr-surface-container"
          >
            <FileSpreadsheet size={19} className="text-hr-tertiary" />
            <span>تصدير التقييم (Excel)</span>
          </button>

          <button
            type="button"
            onClick={handleBatchApproveAllRecommendations}
            className="flex h-11 items-center gap-2 rounded-xl bg-hr-primary px-5 text-label-lg font-semibold text-hr-on-primary shadow-sm transition-colors hover:bg-hr-primary/90 cursor-pointer"
          >
            <BadgeCheck size={18} strokeWidth={1.5} />
            <span>اعتماد التوصيات الشهرية</span>
          </button>
        </div>
      </div>

      {/* ================================================= */}
      {/* KPI SUMMARY STRIP (6 CARDS)                       */}
      {/* ================================================= */}
      <section className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {/* Card 1: Academy Avg Score */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-border-subtle bg-hr-surface-container-lowest p-4 shadow-sm">
          <div className="absolute inset-x-0 top-0 h-1 bg-hr-primary" />
          <div className="flex items-center justify-between">
            <span className="text-label-md text-hr-on-surface-variant">
              متوسط الأداء الشهري
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-hr-primary-fixed text-hr-primary">
              <BarChart3 size={20} />
            </div>
          </div>
          <div className="my-2 flex items-baseline justify-between">
            <span className="text-display-lg font-bold text-hr-on-surface">
              {kpiStats.avgScore}%
            </span>
            <span className="flex items-center gap-0.5 rounded-full bg-hr-tertiary-fixed px-2 py-0.5 text-label-sm font-semibold text-hr-on-tertiary-fixed">
              <TrendingUp size={13} />
              +2.4%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-hr-surface-container-low">
            <div
              className="h-full rounded-full bg-hr-primary"
              style={{ width: `${kpiStats.avgScore}%` }}
            />
          </div>
        </div>

        {/* Card 2: Retain & Reward */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-border-subtle bg-hr-surface-container-lowest p-4 shadow-sm">
          <div className="absolute inset-x-0 top-0 h-1 bg-hr-tertiary-container" />
          <div className="flex items-center justify-between">
            <span className="text-label-md text-hr-on-surface-variant">
              بقاء ومكافأة تميز
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-hr-tertiary-fixed text-hr-tertiary">
              <Award size={20} />
            </div>
          </div>
          <div className="my-2 flex items-baseline justify-between">
            <span className="text-display-lg font-bold text-hr-tertiary">
              {kpiStats.promoteCount}
            </span>
            <span className="rounded-full bg-hr-tertiary-fixed px-2 py-0.5 text-label-sm font-bold text-hr-on-tertiary-fixed">
              مؤشر ≥ 90%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-hr-surface-container-low">
            <div
              className="h-full rounded-full bg-hr-tertiary"
              style={{ width: "85%" }}
            />
          </div>
        </div>

        {/* Card 3: Stable Retention */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-border-subtle bg-hr-surface-container-lowest p-4 shadow-sm">
          <div className="absolute inset-x-0 top-0 h-1 bg-hr-primary" />
          <div className="flex items-center justify-between">
            <span className="text-label-md text-hr-on-surface-variant">
              بقاء واستقرار وظيفي
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-hr-primary-fixed text-hr-primary">
              <UserCheck size={20} />
            </div>
          </div>
          <div className="my-2 flex items-baseline justify-between">
            <span className="text-display-lg font-bold text-hr-on-surface">
              {kpiStats.stableCount}
            </span>
            <span className="text-label-sm text-hr-on-surface-variant">
              مؤشر 75% - 89%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-hr-surface-container-low">
            <div
              className="h-full rounded-full bg-hr-primary"
              style={{ width: "75%" }}
            />
          </div>
        </div>

        {/* Card 4: Probation / PIP */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-border-subtle bg-hr-surface-container-lowest p-4 shadow-sm">
          <div className="absolute inset-x-0 top-0 h-1 bg-hr-secondary" />
          <div className="flex items-center justify-between">
            <span className="text-label-md text-hr-on-surface-variant">
              بقاء مشروط (PIP)
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-hr-secondary-fixed text-hr-secondary">
              <UserMinus size={20} />
            </div>
          </div>
          <div className="my-2 flex items-baseline justify-between">
            <span className="text-display-lg font-bold text-hr-secondary">
              {kpiStats.pipCount}
            </span>
            <span className="rounded-full bg-hr-secondary-fixed px-2 py-0.5 text-label-sm font-bold text-hr-on-secondary-fixed">
              مهلة تصحيح
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-hr-surface-container-low">
            <div
              className="h-full rounded-full bg-hr-secondary"
              style={{ width: "55%" }}
            />
          </div>
        </div>

        {/* Card 5: Recommended for Removal / Termination */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-border-subtle bg-hr-error-container/25 p-4 shadow-sm">
          <div className="absolute inset-x-0 top-0 h-1 bg-hr-error" />
          <div className="flex items-center justify-between">
            <span className="text-label-md font-semibold text-hr-error">
              توصية بالاستبعاد
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-hr-error-container text-hr-error">
              <UserX size={20} />
            </div>
          </div>
          <div className="my-2 flex items-baseline justify-between">
            <span className="text-display-lg font-bold text-hr-error">
              {kpiStats.removeCount}
            </span>
            <span className="rounded-full bg-hr-error-container px-2 py-0.5 text-label-sm font-bold text-hr-on-error-container">
              أداء حرج &lt; 55%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-hr-error-container">
            <div
              className="h-full rounded-full bg-hr-error"
              style={{ width: "90%" }}
            />
          </div>
        </div>

        {/* Card 6: Active Scoring Weights */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-border-subtle bg-hr-surface-container-lowest p-4 shadow-sm">
          <div className="absolute inset-x-0 top-0 h-1 bg-border-strong" />
          <div className="flex items-center justify-between">
            <span className="text-label-md text-hr-on-surface-variant">
              توزيع أوزان التقييم
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-hr-surface-container text-hr-on-surface">
              <Scale size={20} />
            </div>
          </div>
          <div className="my-1.5 grid grid-cols-2 gap-x-2 gap-y-1 text-label-sm">
            <span className="text-hr-on-surface-variant">
              الحضور:{" "}
              <strong className="text-hr-on-surface">
                {weights.attendance}%
              </strong>
            </span>
            <span className="text-hr-on-surface-variant">
              التقارير:{" "}
              <strong className="text-hr-on-surface">{weights.reports}%</strong>
            </span>
            <span className="text-hr-on-surface-variant">
              المهام:{" "}
              <strong className="text-hr-on-surface">{weights.tasks}%</strong>
            </span>
            <span className="text-hr-on-surface-variant">
              الانضباط:{" "}
              <strong className="text-hr-on-surface">
                {weights.discipline}%
              </strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setDraftWeights(weights);
              setWeightsModalOpen(true);
            }}
            className="text-right text-label-sm font-bold text-hr-primary hover:underline"
          >
            تعديل معادلة التقييم ←
          </button>
        </div>
      </section>

      {/* =============================================================== */}
      {/* SMART HR RECOMMENDATIONS SPOTLIGHT (RETENTION / PIP / REMOVAL)  */}
      {/* =============================================================== */}
      <section className="mb-8 rounded-xl bg-hr-surface-container-lowest p-6 shadow-sm">
        <div className="mb-4 flex flex-col items-start justify-between gap-3 border-b border-hr-surface-container pb-4 lg:flex-row lg:items-center">
          <div className="flex items-center gap-2.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-hr-primary-fixed text-hr-primary">
              <ClipboardCheck size={24} />
            </div>
            <div>
              <h2 className="flex flex-wrap items-center gap-2 text-headline-sm font-bold text-hr-on-surface">
                <span>
                  ملخص التوصيات الشهرية لقرارات الموارد البشرية
                </span>
                <span className="rounded-full bg-hr-error px-2.5 py-0.5 text-label-sm font-bold text-hr-on-error">
                  {kpiStats.removeCount} توصية استبعاد • {kpiStats.pipCount} تحت
                  الاختبار
                </span>
              </h2>
              <p className="text-body-sm text-hr-on-surface-variant">
                اقتراحات آلية مبنية على تحليل الحضور اليومي، التزام التقارير، إنجاز المهام،
                وسجل المخالفات لمساعدة الإدارة في قرارات البقاء أو الاستبعاد.
              </p>
            </div>
          </div>

          {/* Filter Pills for Spotlight */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: "all", label: "الكل" },
                {
                  key: "terminate_remove",
                  label: `توصية بالاستبعاد (${kpiStats.removeCount})`,
                },
                {
                  key: "probation_pip",
                  label: `بقاء مشروط PIP (${kpiStats.pipCount})`,
                },
                {
                  key: "retain_promote",
                  label: `بقاء وتميز (${kpiStats.promoteCount})`,
                },
              ] as const
            ).map((pill) => {
              const active = spotlightFilter === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setSpotlightFilter(pill.key)}
                  className={`rounded-lg px-3 py-1.5 text-label-sm font-bold transition-all ${
                    active
                      ? "bg-hr-primary text-hr-on-primary shadow-xs"
                      : "bg-hr-surface-container-low text-hr-on-surface-variant hover:bg-hr-surface-container hover:text-hr-on-surface"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Spotlight Cards Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {spotlightCards.slice(0, 6).map((rec) => {
            const isRemoval = rec.recommendation === "terminate_remove";
            const isPip = rec.recommendation === "probation_pip";
            const meta = RECOMMENDATION_META[rec.recommendation];

            return (
              <div
                key={rec.id}
                className={`flex flex-col justify-between rounded-xl p-4 transition-all ${
                  isRemoval
                    ? "border border-hr-error-container bg-hr-error-container/15 hover:bg-hr-error-container/25"
                    : isPip
                      ? "border border-hr-secondary-fixed bg-hr-surface-container-low hover:bg-hr-surface-container"
                      : "border border-hr-surface-container bg-hr-surface-container-low/70 hover:bg-hr-surface-container"
                }`}
              >
                <div>
                  {/* Card Top Badge & Overall Score */}
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-label-sm font-bold ${
                        isRemoval
                          ? "bg-hr-error text-hr-on-error"
                          : isPip
                            ? "bg-hr-secondary-fixed text-hr-on-secondary-fixed"
                            : "bg-hr-tertiary-fixed text-hr-on-tertiary-fixed"
                      }`}
                    >
                      {isRemoval ? (
                        <UserX size={14} />
                      ) : isPip ? (
                        <AlertTriangle size={14} />
                      ) : (
                        <Award size={14} />
                      )}
                      {meta.shortLabel}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-headline-sm font-bold ${scoreColorClass(
                          rec.overallScore,
                        )}`}
                      >
                        {rec.overallScore}%
                      </span>
                      <span
                        className={`flex items-center text-label-sm font-bold ${
                          rec.trendDelta >= 0
                            ? "text-hr-tertiary"
                            : "text-hr-error"
                        }`}
                      >
                        {rec.trendDelta >= 0 ? (
                          <TrendingUp size={14} />
                        ) : (
                          <TrendingDown size={14} />
                        )}
                        {rec.trendDelta > 0
                          ? `+${rec.trendDelta}%`
                          : `${rec.trendDelta}%`}
                      </span>
                    </div>
                  </div>

                  {/* Employee Identity */}
                  <div className="mb-3 flex items-center gap-2.5">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-label-md font-bold ${AVATAR_TONE_CLASS[rec.avatarTone]}`}
                    >
                      {rec.initials}
                    </div>
                    <div className="flex flex-col leading-tight">
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/admin/people/employees/${rec.employeeId}`}
                          className="text-label-lg font-bold text-hr-on-surface hover:text-hr-primary hover:underline"
                        >
                          {rec.employeeName}
                        </Link>
                        <span className="rounded bg-hr-surface-container px-1.5 py-0.5 text-label-sm text-hr-on-surface-variant">
                          {rec.employeeCode}
                        </span>
                      </div>
                      <span className="text-label-sm text-hr-on-surface-variant">
                        {rec.jobTitle} • {rec.departmentLabel}
                      </span>
                    </div>
                  </div>

                  {/* Mini 4-Pillar Score Strip */}
                  <div className="mb-3 grid grid-cols-4 gap-1.5 rounded-lg bg-hr-surface-container-lowest/90 p-2 text-center">
                    <div>
                      <span className="block text-[11px] text-hr-on-surface-variant">
                        الحضور
                      </span>
                      <span
                        className={`text-label-sm font-bold ${scoreColorClass(
                          rec.attendanceScore,
                        )}`}
                      >
                        {rec.attendanceScore}%
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-hr-on-surface-variant">
                        التقارير
                      </span>
                      <span
                        className={`text-label-sm font-bold ${scoreColorClass(
                          rec.reportsScore,
                        )}`}
                      >
                        {rec.reportsScore}%
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-hr-on-surface-variant">
                        المهام
                      </span>
                      <span
                        className={`text-label-sm font-bold ${scoreColorClass(
                          rec.tasksScore,
                        )}`}
                      >
                        {rec.tasksScore}%
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-hr-on-surface-variant">
                        الانضباط
                      </span>
                      <span
                        className={`text-label-sm font-bold ${scoreColorClass(
                          rec.disciplineScore,
                        )}`}
                      >
                        {rec.disciplineScore}%
                      </span>
                    </div>
                  </div>

                  {/* Analysis Summary & Suggested Decision */}
                  <p className="mb-2 line-clamp-2 text-body-sm leading-relaxed text-hr-on-surface-variant">
                    {rec.executiveSummary}
                  </p>
                  <div className="rounded-lg bg-hr-surface-container-lowest/80 p-2.5 text-label-sm">
                    <span className="font-bold text-hr-on-surface">
                      الاقتراح الإداري:{" "}
                    </span>
                    <span className="text-hr-on-surface-variant">
                      {rec.suggestedHrDecision}
                    </span>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openDecisionModal(rec)}
                    className={`flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl text-label-md font-bold shadow-xs transition-all hover:opacity-90 ${
                      isRemoval
                        ? "bg-hr-error text-hr-on-error"
                        : isPip
                          ? "bg-hr-secondary text-hr-on-secondary"
                          : "bg-hr-tertiary text-hr-on-tertiary"
                    }`}
                  >
                    <Gavel size={16} />
                    <span>
                      {isRemoval
                        ? "قرار الاستبعاد / البديل"
                        : isPip
                          ? "اعتماد خطة تحسين PIP"
                          : "اعتماد البقاء والمكافأة"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveScorecard(rec)}
                    className="flex h-10 items-center justify-center rounded-xl bg-hr-surface-container-lowest px-3 text-label-md font-semibold text-hr-on-surface transition-all hover:bg-hr-surface-container"
                  >
                    التفاصيل
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ================================================= */}
      {/* INTERACTIVE SECTION TABS NAVIGATION               */}
      {/* ================================================= */}
      <div className="mb-6 flex items-center justify-between overflow-x-auto rounded-xl bg-hr-surface-container-lowest p-1.5 shadow-sm">
        <div className="flex min-w-max items-center gap-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mainTab === "matrix"}
            onClick={() => setMainTab("matrix")}
            className={`flex h-10 items-center gap-2 rounded-lg px-5 text-label-lg transition-all ${
              mainTab === "matrix"
                ? "bg-hr-primary-container font-bold text-hr-on-primary"
                : "font-semibold text-hr-on-surface-variant hover:bg-hr-surface-container hover:text-hr-on-surface"
            }`}
          >
            <Users size={19} />
            <span>مصفوفة تقييم الموظفين الشهرية</span>
            <span
              className={`rounded-full px-2 py-0.5 text-label-sm font-bold ${
                mainTab === "matrix"
                  ? "bg-hr-surface-container-lowest text-hr-primary"
                  : "bg-hr-surface-container text-hr-on-surface-variant"
              }`}
            >
              {evaluatedRecords.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mainTab === "departments"}
            onClick={() => setMainTab("departments")}
            className={`flex h-10 items-center gap-2 rounded-lg px-5 text-label-lg transition-all ${
              mainTab === "departments"
                ? "bg-hr-primary-container font-bold text-hr-on-primary"
                : "font-semibold text-hr-on-surface-variant hover:bg-hr-surface-container hover:text-hr-on-surface"
            }`}
          >
            <Building2 size={19} />
            <span>تحليل ومقارنة أداء الأقسام</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mainTab === "policy"}
            onClick={() => setMainTab("policy")}
            className={`flex h-10 items-center gap-2 rounded-lg px-5 text-label-lg transition-all ${
              mainTab === "policy"
                ? "bg-hr-primary-container font-bold text-hr-on-primary"
                : "font-semibold text-hr-on-surface-variant hover:bg-hr-surface-container hover:text-hr-on-surface"
            }`}
          >
            <ShieldCheck size={19} />
            <span>ضوابط الاستبقاء والاستبعاد</span>
          </button>
        </div>

        <div className="hidden items-center gap-2 rounded-lg bg-hr-surface-container-low px-3 py-1.5 text-label-md text-hr-on-surface xl:flex">
          <Calendar size={18} className="text-hr-primary" />
          <span>التقييم يُحدّث تلقائياً من سجلات الحضور والتقارير والمهام</span>
        </div>
      </div>

      {/* ================================================= */}
      {/* TAB 1: مصفوفة تقييم الموظفين الشهرية (MATRIX)      */}
      {/* ================================================= */}
      {mainTab === "matrix" && (
        <section className="flex w-full flex-col">
          {/* Filter Bar */}
          <div className="mb-4 flex flex-col items-center justify-between gap-4 rounded-xl bg-hr-surface-container-lowest p-4 shadow-sm lg:flex-row">
            <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
              <div className="relative min-w-[260px] flex-1">
                <Search
                  size={20}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-hr-on-surface-variant"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث باسم الموظف، الرمز، أو المسمى الوظيفي..."
                  className="h-10 w-full rounded-xl bg-hr-surface-container-low pr-10 pl-4 text-body-sm text-hr-on-surface placeholder:text-hr-on-surface-variant focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                />
              </div>

              <select
                aria-label="تصفية حسب القسم"
                value={deptFilter}
                onChange={(e) =>
                  setDeptFilter(e.target.value as "" | EvalDeptKey)
                }
                className="h-10 rounded-xl bg-hr-surface-container-low px-3 text-label-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
              >
                <option value="">جميع الأقسام</option>
                <option value="tech">التقنية والحلول الرقمية</option>
                <option value="acad">الشؤون الأكاديمية والتدريب</option>
                <option value="marketing">النمو والتسويق</option>
                <option value="cs">خدمة العملاء والطلاب</option>
                <option value="finance">المالية والحسابات</option>
              </select>

              <select
                aria-label="تصفية حسب التوصية"
                value={recFilter}
                onChange={(e) =>
                  setRecFilter(e.target.value as "" | RecommendationCategory)
                }
                className="h-10 rounded-xl bg-hr-surface-container-low px-3 text-label-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
              >
                <option value="">كافة التوصيات</option>
                <option value="retain_promote">
                  بقاء ومكافأة تميز (≥ 90%)
                </option>
                <option value="retain_stable">
                  بقاء واستقرار وظيفي (75% - 89%)
                </option>
                <option value="probation_pip">
                  بقاء مشروط / خطة تحسين PIP
                </option>
                <option value="terminate_remove">
                  توصية بالاستبعاد / إنهاء تعاقد
                </option>
              </select>

              <select
                aria-label="تصفية حسب الفرع"
                value={branchFilter}
                onChange={(e) =>
                  setBranchFilter(e.target.value as "" | EvalBranchKey)
                }
                className="h-10 rounded-xl bg-hr-surface-container-low px-3 text-label-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
              >
                <option value="">جميع الفروع</option>
                <option value="riyadh">المقر الرئيسي - الرياض</option>
                <option value="remote">العمل عن بُعد</option>
                <option value="jeddah">فرع جدة</option>
              </select>
            </div>

            <div className="flex items-center gap-2 text-label-sm text-hr-on-surface-variant">
              <span>
                المعروض: {filteredMatrixRows.length} من أصل{" "}
                {evaluatedRecords.length} موظف
              </span>
            </div>
          </div>

          {/* Evaluation Matrix Table */}
          <div className="mb-8 overflow-hidden rounded-xl bg-hr-surface-container-lowest shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-right">
                <thead>
                  <tr className="bg-hr-surface-container-low text-label-md text-hr-on-surface-variant">
                    <th className="px-4 py-3.5 font-semibold">الموظف والقسم</th>
                    <th className="px-4 py-3.5 font-semibold">
                      الحضور ({weights.attendance}%)
                    </th>
                    <th className="px-4 py-3.5 font-semibold">
                      التقارير اليومية ({weights.reports}%)
                    </th>
                    <th className="px-4 py-3.5 font-semibold">
                      إنجاز المهام ({weights.tasks}%)
                    </th>
                    <th className="px-4 py-3.5 font-semibold">
                      الانضباط ({weights.discipline}%)
                    </th>
                    <th className="px-4 py-3.5 font-semibold">
                      المؤشر الشهري
                    </th>
                    <th className="px-4 py-3.5 font-semibold">
                      التوصية المقترحة
                    </th>
                    <th className="px-4 py-3.5 font-semibold">حالة القرار</th>
                    <th className="px-4 py-3.5 text-left font-semibold">
                      الإجراءات
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hr-surface-container text-body-md">
                  {filteredMatrixRows.map((row) => {
                    const recMeta = RECOMMENDATION_META[row.recommendation];
                    const decisionBadge =
                      DECISION_STATUS_BADGE[row.decisionStatus];
                    const isRemoval = row.recommendation === "terminate_remove";

                    return (
                      <tr
                        key={row.id}
                        className={`transition-colors hover:bg-hr-surface-container-low/60 ${
                          isRemoval ? "bg-hr-error-container/10" : ""
                        }`}
                      >
                        {/* Employee & Dept */}
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-label-md font-bold ${AVATAR_TONE_CLASS[row.avatarTone]}`}
                            >
                              {row.initials}
                            </div>
                            <div className="flex flex-col leading-tight">
                              <Link
                                href={`/admin/people/employees/${row.employeeId}`}
                                className="font-bold text-hr-on-surface hover:text-hr-primary hover:underline"
                              >
                                {row.employeeName}
                              </Link>
                              <span className="text-label-sm text-hr-on-surface-variant">
                                {row.employeeCode} • {row.departmentLabel}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Pillar 1: Attendance */}
                        <td className="px-4 py-4">
                          <div className="flex flex-col">
                            <span
                              className={`text-label-md font-bold ${scoreColorClass(
                                row.attendanceScore,
                              )}`}
                            >
                              {row.attendanceScore}%
                            </span>
                            <span className="text-label-sm text-hr-on-surface-variant">
                              {row.attendedDays}/{row.scheduledDays} يوم • تأخير{" "}
                              {row.totalLateMinutes} د
                            </span>
                          </div>
                        </td>

                        {/* Pillar 2: Daily Reports */}
                        <td className="px-4 py-4">
                          <div className="flex flex-col">
                            <span
                              className={`text-label-md font-bold ${scoreColorClass(
                                row.reportsScore,
                              )}`}
                            >
                              {row.reportsScore}%
                            </span>
                            <span className="text-label-sm text-hr-on-surface-variant">
                              {row.submittedReports}/{row.requiredReports} تقرير
                              {row.missingReports > 0
                                ? ` (${row.missingReports} مفقود)`
                                : ""}
                            </span>
                          </div>
                        </td>

                        {/* Pillar 3: Tasks */}
                        <td className="px-4 py-4">
                          <div className="flex flex-col">
                            <span
                              className={`text-label-md font-bold ${scoreColorClass(
                                row.tasksScore,
                              )}`}
                            >
                              {row.tasksScore}%
                            </span>
                            <span className="text-label-sm text-hr-on-surface-variant">
                              {row.completedOnTimeTasks}/
                              {row.totalAssignedTasks} بالوقت
                              {row.notSubmittedTasks > 0
                                ? ` • ${row.notSubmittedTasks} لم تُسلّم`
                                : ""}
                            </span>
                          </div>
                        </td>

                        {/* Pillar 4: Discipline */}
                        <td className="px-4 py-4">
                          <div className="flex flex-col">
                            <span
                              className={`text-label-md font-bold ${scoreColorClass(
                                row.disciplineScore,
                              )}`}
                            >
                              {row.disciplineScore}%
                            </span>
                            <span className="text-label-sm text-hr-on-surface-variant">
                              {row.disciplinePoints} نقاط •{" "}
                              {row.unresolvedViolations} مخالفة
                            </span>
                          </div>
                        </td>

                        {/* Overall Score & Trend */}
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-14 overflow-hidden rounded-full bg-hr-surface-container-low">
                              <div
                                className={`h-full rounded-full ${scoreBarClass(
                                  row.overallScore,
                                )}`}
                                style={{ width: `${row.overallScore}%` }}
                              />
                            </div>
                            <div className="flex flex-col leading-tight">
                              <span
                                className={`text-label-lg font-bold ${scoreColorClass(
                                  row.overallScore,
                                )}`}
                              >
                                {row.overallScore}%
                              </span>
                              <span
                                className={`text-[11px] font-semibold ${
                                  row.trendDelta >= 0
                                    ? "text-hr-tertiary"
                                    : "text-hr-error"
                                }`}
                              >
                                {row.trendDelta > 0
                                  ? `+${row.trendDelta}%`
                                  : `${row.trendDelta}%`}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Recommendation Badge */}
                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-label-sm font-bold ${
                              recMeta.badgeTone === "tertiary"
                                ? "bg-hr-tertiary-fixed text-hr-on-tertiary-fixed"
                                : recMeta.badgeTone === "primary"
                                  ? "bg-hr-primary-fixed text-hr-on-primary-fixed"
                                  : recMeta.badgeTone === "secondary"
                                    ? "bg-hr-secondary-fixed text-hr-on-secondary-fixed"
                                    : "bg-hr-error-container text-hr-on-error-container"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                recMeta.badgeTone === "tertiary"
                                  ? "bg-hr-tertiary"
                                  : recMeta.badgeTone === "primary"
                                    ? "bg-hr-primary"
                                    : recMeta.badgeTone === "secondary"
                                      ? "bg-hr-secondary"
                                      : "bg-hr-error"
                              }`}
                            />
                            {recMeta.shortLabel}
                          </span>
                        </td>

                        {/* Decision Status */}
                        <td className="px-4 py-4">
                          <span
                            className={`rounded-lg px-2.5 py-1 text-label-sm font-semibold ${decisionBadge.className}`}
                          >
                            {decisionBadge.label}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="px-4 py-4 text-left">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openDecisionModal(row)}
                              className={`h-9 rounded-lg px-3 text-label-md font-bold transition-all ${
                                isRemoval
                                  ? "bg-hr-error text-hr-on-error hover:opacity-90"
                                  : "bg-hr-primary-fixed text-hr-primary hover:bg-hr-primary hover:text-hr-on-primary"
                              }`}
                            >
                              {isRemoval ? "قرار استبعاد" : "اتخاذ قرار"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setActiveScorecard(row)}
                              className="inline-flex h-9 items-center gap-1 rounded-lg bg-hr-surface-container px-2.5 text-label-md text-hr-on-surface transition-all hover:bg-hr-surface-container-high"
                            >
                              <Eye size={16} />
                              <span>تحليل</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* ================================================= */}
      {/* TAB 2: تحليل ومقارنة أداء الأقسام (DEPARTMENTS)     */}
      {/* ================================================= */}
      {mainTab === "departments" && (
        <section className="mb-8 flex w-full flex-col gap-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {DEPARTMENT_EVAL_SUMMARIES.map((dept) => (
              <div
                key={dept.deptKey}
                className="flex flex-col justify-between rounded-xl bg-hr-surface-container-lowest p-5 shadow-sm"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <h3 className="text-headline-sm font-bold text-hr-on-surface">
                        {dept.deptLabel}
                      </h3>
                      <span className="text-label-sm text-hr-on-surface-variant">
                        إجمالي الكادر: {dept.headcount} موظف
                      </span>
                    </div>
                    <span
                      className={`text-display-lg font-bold ${scoreColorClass(
                        dept.avgOverallScore,
                      )}`}
                    >
                      {dept.avgOverallScore}%
                    </span>
                  </div>

                  {/* Pillar Bars */}
                  <div className="space-y-2.5 rounded-xl bg-hr-surface-container-low p-3.5">
                    <div>
                      <div className="mb-1 flex justify-between text-label-sm">
                        <span className="text-hr-on-surface-variant">
                          الالتزام بالحضور (30%)
                        </span>
                        <span className="font-bold text-hr-on-surface">
                          {dept.avgAttendanceScore}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-hr-surface-container">
                        <div
                          className={`h-full rounded-full ${scoreBarClass(
                            dept.avgAttendanceScore,
                          )}`}
                          style={{ width: `${dept.avgAttendanceScore}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex justify-between text-label-sm">
                        <span className="text-hr-on-surface-variant">
                          التقارير اليومية (25%)
                        </span>
                        <span className="font-bold text-hr-on-surface">
                          {dept.avgReportsScore}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-hr-surface-container">
                        <div
                          className={`h-full rounded-full ${scoreBarClass(
                            dept.avgReportsScore,
                          )}`}
                          style={{ width: `${dept.avgReportsScore}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex justify-between text-label-sm">
                        <span className="text-hr-on-surface-variant">
                          إنجاز المهام (30%)
                        </span>
                        <span className="font-bold text-hr-on-surface">
                          {dept.avgTasksScore}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-hr-surface-container">
                        <div
                          className={`h-full rounded-full ${scoreBarClass(
                            dept.avgTasksScore,
                          )}`}
                          style={{ width: `${dept.avgTasksScore}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Retention Breakdown Footer */}
                <div className="mt-4 border-t border-hr-surface-container pt-3">
                  <div className="mb-2 flex items-center justify-between text-label-sm">
                    <span className="text-hr-tertiary font-bold">
                      بقاء: {dept.retainCount}
                    </span>
                    <span className="text-hr-secondary font-bold">
                      تحسين (PIP): {dept.pipCount}
                    </span>
                    <span className="text-hr-error font-bold">
                      توصية استبعاد: {dept.removeCount}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-hr-surface-container-low/60 px-2.5 py-1.5 text-label-sm">
                    <span className="text-hr-on-surface-variant">
                      الأعلى أداءً بالقسم:
                    </span>
                    <span className="font-bold text-hr-primary">
                      {dept.topPerformerName}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ================================================= */}
      {/* TAB 3: ضوابط ومعايير الاستبقاء والاستبعاد (POLICY)  */}
      {/* ================================================= */}
      {mainTab === "policy" && (
        <section className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl bg-hr-surface-container-lowest p-6 shadow-sm">
            <h3 className="mb-2 flex items-center gap-2 text-headline-sm font-bold text-hr-on-surface">
              <Scale size={22} className="text-hr-primary" />
              آلية احتساب التقييم الشهري الآلي (100 نقطة)
            </h3>
            <p className="mb-4 text-body-sm text-hr-on-surface-variant">
              يقوم النظام بتجميع بيانات الموظف من 4 أقسام مرتبطة في بوابة الموارد
              البشرية دون تدخل يدوي لضمان الحيادية والشفافية:
            </p>
            <div className="space-y-3">
              <div className="rounded-xl bg-hr-surface-container-low p-3.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-label-lg font-bold text-hr-on-surface">
                    <Clock size={18} className="text-hr-primary" />
                    1. الالتزام بالحضور والانصراف
                  </span>
                  <span className="rounded-full bg-hr-primary-fixed px-2.5 py-0.5 text-label-sm font-bold text-hr-on-primary-fixed">
                    الوزن: {weights.attendance}%
                  </span>
                </div>
                <p className="mt-1 text-body-sm text-hr-on-surface-variant">
                  يُحتسب بناءً على أيام الحضور الفعلية مقابل أيام العمل المقررة، مع خصم
                  تأثير دقائق التأخر الصباحي والغياب غير المبرر.
                </p>
              </div>

              <div className="rounded-xl bg-hr-surface-container-low p-3.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-label-lg font-bold text-hr-on-surface">
                    <ClipboardCheck size={18} className="text-hr-secondary" />
                    2. الالتزام بالتقارير اليومية
                  </span>
                  <span className="rounded-full bg-hr-secondary-fixed px-2.5 py-0.5 text-label-sm font-bold text-hr-on-secondary-fixed">
                    الوزن: {weights.reports}%
                  </span>
                </div>
                <p className="mt-1 text-body-sm text-hr-on-surface-variant">
                  يقيس انتظام الموظف في رفع تقرير الإنجاز اليومي قبل نهاية الدوام، وعدد
                  التقارير المفقودة أو المتأخرة خلال الشهر.
                </p>
              </div>

              <div className="rounded-xl bg-hr-surface-container-low p-3.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-label-lg font-bold text-hr-on-surface">
                    <ListChecks size={18} className="text-hr-tertiary" />
                    3. إنجاز المهام وجودة التسليم
                  </span>
                  <span className="rounded-full bg-hr-tertiary-fixed px-2.5 py-0.5 text-label-sm font-bold text-hr-on-tertiary-fixed">
                    الوزن: {weights.tasks}%
                  </span>
                </div>
                <p className="mt-1 text-body-sm text-hr-on-surface-variant">
                  يقارن عدد المهام المسلمة في الوقت المحدد مقابل المهام المتأخرة أو التي
                  ظلت مسجلة بحالة «لم يتم التسليم» وتطلبت مهاماً تعويضية.
                </p>
              </div>

              <div className="rounded-xl bg-hr-surface-container-low p-3.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-label-lg font-bold text-hr-on-surface">
                    <Gavel size={18} className="text-hr-error" />
                    4. سجل الانضباط والمخالفات
                  </span>
                  <span className="rounded-full bg-hr-error-container px-2.5 py-0.5 text-label-sm font-bold text-hr-on-error-container">
                    الوزن: {weights.discipline}%
                  </span>
                </div>
                <p className="mt-1 text-body-sm text-hr-on-surface-variant">
                  يعتمد على رصيد نقاط الانضباط التراكمي، عدد مخالفات الشهر غير المحلولة
                  (الحد الأقصى 3 مخالفات)، والتقدم في سلسلة تصحيح الالتزام (4 أيام).
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-hr-surface-container-lowest p-6 shadow-sm">
            <h3 className="mb-2 flex items-center gap-2 text-headline-sm font-bold text-hr-on-surface">
              <ShieldAlert size={22} className="text-hr-error" />
              مصفوفة القرارات الإدارية (البقاء / التحسين / الاستبعاد)
            </h3>
            <p className="mb-4 text-body-sm text-hr-on-surface-variant">
              تُترجم الدرجة النهائية تلقائياً إلى إحدى التوصيات الأربع التالية لمساعدة
              مدير الموارد البشرية والإدارة العليا:
            </p>
            <div className="space-y-3">
              {(
                Object.keys(RECOMMENDATION_META) as RecommendationCategory[]
              ).map((key) => {
                const item = RECOMMENDATION_META[key];
                return (
                  <div
                    key={key}
                    className="rounded-xl border border-hr-surface-container bg-hr-surface-container-low/50 p-4"
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <span className="text-label-lg font-bold text-hr-on-surface">
                        {item.label}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-label-sm font-bold ${
                          item.badgeTone === "tertiary"
                            ? "bg-hr-tertiary-fixed text-hr-on-tertiary-fixed"
                            : item.badgeTone === "primary"
                              ? "bg-hr-primary-fixed text-hr-on-primary-fixed"
                              : item.badgeTone === "secondary"
                                ? "bg-hr-secondary-fixed text-hr-on-secondary-fixed"
                                : "bg-hr-error-container text-hr-on-error-container"
                        }`}
                      >
                        {item.shortLabel}
                      </span>
                    </div>
                    <p className="text-body-sm text-hr-on-surface-variant">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* MODAL A: اتخاذ القرار الإداري بشأن الموظف (HR DECISION GOVERNANCE) */}
      {/* ================================================================= */}
      {activeDecisionTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveDecisionTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-hr-surface-container bg-hr-surface-container-low p-6">
              <div className="flex items-start gap-2.5">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-sm ${
                    activeDecisionTarget.recommendation === "terminate_remove"
                      ? "bg-hr-error-container text-hr-error"
                      : "bg-hr-primary-fixed text-hr-primary"
                  }`}
                >
                  <Gavel size={26} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-headline-sm font-bold text-hr-on-surface">
                      اعتماد القرار الإداري بناءً على التقييم الشهري
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-label-sm font-bold ${
                        activeDecisionTarget.overallScore < 55
                          ? "bg-hr-error text-hr-on-error"
                          : activeDecisionTarget.overallScore < 75
                            ? "bg-hr-secondary-fixed text-hr-on-secondary-fixed"
                            : "bg-hr-tertiary-fixed text-hr-on-tertiary-fixed"
                      }`}
                    >
                      المؤشر الشهري: {activeDecisionTarget.overallScore}%
                    </span>
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-1.5 text-body-sm text-hr-on-surface-variant">
                    <span>
                      الموظف:{" "}
                      <strong className="font-semibold text-hr-on-surface">
                        {activeDecisionTarget.employeeName}
                      </strong>{" "}
                      ({activeDecisionTarget.employeeCode})
                    </span>
                    <span>•</span>
                    <span>{activeDecisionTarget.jobTitle}</span>
                    <span>•</span>
                    <span>{activeDecisionTarget.departmentLabel}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => setActiveDecisionTarget(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-hr-on-surface-variant transition-colors hover:bg-hr-surface-container hover:text-hr-on-surface"
              >
                <X size={22} />
              </button>
            </div>

            {/* Summary Banner of Employee Performance */}
            <div className="px-6 pt-4 pb-0">
              <div className="flex flex-col items-start justify-between gap-2 rounded-xl border border-hr-surface-container bg-hr-surface-container-low p-4 md:flex-row md:items-center">
                <div className="flex items-start gap-2.5">
                  <Info
                    size={22}
                    className="mt-0.5 shrink-0 text-hr-primary"
                  />
                  <div className="flex flex-col text-right leading-tight">
                    <span className="text-label-md font-bold text-hr-on-surface">
                      ملخص الأداء: الحضور {activeDecisionTarget.attendanceScore}%
                      • التقارير {activeDecisionTarget.reportsScore}% • المهام{" "}
                      {activeDecisionTarget.tasksScore}% • الانضباط{" "}
                      {activeDecisionTarget.disciplineScore}%
                    </span>
                    <span className="mt-1 text-body-sm text-hr-on-surface-variant">
                      {activeDecisionTarget.executiveSummary}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Body: 3 Decision Cards + Dynamic Form */}
            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <div className="space-y-2">
                <label className="block text-label-lg font-bold text-hr-on-surface">
                  حدد القرار الإداري والوظيفي المطلوب اعتماده:
                </label>
                <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
                  {(
                    [
                      {
                        key: "retain_reward",
                        num: "1",
                        title: "تثبيت وبقاء الموظف (مع مكافأة/إشادة)",
                        desc: "اعتماد استمرار الموظف في منصبه وتوثيق أدائه الإيجابي مع إمكانية اقتراح مكافأة إجادة شهرية.",
                      },
                      {
                        key: "probation_pip",
                        num: "2",
                        title: "بقاء مشروط بخطة تحسين (PIP)",
                        desc: "إعطاء الموظف مهلة تصحيح مشروطة (30 يوماً) لتحسين التزامه بالحضور والتقارير والمهام قبل الحسم.",
                      },
                      {
                        key: "terminate_remove",
                        num: "3",
                        title: "استبعاد الموظف / إنهاء التعاقد",
                        desc: "رفع قرار رسمي باستبعاد الموظف أو عدم تجديد عقده نتيجة تدنّي الأداء وتجاوز المخالفات، وتكليف بديل.",
                      },
                    ] as const
                  ).map((opt) => {
                    const selected = decisionChoice === opt.key;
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
                            name="hr-eval-decision-option"
                            checked={selected}
                            onChange={() => setDecisionChoice(opt.key)}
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

              {/* Dynamic Form Container */}
              <div className="space-y-4 pt-2">
                {/* OPTION 1: RETAIN & REWARD */}
                {decisionChoice === "retain_reward" && (
                  <div className="space-y-4 rounded-xl border border-hr-tertiary/30 bg-hr-surface-container-low/60 p-4">
                    <div className="flex items-center justify-between border-b border-hr-surface-container pb-2">
                      <span className="flex items-center gap-1.5 text-label-md font-bold text-hr-tertiary">
                        <UserCheck size={19} />
                        بيانات قرار التثبيت والاستبقاء والتحفيز
                      </span>
                      <span className="rounded bg-hr-tertiary-fixed px-2 py-0.5 text-label-sm font-semibold text-hr-on-tertiary-fixed">
                        استقرار وظيفي
                      </span>
                    </div>

                    <div>
                      <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                        الإجراء التحفيزي المقترح مع قرار البقاء:
                      </label>
                      <select
                        value={retainBonusType}
                        onChange={(e) => setRetainBonusType(e.target.value)}
                        className="h-11 w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest px-3 text-body-sm font-semibold text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                      >
                        <option>
                          مكافأة إجادة شهرية (850 ر.س) + شهادة تقدير
                        </option>
                        <option>
                          مكافأة تميز قياسية (1,000 ر.س) + أولوية ترقية
                        </option>
                        <option>
                          تثبيت واستمرار وظيفي مع خطاب شكر رسمي في السجل
                        </option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                        توصية المسار الوظيفي وملاحظات التقييم الإيجابية:
                      </label>
                      <textarea
                        rows={3}
                        value={retainCareerNote}
                        onChange={(e) => setRetainCareerNote(e.target.value)}
                        className="w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest p-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                      />
                    </div>
                  </div>
                )}

                {/* OPTION 2: PROBATION / PIP */}
                {decisionChoice === "probation_pip" && (
                  <div className="space-y-4 rounded-xl border border-hr-secondary/30 bg-hr-surface-container-low/60 p-4">
                    <div className="flex items-center justify-between border-b border-hr-surface-container pb-2">
                      <span className="flex items-center gap-1.5 text-label-md font-bold text-hr-secondary">
                        <AlertTriangle size={19} />
                        بيانات خطة تحسين الأداء المشروطة (PIP)
                      </span>
                      <span className="rounded bg-hr-secondary-fixed px-2 py-0.5 text-label-sm font-semibold text-hr-on-secondary-fixed">
                        بقاء مشروط بالتصحيح
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                          مدة المراقبة والاختبار المشروط:
                        </label>
                        <select
                          value={pipDuration}
                          onChange={(e) => setPipDuration(e.target.value)}
                          className="h-11 w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest px-3 text-body-sm font-semibold text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                        >
                          <option>مهلة تصحيح 30 يوماً (حاسمة)</option>
                          <option>مهلة تصحيح 15 يوماً (مراجعة سريعة)</option>
                          <option>مهلة تصحيح 60 يوماً</option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                          الشرط الإلزامي للبقاء بعد انتهاء المهلة:
                        </label>
                        <input
                          type="text"
                          value={pipTargetScore}
                          onChange={(e) => setPipTargetScore(e.target.value)}
                          className="h-11 w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest px-3 text-body-sm font-semibold text-hr-primary focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                        نص الإنذار وخطة التحسين الموجهة للموظف وقائد فريقه:
                      </label>
                      <textarea
                        rows={3}
                        value={pipWarningMessage}
                        onChange={(e) => setPipWarningMessage(e.target.value)}
                        className="w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest p-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                      />
                    </div>
                  </div>
                )}

                {/* OPTION 3: TERMINATE / REMOVE EMPLOYEE */}
                {decisionChoice === "terminate_remove" && (
                  <div className="space-y-4 rounded-xl border border-hr-error/30 bg-hr-error-container/15 p-4">
                    <div className="flex items-center justify-between border-b border-hr-error-container pb-2">
                      <span className="flex items-center gap-1.5 text-label-md font-bold text-hr-error">
                        <UserX size={19} />
                        بيانات توصية الاستبعاد وإنهاء التعاقد وخطة الإحلال
                      </span>
                      <span className="rounded bg-hr-error text-hr-on-error px-2 py-0.5 text-label-sm font-bold">
                        قرار حاسم
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                          السبب النظامي للاستبعاد / إنهاء الخدمة:
                        </label>
                        <select
                          value={terminationReasonType}
                          onChange={(e) =>
                            setTerminationReasonType(e.target.value)
                          }
                          className="h-11 w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest px-3 text-body-sm font-semibold text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                        >
                          <option>
                            عدم الكفاءة وتكرار الإخلال بتسليم المهام والتقارير
                            اليومية (تجاوز حد المخالفات)
                          </option>
                          <option>
                            الغياب المتكرر وتدني مؤشر الالتزام الشهري لما دون
                            55%
                          </option>
                          <option>
                            عدم اجتياز فترة الاختبار / عدم تجديد العقد بنهاية
                            الدورة
                          </option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                          تاريخ سريان الاستبعاد وتسليم العهدة:
                        </label>
                        <input
                          type="date"
                          value={terminationEffectiveDate}
                          onChange={(e) =>
                            setTerminationEffectiveDate(e.target.value)
                          }
                          className="h-11 w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest px-3 text-body-sm font-bold text-hr-error focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                        خطة البديل ونقل المهام الجارية (Handover Plan):
                      </label>
                      <input
                        type="text"
                        value={replacementPlan}
                        onChange={(e) => setReplacementPlan(e.target.value)}
                        className="h-11 w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest px-3 text-body-sm text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-label-sm font-medium text-hr-on-surface-variant">
                        مذكرة التسبيب المرفوعة للإدارة العليا والمالية (مدعومة
                        بأرقام التقييم):
                      </label>
                      <textarea
                        rows={3}
                        value={terminationMemo}
                        onChange={(e) => setTerminationMemo(e.target.value)}
                        className="w-full rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest p-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                      />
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
                  يُحفظ هذا القرار في السجل الوظيفي للموظف ويُشعر به مدير القسم
                  والمالية.
                </span>
              </div>
              <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
                <button
                  type="button"
                  onClick={() => setActiveDecisionTarget(null)}
                  className="h-11 rounded-xl border border-hr-surface-container bg-hr-surface-container-lowest px-5 text-label-lg text-hr-on-surface transition-all hover:bg-hr-surface-container"
                >
                  إلغاء الأمر
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDecision}
                  className={`flex h-11 items-center gap-2 rounded-xl px-6 text-label-lg font-semibold shadow-sm transition-colors cursor-pointer ${
                    decisionChoice === "terminate_remove"
                      ? "bg-hr-error text-hr-on-error"
                      : "bg-hr-primary text-hr-on-primary hover:bg-hr-primary/90"
                  }`}
                >
                  <BadgeCheck size={20} />
                  <span>
                    {decisionChoice === "retain_reward"
                      ? "اعتماد بقاء الموظف والتوصية"
                      : decisionChoice === "probation_pip"
                        ? "اعتماد خطة تحسين الأداء (PIP)"
                        : "رفع قرار الاستبعاد وإنهاء التعاقد"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SIDE DRAWER: بطاقة التحليل الشامل لأداء الموظف (360° SCORECARD)   */}
      {/* ================================================================= */}
      {activeScorecard && (
        <div className="fixed inset-0 z-50">
          <div
            onClick={() => setActiveScorecard(null)}
            className="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
          />

          <aside className="absolute top-0 left-0 z-10 flex h-full w-full max-w-lg flex-col bg-hr-surface-container-lowest shadow-2xl">
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-hr-surface-container bg-hr-surface-container-low p-6">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-full text-label-lg font-bold ${AVATAR_TONE_CLASS[activeScorecard.avatarTone]}`}
                >
                  {activeScorecard.initials}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-headline-sm font-bold text-hr-on-surface">
                      {activeScorecard.employeeName}
                    </h3>
                    <span className="rounded bg-hr-surface-container px-2 py-0.5 text-label-sm text-hr-on-surface-variant">
                      {activeScorecard.employeeCode}
                    </span>
                  </div>
                  <span className="text-body-sm text-hr-on-surface-variant">
                    {activeScorecard.jobTitle} •{" "}
                    {activeScorecard.departmentLabel}
                  </span>
                </div>
              </div>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => setActiveScorecard(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container text-hr-on-surface-variant hover:text-hr-on-surface"
              >
                <X size={20} />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {/* Overall Score Highlight */}
              <div className="flex items-center justify-between rounded-xl bg-hr-surface-container-low p-4">
                <div>
                  <span className="block text-label-sm text-hr-on-surface-variant">
                    التوصية الذكية لشهر نوفمبر 2026
                  </span>
                  <span className="text-label-lg font-bold text-hr-on-surface">
                    {RECOMMENDATION_META[activeScorecard.recommendation].label}
                  </span>
                  <span className="mt-1 block text-label-sm text-hr-on-surface-variant">
                    مدة الخدمة: {activeScorecard.tenureLabel} • نظام الدوام:{" "}
                    {activeScorecard.workModeLabel}
                  </span>
                </div>
                <div className="text-left">
                  <span
                    className={`block text-display-lg font-bold ${scoreColorClass(
                      activeScorecard.overallScore,
                    )}`}
                  >
                    {activeScorecard.overallScore}%
                  </span>
                  <span className="text-label-sm text-hr-on-surface-variant">
                    الشهر الماضي: {activeScorecard.previousMonthScore}%
                  </span>
                </div>
              </div>

              {/* 4 Pillars Detailed Breakdown */}
              <div className="space-y-3">
                <h4 className="text-label-lg font-bold text-hr-on-surface">
                  تفصيل محاور التقييم الأربعة:
                </h4>

                <div className="rounded-xl border border-hr-surface-container p-3.5">
                  <div className="mb-1 flex justify-between text-label-md font-bold">
                    <span>
                      1. الالتزام بالحضور والانصراف ({weights.attendance}%)
                    </span>
                    <span
                      className={scoreColorClass(
                        activeScorecard.attendanceScore,
                      )}
                    >
                      {activeScorecard.attendanceScore}%
                    </span>
                  </div>
                  <p className="text-body-sm text-hr-on-surface-variant">
                    حضر {activeScorecard.attendedDays} من أصل{" "}
                    {activeScorecard.scheduledDays} يوم عمل • أيام التأخير:{" "}
                    {activeScorecard.lateDays} ({activeScorecard.totalLateMinutes}{" "}
                    دقيقة) • الغياب: {activeScorecard.absentDays} أيام.
                  </p>
                </div>

                <div className="rounded-xl border border-hr-surface-container p-3.5">
                  <div className="mb-1 flex justify-between text-label-md font-bold">
                    <span>2. التقارير اليومية ({weights.reports}%)</span>
                    <span
                      className={scoreColorClass(activeScorecard.reportsScore)}
                    >
                      {activeScorecard.reportsScore}%
                    </span>
                  </div>
                  <p className="text-body-sm text-hr-on-surface-variant">
                    أرسل {activeScorecard.submittedReports} من أصل{" "}
                    {activeScorecard.requiredReports} تقرير يومي • متأخرة:{" "}
                    {activeScorecard.lateReports} • لم تُرسل:{" "}
                    {activeScorecard.missingReports} • متوسط الإنجاز اليومي:{" "}
                    {activeScorecard.avgDailyCompletionRate}%.
                  </p>
                </div>

                <div className="rounded-xl border border-hr-surface-container p-3.5">
                  <div className="mb-1 flex justify-between text-label-md font-bold">
                    <span>3. إنجاز المهام ({weights.tasks}%)</span>
                    <span
                      className={scoreColorClass(activeScorecard.tasksScore)}
                    >
                      {activeScorecard.tasksScore}%
                    </span>
                  </div>
                  <p className="text-body-sm text-hr-on-surface-variant">
                    أنجز {activeScorecard.completedOnTimeTasks} من{" "}
                    {activeScorecard.totalAssignedTasks} مهمة في الوقت • متأخرة:{" "}
                    {activeScorecard.overdueTasks} • لم يتم التسليم:{" "}
                    {activeScorecard.notSubmittedTasks} • مهام تعويضية:{" "}
                    {activeScorecard.compensatoryTasksCount}.
                  </p>
                </div>

                <div className="rounded-xl border border-hr-surface-container p-3.5">
                  <div className="mb-1 flex justify-between text-label-md font-bold">
                    <span>
                      4. سجل الانضباط والمخالفات ({weights.discipline}%)
                    </span>
                    <span
                      className={scoreColorClass(
                        activeScorecard.disciplineScore,
                      )}
                    >
                      {activeScorecard.disciplineScore}%
                    </span>
                  </div>
                  <p className="text-body-sm text-hr-on-surface-variant">
                    رصيد نقاط الانضباط: {activeScorecard.disciplinePoints} نقاط •
                    مخالفات غير محلولة: {activeScorecard.unresolvedViolations}/3
                    • سلسلة تصحيح الالتزام: {activeScorecard.correctionStreak}/4
                    أيام.
                  </p>
                </div>
              </div>

              {/* Strengths */}
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-label-lg font-bold text-hr-tertiary">
                  <CheckCircle2 size={18} />
                  نقاط القوة والإيجابيات المرصودة:
                </h4>
                <ul className="space-y-1.5 rounded-xl bg-hr-surface-container-low/50 p-3.5 text-body-sm text-hr-on-surface">
                  {activeScorecard.strengths.map((s, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-hr-tertiary" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Risks / Weaknesses */}
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-label-lg font-bold text-hr-error">
                  <AlertOctagon size={18} />
                  مؤشرات الخطر والملاحظات السلبية:
                </h4>
                <ul className="space-y-1.5 rounded-xl bg-hr-error-container/20 p-3.5 text-body-sm text-hr-on-surface">
                  {activeScorecard.riskFactors.map((r, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-hr-error" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Suggested Financial & HR Action */}
              <div className="rounded-xl bg-hr-surface-container-low p-4">
                <span className="block text-label-sm font-bold text-hr-primary">
                  الأثر المالي والوظيفي المقترح:
                </span>
                <p className="mt-1 text-body-sm font-semibold text-hr-on-surface">
                  {activeScorecard.suggestedFinancialAction}
                </p>
                <p className="mt-1 text-body-sm text-hr-on-surface-variant">
                  {activeScorecard.suggestedHrDecision}
                </p>
              </div>
            </div>

            {/* Drawer Footer */}
            <div className="flex items-center justify-between gap-2 border-t border-hr-surface-container bg-hr-surface-container-low p-4">
              <Link
                href={`/admin/people/employees/${activeScorecard.employeeId}`}
                className="flex h-10 items-center justify-center rounded-xl bg-hr-surface-container-lowest px-4 text-label-md font-semibold text-hr-primary transition-all hover:bg-hr-surface-container"
              >
                فتح ملف الموظف الكامل
              </Link>
              <button
                type="button"
                onClick={() => {
                  const target = activeScorecard;
                  setActiveScorecard(null);
                  openDecisionModal(target);
                }}
                className="flex h-10 items-center gap-1.5 rounded-xl bg-hr-primary px-5 text-label-md font-bold text-hr-on-primary shadow-sm transition-all hover:opacity-90"
              >
                <Gavel size={17} />
                <span>اتخاذ القرار الإداري</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL B: تخصيص أوزان معادلة التقييم (WEIGHTS CONFIGURATION MODAL) */}
      {/* ================================================================= */}
      {weightsModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setWeightsModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-lg flex-col overflow-hidden rounded-xl bg-hr-surface-container-lowest shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-hr-surface-container bg-hr-surface-container-low p-5">
              <div className="flex items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-hr-primary-fixed text-hr-primary">
                  <SlidersHorizontal size={20} />
                </div>
                <div>
                  <h3 className="text-headline-sm font-bold text-hr-on-surface">
                    تخصيص أوزان ومعايير التقييم الشهري
                  </h3>
                  <span className="text-body-sm text-hr-on-surface-variant">
                    عدّل الأوزان النسبية للمحاور الأربعة (المجموع القياسي 100%)
                  </span>
                </div>
              </div>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => setWeightsModalOpen(false)}
                className="text-hr-on-surface-variant hover:text-hr-on-surface"
              >
                <X size={22} />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <div>
                <div className="mb-1 flex justify-between text-label-md">
                  <span className="font-semibold text-hr-on-surface">
                    1. الالتزام بالحضور والانصراف:
                  </span>
                  <span className="font-bold text-hr-primary">
                    {draftWeights.attendance}%
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={60}
                  step={5}
                  value={draftWeights.attendance}
                  onChange={(e) =>
                    setDraftWeights((prev) => ({
                      ...prev,
                      attendance: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-hr-primary"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-label-md">
                  <span className="font-semibold text-hr-on-surface">
                    2. الالتزام بالتقارير اليومية:
                  </span>
                  <span className="font-bold text-hr-primary">
                    {draftWeights.reports}%
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={60}
                  step={5}
                  value={draftWeights.reports}
                  onChange={(e) =>
                    setDraftWeights((prev) => ({
                      ...prev,
                      reports: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-hr-primary"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-label-md">
                  <span className="font-semibold text-hr-on-surface">
                    3. إنجاز المهام وجودة التسليم:
                  </span>
                  <span className="font-bold text-hr-primary">
                    {draftWeights.tasks}%
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={60}
                  step={5}
                  value={draftWeights.tasks}
                  onChange={(e) =>
                    setDraftWeights((prev) => ({
                      ...prev,
                      tasks: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-hr-primary"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-label-md">
                  <span className="font-semibold text-hr-on-surface">
                    4. سجل الانضباط والمخالفات:
                  </span>
                  <span className="font-bold text-hr-primary">
                    {draftWeights.discipline}%
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={40}
                  step={5}
                  value={draftWeights.discipline}
                  onChange={(e) =>
                    setDraftWeights((prev) => ({
                      ...prev,
                      discipline: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-hr-primary"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl bg-hr-surface-container-low p-3">
                <span className="text-label-md font-semibold text-hr-on-surface">
                  مجموع الأوزان الحالية:
                </span>
                <span
                  className={`text-label-lg font-bold ${
                    draftTotalWeight === 100
                      ? "text-hr-tertiary"
                      : "text-hr-secondary"
                  }`}
                >
                  {draftTotalWeight}%{" "}
                  {draftTotalWeight !== 100 && "(سيتم التطبيع تلقائياً إلى 100%)"}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-hr-surface-container bg-hr-surface-container-low p-4">
              <button
                type="button"
                onClick={() => setDraftWeights(DEFAULT_WEIGHTS)}
                className="flex h-10 items-center gap-1 rounded-xl px-3 text-label-md text-hr-on-surface-variant hover:bg-hr-surface-container"
              >
                <RotateCcw size={16} />
                <span>استعادة الافتراضي</span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWeightsModalOpen(false)}
                  className="h-10 rounded-xl px-4 text-label-md text-hr-on-surface hover:bg-hr-surface-container"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWeights(draftWeights);
                    setWeightsModalOpen(false);
                    triggerToast(
                      "تم تحديث أوزان التقييم وإعادة احتساب مؤشرات وتوصيات الموظفين",
                    );
                  }}
                  className="h-10 rounded-xl bg-hr-primary px-5 text-label-md font-bold text-hr-on-primary"
                >
                  تطبيق وإعادة التحليل
                </button>
              </div>
            </div>
          </div>
        </div>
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
