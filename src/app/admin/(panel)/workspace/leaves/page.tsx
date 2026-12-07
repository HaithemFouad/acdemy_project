import { Suspense } from "react";
import { MyLeavesView } from "./my-leaves-view";

export default function MyLeavesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-text-secondary">
          جارٍ تحميل طلبات الإجازة
        </div>
      }
    >
      <MyLeavesView />
    </Suspense>
  );
}
