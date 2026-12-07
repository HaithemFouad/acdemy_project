"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { hrApiFetch } from "@/services/hr-api";
import type {
  HrAction,
  Period as AdjustmentPeriod,
  Person,
} from "./adjustments/data";
import { DeductionsBonusesView } from "./adjustments/deductions-bonuses-view";
import type { Period, Snapshot } from "./data";
import { PayrollView } from "./payroll-view";

export function PayrollClientShell() {
  const searchParams = useSearchParams();
  const isAdjustments = searchParams.get("tab") === "adjustments";

  const [periods, setPeriods] = useState<Period[]>([]);
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [adjPeriods, setAdjPeriods] = useState<AdjustmentPeriod[]>([]);
  const [actions, setActions] = useState<HrAction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      hrApiFetch<{ periods: Period[]; snapshots: Snapshot[] }>("/payroll"),
      hrApiFetch<{
        people: Person[];
        periods: AdjustmentPeriod[];
        actions: HrAction[];
      }>("/payroll/adjustments"),
    ])
      .then(([payRes, adjRes]) => {
        if (!active) return;
        setPeriods(payRes.periods ?? []);
        setSnapshots(payRes.snapshots ?? []);
        setPeople(adjRes.people ?? []);
        setAdjPeriods(adjRes.periods ?? []);
        setActions(adjRes.actions ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdjustments]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 border-b border-border-subtle pb-3">
        <Link
          href="/admin/people/payroll"
          className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
            !isAdjustments
              ? "bg-hr-primary text-hr-on-primary"
              : "bg-hr-surface-container-lowest text-hr-on-surface-variant hover:text-hr-on-surface"
          }`}
        >
          مسير الرواتب
        </Link>
        <Link
          href="/admin/people/payroll?tab=adjustments"
          className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
            isAdjustments
              ? "bg-hr-primary text-hr-on-primary"
              : "bg-hr-surface-container-lowest text-hr-on-surface-variant hover:text-hr-on-surface"
          }`}
        >
          الخصومات والمكافآت
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4 p-4" aria-busy="true">
          <Skeleton className="h-20 w-full rounded-2xl" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <Skeleton className="h-24 rounded-2xl" />
            <Skeleton className="h-24 rounded-2xl" />
            <Skeleton className="h-24 rounded-2xl" />
            <Skeleton className="h-24 rounded-2xl" />
          </div>
          <Skeleton className="h-72 w-full rounded-2xl" />
        </div>
      ) : isAdjustments ? (
        <DeductionsBonusesView
          people={people}
          periods={adjPeriods}
          initialActions={actions}
        />
      ) : (
        <PayrollView initialPeriods={periods} snapshots={snapshots} />
      )}
    </div>
  );
}
