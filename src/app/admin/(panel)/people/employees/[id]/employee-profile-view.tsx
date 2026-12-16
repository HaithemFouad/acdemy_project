"use client";
// app/admin/(panel)/hr/employees/[id]/employee-profile-view.tsx
// Interactive employee detail view matching the reference HTML & visual screenshot.

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  Award,
  BadgeCheck,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  Code2,
  Contact,
  Copy,
  Download,
  FileText,
  FolderOpen,
  GitBranch,
  Hourglass,
  Info,
  Landmark,
  Mail,
  MinusCircle,
  Package,
  Palmtree,
  Pencil,
  Phone,
  PlusCircle,
  Send,
  Shield,
  ShieldCheck,
  UserCheck,
  Wallet,
  Wifi,
  X,
} from "lucide-react";
import { EmployeePermissionsPicker } from "@/components/admin/employee-permissions-picker";
import { hasPermission, useAccess } from "@/lib/rbac/permission-checker";
import { hrApiFetch, type ApiEmployee } from "@/services/hr-api";
import { MODE_LABEL, ROLES, STATUS_LABEL, type EmployeeStatus, type RoleCode, type WorkMode } from "../data";
import type {
  AttendanceRecord,
  EmployeeDocument,
  EmployeeProfileData,
  LedgerOperation,
} from "./profile-data";

export type ProfileTab = "overview" | "attendance" | "violations" | "leaves" | "finance";

const TABS: { key: ProfileTab; label: string }[] = [
  { key: "overview", label: "نظرة عامة" },
  { key: "attendance", label: "الحضور" },
  { key: "violations", label: "المخالفات والانضباط" },
  { key: "leaves", label: "الإجازات" },
  { key: "finance", label: "المالية" },
];

const STATUS_DOT: Record<EmployeeStatus, string> = {
  active: "bg-hr-tertiary",
  inactive: "bg-hr-outline",
  unlinked: "bg-hr-error",
};

const STATUS_BADGE: Record<EmployeeStatus, string> = {
  active: "bg-hr-tertiary-fixed text-hr-on-tertiary-fixed",
  inactive: "bg-hr-surface-container-high text-hr-on-surface-variant",
  unlinked: "bg-hr-error-container text-hr-on-error-container",
};

