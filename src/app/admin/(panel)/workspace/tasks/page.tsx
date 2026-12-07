import { Suspense } from "react";
import { MyTasksView } from "./my-tasks-view";

export default function MyTasksPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-text-secondary">
          جارٍ تحميل المهام
        </div>
      }
    >
      <MyTasksView />
    </Suspense>
  );
}
