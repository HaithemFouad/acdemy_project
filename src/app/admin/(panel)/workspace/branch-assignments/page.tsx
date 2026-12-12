"use client";

import { useCallback, useEffect, useState } from "react";
import { Building2, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { hrApiFetch } from "@/services/hr-api";

interface MyAssignmentItem {
  id: string;
  originalBranchName: string;
  targetBranchName: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
  effectiveState: string;
  decidedByName?: string | null;
}

const STATE_META: Record<
  string,
  { label: string; variant: "warning" | "success" | "primary" | "danger" | "default" }
> = {
  pending_ceo: { label: "بانتظار اعتماد CEO", variant: "warning" },
  scheduled: { label: "معتمد (مجدول)", variant: "primary" },
  active: { label: "ساري الآن", variant: "success" },
  expired: { label: "منتهي (عاد للفرع الأساسي)", variant: "default" },
  rejected: { label: "مرفوض", variant: "danger" },
  cancelled: { label: "ملغى", variant: "danger" },
};

export default function MyBranchAssignmentsPage() {
  const [items, setItems] = useState<MyAssignmentItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const res = await hrApiFetch<{ items: MyAssignmentItem[] }>(
        "/branch-assignments/my",
      );
      setItems(res.items ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <div className="space-y-6">
      <section className="glass relative overflow-hidden">
        <div
          className="h-1 w-full"
          style={{ backgroundImage: "var(--hra-gradient-brand)" }}
        />
        <div className="flex flex-col gap-4 p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <Badge variant="primary">بوابة الموظف · الفروع المؤقتة</Badge>
            <h1 className="text-2xl font-extrabold text-text-primary">
              سجل تكليفات الفروع المؤقتة
            </h1>
            <p className="text-sm text-text-secondary">
              متابعة التكليفات المؤقتة الخاصة بك في الفروع الأخرى وحالة اعتمادها
              وتاريخ العودة التلقائية للفرع الأساسي.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              setLoading(true);
              void loadData();
            }}
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : undefined} />
            <span>تحديث</span>
          </Button>
        </div>
      </section>

      <section className="glass overflow-hidden">
        <div className="border-b border-[color:var(--glass-border)] p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-text-primary">
            <Building2 size={18} className="text-primary" />
            <span>التكليفات المسجلة ({items.length})</span>
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-right text-sm">
            <thead className="bg-[rgba(255,255,255,0.03)] text-xs text-text-muted">
              <tr className="border-b border-[color:var(--glass-border)]">
                <th className="px-4 py-3">الفرع الأساسي</th>
                <th className="px-4 py-3">الفرع المؤقت</th>
                <th className="px-4 py-3">من تاريخ</th>
                <th className="px-4 py-3">إلى تاريخ</th>
                <th className="px-4 py-3">القرار</th>
                <th className="px-4 py-3">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--glass-border)]">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-text-muted">
                    لا توجد تكليفات فروع مؤقتة مسجلة لحسابك.
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const meta = STATE_META[item.effectiveState] ?? {
                    label: item.effectiveState,
                    variant: "default" as const,
                  };
                  return (
                    <tr key={item.id}>
                      <td className="px-4 py-3 text-text-secondary">
                        {item.originalBranchName}
                      </td>
                      <td className="px-4 py-3 font-semibold text-text-primary">
                        {item.targetBranchName}
                      </td>
                      <td className="px-4 py-3 tabular-nums" dir="ltr">
                        {item.startDate}
                      </td>
                      <td className="px-4 py-3 tabular-nums" dir="ltr">
                        {item.endDate}
                      </td>
                      <td className="px-4 py-3 text-xs text-text-secondary">
                        {item.decidedByName || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
