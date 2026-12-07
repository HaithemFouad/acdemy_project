"use client";

import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { hrApiFetch } from "@/services/hr-api";
import type {
  Contract,
  Entitlement,
  SubAssignment,
  Teacher,
  TeacherEvent,
} from "./data";
import { TeachersHrView } from "./teachers-hr-view";

interface TeacherAffairsApiResponse {
  teachers: Teacher[];
  contracts: Contract[];
  events: TeacherEvent[];
  subs: SubAssignment[];
  entitlements: Entitlement[];
}

export function TeacherAffairsClientShell() {
  const [data, setData] = useState<TeacherAffairsApiResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    hrApiFetch<TeacherAffairsApiResponse>("/teacher-affairs")
      .then((res) => {
        if (!active) return;
        setData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 p-4 lg:p-8" aria-busy="true">
        <Skeleton className="h-20 w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <TeachersHrView
      teachers={data?.teachers ?? []}
      initialContracts={data?.contracts ?? []}
      initialEvents={data?.events ?? []}
      initialSubs={data?.subs ?? []}
      entitlements={data?.entitlements ?? []}
    />
  );
}
