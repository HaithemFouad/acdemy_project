import { Suspense } from "react";
import { AttendanceContent, type SearchParams } from "./attendance-content";

// searchParams + الوقت الحالي = محتوى ديناميكي، لازم داخل Suspense (المشروع شغّال بـ cacheComponents)
export default function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-body-md text-hr-on-surface-variant">
          جارٍ تحميل سجل الحضور…
        </div>
      }
    >
      <AttendanceContent searchParams={searchParams} />
    </Suspense>
  );
}
