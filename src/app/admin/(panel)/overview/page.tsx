import type { Metadata } from "next";
import {
  Building2,
  Coins,
  GraduationCap,
  Headset,
  Layers,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "لوحة المتابعة التنفيذية — المرحلة التأسيسية",
};

const CORE_MODULES = [
  {
    key: "people",
    title: "الموارد البشرية والأفراد",
    phase: "المرحلة 1",
    routesSummary: "10 مسارات مستهدفة",
    icon: Users,
    description:
      "دليل الموظفين، الحضور، الإجازات، الرواتب متعددة العملات، التقييم، شؤون المعلمين، والسلف.",
  },
  {
    key: "academics",
    title: "الشؤون الأكاديمية والتقنية",
    phase: "المرحلة 2",
    routesSummary: "6 مسارات مستهدفة",
    icon: GraduationCap,
    description:
      "لوحة العمليات، المناهج، المعلمون والبدائل، المجموعات، الجداول، وقوائم الانتظار.",
  },
  {
    key: "finance",
    title: "المالية والحسابات",
    phase: "المرحلة 3",
    routesSummary: "7 مسارات مستهدفة",
    icon: Wallet,
    description:
      "الاشتراكات، المدفوعات والموافقات المؤقتة (48 ساعة)، المحافظ العائلية، الاسترداد، ومستحقات المعلمين.",
  },
  {
    key: "cs",
    title: "خدمة العملاء",
    phase: "المرحلة 4",
    routesSummary: "8 مسارات مستهدفة",
    icon: Headset,
    description:
      "مساحة العمل، حالات المتابعة والمكالمات، توزيع الحالات، تقييم الجودة، وسجل التواصل.",
  },
] as const;

const FOUNDATION_CONTRACTS = [
  {
    title: "تعدد الفروع والدول (ADR-002)",
    icon: Building2,
    badge: "عقود جاهزة",
    detail:
      "نموذج بيانات موحد يدعم الفروع الفعلية والافتراضية والمناطق الزمنية دون افتراض دولة أو فرع واحد.",
  },
  {
    title: "تعدد العملات وسعر الصرف التاريخي",
    icon: Coins,
    badge: "عقود جاهزة",
    detail:
      "حفظ عملة المعاملة الأصلية ولقطة سعر الصرف التاريخي (FxSnapshot) دون تحويل ضمني أو أرقام مالية وهمية.",
  },
  {
    title: "الصلاحيات القابلة للتخصيص (ADR-004)",
    icon: ShieldCheck,
    badge: "واجهة فحص فقط",
    detail:
      "فصل رؤية الواجهة الأمامية عن التفويض المستقبلي في الخادم، مع دعم نطاق الفروع وحفظ قواعد الفصل بين المهام.",
  },
  {
    title: "الحياد الكامل تجاه الخلفية (ADR-001)",
    icon: Layers,
    badge: "لم يُحدد بعد",
    detail:
      "واجهات خدمات مجردة (Service Ports) بدون افتراض تقنية خلفية أو إنشاء نقاط نهاية وهمية.",
  },
] as const;

export default function AdminOverviewPage() {
  return (
    <div className="space-y-6">
      {/* Phase 0 Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-primary-border bg-surface shadow-[var(--hra-shadow-elevated)]">
        <div
          className="h-1.5 w-full"
          style={{ backgroundImage: "var(--hra-gradient-brand)" }}
          aria-hidden="true"
        />
        <div className="bg-linear-to-bl from-primary-soft/45 via-surface to-secondary-soft/35 p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="primary">المرحلة 0 — البنية التأسيسية</Badge>
                <Badge variant="secondary">Arabic RTL · Dual Theme</Badge>
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-text-primary">
                لوحة الإدارة الموحدة — هيومان ريزينج V2
              </h1>
              <p className="max-w-3xl text-sm leading-relaxed text-text-secondary">
                تم تأسيس الهيكل التنظيمي، ونظام الألوان المزدوج (الوضع الداكن
                والوضع الفاتح المستمدان من ألوان الشعار)، وعقود البيانات متعددة
                الفروع والعملات، وواجهة فحص الصلاحيات دون ربط خلفية أو تنفيذ
                وحدات الأقسام بعد.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Button variant="primary" size="md" disabled>
                بانتظار اعتماد المرحلة 1
              </Button>
              <Button variant="secondary" size="md" disabled>
                نطاق الفروع: عام
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Architectural Contracts Status */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-text-primary">
            حالة العقود والركائز المعمارية
          </h2>
          <span className="text-xs text-text-muted">
            بدون بيانات مالية وهمية أو خلفية مفترضة
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {FOUNDATION_CONTRACTS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title}>
                <CardHeader>
                  <div className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary">
                    <Icon size={18} />
                  </div>
                  <Badge variant="secondary">{item.badge}</Badge>
                </CardHeader>
                <CardTitle className="mb-1.5">{item.title}</CardTitle>
                <CardDescription>{item.detail}</CardDescription>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Four Primary Business Modules Roadmap */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-text-primary">
            وحدات الأعمال الرئيسية الأربعة (خارطة التنفيذ)
          </h2>
          <Badge variant="default">قيد الانتظار حتى اعتماد المرحلة 1</Badge>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {CORE_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <Card key={mod.key} className="transition-colors hover:border-border-default">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="grid size-10 place-items-center rounded-xl bg-secondary-soft text-secondary">
                      <Icon size={19} />
                    </div>
                    <div>
                      <CardTitle>{mod.title}</CardTitle>
                      <span className="text-xs text-text-muted">
                        {mod.routesSummary}
                      </span>
                    </div>
                  </div>
                  <Badge variant="primary">{mod.phase}</Badge>
                </CardHeader>
                <CardContent>
                  <CardDescription>{mod.description}</CardDescription>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Deferred Modules Notice (ADR-005) */}
      <Card className="border-border-default bg-surface-elevated/60">
        <CardHeader>
          <div className="space-y-1">
            <CardTitle>
              الوحدات المؤجلة على خارطة الطريق (ADR-005 — المرحلة 5)
            </CardTitle>
            <CardDescription>
              تم تأجيل تنفيذ قسمي التحليلات التنفيذية (
              <code
                dir="ltr"
                className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] text-secondary"
              >
                /admin/analytics
              </code>
              ) وإعدادات النظام والصلاحيات (
              <code
                dir="ltr"
                className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] text-secondary"
              >
                /admin/settings
              </code>
              ) لحين اكتمال الوحدات الأربعة الأساسية مع بقائهما ضمن الخارطة
              طويلة الأمد.
            </CardDescription>
          </div>
          <Badge variant="warning">مؤجل للمرحلة 5</Badge>
        </CardHeader>
      </Card>
    </div>
  );
}
