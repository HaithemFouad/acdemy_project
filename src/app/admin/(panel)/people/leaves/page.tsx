import { Suspense } from "react";
import { LeavesClientShell } from "./leaves-client-shell";

export default function LeavesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-body-md text-hr-on-surface-variant">
          جارٍ تحميل طلبات الإجازات…
        </div>
      }
    >
      <LeavesClientShell />
    </Suspense>
  );
}
