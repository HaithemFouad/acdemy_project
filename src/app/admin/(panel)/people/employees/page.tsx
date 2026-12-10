"use client";

import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { hrApiFetch, type ApiEmployee } from "@/services/hr-api";
import { EmployeesView } from "./Employees-view";
import type { Employee, RoleCode } from "./data";

const VALID_ROLES = new Set<RoleCode>([
  "ceo",
  "admin",
  "hr",
  "accountant",
  "technical",
  "assist",
  "cs",
  "team_lead",
]);

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    hrApiFetch<{ items: ApiEmployee[] }>("/employees")
      .then((res) => {
        if (!active) return;
        const mapped: Employee[] = res.items.map((e) => {
          const role: RoleCode = VALID_ROLES.has(e.roleId as RoleCode)
            ? (e.roleId as RoleCode)
            : "hr";
          return {
            id: e.id,
            code: e.code,
            name: e.fullName,
            jobTitle:
              e.jobTitle ||
              (e.roleId === "ceo" ? "المدير التنفيذي" : e.departmentName),
            department: e.departmentName,
            team: e.team ?? null,
            roles: [role],
            workMode: e.workMode,
            workStart: e.workStart,
            workEnd: e.workEnd,
            hiredAt: e.hiredAt ? e.hiredAt.slice(0, 10) : "",
            mobile: e.phone ?? "",
            email: e.email,
            status: e.status,
            permissions: e.permissions ?? [],
          };
        });
        setEmployees(mapped);
      })
      .catch(() => {
        // Empty fallback when unauthenticated or backend offline
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <EmployeesView
      key={employees.map((e) => e.id).join(",")}
      employees={employees}
    />
  );
}
