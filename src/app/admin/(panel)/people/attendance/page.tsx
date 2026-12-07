import { Suspense } from "react";
import { AttendanceLiveClient } from "./attendance-live-client";

export default function AttendancePage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-body-md text-hr-on-surface-variant">
          جارٍ تحميل سجل الحضور…
        </div>
      }
    >
      <AttendanceLiveClient />
    </Suspense>
  );
}
