"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { hrApiFetch } from "@/services/hr-api";
import type { LeaveRequest } from "./data";
import { LeaveRequestsView } from "./leave-requests-view";
import type { Balance, Policy } from "./policies/data";
import { LeavePoliciesView } from "./policies/leave-policies-view";

export function LeavesClientShell() {
  const searchParams = useSearchParams();
  const isPolicies = searchParams.get("tab") === "policies";

  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [balances, setBalances] = useState<Balance[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      hrApiFetch<{ items: LeaveRequest[] }>("/leaves"),
      hrApiFetch<{ policies: Policy[]; balances: Balance[] }>(
        "/leaves/policies",
      ),
    ])
      .then(([reqRes, polRes]) => {
        if (!active) return;
        setRequests(reqRes.items ?? []);
        setPolicies(polRes.policies ?? []);
        setBalances(polRes.balances ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isPolicies]);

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
      ) : isPolicies ? (
        <LeavePoliciesView
          initialPolicies={policies}
          initialBalances={balances}
        />
      ) : (
        <LeaveRequestsView initialRows={requests} />
      )}
    </div>
  );
}
