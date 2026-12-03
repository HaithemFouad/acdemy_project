import { Skeleton } from "@/components/ui/skeleton";

export default function EmployeeLoginLoadingSkeleton() {
  return (
    <div
      className="min-h-screen bg-canvas text-text-primary"
      aria-busy="true"
      aria-label="جارٍ تحميل صفحة تسجيل الدخول"
    >
      <header className="border-b border-border-default bg-surface/90 px-4 py-3 lg:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <Skeleton className="h-10 w-44" />
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-9 w-32" />
            <Skeleton className="h-9 w-32" />
            <Skeleton className="size-9 rounded-xl" />
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-12 lg:px-8">
        <div className="space-y-5 lg:col-span-7">
          <div className="space-y-2">
            <Skeleton className="h-7 w-64" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <div className="space-y-4 rounded-2xl border border-border-default bg-surface p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="flex flex-col items-center gap-4 rounded-2xl bg-surface-secondary p-6">
              <Skeleton className="h-5 w-full" />
              <Skeleton className="size-48 rounded-2xl" />
              <Skeleton className="h-4 w-56" />
              <Skeleton className="h-9 w-36" />
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="space-y-4 rounded-2xl border border-border-default bg-surface p-5">
            <Skeleton className="h-6 w-56" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
      </main>
    </div>
  );
}
