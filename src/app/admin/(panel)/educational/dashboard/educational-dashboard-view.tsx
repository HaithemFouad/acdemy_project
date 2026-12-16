"use client";

import Link from "next/link";
import {
  Activity,
  Award,
  BookOpen,
  Calendar,
  ClipboardCheck,
  FileText,
  FolderHeart,
  GraduationCap,
  HeartHandshake,
  MessageSquare,
  Plus,
  Presentation,
  Radio,
  Sun,
  Users,
} from "lucide-react";
import {
  EduBadge,
  EduHeroHeader,
  EduStatCard,
} from "@/components/admin/educational/edu-ui";

const QUICK_ACTIONS = [
  {
    label: "تسجيل استشارة جديدة",
    href: "/admin/educational/consultations",
    icon: MessageSquare,
    tone: "primary" as const,
  },
  {
    label: "إضافة تقييم ومقياس",
    href: "/admin/educational/assessments",
    icon: ClipboardCheck,
    tone: "teal" as const,
  },
  {
    label: "جدولة جلسة تأهيلية",
    href: "/admin/educational/rehab-sessions",
    icon: HeartHandshake,
    tone: "success" as const,
  },
  {
    label: "إنشاء ورشة عمل",
    href: "/admin/educational/workshops",
    icon: Presentation,
    tone: "warning" as const,
  },
  {
    label: "إضافة اجتماع أخصائيين",
    href: "/admin/educational/specialist-meetings",
    icon: Users,
    tone: "primary" as const,
  },
  {
    label: "مراجعة التقارير والحالات",
    href: "/admin/educational/cases",
    icon: FileText,
    tone: "teal" as const,
  },
];

const MODULES_GRID = [
  {
    title: "ملفات الحالات والتقارير التربوية",
    description: "متابعة ملفات الأطفال، التقارير التربوية الشاملة، وخطط التدخل",
    href: "/admin/educational/cases",
    icon: FolderHeart,
    badge: "الحالات",
    tone: "primary" as const,
  },
  {
    title: "الجلسات التأهيلية والعلاجية",
    description: "الخطط النشطة، جلسات CBT والتخاطب وتنمية المهارات",
    href: "/admin/educational/rehab-sessions",
    icon: HeartHandshake,
    badge: "التأهيل",
    tone: "teal" as const,
  },
  {
    title: "المقاييس والتقييمات",
    description: "مقاييس ADHD والتقييم الشامل وصعوبات التعلم والتخاطب",
    href: "/admin/educational/assessments",
    icon: ClipboardCheck,
    badge: "القياس",
    tone: "warning" as const,
  },
  {
    title: "إدارة الاستشارات",
    description: "الاستشارات المجانية والمدفوعة وإحالات المدرسين",
    href: "/admin/educational/consultations",
    icon: MessageSquare,
    badge: "الاستشارات",
    tone: "primary" as const,
  },
  {
    title: "إدارة ورش العمل",
    description: "ورش أولياء الأمور والمعلمين ومتابعة التسجيل والحضور",
    href: "/admin/educational/workshops",
    icon: Presentation,
    badge: "الورش",
    tone: "success" as const,
  },
  {
    title: "اجتماعات الأخصائيين",
    description: "الاجتماعات الدورية لقسم الأخصائيين ومراجعة الحالات",
    href: "/admin/educational/specialist-meetings",
    icon: Users,
    badge: "الأخصائيون",
    tone: "teal" as const,
  },
  {
    title: "اجتماعات المعلمين",
    description: "تنسيق الخطط التربوية واعتماد محاضر الاجتماعات",
    href: "/admin/educational/teacher-meetings",
    icon: BookOpen,
    badge: "المعلمون",
    tone: "neutral" as const,
  },
  {
    title: "تدريب المعلمين الجدد",
    description: "تأهيل المعلمين الجدد والتقييم العملي واعتماد الجاهزية",
    href: "/admin/educational/teacher-training",
    icon: GraduationCap,
    badge: "التدريب",
    tone: "primary" as const,
  },
  {
    title: "الكورسات الصيفية",
    description: "البرامج الصيفية لتنمية المهارات والمجموعات والتقييمات",
    href: "/admin/educational/summer-courses",
    icon: Sun,
    badge: "موسمي",
    tone: "warning" as const,
  },
  {
    title: "الملاحظون وتقارير Stations",
    description: "محطات الملاحظة السلوكية النشطة وتقارير الملاحظة الميدانية",
    href: "/admin/educational/stations",
    icon: Radio,
    badge: "Stations",
    tone: "teal" as const,
  },
];

export function EducationalDashboardView() {
  return (
    <div className="flex w-full flex-col space-y-6">
      <EduHeroHeader
        badge="الإدارة التربوية • لوحة المتابعة"
        title="مرحباً بك في لوحة الإدارة التربوية"
        subtitle="متابعة شاملة للحالات، الجلسات التأهيلية، المقاييس، الاستشارات، الورش، وتقارير Stations"
        actions={
          <Link
            href="/admin/educational/cases"
            className="btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold"
          >
            <Plus size={17} />
            <span>إنشاء طلب / حالة جديدة</span>
          </Link>
        }
      />

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <EduStatCard
          label="ملفات الحالات النشطة"
          value={2}
          hint="متابعة"
          icon={FolderHeart}
          tone="primary"
        />
        <EduStatCard
          label="الجلسات التأهيلية اليوم"
          value={2}
          hint="الجدول اليومي"
          icon={Activity}
          tone="teal"
        />
        <EduStatCard
          label="المقاييس والتقييمات الجارية"
          value={2}
          hint="قيد التنفيذ"
          icon={Award}
          tone="warning"
        />
        <EduStatCard
          label="تقارير Stations المعلقة"
          value={1}
          hint="الملاحظة الميدانية"
          icon={Calendar}
          tone="success"
        />
      </div>

      {/* Quick Actions */}
      <section className="glass p-5">
        <h2 className="mb-3 text-base font-bold text-text-primary">
          إجراءات سريعة
        </h2>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.href}
                href={action.href}
                className="glass-interactive flex items-center justify-between gap-3 p-3.5"
              >
                <div className="flex items-center gap-2.5">
                  <div className="grid size-9 place-items-center rounded-xl bg-primary-soft text-[color:var(--accent-text)]">
                    <Icon size={17} />
                  </div>
                  <span className="text-sm font-semibold text-text-primary">
                    {action.label}
                  </span>
                </div>
                <EduBadge tone={action.tone}>فتح</EduBadge>
              </Link>
            );
          })}
        </div>
      </section>

      {/* All 10 Educational Operational Modules */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-text-primary">
          وحدات الإدارة التربوية
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {MODULES_GRID.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.href}
                href={mod.href}
                className="glass-interactive flex flex-col justify-between p-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="grid size-10 place-items-center rounded-xl bg-primary-soft text-[color:var(--accent-text)]">
                      <Icon size={20} />
                    </div>
                    <EduBadge tone={mod.tone}>{mod.badge}</EduBadge>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-text-primary">
                      {mod.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                      {mod.description}
                    </p>
                  </div>
                </div>
                <span className="mt-4 text-xs font-bold text-[color:var(--teal-text)]">
                  الدخول إلى القسم ←
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