export function EmployeeProfileView({
  initialProfile,
  initialTab = "overview",
  initialModal = null,
}: {
  initialProfile: EmployeeProfileData;
  initialTab?: ProfileTab;
  initialModal?: "edit" | "documents" | null;
}) {
  const [profile, setProfile] = useState<EmployeeProfileData>(initialProfile);
  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab);
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<"edit" | "documents" | "permissions" | null>(initialModal);
  const [permRole, setPermRole] = useState<RoleCode>(
    initialProfile.employee.roles[0] ?? "assist",
  );
  const [permDraft, setPermDraft] = useState<string[]>(
    initialProfile.employee.permissions ?? [],
  );
  const [permSaving, setPermSaving] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Edit form draft state
  const [editDraft, setEditDraft] = useState({
    name: initialProfile.employee.name,
    jobTitle: initialProfile.employee.jobTitle,
    department: initialProfile.employee.department,
    team: initialProfile.employee.team ?? "",
    mobile: initialProfile.employee.mobile,
    email: initialProfile.employee.email,
    workMode: initialProfile.employee.workMode,
    workStart: initialProfile.employee.workStart,
    workEnd: initialProfile.employee.workEnd,
    permissions: initialProfile.employee.permissions ?? [],
    bankAccountHolderName: initialProfile.employee.bankAccount?.accountHolderName ?? "",
    bankName: initialProfile.employee.bankAccount?.bankName ?? "",
    bankAccountNumber: initialProfile.employee.bankAccount?.accountNumber ?? "",
    bankIban: initialProfile.employee.bankAccount?.iban ?? "",
    bankSwiftCode: initialProfile.employee.bankAccount?.swiftCode ?? "",
  });

  const access = useAccess();
  const canEdit = !access.isAuthenticated || hasPermission(access, "people.employees.edit");

  useEffect(() => {
    if (!statusMenuOpen) return;
    const close = () => setStatusMenuOpen(false);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [statusMenuOpen]);

  const showNotice = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(profile.employee.mobile);
    } catch {
      // Fallback if clipboard API is restricted
    }
    setCopiedPhone(true);
    showNotice("تم نسخ رقم الهاتف إلى الحافظة");
    window.setTimeout(() => setCopiedPhone(false), 2000);
  };

  const handleStatusChange = async (nextStatus: EmployeeStatus) => {
    setStatusMenuOpen(false);
    try {
      await hrApiFetch<{ employee: ApiEmployee }>(
        `/employees/${encodeURIComponent(profile.employee.id)}`,
        {
          method: "PATCH",
          body: JSON.stringify({ isActive: nextStatus === "active" }),
        },
      );
      setProfile((prev) => ({
        ...prev,
        employee: { ...prev.employee, status: nextStatus },
        accountStatusLabel:
          nextStatus === "active"
            ? "نشط ومفعل"
            : nextStatus === "inactive"
              ? "موقوف مؤقتًا"
              : "غير مرتبط بحساب",
      }));
      showNotice(`تم تحديث حالة الموظف إلى «${STATUS_LABEL[nextStatus]}»`);
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : "تعذر تحديث حالة الموظف.",
      );
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await hrApiFetch<{ employee: ApiEmployee }>(
        `/employees/${encodeURIComponent(profile.employee.id)}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            fullName: editDraft.name.trim(),
            jobTitle: editDraft.jobTitle.trim(),
            team: editDraft.team.trim() ? editDraft.team.trim() : null,
            phone: editDraft.mobile.trim(),
            email: editDraft.email.trim(),
            workMode: editDraft.workMode,
            permissions: editDraft.permissions,
            bankAccountHolderName: editDraft.bankAccountHolderName.trim(),
            bankName: editDraft.bankName.trim(),
            bankAccountNumber: editDraft.bankAccountNumber.trim(),
            bankIban: editDraft.bankIban.replace(/\s+/g, "").toUpperCase(),
            bankSwiftCode: editDraft.bankSwiftCode.replace(/\s+/g, "").toUpperCase(),
          }),
        },
      );

      const updated = res.employee;
      setProfile((prev) => ({
        ...prev,
        employee: {
          ...prev.employee,
          name: updated.fullName,
          jobTitle: updated.jobTitle || prev.employee.jobTitle,
          team: updated.team ?? null,
          mobile: updated.phone?.trim() || "غير مسجل",
          email: updated.email,
          workMode: updated.workMode,
          permissions: updated.permissions ?? editDraft.permissions,
          bankAccount: updated.bankAccount ?? {
            accountHolderName: editDraft.bankAccountHolderName.trim(),
            bankName: editDraft.bankName.trim(),
            accountNumber: editDraft.bankAccountNumber.trim(),
            iban: editDraft.bankIban.replace(/\s+/g, "").toUpperCase(),
            swiftCode: editDraft.bankSwiftCode.replace(/\s+/g, "").toUpperCase(),
            isComplete: Boolean(
              editDraft.bankAccountHolderName.trim() &&
                editDraft.bankName.trim() &&
                editDraft.bankAccountNumber.trim() &&
                editDraft.bankIban.trim() &&
                editDraft.bankSwiftCode.trim(),
            ),
          },
        },
        teamDisplay: updated.team?.trim() || "بدون فريق",
        orgPath: [
          prev.orgPath[0],
          prev.orgPath[1],
          updated.team?.trim() || "بدون فريق",
        ],
      }));
      setActiveModal(null);
      showNotice("تم حفظ تعديلات بيانات الموظف بنجاح.");
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : "تعذر حفظ التعديلات.",
      );
    }
  };

  const handleDownloadDoc = (doc: EmployeeDocument) => {
    showNotice(`جارٍ تنزيل «${doc.title}» (${doc.size}) — معاينة تجريبية`);
  };

  const openPermissionsModal = () => {
    setPermRole(profile.employee.roles[0] ?? "assist");
    setPermDraft(profile.employee.permissions ?? []);
    setActiveModal("permissions");
  };

  const handleSavePermissions = async (e: React.FormEvent) => {
    e.preventDefault();
    setPermSaving(true);
    try {
      const res = await hrApiFetch<{ employee: ApiEmployee }>(
        `/employees/${profile.employee.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            roleId: permRole,
            permissions: permDraft,
          }),
        },
      );
      const updated = res.employee;
      const nextRole = (updated.roleId as RoleCode) || permRole;
      const nextPerms = updated.permissions ?? permDraft;
      setProfile((prev) => ({
        ...prev,
        employee: {
          ...prev.employee,
          roles: [nextRole],
          permissions: nextPerms,
        },
        roleBadgeLabel: ROLES[nextRole] ?? prev.roleBadgeLabel,
      }));
      setEditDraft((prev) => ({ ...prev, permissions: nextPerms }));
      setActiveModal(null);
      showNotice("تم حفظ صلاحيات الموظف بنجاح.");
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : "تعذر حفظ الصلاحيات.",
      );
    } finally {
      setPermSaving(false);
    }
  };

  const { employee } = profile;

  return (
    <div className="flex w-full flex-col space-y-6">
      {/* Toast Notification Banner */}
      {toastMessage && (
        <div
          role="status"
          className="glass-strong fixed bottom-6 left-6 z-50 flex items-center gap-2.5 rounded-xl px-4 py-3 text-label-md text-text-primary shadow-xl"
        >
          <CheckCircle2 size={18} className="text-[color:var(--teal-text)] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* BREADCRUMB & CONTEXT ROW */}
      <nav aria-label="مسار التنقل" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 text-label-md text-hr-on-surface-variant">
          <Link href="/admin/people/dashboard" className="transition-colors hover:text-hr-primary">
            البوابة الإدارية
          </Link>
          <ChevronLeft size={16} className="text-hr-outline-variant" />
          <Link href="/admin/people/dashboard" className="transition-colors hover:text-hr-primary">
            الموارد البشرية
          </Link>
          <ChevronLeft size={16} className="text-hr-outline-variant" />
          <Link href="/admin/people/employees" className="transition-colors hover:text-hr-primary">
            الموظفون
          </Link>
          <ChevronLeft size={16} className="text-hr-outline-variant" />
          <span className="text-body-sm font-semibold text-hr-on-surface">{employee.name}</span>
        </div>

        {/* Quick Back Action */}
        <Link
          href="/admin/people/employees"
          className="group inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-body-sm font-semibold text-hr-primary transition-all hover:bg-hr-surface-container"
        >
          <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" />
          <span>العودة إلى القائمة</span>
        </Link>
      </nav>

      {/* PROFILE HEADER CARD */}
      <section className="relative overflow-hidden rounded-2xl bg-hr-surface-container-lowest p-6 shadow-[0_4px_24px_-4px_rgba(109,58,240,0.06)]">
        {/* Subtle Ambient Backdrop Accents */}
        <div className="pointer-events-none absolute -top-24 -left-20 h-80 w-80 rounded-full bg-hr-primary/5 blur-3xl" />
        <div className="pointer-events-none absolute right-1/3 -bottom-20 h-64 w-64 rounded-full bg-hr-secondary-container/10 blur-2xl" />

        <div className="relative z-10 flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
          {/* Profile Info (Initials Avatar + Metadata) */}
          <div className="flex items-start gap-6 sm:items-center">
            {/* Initials Avatar */}
            <div className="relative shrink-0">
              <div className="flex h-20 w-20 select-none items-center justify-center rounded-2xl bg-gradient-to-br from-hr-primary-container via-hr-surface-tint to-hr-secondary text-headline-lg font-bold tracking-wider text-hr-on-primary shadow-[0_8px_20px_rgba(109,58,240,0.22)]">
                {profile.initials}
              </div>
              <span className=" absolute -bottom-1 -left-1 flex h-5 w-5 items-center justify-center rounded-full bg-hr-tertiary-container text-hr-on-primary ring-4 ring-hr-surface-container-lowest">
                <Check size={12} strokeWidth={3} />
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-headline-lg leading-tight font-bold text-hr-on-surface">
                  {employee.name}
                </h1>
                <span className="rounded-md bg-hr-surface-container px-2.5 py-0.5 font-mono text-label-sm text-hr-on-surface-variant">
                  {employee.code}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-label-md font-semibold ${STATUS_BADGE[employee.status]}`}
                >
                  <span className={`h-2 w-2 rounded-full ${STATUS_DOT[employee.status]}`} />
                  <span>{STATUS_LABEL[employee.status]}</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-hr-primary-fixed px-2.5 py-0.5 text-label-md font-semibold text-hr-on-primary-fixed">
                  <Code2 size={14} />
                  <span>{profile.roleBadgeLabel}</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-body-md text-hr-on-surface-variant">
                <span className="font-semibold text-hr-on-surface">{employee.jobTitle}</span>
                <span className="h-1.5 w-1.5 rounded-full bg-hr-outline-variant" />
                <span>{profile.departmentDisplay}</span>
                <span className="h-1.5 w-1.5 rounded-full bg-hr-outline-variant" />
                <span>{profile.teamDisplay}</span>
              </div>
            </div>
          </div>

          {/* Action Buttons Row */}
          <div className="flex flex-wrap items-center gap-2 pt-2 xl:pt-0">
            {/* Documents Button */}
            <button
              type="button"
              onClick={() => setActiveModal("documents")}
              className="inline-flex items-center gap-2 rounded-xl bg-hr-surface-container-low px-3.5 py-2.5 text-label-lg text-hr-on-surface transition-colors hover:bg-hr-surface-container"
            >
              <FolderOpen size={20} className="text-hr-primary" />
              <span>المستندات</span>
            </button>

            {/* Permissions Button */}
            {canEdit && !employee.roles.includes("ceo") && (
              <button
                type="button"
                onClick={openPermissionsModal}
                className="inline-flex items-center gap-2 rounded-xl border border-hr-primary/25 bg-hr-primary/10 px-4 py-2.5 text-label-lg font-semibold text-hr-primary transition-colors hover:bg-hr-primary/15 cursor-pointer"
              >
                <ShieldCheck size={18} />
                <span>الصلاحيات</span>
              </button>
            )}

            {/* Primary CTA: Edit Data */}
            {canEdit && (
              <button
                type="button"
                onClick={() => setActiveModal("edit")}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-hr-primary-container to-hr-secondary px-5 py-2.5 text-label-lg font-semibold text-hr-on-primary shadow-[0_4px_14px_rgba(109,58,240,0.3)] transition-all hover:-translate-y-0.5 hover:opacity-95"
              >
                <Pencil size={18} />
                <span>+ تعديل البيانات</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* TWO-COLUMN WORKSPACE: 8/12 Main (RTL Right) & 4/12 Side (RTL Left) */}
      <div className="grid grid-cols-12 items-start gap-6">
        {/* MAIN COLUMN (8/12) */}
        <div className="col-span-12 space-y-6 lg:col-span-8">
          {/* TAB NAVIGATION BAR */}
          <div className="flex items-center justify-between overflow-x-auto rounded-2xl bg-hr-surface-container-lowest p-1.5 shadow-[0_2px_12px_rgba(109,58,240,0.04)]">
            <div className="flex min-w-max items-center gap-1.5" role="tablist" aria-label="أقسام ملف الموظف">
              {TABS.map((t) => {
                const isSelected = activeTab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveTab(t.key)}
                    className={
                      isSelected
                        ? "rounded-xl bg-hr-primary-container px-5 py-2 text-label-lg font-bold text-hr-on-primary shadow-[0_4px_12px_rgba(109,58,240,0.22)]"
                        : "rounded-xl px-5 py-2 text-label-lg text-hr-on-surface-variant transition-colors hover:bg-hr-surface-container hover:text-hr-on-surface"
                    }
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="hidden items-center gap-2 pl-3 text-label-sm text-hr-on-surface-variant sm:flex">
              <CheckCircle2 size={16} className="text-hr-tertiary" />
              <span>{profile.lastAutoSync}</span>
            </div>
          </div>

          {/* TAB CONTENT: 6-CARD GRID (or filtered by active tab) */}
          <div
            className={`grid grid-cols-1 gap-6 ${
              activeTab === "overview" || activeTab === "violations" || activeTab === "finance"
                ? "md:grid-cols-2"
                : "md:grid-cols-1"
            }`}
          >
            {(activeTab === "overview" || activeTab === "attendance") && (
              <MonthlyAttendanceCard profile={profile} />
            )}

            {(activeTab === "overview" || activeTab === "violations") && (
              <>
                <ViolationsRecoveryCard profile={profile} />
                <DisciplinePointsCard profile={profile} />
              </>
            )}

            {(activeTab === "overview" || activeTab === "leaves") && (
              <LeaveBalancesCard profile={profile} />
            )}

            {(activeTab === "overview" || activeTab === "finance") && (
              <>
                <HrLedgerOperationsCard ledger={profile.ledger} />
                <PayrollSnapshotCard profile={profile} />
                <BankAccountCard profile={profile} onEdit={() => setActiveModal("edit")} canEdit={canEdit} />
              </>
            )}
          </div>
        </div>

        {/* SIDE COLUMN (4/12 Stacked Cards) */}
        <aside className="col-span-12 space-y-6 lg:col-span-4">
          {/* CARD S1: Appointment & Contact Data */}
          <section className="space-y-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-[0_4px_20px_-2px_rgba(109,58,240,0.05)]">
            <div className="flex items-center justify-between">
              <h3 className="text-headline-sm font-semibold text-hr-on-surface">
                بيانات التعيين والتواصل
              </h3>
              <Contact size={20} className="text-hr-primary" />
            </div>

            <div className="space-y-3 text-body-sm">
              {/* Phone */}
              <div className="flex items-center justify-between rounded-xl bg-hr-surface-container-low p-2.5">
                <div className="flex items-center gap-2">
                  <Phone size={18} className="text-hr-on-surface-variant" />
                  <span className="font-mono font-semibold text-hr-on-surface" dir="ltr">
                    {employee.mobile}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyPhone}
                  aria-label="نسخ الهاتف"
                  title="نسخ"
                  className="rounded p-1 text-hr-primary transition-colors hover:text-hr-on-surface"
                >
                  {copiedPhone ? <Check size={18} className="text-hr-tertiary" /> : <Copy size={18} />}
                </button>
              </div>

              {/* Email */}
              <div className="flex items-center justify-between rounded-xl bg-hr-surface-container-low p-2.5">
                <div className="flex items-center gap-2 truncate">
                  <Mail size={18} className="shrink-0 text-hr-on-surface-variant" />
                  <span className="truncate font-mono font-semibold text-hr-on-surface" dir="ltr">
                    {employee.email}
                  </span>
                </div>
                <a
                  href={`mailto:${employee.email}`}
                  aria-label="إرسال بريد"
                  title="مراسلة"
                  className="rounded p-1 text-hr-primary transition-colors hover:text-hr-on-surface"
                >
                  <Send size={18} />
                </a>
              </div>

              {/* Appointment Date */}
              <div className="space-y-1 rounded-xl bg-hr-surface-container-low p-2.5">
                <div className="flex items-center justify-between text-label-sm text-hr-on-surface-variant">
                  <span>تاريخ التعيين الرسمي</span>
                  <span className="font-semibold text-hr-on-surface">{profile.hiredFormatted}</span>
                </div>
                <div className="pt-0.5">
                  <span className="inline-flex items-center gap-1 rounded-md bg-hr-primary-fixed px-2 py-0.5 text-label-sm font-semibold text-hr-on-primary-fixed">
                    <Hourglass size={14} />
                    <span>{profile.tenureLabel}</span>
                  </span>
                </div>
              </div>

              {/* Account Status */}
              <div className="flex items-center justify-between rounded-xl bg-hr-surface-container-low p-2.5">
                <span className="text-label-md text-hr-on-surface-variant">حالة الحساب</span>
                <span
                  className={`inline-flex items-center gap-1.5 text-label-md font-bold ${
                    employee.status === "active"
                      ? "text-hr-tertiary"
                      : employee.status === "inactive"
                        ? "text-hr-on-surface-variant"
                        : "text-hr-error"
                  }`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${STATUS_DOT[employee.status]}`} />
                  <span>{profile.accountStatusLabel}</span>
                </span>
              </div>
            </div>
          </section>

          {/* CARD S2: Organizational Structure Tree */}
          <section className="space-y-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-[0_4px_20px_-2px_rgba(109,58,240,0.05)]">
            <div className="flex items-center justify-between">
              <h3 className="text-headline-sm font-semibold text-hr-on-surface">الهيكل التنظيمي</h3>
              <GitBranch size={20} className="text-hr-primary" />
            </div>

            {/* Vertical Stepper Path */}
            <div className="relative space-y-4 pr-6 text-body-sm before:absolute before:top-2 before:right-2.5 before:bottom-2 before:w-0.5 before:bg-hr-surface-container-highest before:content-['']">
              <div className="relative flex items-center gap-2">
                <span className="absolute -right-6 h-3 w-3 rounded-full bg-hr-outline-variant ring-4 ring-hr-surface-container-lowest" />
                <span className="text-hr-on-surface-variant">{profile.orgPath[0]}</span>
              </div>
              <div className="relative flex items-center gap-2">
                <span className="absolute -right-6 h-3 w-3 rounded-full bg-hr-secondary ring-4 ring-hr-surface-container-lowest" />
                <span className="text-hr-on-surface-variant">{profile.orgPath[1]}</span>
              </div>
              <div className="relative flex items-center gap-2">
                <span className="absolute -right-6 h-3 w-3 rounded-full bg-hr-primary ring-4 ring-hr-surface-container-lowest" />
                <span className="font-semibold text-hr-on-surface">{profile.orgPath[2]}</span>
              </div>
            </div>

            {/* Team Lead Info */}
            <div className="flex items-center justify-between rounded-xl bg-hr-surface-container-low p-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-hr-secondary-container text-label-lg font-bold text-hr-on-secondary-container">
                  {profile.teamLead.initials}
                </div>
                <div className="flex flex-col">
                  <span className="text-label-sm text-hr-on-surface-variant">قائد الفريق</span>
                  <span className="text-body-md font-semibold text-hr-on-surface">
                    {profile.teamLead.name}
                  </span>
                </div>
              </div>
              <span className="rounded-full bg-hr-secondary-fixed px-2 py-0.5 text-label-sm font-bold text-hr-on-secondary-fixed">
                {profile.teamLead.roleLabel}
              </span>
            </div>
          </section>

          {/* CARD S3: Working Hours & Policy */}
          <section className="space-y-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-[0_4px_20px_-2px_rgba(109,58,240,0.05)]">
            <div className="flex items-center justify-between">
              <h3 className="text-headline-sm font-semibold text-hr-on-surface">مواعيد العمل</h3>
              <span className="inline-flex items-center gap-1 rounded-md bg-hr-surface-container px-2.5 py-0.5 text-label-md font-semibold text-hr-on-surface">
                {employee.workMode === "remote" ? <Wifi size={16} /> : <Building2 size={16} />}
                <span>{MODE_LABEL[employee.workMode]}</span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-hr-surface-container-low p-3 text-center">
                <span className="text-label-sm text-hr-on-surface-variant">التوقيت المعتمد</span>
                <span
                  className="mt-1 block text-headline-sm font-bold text-hr-on-surface"
                  dir="ltr"
                >
                  {employee.workStart} - {employee.workEnd}
                </span>
              </div>
              <div className="rounded-xl bg-hr-surface-container-low p-3 text-center">
                <span className="text-label-sm text-hr-on-surface-variant">ساعات العمل</span>
                <span className="mt-1 block text-headline-sm font-bold text-hr-on-surface">
                  {profile.workHoursPerDay}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl bg-hr-surface-container-low p-3">
              <ShieldCheck size={18} className="mt-0.5 shrink-0 text-hr-primary" />
              <p className="text-body-sm leading-relaxed text-hr-on-surface-variant">
                {profile.attendancePolicyNote}
              </p>
            </div>
          </section>

          {/* CARD S4: Roles & Permissions History */}
          <section className="space-y-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-[0_4px_20px_-2px_rgba(109,58,240,0.05)]">
            <div className="flex items-center justify-between">
              <h3 className="text-headline-sm font-semibold text-hr-on-surface">
                الأدوار والصلاحيات
              </h3>
              <UserCheck size={20} className="text-hr-primary" />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-label-sm text-hr-on-surface-variant">الدور الحالي:</span>
              <span className="rounded-full bg-hr-primary-container px-2.5 py-0.5 text-label-sm font-semibold text-hr-on-primary">
                {profile.roleBadgeLabel}
              </span>
            </div>

            {/* Role History List */}
            <div className="space-y-2.5">
              {profile.roleHistory.map((item, idx) => (
                <div
                  key={idx}
                  className={`space-y-1 rounded-xl bg-hr-surface-container-low p-3 ${
                    !item.active ? "opacity-75" : ""
                  }`}
                >
                  <div className="flex items-center justify-between text-label-md">
                    <span className="font-semibold text-hr-on-surface">{item.title}</span>
                    <span
                      className={
                        item.active ? "font-bold text-hr-tertiary" : "font-semibold text-hr-outline"
                      }
                    >
                      {item.statusLabel}
                    </span>
                  </div>
                  <div className="text-body-sm text-hr-on-surface-variant">{item.meta}</div>
                </div>
              ))}
            </div>
          </section>

          {/* CARD S5: Employee Documents */}
          <section className="space-y-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-[0_4px_20px_-2px_rgba(109,58,240,0.05)]">
            <div className="flex items-center justify-between">
              <h3 className="text-headline-sm font-semibold text-hr-on-surface">المستندات</h3>
              <span className="text-label-sm text-hr-on-surface-variant">
                {profile.documents.length} ملفات
              </span>
            </div>

            <div className="space-y-2">
              {profile.documents.map((doc) => (
                <div
                  key={doc.id}
                  className="group flex items-center justify-between rounded-xl bg-hr-surface-container-low p-2.5 transition-colors hover:bg-hr-surface-container"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-error-container text-hr-on-error-container">
                      <FileText size={18} />
                    </span>
                    <div className="flex flex-col">
                      <span className="text-label-md font-semibold text-hr-on-surface transition-colors group-hover:text-hr-primary">
                        {doc.title}
                      </span>
                      <span className="text-label-sm text-hr-on-surface-variant">{doc.meta}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadDoc(doc)}
                    aria-label="تحميل المستند"
                    className="p-1 text-hr-on-surface-variant transition-colors group-hover:text-hr-primary"
                  >
                    <Download size={18} />
                  </button>
                </div>
              ))}
            </div>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => setActiveModal("documents")}
                className="group inline-flex items-center gap-1 text-label-md font-semibold text-hr-primary transition-colors hover:text-hr-primary-container"
              >
                <span>عرض كل المستندات</span>
                <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" />
              </button>
            </div>
          </section>
        </aside>
      </div>

      {/* MODAL: Documents Viewer */}
      {activeModal === "documents" && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="مستندات الموظف"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
          onClick={() => setActiveModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg space-y-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderOpen size={22} className="text-hr-primary" />
                <h2 className="text-headline-sm font-bold text-hr-on-surface">
                  مستندات {employee.name}
                </h2>
              </div>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => setActiveModal(null)}
                className="rounded-lg p-1.5 text-hr-on-surface-variant hover:bg-hr-surface-container"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-2.5">
              {profile.documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between rounded-xl bg-hr-surface-container-low p-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-hr-error-container text-hr-on-error-container">
                      <FileText size={20} />
                    </span>
                    <div>
                      <div className="text-body-md font-semibold text-hr-on-surface">
                        {doc.title}
                      </div>
                      <div className="text-label-sm text-hr-on-surface-variant">
                        {doc.meta} • {doc.size}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadDoc(doc)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-hr-surface-container px-3 py-1.5 text-label-md font-semibold text-hr-primary hover:bg-hr-primary-fixed"
                  >
                    <Download size={16} />
                    <span>تنزيل</span>
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-xl bg-hr-surface-container px-4 py-2 text-label-lg text-hr-on-surface hover:bg-hr-surface-container-high"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Edit Employee Data */}
      {activeModal === "edit" && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تعديل بيانات الموظف"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
          onClick={() => setActiveModal(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] w-full max-w-3xl space-y-4 overflow-y-auto rounded-2xl bg-hr-surface-container-lowest p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Pencil size={20} className="text-hr-primary" />
                <h2 className="text-headline-sm font-bold text-hr-on-surface">
                  تعديل بيانات الموظف
                </h2>
              </div>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => setActiveModal(null)}
                className="rounded-lg p-1.5 text-hr-on-surface-variant hover:bg-hr-surface-container"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-label-md text-hr-on-surface">
                <span>الاسم الكامل</span>
                <input
                  value={editDraft.name}
                  onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                  className="h-10 w-full rounded-xl bg-hr-surface-container-low px-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                />
              </label>
              <label className="space-y-1 text-label-md text-hr-on-surface">
                <span>المسمى الوظيفي</span>
                <input
                  value={editDraft.jobTitle}
                  onChange={(e) => setEditDraft({ ...editDraft, jobTitle: e.target.value })}
                  className="h-10 w-full rounded-xl bg-hr-surface-container-low px-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                />
              </label>
              <label className="space-y-1 text-label-md text-hr-on-surface">
                <span>القسم</span>
                <input
                  value={editDraft.department}
                  onChange={(e) => setEditDraft({ ...editDraft, department: e.target.value })}
                  className="h-10 w-full rounded-xl bg-hr-surface-container-low px-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                />
              </label>
              <label className="space-y-1 text-label-md text-hr-on-surface">
                <span>الفريق</span>
                <input
                  value={editDraft.team}
                  onChange={(e) => setEditDraft({ ...editDraft, team: e.target.value })}
                  className="h-10 w-full rounded-xl bg-hr-surface-container-low px-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                />
              </label>
              <label className="space-y-1 text-label-md text-hr-on-surface">
                <span>رقم الهاتف</span>
                <input
                  dir="ltr"
                  value={editDraft.mobile}
                  onChange={(e) => setEditDraft({ ...editDraft, mobile: e.target.value })}
                  className="h-10 w-full rounded-xl bg-hr-surface-container-low px-3 font-mono text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                />
              </label>
              <label className="space-y-1 text-label-md text-hr-on-surface">
                <span>البريد الإلكتروني</span>
                <input
                  dir="ltr"
                  type="email"
                  value={editDraft.email}
                  onChange={(e) => setEditDraft({ ...editDraft, email: e.target.value })}
                  className="h-10 w-full rounded-xl bg-hr-surface-container-low px-3 font-mono text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                />
              </label>
              <label className="space-y-1 text-label-md text-hr-on-surface">
                <span>نمط العمل</span>
                <select
                  value={editDraft.workMode}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, workMode: e.target.value as WorkMode })
                  }
                  className="h-10 w-full rounded-xl bg-hr-surface-container-low px-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                >
                  <option value="office">مكتبي</option>
                  <option value="remote">عن بُعد</option>
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1 text-label-md text-hr-on-surface">
                  <span>بداية الدوام</span>
                  <input
                    dir="ltr"
                    value={editDraft.workStart}
                    onChange={(e) => setEditDraft({ ...editDraft, workStart: e.target.value })}
                    className="h-10 w-full rounded-xl bg-hr-surface-container-low px-3 text-center text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                  />
                </label>
                <label className="space-y-1 text-label-md text-hr-on-surface">
                  <span>نهاية الدوام</span>
                  <input
                    dir="ltr"
                    value={editDraft.workEnd}
                    onChange={(e) => setEditDraft({ ...editDraft, workEnd: e.target.value })}
                    className="h-10 w-full rounded-xl bg-hr-surface-container-low px-3 text-center text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                  />
                </label>
              </div>
              <div className="sm:col-span-2 mt-2 rounded-xl border border-[color:var(--glass-border)] bg-hr-surface-container-low/50 p-3.5 space-y-3">
                <div className="flex items-center gap-2 text-label-md font-bold text-hr-on-surface">
                  <Landmark size={16} className="text-hr-primary" />
                  <span>بيانات الحساب البنكي لتحويل الراتب</span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="space-y-1 text-label-md text-hr-on-surface">
                    <span>اسم صاحب الحساب</span>
                    <input
                      value={editDraft.bankAccountHolderName}
                      onChange={(e) =>
                        setEditDraft({ ...editDraft, bankAccountHolderName: e.target.value })
                      }
                      placeholder="أحمد محمد علي"
                      className="h-10 w-full rounded-xl bg-hr-surface-container-low px-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                    />
                  </label>
                  <label className="space-y-1 text-label-md text-hr-on-surface">
                    <span>اسم البنك</span>
                    <input
                      value={editDraft.bankName}
                      onChange={(e) =>
                        setEditDraft({ ...editDraft, bankName: e.target.value })
                      }
                      placeholder="البنك الأهلي المصري"
                      className="h-10 w-full rounded-xl bg-hr-surface-container-low px-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                    />
                  </label>
                  <label className="space-y-1 text-label-md text-hr-on-surface">
                    <span>رقم الحساب</span>
                    <input
                      dir="ltr"
                      value={editDraft.bankAccountNumber}
                      onChange={(e) =>
                        setEditDraft({ ...editDraft, bankAccountNumber: e.target.value })
                      }
                      placeholder="****4821"
                      className="h-10 w-full rounded-xl bg-hr-surface-container-low px-3 font-mono text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                    />
                  </label>
                  <label className="space-y-1 text-label-md text-hr-on-surface">
                    <span>SWIFT Code</span>
                    <input
                      dir="ltr"
                      value={editDraft.bankSwiftCode}
                      onChange={(e) =>
                        setEditDraft({
                          ...editDraft,
                          bankSwiftCode: e.target.value.toUpperCase(),
                        })
                      }
                      placeholder="NBEGEGCX"
                      className="h-10 w-full rounded-xl bg-hr-surface-container-low px-3 font-mono uppercase text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                    />
                  </label>
                  <label className="sm:col-span-2 space-y-1 text-label-md text-hr-on-surface">
                    <span>IBAN</span>
                    <input
                      dir="ltr"
                      value={editDraft.bankIban}
                      onChange={(e) =>
                        setEditDraft({
                          ...editDraft,
                          bankIban: e.target.value.toUpperCase(),
                        })
                      }
                      placeholder="EG380003004810000000048219012"
                      className="h-10 w-full rounded-xl bg-hr-surface-container-low px-3 font-mono uppercase text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="border-t border-border-subtle pt-4">
              <EmployeePermissionsPicker
                roleId={employee.roles[0] ?? "hr"}
                value={editDraft.permissions}
                onChange={(next) =>
                  setEditDraft({ ...editDraft, permissions: next })
                }
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-xl bg-hr-surface-container px-4 py-2 text-label-lg text-hr-on-surface hover:bg-hr-surface-container-high"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-hr-primary-container to-hr-secondary px-5 py-2 text-label-lg font-bold text-hr-on-primary shadow-md hover:opacity-95"
              >
                حفظ التغييرات
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: EMPLOYEE PERMISSIONS */}
      {activeModal === "permissions" && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="صلاحيات الموظف"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => !permSaving && setActiveModal(null)}
        >
          <form
            onSubmit={handleSavePermissions}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border-subtle bg-hr-surface-container-lowest shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-border-subtle px-6 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-xl bg-hr-primary/10 text-hr-primary">
                  <ShieldCheck size={18} />
                </span>
                <div>
                  <h3 className="text-headline-sm font-bold text-hr-on-surface">
                    صلاحيات الموظف والأقسام
                  </h3>
                  <p className="text-xs text-hr-on-surface-variant">
                    {employee.name} • {profile.departmentDisplay}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={permSaving}
                onClick={() => setActiveModal(null)}
                aria-label="إغلاق"
                className="rounded-lg p-1 text-hr-on-surface-variant hover:bg-hr-surface-container"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto p-6">
              <div>
                <label className="mb-1.5 block text-label-md font-bold text-hr-on-surface">
                  الدور داخل النظام
                </label>
                <select
                  value={permRole}
                  onChange={(e) => setPermRole(e.target.value as RoleCode)}
                  className="h-11 w-full rounded-xl border border-border-default bg-hr-surface-container-low px-3 text-body-md text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/25"
                >
                  {(Object.entries(ROLES) as [RoleCode, string][])
                    .filter(([k]) => k !== "ceo")
                    .map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                </select>
              </div>

              <EmployeePermissionsPicker
                roleId={permRole}
                value={permDraft}
                onChange={setPermDraft}
              />
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-border-subtle bg-hr-surface-container-low/40 px-6 py-4">
              <button
                type="button"
                disabled={permSaving}
                onClick={() => setActiveModal(null)}
                className="rounded-xl bg-hr-surface-container px-4 py-2 text-label-lg text-hr-on-surface hover:bg-hr-surface-container-high"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={permSaving}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-hr-primary-container to-hr-secondary px-5 py-2 text-label-lg font-bold text-hr-on-primary shadow-md hover:opacity-95 disabled:opacity-60"
              >
                <ShieldCheck size={17} />
                <span>{permSaving ? "جارٍ الحفظ..." : "حفظ الصلاحيات"}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ==================== SUB-CARDS ==================== */

function MonthlyAttendanceCard({ profile }: { profile: EmployeeProfileData }) {
  return (
    <article className="flex flex-col justify-between space-y-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-[0_4px_20px_-2px_rgba(109,58,240,0.05)]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container-low text-hr-primary">
            <Calendar size={20} />
          </span>
          <h2 className="text-headline-sm font-semibold text-hr-on-surface">
            {profile.attendanceMonthLabel}
          </h2>
        </div>
        <span className="rounded bg-hr-surface-container-low px-2 py-0.5 text-label-sm text-hr-on-surface-variant">
          {profile.attendanceRecordedDays} أيام مسجلة
        </span>
      </div>

      {/* 3 Stats Strip */}
      <div className="grid grid-cols-3 gap-2 rounded-xl bg-hr-surface-container-low p-2.5 text-center">
        <div className="flex flex-col">
          <span className="text-label-sm text-hr-on-surface-variant">أيام الحضور</span>
          <span className="text-headline-md font-bold text-hr-on-surface">
            {profile.attendanceStats.presentDays}
          </span>
        </div>
        <div className="flex flex-col border-x border-hr-outline-variant/30">
          <span className="text-label-sm text-hr-on-surface-variant">أيام التأخير</span>
          <span className="text-headline-md font-bold text-hr-error">
            {profile.attendanceStats.lateDays}
          </span>
        </div>
        <div className="flex flex-col">
          <span className="text-label-sm text-hr-on-surface-variant">إجمالي التأخير</span>
          <span className="text-headline-md font-bold text-hr-on-surface">
            {profile.attendanceStats.totalDelayMinutes}{" "}
            <span className="text-body-sm font-normal text-hr-on-surface-variant">د</span>
          </span>
        </div>
      </div>

      {/* Compact Attendance Table */}
      <div className="overflow-x-auto rounded-xl">
        <table className="w-full text-right text-body-sm">
          <thead>
            <tr className="bg-hr-surface-container-low text-label-sm text-hr-on-surface-variant">
              <th className="rounded-r-lg px-3 py-2">التاريخ</th>
              <th className="px-2 py-2">الحضور</th>
              <th className="px-2 py-2">الانصراف</th>
              <th className="px-2 py-2">التأخير</th>
              <th className="rounded-l-lg px-3 py-2">الحالة</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hr-surface-container">
            {profile.attendanceRows.map((row: AttendanceRecord, idx: number) => {
              const isLate = row.status === "late";
              const isEarly = row.status === "early";
              return (
                <tr
                  key={idx}
                  className={
                    isLate
                      ? "bg-hr-error-container/20 transition-colors hover:bg-hr-error-container/30"
                      : "transition-colors hover:bg-hr-surface-container-low/60"
                  }
                >
                  <td className="px-3 py-2 font-semibold text-hr-on-surface">{row.date}</td>
                  <td className={`px-2 py-2 ${isLate ? "font-semibold text-hr-error" : ""}`}>
                    {row.checkIn}
                  </td>
                  <td className="px-2 py-2">{row.checkOut}</td>
                  <td
                    className={`px-2 py-2 ${
                      isLate
                        ? "font-bold text-hr-error"
                        : isEarly
                          ? "text-hr-tertiary"
                          : "text-hr-on-surface-variant"
                    }`}
                  >
                    {row.delayLabel}
                  </td>
                  <td className="px-3 py-2">
                    {isLate ? (
                      <span className="inline-flex items-center gap-1 text-label-sm font-semibold text-hr-error">
                        <span className="h-1.5 w-1.5 rounded-full bg-hr-error" /> متأخر
                      </span>
                    ) : isEarly ? (
                      <span className="inline-flex items-center gap-1 text-label-sm font-semibold text-hr-tertiary">
                        <span className="h-1.5 w-1.5 rounded-full bg-hr-tertiary" /> مبكر
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-label-sm font-semibold text-hr-tertiary">
                        <span className="h-1.5 w-1.5 rounded-full bg-hr-tertiary" /> منتظم
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </article>
  );
}

function ViolationsRecoveryCard({ profile }: { profile: EmployeeProfileData }) {
  const { violations } = profile;
  return (
    <article className="flex flex-col justify-between space-y-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-[0_4px_20px_-2px_rgba(109,58,240,0.05)]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container-low text-hr-error">
            <AlertTriangle size={20} />
          </span>
          <h2 className="text-headline-sm font-semibold text-hr-on-surface">
            المخالفات وتصحيح الالتزام
          </h2>
        </div>
        {violations.alertActive && (
          <span className="rounded-full bg-hr-error-container/30 px-2 py-0.5 text-label-sm font-bold text-hr-error">
            تنبيه نشط
          </span>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between">
          <span className="text-body-md font-semibold text-hr-on-surface">
            {violations.unresolvedCount} من {violations.maxBeforePenalty} مخالفات غير محلولة هذا الشهر
          </span>
          <span className="text-label-lg font-bold text-hr-error">{violations.percentage}%</span>
        </div>
        {/* Progress Bar */}
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-hr-surface-container-high">
          <div
            className="h-full rounded-full bg-gradient-to-r from-hr-error to-hr-primary transition-all"
            style={{ width: "66.6%" }}
          />
        </div>
        <p className="flex items-center gap-1.5 pt-1 text-body-sm text-hr-on-surface-variant">
          <Info size={16} className="text-hr-error" />
          <span>{violations.policyNote}</span>
        </p>
      </div>

      {/* Recovery Streak */}
      <div className="space-y-2 rounded-xl bg-hr-surface-container-low p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-label-lg font-semibold text-hr-on-surface">
            سلسلة التصحيح الحالية
          </span>
          <span className="text-label-sm font-bold text-hr-primary">
            {violations.streakPercent}% مكتمل
          </span>
        </div>
        {/* Dots Indicator */}
        <div className="flex items-center gap-2 py-1">
          {Array.from({ length: violations.streakTarget }, (_, i) => {
            const filled = i < violations.streakCurrent;
            return (
              <span
                key={i}
                className={
                  filled
                    ? "h-3.5 w-3.5 rounded-full bg-hr-primary-container shadow-[0_0_8px_rgba(109,58,240,0.5)]"
                    : "h-3.5 w-3.5 rounded-full bg-hr-outline-variant/60"
                }
              />
            );
          })}
        </div>
        <p className="text-body-sm text-hr-on-surface-variant">{violations.streakNote}</p>
      </div>
    </article>
  );
}

function DisciplinePointsCard({ profile }: { profile: EmployeeProfileData }) {
  const { discipline } = profile;
  return (
    <article className="flex flex-col justify-between space-y-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-[0_4px_20px_-2px_rgba(109,58,240,0.05)]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container-low text-hr-primary">
            <Award size={20} />
          </span>
          <h2 className="text-headline-sm font-semibold text-hr-on-surface">نقاط الانضباط</h2>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-hr-primary-fixed px-2.5 py-0.5 text-label-sm font-semibold text-hr-primary">
          <Shield size={14} />
          <span>{discipline.badgeLabel}</span>
        </span>
      </div>

      {/* Big Bold Display Counter */}
      <div className="flex items-center justify-between rounded-xl bg-hr-surface-container-low p-4">
        <div>
          <span className="text-display-xl font-bold tracking-tight text-hr-primary">
            {discipline.points}
          </span>
          <span className="mr-2 text-headline-sm font-semibold text-hr-on-surface">
            نقاط تراكمية
          </span>
        </div>
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-hr-primary/10 to-hr-secondary/15 text-hr-primary">
          <Award size={32} />
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-body-sm leading-relaxed text-hr-on-surface-variant">
          {discipline.description}
        </p>
        <div className="flex items-center justify-between pt-1 text-label-md">
          <span className="text-hr-on-surface-variant">مستخدم في إجازات إضافية:</span>
          <span className="rounded-md bg-hr-surface-container px-3 py-1 font-semibold text-hr-on-surface">
            {discipline.usedForLeave} نقطة
          </span>
        </div>
      </div>
    </article>
  );
}

function LeaveBalancesCard({ profile }: { profile: EmployeeProfileData }) {
  const { leaves } = profile;
  return (
    <article className="flex flex-col justify-between space-y-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-[0_4px_20px_-2px_rgba(109,58,240,0.05)]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container-low text-hr-secondary">
            <Palmtree size={20} />
          </span>
          <h2 className="text-headline-sm font-semibold text-hr-on-surface">
            أرصدة الإجازات ({leaves.cycleYear})
          </h2>
        </div>
        <span className="text-label-sm text-hr-on-surface-variant">دورة {leaves.cycleYear}</span>
      </div>

      {/* Progress Bars Stack */}
      <div className="space-y-3">
        {leaves.balances.map((b) => {
          const strongColor =
            b.key === "annual"
              ? "text-hr-primary"
              : b.key === "sick"
                ? "text-hr-secondary"
                : "text-hr-on-surface";
          const barColor =
            b.key === "annual"
              ? "bg-hr-primary-container"
              : b.key === "sick"
                ? "bg-hr-secondary-container"
                : "bg-hr-outline";
          return (
            <div key={b.key} className="space-y-1">
              <div className="flex justify-between text-label-md">
                <span className="font-semibold text-hr-on-surface">{b.label}</span>
                <span className="text-hr-on-surface-variant">
                  متبقي <strong className={strongColor}>{b.remaining}</strong> من {b.total}{" "}
                  {b.unitLabel}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-hr-surface-container-high">
                <div className={`h-full rounded-full ${barColor}`} style={{ width: `${b.percent}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Last Request Highlight Banner */}
      <div className="flex items-center justify-between gap-2 rounded-xl bg-hr-surface-container-low p-3">
        <div className="flex items-center gap-2">
          <BadgeCheck size={18} className="text-hr-tertiary" />
          <span className="text-body-sm text-hr-on-surface">
            آخر طلب:{" "}
            <strong>
              {leaves.lastRequest.typeLabel} • {leaves.lastRequest.daysLabel}
            </strong>{" "}
            ({leaves.lastRequest.rangeLabel})
          </span>
        </div>
        <span className="inline-flex items-center rounded-full bg-hr-tertiary-fixed px-2 py-0.5 text-label-sm font-bold text-hr-on-tertiary-fixed">
          {leaves.lastRequest.statusLabel}
        </span>
      </div>
    </article>
  );
}

function HrLedgerOperationsCard({ ledger }: { ledger: LedgerOperation[] }) {
  return (
    <article className="flex flex-col justify-between space-y-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-[0_4px_20px_-2px_rgba(109,58,240,0.05)]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container-low text-hr-primary">
            <ArrowRightLeft size={20} />
          </span>
          <h2 className="text-headline-sm font-semibold text-hr-on-surface">
            حركات الموارد البشرية
          </h2>
        </div>
        <span className="text-label-sm text-hr-on-surface-variant">آخر العمليات</span>
      </div>

      <div className="space-y-2.5">
        {ledger.map((item) => {
          const iconWrapClass =
            item.tone === "bonus"
              ? "bg-hr-tertiary-fixed text-hr-on-tertiary-fixed"
              : item.tone === "deduction"
                ? "bg-hr-error-container text-hr-on-error-container"
                : "bg-hr-surface-container text-hr-on-surface-variant";

          const badgeClass =
            item.tone === "bonus"
              ? "bg-hr-tertiary-fixed text-hr-on-tertiary-fixed"
              : item.tone === "deduction"
                ? "bg-hr-error-container text-hr-on-error-container"
                : "bg-hr-surface-container text-hr-on-surface-variant";

          return (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-xl bg-hr-surface-container-low p-2.5 transition-colors hover:bg-hr-surface-container"
            >
              <div className="flex items-center gap-2.5">
                <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${iconWrapClass}`}>
                  {item.tone === "bonus" ? (
                    <PlusCircle size={16} />
                  ) : item.tone === "deduction" ? (
                    <MinusCircle size={16} />
                  ) : (
                    <Package size={16} />
                  )}
                </span>
                <div className="flex flex-col">
                  <span className="text-body-sm font-semibold text-hr-on-surface">{item.title}</span>
                  <span className="text-label-sm text-hr-on-surface-variant">{item.subtitle}</span>
                </div>
              </div>
              <span className={`rounded-md px-2 py-0.5 text-label-sm font-semibold ${badgeClass}`}>
                {item.badgeLabel}
              </span>
            </div>
          );
        })}
      </div>
    </article>
  );
}

function PayrollSnapshotCard({ profile }: { profile: EmployeeProfileData }) {
  const { payroll } = profile;
  return (
    <article className="flex flex-col justify-between space-y-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-[0_4px_20px_-2px_rgba(109,58,240,0.05)]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container-low text-hr-primary">
            <Wallet size={20} />
          </span>
          <h2 className="text-headline-sm font-semibold text-hr-on-surface">
            {payroll.monthLabel}
          </h2>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-hr-surface-container px-2.5 py-0.5 text-label-sm font-bold text-hr-on-surface-variant">
          <span className="h-1.5 w-1.5 rounded-full bg-hr-outline" />
          <span>{payroll.statusLabel}</span>
        </span>
      </div>

      {/* Breakdown Summary Grid */}
      <div className="space-y-2.5 rounded-xl bg-hr-surface-container-low p-3">
        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col">
            <span className="text-label-sm text-hr-on-surface-variant">الإجمالي</span>
            <span className="text-body-md font-bold text-hr-on-surface">{payroll.gross}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-label-sm text-hr-on-surface-variant">المكافآت</span>
            <span className="text-body-md font-semibold text-hr-tertiary">{payroll.bonuses}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-label-sm text-hr-on-surface-variant">الخصومات</span>
            <span className="text-body-md font-semibold text-hr-error">{payroll.deductions}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-label-sm text-hr-on-surface-variant">أثر الإجازات</span>
            <span className="text-body-md font-semibold text-hr-on-surface-variant">
              {payroll.leaveImpact}
            </span>
          </div>
        </div>

        {/* Advance (Solfa) Row */}
        <div className="flex items-center justify-between gap-2 border-t border-hr-outline-variant/30 pt-2.5">
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="text-label-sm font-semibold text-hr-on-surface">السلفة</span>
              <span className="rounded-full bg-hr-error-container/60 px-2 py-0.5 text-label-sm font-bold text-hr-on-error-container">
                سلفة نشطة
              </span>
            </div>
            <span className="mt-0.5 text-label-sm text-hr-on-surface-variant">
              {payroll.advanceDeductionNote}
            </span>
          </div>
          <span className="text-body-md font-bold text-hr-error" dir="ltr">
            {payroll.advanceAmount}{" "}
            <span className="text-label-sm font-normal text-hr-on-surface-variant">
              {payroll.currency}
            </span>
          </span>
        </div>
      </div>

      {/* Total Net & Navigation Link */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex flex-col">
          <span className="text-label-sm text-hr-on-surface-variant">الصافي المتوقع</span>
          <span className="text-headline-md font-bold text-hr-primary">
            {payroll.net}{" "}
            <span className="text-label-md font-normal text-hr-on-surface-variant">
              {payroll.currency}
            </span>
          </span>
        </div>
        <Link
          href="/admin/people/payroll"
          className="group inline-flex items-center gap-1 rounded-xl bg-hr-surface-container px-3 py-1.5 text-label-lg font-semibold text-hr-primary transition-colors hover:bg-hr-primary-fixed"
        >
          <span>فتح صفحة المرتبات</span>
          <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" />
        </Link>
      </div>
    </article>
  );
}

function maskAccountNumber(num: string): string {
  const clean = num.trim();
  if (!clean) return "—";
  if (clean.startsWith("*")) return clean;
  if (clean.length <= 4) return `****${clean}`;
  return `****${clean.slice(-4)}`;
}

function BankAccountCard({
  profile,
  onEdit,
  canEdit,
}: {
  profile: EmployeeProfileData;
  onEdit: () => void;
  canEdit: boolean;
}) {
  const bank = profile.employee.bankAccount;
  const isComplete = Boolean(bank?.isComplete);

  return (
    <article className="md:col-span-2 flex flex-col justify-between space-y-4 rounded-2xl bg-hr-surface-container-lowest p-6 shadow-[0_4px_20px_-2px_rgba(109,58,240,0.05)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-surface-container-low text-hr-primary">
            <Landmark size={20} />
          </span>
          <h2 className="text-headline-sm font-semibold text-hr-on-surface">
            بيانات الحساب البنكي
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-label-sm font-bold ${
              isComplete
                ? "bg-hr-tertiary-fixed text-hr-on-tertiary-fixed"
                : "bg-hr-surface-container text-hr-on-surface-variant"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isComplete ? "bg-hr-tertiary" : "bg-hr-outline"
              }`}
            />
            <span>{isComplete ? "مكتمل وجاهز للتحويل" : "غير مكتمل"}</span>
          </span>
          {canEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-1 rounded-xl bg-hr-surface-container px-3 py-1 text-label-sm font-semibold text-hr-primary hover:bg-hr-primary-fixed transition-colors"
            >
              <Pencil size={13} />
              <span>تعديل</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl bg-hr-surface-container-low p-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-label-sm text-hr-on-surface-variant">اسم صاحب الحساب</span>
          <span className="text-body-md font-bold text-hr-on-surface">
            {bank?.accountHolderName?.trim() || "—"}
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-label-sm text-hr-on-surface-variant">اسم البنك</span>
          <span className="text-body-md font-bold text-hr-on-surface">
            {bank?.bankName?.trim() || "—"}
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-label-sm text-hr-on-surface-variant">رقم الحساب</span>
          <span dir="ltr" className="w-fit font-mono text-body-md font-bold text-hr-on-surface">
            {maskAccountNumber(bank?.accountNumber ?? "")}
          </span>
        </div>
        <div className="flex flex-col gap-0.5 sm:col-span-2">
          <span className="text-label-sm text-hr-on-surface-variant">IBAN</span>
          <span dir="ltr" className="w-fit break-all font-mono text-body-md font-bold text-hr-primary">
            {bank?.iban?.trim() || "—"}
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-label-sm text-hr-on-surface-variant">SWIFT Code</span>
          <span dir="ltr" className="w-fit font-mono text-body-md font-bold text-hr-on-surface">
            {bank?.swiftCode?.trim() || "—"}
          </span>
        </div>
      </div>
    </article>
  );
}
