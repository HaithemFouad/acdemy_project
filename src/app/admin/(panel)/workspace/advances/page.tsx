import { Suspense } from "react";
import { MyAdvancesView } from "./my-advances-view";

export default function MyAdvancesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-text-secondary">
          جارٍ تحميل طلبات السلف
        </div>
      }
    >
      <MyAdvancesView />
    </Suspense>
  );
}
