import { Suspense } from "react";
import Link from "next/link";
import { PayrollView } from "./payroll-view";
import { PERIODS, SNAPSHOTS } from "./data";
import { DeductionsBonusesView } from "./adjustments/deductions-bonuses-view";
import {
  ACTIONS,
  PEOPLE,
  PERIODS as ADJUSTMENT_PERIODS,
} from "./adjustments/data";

async function PayrollContent({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const sp = await searchParams;
  const isAdjustments = sp.tab === "adjustments";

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

      {isAdjustments ? (
        <DeductionsBonusesView
          people={PEOPLE}
          periods={ADJUSTMENT_PERIODS}
          initialActions={ACTIONS}
        />
      ) : (
        <PayrollView initialPeriods={PERIODS} snapshots={SNAPSHOTS} />
      )}
    </div>
  );
}

export default function PayrollPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-body-md text-hr-on-surface-variant">
          جارٍ تحميل مسيرات الرواتب...
        </div>
      }
    >
      <PayrollContent searchParams={searchParams} />
    </Suspense>
  );
}
