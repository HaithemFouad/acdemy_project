"use client";
// app/admin/(panel)/hr/employees/[id]/employee-profile-shell.tsx
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  hrApiFetch,
  type ApiEmployeeProfileResponse,
} from "@/services/hr-api";
import { EmployeeProfileView } from "./employee-profile-view";
import {
  mapApiProfileToViewData,
  type EmployeeProfileData,
} from "./profile-data";

export function EmployeeProfileShell({
  initialModal = null,
}: {
  initialModal?: "edit" | "documents" | null;
}) {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const modalParam = searchParams.get("modal");
  const resolvedModal =
    modalParam === "edit" || modalParam === "documents"
      ? modalParam
      : initialModal;

  const [profile, setProfile] = useState<EmployeeProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!id || id.startsWith("%%")) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setErrorMsg(null);

    hrApiFetch<ApiEmployeeProfileResponse>(
      `/employees/${encodeURIComponent(id)}`,
    )
      .then((res) => {
        if (!active) return;
        setProfile(mapApiProfileToViewData(res));
      })
      .catch((err) => {
        if (!active) return;
        setProfile(null);
        setErrorMsg(
          err instanceof Error ? err.message : "تعذر تحميل ملف الموظف.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true">
        <Skeleton className="h-8 w-64 rounded-xl" />
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="grid grid-cols-12 gap-6">
          <Skeleton className="col-span-12 h-64 rounded-2xl lg:col-span-8" />
          <Skeleton className="col-span-12 h-64 rounded-2xl lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="rounded-2xl bg-hr-surface-container-lowest p-10 text-center shadow-[0_4px_20px_-2px_rgba(109,58,240,0.05)]">
        <h1 className="text-headline-md font-bold text-hr-on-surface">الموظف غير موجود</h1>
        <p className="mt-2 text-body-md text-hr-on-surface-variant">
          {errorMsg || `لم نتمكن من العثور على موظف بالمعرّف المطلوب (${id}).`}
        </p>
        <Link
          href="/admin/people/employees"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-hr-primary-container px-5 py-2.5 text-label-lg font-bold text-hr-on-primary"
        >
          <ArrowRight size={18} />
          <span>العودة إلى قائمة الموظفين</span>
        </Link>
      </div>
    );
  }

  return <EmployeeProfileView initialProfile={profile} initialModal={resolvedModal} />;
}
