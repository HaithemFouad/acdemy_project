import { Suspense } from "react";
import { PerformanceClientShell } from "./performance-client-shell";

export default function PerformancePage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-body-md text-hr-on-surface-variant">
          جارٍ تحميل التقييم والمخالفات...
        </div>
      }
    >
      <PerformanceClientShell />
    </Suspense>
  );
}
