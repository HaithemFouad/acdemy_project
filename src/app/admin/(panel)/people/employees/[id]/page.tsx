import { Suspense } from "react";
import { EMPLOYEES } from "../data";
import { EmployeeProfileShell } from "./employee-profile-shell";

export function generateStaticParams() {
  return EMPLOYEES.map((e) => ({ id: e.id }));
}

function ProfileSkeleton() {
  return (
    <div
      className="animate-pulse space-y-6"
      aria-busy="true"
      aria-label="جارٍ تحميل ملف الموظف"
    >
      <div className="h-8 w-64 rounded-xl bg-hr-surface-container-low" />
      <div className="h-32 rounded-2xl bg-hr-surface-container-lowest" />
      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-12 space-y-6 lg:col-span-8">
          <div className="h-14 rounded-2xl bg-hr-surface-container-lowest" />
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="h-64 rounded-2xl bg-hr-surface-container-lowest" />
            <div className="h-64 rounded-2xl bg-hr-surface-container-lowest" />
          </div>
        </div>
        <div className="col-span-12 space-y-6 lg:col-span-4">
          <div className="h-64 rounded-2xl bg-hr-surface-container-lowest" />
          <div className="h-52 rounded-2xl bg-hr-surface-container-lowest" />
        </div>
      </div>
    </div>
  );
}

async function EmployeeDetailsLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await params;
  return <EmployeeProfileShell />;
}

export default function EmployeeDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <EmployeeDetailsLoader params={params} />
    </Suspense>
  );
}
