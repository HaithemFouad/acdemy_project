import { Suspense } from "react";
import { PayrollClientShell } from "./payroll-client-shell";

export default function PayrollPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-body-md text-hr-on-surface-variant">
          جارٍ تحميل مسير الرواتب…
        </div>
      }
    >
      <PayrollClientShell />
    </Suspense>
  );
}
