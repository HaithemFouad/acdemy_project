import { Suspense } from "react";
import { DailyReportView } from "./daily-report-view";

export default function DailyReportPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-text-secondary">
          جارٍ تحميل التقرير اليومي
        </div>
      }
    >
      <DailyReportView />
    </Suspense>
  );
}
