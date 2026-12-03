import { Suspense } from "react";
import Link from "next/link";
import { LeaveRequestsView } from "./leave-requests-view";
import { REQUESTS } from "./data";
import { LeavePoliciesView } from "./policies/leave-policies-view";
import { BALANCES, POLICIES } from "./policies/data";

async function LeavesContent({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const sp = await searchParams;
  const isPolicies = sp.tab === "policies";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 border-b border-border-subtle pb-3">
        <Link
          href="/admin/people/leaves"
          className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
            !isPolicies
              ? "bg-hr-primary text-hr-on-primary"
              : "bg-hr-surface-container-lowest text-hr-on-surface-variant hover:text-hr-on-surface"
          }`}
        >
          طلبات الإجازات
        </Link>
        <Link
          href="/admin/people/leaves?tab=policies"
          className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
            isPolicies
              ? "bg-hr-primary text-hr-on-primary"
              : "bg-hr-surface-container-lowest text-hr-on-surface-variant hover:text-hr-on-surface"
          }`}
        >
          السياسات والأرصدة
        </Link>
      </div>

      {isPolicies ? (
        <LeavePoliciesView
          initialPolicies={POLICIES}
          initialBalances={BALANCES}
        />
      ) : (
        <LeaveRequestsView initialRows={REQUESTS} />
      )}
    </div>
  );
}

export default function LeavesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-body-md text-hr-on-surface-variant">
          جارٍ تحميل الإجازات والسياسات...
        </div>
      }
    >
      <LeavesContent searchParams={searchParams} />
    </Suspense>
  );
}
