import { Skeleton } from "@/components/ui/skeleton";

export default function CeoLoginLoadingSkeleton() {
  return (
    <div
      className="min-h-screen bg-canvas text-text-primary"
      aria-busy="true"
      aria-label="جارٍ تحميل بوابة CEO Academy"
    >
      <header className="border-b border-border-default bg-surface/90 px-4 py-3 lg:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <Skeleton className="h-10 w-44" />
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-9 w-36" />
            <Skeleton className="size-9 rounded-xl" />
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-5xl items-center justify-center px-4 py-12 lg:px-8">
        <div className="w-full max-w-md space-y-5 rounded-2xl border border-border-default bg-surface p-6 shadow-xl">
          <div className="flex items-center justify-between">
            <Skeleton className="size-11 rounded-xl" />
            <Skeleton className="h-6 w-28 rounded-full" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-full" />
          </div>
          <div className="space-y-4 pt-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        </div>
      </main>
    </div>
  );
}
