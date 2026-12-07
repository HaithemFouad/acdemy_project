"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { Banknote, CheckCircle2, Send, Wallet } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { hrApiFetch } from "@/services/hr-api";

interface MyAdvanceItem {
  id: string;
  amount: number;
  amountFormatted: string;
  installmentMonths: string;
  monthlyInstallment: string;
  reasonShort: string;
  submittedAt: string;
  status: "new" | "review" | "accounting" | "approved" | "rejected" | "received";
}

const STATUS_META: Record<
  MyAdvanceItem["status"],
  { label: string; dotClass: string }
> = {
  new: { label: "جديد", dotClass: "bg-sky-500" },
  review: { label: "قيد المراجعة", dotClass: "bg-amber-500" },
  accounting: { label: "لدى الحسابات", dotClass: "bg-indigo-500" },
  approved: { label: "تمت الموافقة", dotClass: "bg-emerald-500" },
  rejected: { label: "مرفوض", dotClass: "bg-rose-500" },
  received: { label: "تم الصرف", dotClass: "bg-slate-400" },
};

export function MyAdvancesView() {
  const [items, setItems] = useState<MyAdvanceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState("2000");
  const [months, setMonths] = useState("4");
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const loadAdvances = useCallback(async () => {
    const res = await hrApiFetch<{ items: MyAdvanceItem[] }>("/advances/my");
    setItems(res.items ?? []);
  }, []);

  useEffect(() => {
    let active = true;
    loadAdvances()
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadAdvances]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim() || isPending) return;
    setNotice(null);

    startTransition(async () => {
      try {
        await hrApiFetch("/advances/my", {
          method: "POST",
          body: JSON.stringify({
            amount: Math.max(1, Number(amount) || 0),
            installmentMonths: Math.min(36, Math.max(1, Number(months) || 1)),
            reason: reason.trim(),
          }),
        });
        await loadAdvances();
        setReason("");
        setNotice("تم إرسال طلب السلفة بنجاح إلى الموارد البشرية");
      } catch (err) {
        setNotice(
          err instanceof Error ? err.message : "تعذر إرسال طلب السلفة",
        );
      }
    });
  };

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true">
        <Skeleton className="h-20 w-full rounded-2xl" />
        <Skeleton className="h-56 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-semibold text-text-primary">طلبات السلف</h1>
        <p className="mt-1 text-sm text-text-secondary">
          تقديم طلب سلفة مالية ومتابعة حالة الطلبات السابقة
        </p>
      </header>

      {notice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-border-subtle bg-surface-elevated px-4 py-3 text-sm font-medium text-text-primary"
        >
          <CheckCircle2
            size={16}
            strokeWidth={1.5}
            className="shrink-0 text-emerald-600"
          />
          <span>{notice}</span>
        </div>
      ) : null}

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-border-subtle bg-surface p-6"
      >
        <div className="flex items-center gap-2 border-b border-border-subtle pb-3">
          <Banknote
            size={18}
            strokeWidth={1.5}
            className="text-text-secondary"
          />
          <h2 className="text-base font-semibold text-text-primary">
            تقديم طلب سلفة جديد
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-xs font-medium text-text-secondary">
            <span>المبلغ المطلوب (ج.م)</span>
            <input
              type="number"
              min={1}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="h-10 w-full rounded-xl border border-border-default bg-surface-elevated px-3 font-mono text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </label>

          <label className="space-y-1.5 text-xs font-medium text-text-secondary">
            <span>عدد أشهر السداد</span>
            <input
              type="number"
              min={1}
              max={36}
              required
              value={months}
              onChange={(e) => setMonths(e.target.value)}
              className="h-10 w-full rounded-xl border border-border-default bg-surface-elevated px-3 font-mono text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </label>
        </div>

        <label className="block space-y-1.5 text-xs font-medium text-text-secondary">
          <span>سبب السلفة</span>
          <textarea
            rows={3}
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="وضح سبب طلب السلفة"
            className="w-full rounded-xl border border-border-default bg-surface-elevated p-3 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isPending || !reason.trim()}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-text-on-accent transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <Send size={16} strokeWidth={1.5} />
            <span>{isPending ? "جارٍ الإرسال" : "إرسال طلب السلفة"}</span>
          </button>
        </div>
      </form>

      <section className="rounded-2xl border border-border-subtle bg-surface p-6">
        <div className="mb-4 flex items-center gap-2">
          <Wallet size={18} strokeWidth={1.5} className="text-text-secondary" />
          <h2 className="text-base font-semibold text-text-primary">
            سجل طلبات السلف ({items.length})
          </h2>
        </div>

        {items.length === 0 ? (
          <p className="py-6 text-center text-sm text-text-secondary">
            لا توجد طلبات سلف مسجلة حتى الآن
          </p>
        ) : (
          <div className="space-y-3">
            {items.map((item) => {
              const meta = STATUS_META[item.status];
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-border-subtle bg-surface-elevated p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-3 text-xs text-text-secondary">
                      <span className="font-mono font-semibold text-text-primary">
                        {item.id}
                      </span>
                      <span className="font-semibold text-text-primary">
                        {item.amountFormatted} ج.م
                      </span>
                      <span>
                        {item.installmentMonths} ({item.monthlyInstallment}/شهر)
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle px-2.5 py-0.5 text-xs font-medium text-text-primary">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`}
                      />
                      <span>{meta.label}</span>
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-text-primary">
                    {item.reasonShort}
                  </p>
                  <div className="mt-2 text-xs text-text-muted">
                    تاريخ التقديم: {item.submittedAt}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
