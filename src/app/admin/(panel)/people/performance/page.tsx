import { Suspense } from "react";
import Link from "next/link";
import { EmployeeEvaluationsView } from "./employee-evaluations-view";
import {
  ViolationsContent,
  type SearchParams,
} from "./violations/violations-content";

async function PerformanceRouter({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const isViolations = sp.tab === "violations";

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

      {isViolations ? (
        <ViolationsContent searchParams={searchParams} />
      ) : (
        <EmployeeEvaluationsView />
      )}
    </div>
  );
}

export default function PerformancePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-body-md text-hr-on-surface-variant">
          جارٍ تحميل التقييم والمخالفات...
        </div>
      }
    >
      <PerformanceRouter searchParams={searchParams} />
    </Suspense>
  );
}
