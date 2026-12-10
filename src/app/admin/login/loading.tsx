import { Skeleton } from "@/components/ui/skeleton";

export default function EmployeeLoginLoadingSkeleton() {
  return (
    <div
      dir="rtl"
      className="min-h-screen bg-canvas text-text-primary"
      aria-busy="true"
      aria-label="جارٍ تحميل صفحة تسجيل الدخول"
    >
      <header className="border-b border-border-subtle bg-surface px-4 py-3 lg:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <Skeleton className="h-10 w-44" />
          <Skeleton className="size-9 rounded-xl" />
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl grid-cols-1 gap-6 px-4 py-8 lg:grid-cols-12 lg:px-8 lg:py-12">
        <div className="space-y-6 rounded-2xl border border-border-default bg-surface p-6 lg:col-span-5 lg:p-8">
          <Skeleton className="h-7 w-36 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
          <Skeleton className="h-36 w-full rounded-xl" />
        </div>

        <div className="space-y-5 rounded-2xl border border-border-default bg-surface p-6 lg:col-span-7 lg:p-8">
          <div className="space-y-2 border-b border-border-subtle pb-4">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-4 w-64" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Skeleton className="h-11 w-full rounded-xl" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
      </main>
    </div>
  );
}
