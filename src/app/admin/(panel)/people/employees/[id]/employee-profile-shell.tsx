"use client";
// app/admin/(panel)/hr/employees/[id]/employee-profile-shell.tsx
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { EmployeeProfileView } from "./employee-profile-view";
import { buildEmployeeProfile, findEmployeeById } from "./profile-data";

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
  // During static shell prerendering with cacheComponents, useParams().id is a placeholder;
  // fall back to the first employee ("e0" / Dalia Mostafa) unless the URL param is an unknown runtime ID.
  const employee =
    findEmployeeById(id ?? "e0") ??
    (id && id.startsWith("%%") ? findEmployeeById("e0") : undefined);

  if (!employee) {
    return (
      <div className="rounded-2xl bg-hr-surface-container-lowest p-10 text-center shadow-[0_4px_20px_-2px_rgba(109,58,240,0.05)]">
        <h1 className="text-headline-md font-bold text-hr-on-surface">الموظف غير موجود</h1>
        <p className="mt-2 text-body-md text-hr-on-surface-variant">
          لم نتمكن من العثور على موظف بالمعرّف المطلوب ({id}).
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

  const profile = buildEmployeeProfile(employee);
  return <EmployeeProfileView initialProfile={profile} initialModal={resolvedModal} />;
}
