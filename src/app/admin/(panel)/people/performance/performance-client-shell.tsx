"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { hrApiFetch } from "@/services/hr-api";
import type { EmployeeEvaluationRecord } from "./data";
import { EmployeeEvaluationsView } from "./employee-evaluations-view";
import {
  ViolationsClientView,
  type ViolationRow,
} from "./violations/violations-client-view";

export function PerformanceClientShell() {
  const searchParams = useSearchParams();
  const isViolations = searchParams.get("tab") === "violations";

  const [evaluations, setEvaluations] = useState<EmployeeEvaluationRecord[]>(
    [],
  );
  const [cycles, setCycles] = useState<
    { id: string; label: string; status: string }[]
  >([]);
  const [violations, setViolations] = useState<ViolationRow[]>([]);
  const [departments, setDepartments] = useState<
    { id: string; nameAr: string }[]
  >([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    const [evalRes, violRes] = await Promise.all([
      hrApiFetch<{
        cycles: { id: string; label: string; status: string }[];
        evaluations: EmployeeEvaluationRecord[];
      }>("/performance/evaluations"),
      hrApiFetch<{
        rows: ViolationRow[];
        departments: { id: string; nameAr: string }[];
      }>("/performance/violations"),
    ]);
    setCycles(evalRes.cycles ?? []);
    setEvaluations(evalRes.evaluations ?? []);
    setViolations(violRes.rows ?? []);
    setDepartments(violRes.departments ?? []);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    loadData()
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isViolations, loadData]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 border-b border-border-subtle pb-3">
        <Link
          href="/admin/people/performance"
          className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
            !isViolations
              ? "bg-hr-primary text-hr-on-primary"
              : "bg-hr-surface-container-lowest text-hr-on-surface-variant hover:text-hr-on-surface"
          }`}
        >
          التقييمات الدورية
        </Link>
        <Link
          href="/admin/people/performance?tab=violations"
          className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
            isViolations
              ? "bg-hr-primary text-hr-on-primary"
              : "bg-hr-surface-container-lowest text-hr-on-surface-variant hover:text-hr-on-surface"
          }`}
        >
          المخالفات ونقاط الانضباط
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4 p-4" aria-busy="true">
          <Skeleton className="h-20 w-full rounded-2xl" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Skeleton className="h-24 rounded-2xl" />
            <Skeleton className="h-24 rounded-2xl" />
            <Skeleton className="h-24 rounded-2xl" />
          </div>
          <Skeleton className="h-72 w-full rounded-2xl" />
        </div>
      ) : isViolations ? (
        <ViolationsClientView
          initialRows={violations}
          departments={departments}
          onReload={loadData}
        />
      ) : (
        <EmployeeEvaluationsView
          initialEvaluations={evaluations}
          initialCycles={cycles}
        />
      )}
    </div>
  );
}
