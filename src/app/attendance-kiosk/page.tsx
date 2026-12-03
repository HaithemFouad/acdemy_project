"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import type { QrActionType } from "@/domain/attendance-qr";
import { parseHHmmToMinutes } from "@/lib/attendance/qr-engine";
import { BrandLogo } from "@/components/admin/brand-logo";
import { ThemeToggle } from "@/components/admin/theme-toggle";
import { QrDisplayCard } from "@/components/attendance/qr-display-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

/**
 * Shared Office Kiosk QR Display (Pillar 4).
 * Never opens an employee's personal session on the shared screen.
 */
export default function AttendanceKioskPage() {
  const [branchId, setBranchId] = useState("br_cairo");
  const [departmentId, setDepartmentId] = useState("hr");
  const [actionType, setActionType] = useState<QrActionType>("CHECK_IN");
  const [previewTime, setPreviewTime] = useState("10:30");

  return (
    <div className="min-h-screen bg-canvas text-text-primary">
      <header className="border-b border-border-default bg-surface/90 px-4 py-3 backdrop-blur-md lg:px-8">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <BrandLogo subtitle="شاشة عرض QR المشتركة (وضع الكشك)" />
          <div className="flex items-center gap-2.5">
            <Link href="/admin/login">
              <Button variant="outline" size="sm">
                <ArrowRight size={15} />
                <span>بوابة الدخول</span>
              </Button>
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-extrabold text-text-primary">
              شاشة الحضور والانصراف المشتركة
            </h1>
            <p className="text-xs text-text-secondary">
              تُعرض هذه الشاشة في مقر الفرع؛ لا تفتح أي جلسة موظف على هذا
              المتصفح بعد المسح.
            </p>
          </div>
          <Badge variant="secondary">
            <ShieldCheck size={12} />
            <span>Kiosk Safe Mode</span>
          </Badge>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-border-default bg-surface px-4 py-2.5 text-xs">
          <span className="font-semibold text-text-secondary">
            توقيت العرض التجريبي:
          </span>
          <select
            aria-label="توقيت العرض"
            value={previewTime}
            onChange={(e) => setPreviewTime(e.target.value)}
            className="h-8 rounded-lg border border-border-default bg-surface-elevated px-2.5 text-xs text-text-primary"
          >
            <option value="10:30">10:30 ص (حضور مبكر متاح)</option>
            <option value="11:05">11:05 ص (حضور منتظم)</option>
            <option value="19:45">07:45 م (قبل فتح الانصراف)</option>
            <option value="20:05">08:05 م (انصراف متاح)</option>
          </select>
        </div>

        <QrDisplayCard
          branchId={branchId}
          onBranchChange={setBranchId}
          departmentId={departmentId}
          onDepartmentChange={setDepartmentId}
          actionType={actionType}
          onActionTypeChange={setActionType}
          simulatedMinutes={parseHHmmToMinutes(previewTime)}
        />
      </main>
    </div>
  );
}
