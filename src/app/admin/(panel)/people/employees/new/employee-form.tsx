"use client";

import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";

interface EmployeeOnboardingEmailPayload {
  toEmail: string;
  employeeName: string;
  departmentName: string;
  temporaryPassword: string;
  portalUrl: string;
}

const WEB_PORTAL_URL = "https://haithem.tech/admin/login";
import { saveBranches, useBranchesStore } from "@/services/branches-store";
import {
  saveDepartments,
  useDepartmentsStore,
} from "@/services/departments-store";
import {
  EmployeePermissionsPicker,
  getDefaultPermissionsForRole,
} from "@/components/admin/employee-permissions-picker";
import {
  hrApiFetch,
  type ApiBranch,
  type ApiDepartment,
} from "@/services/hr-api";
import {
  ArrowLeftRight,
  Banknote,
  Briefcase,
  Building,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Clock,
  Coins,
  Copy,
  CreditCard,
  Download,
  Globe,
  Hash,
  IdCard,
  Info,
  Landmark,
  Laptop,
  Lock,
  Mail,
  MapPin,
  Network,
  Phone,
  Send,
  TriangleAlert,
  User,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  COUNTRY_CODES,
  CURRENCIES,
  ROLES,
  TEAMS,
  type TeamItem,
} from "./data";

type Form = {
  fullName: string;
  firstNameEn: string;
  secondNameEn: string;
  thirdNameEn: string;
  nationalId: string;
  branchId: string;
  countryCode: string;
  phone: string;
  hireDate: string;
  jobTitle: string;
  email: string;
  departmentId: string;
  teamId: string;
  isTeamLead: boolean;
  leadAssignmentMode: "existing_team" | "new_team";
  managedTeamName: string;
  subordinatesCount: string;
  maxSubordinates: string;
  selectedSubordinateIds: string[];
  workMode: "office" | "remote";
  workStart: string;
  workEnd: string;
  baseSalary: string;
  currency: string;
  effectiveDate: string;
  bankAccountHolderName: string;
  bankName: string;
  bankAccountNumber: string;
  bankIban: string;
  bankSwiftCode: string;
  role: string;
  status: "active" | "inactive";
  sendAppCredentialsEmail: boolean;
};

const INITIAL: Form = {
  fullName: "",
  firstNameEn: "",
  secondNameEn: "",
  thirdNameEn: "",
  nationalId: "",
  branchId: "br_cairo",
  countryCode: "+20",
  phone: "",
  hireDate: "",
  jobTitle: "",
  email: "",
  departmentId: "",
  teamId: "",
  isTeamLead: false,
  leadAssignmentMode: "existing_team",
  managedTeamName: "",
  subordinatesCount: "5",
  maxSubordinates: "10",
  selectedSubordinateIds: [],
  workMode: "office",
  workStart: "09:00",
  workEnd: "17:00",
  baseSalary: "",
  currency: "EGP",
  effectiveDate: "",
  bankAccountHolderName: "",
  bankName: "",
  bankAccountNumber: "",
  bankIban: "",
  bankSwiftCode: "",
  role: "",
  status: "active",
  sendAppCredentialsEmail: true,
};

function generateTemporaryPassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$";
  let pass = "HRA-";
  for (let i = 0; i < 8; i++) {
    pass += chars[Math.floor(Math.random() * chars.length)];
  }
  return pass;
}

const input =
  "h-[46px] w-full rounded-xl bg-hr-surface-container-low pr-11 pl-4 text-body-md text-hr-on-surface focus:bg-hr-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-hr-primary/20 transition-colors [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-y-0 [&::-webkit-calendar-picker-indicator]:right-0 [&::-webkit-calendar-picker-indicator]:w-11 [&::-webkit-calendar-picker-indicator]:cursor-pointer";
const select =
  "h-[46px] w-full rounded-xl bg-hr-surface-container-low pr-11 pl-9 text-body-md text-hr-on-surface focus:bg-hr-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-hr-primary/20 transition-colors appearance-none cursor-pointer";

function Section({
  id,
  icon: Icon,
  tone,
  title,
  subtitle,
  aside,
  children,
}: {
  id: string;
  icon: LucideIcon;
  tone: string;
  title: string;
  subtitle: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-24 rounded-2xl bg-hr-surface-container-lowest p-8 shadow-sm"
    >
      <div className="mb-6 flex flex-col justify-between gap-3 rounded-xl bg-hr-surface-container-low/40 p-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className={`grid size-10 place-items-center rounded-xl ${tone}`}>
            <Icon size={24} />
          </div>
          <div>
            <h2 className="text-headline-sm text-hr-on-surface">{title}</h2>
            <p className="text-body-sm text-hr-on-surface-variant">{subtitle}</p>
          </div>
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  htmlFor,
  required,
  hint,
  error,
  icon: Icon,
  className = "",
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  hint?: string;
  error?: string;
  icon: LucideIcon;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label
        htmlFor={htmlFor}
        className={`flex items-center gap-1 text-label-lg ${error ? "text-hr-error" : "text-hr-on-surface"}`}
      >
        {label}
        {required && <span className="text-hr-error">*</span>}
      </label>
      <div className="relative">
        <Icon
          size={20}
          className={`pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 ${error ? "text-hr-error" : "text-hr-on-surface-variant"}`}
        />
        {children}
      </div>
      {error ? (
        <div
          role="alert"
          className="flex items-center gap-1.5 rounded-lg bg-hr-error-container/40 p-2 text-label-md text-hr-error"
        >
          <CircleAlert size={16} />
          <span>{error}</span>
        </div>
      ) : hint ? (
        <span className="text-label-sm text-hr-on-surface-variant">{hint}</span>
      ) : null}
    </div>
  );
}

const Chevron = () => (
  <ChevronDown
    size={20}
    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-hr-on-surface-variant"
  />
);

export function EmployeeForm() {
  const router = useRouter();
  const [f, setF] = useState<Form>(INITIAL);
  const [submitted, setSubmitted] = useState(false);

  // Dynamic state for Branches, Departments (with unified schedules) & Teams
  const branches = useBranchesStore();
  const managedDepartments = useDepartmentsStore();
  const [allTeams, setAllTeams] = useState<TeamItem[]>(TEAMS);

  useEffect(() => {
    hrApiFetch<{ items: ApiBranch[] }>("/branches")
      .then((res) => {
        if (Array.isArray(res.items) && res.items.length > 0) {
          saveBranches(res.items);
          setF((p) =>
            res.items.some((b) => b.id === p.branchId)
              ? p
              : { ...p, branchId: res.items[0].id },
          );
        }
      })
      .catch(() => {});
  }, []);

  const mergedDepartments = useMemo(() => {
    return managedDepartments.map((md) => ({
      id: md.id,
      name: md.nameAr,
      schedule: md,
    }));
  }, [managedDepartments]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) =>
    setF((p) => ({ ...p, [k]: v }));

  const teams = useMemo(
    () => allTeams.filter((t) => t.departmentId === f.departmentId),
    [allTeams, f.departmentId],
  );
  const team = teams.find((t) => t.id === f.teamId);
  const dept = mergedDepartments.find((d) => d.id === f.departmentId);
  const [onboardingEmail, setOnboardingEmail] =
    useState<EmployeeOnboardingEmailPayload | null>(null);
  const [copiedPass, setCopiedPass] = useState(false);
  const [customPermissions, setCustomPermissions] = useState<string[]>(() =>
    f.role === "ceo" || f.role === "admin"
      ? ["*"]
      : [
          "workspace.daily_report.view",
          "workspace.tasks.view",
          "workspace.advances.view",
          "workspace.leaves.view",
        ],
  );
  const [savingApi, setSavingApi] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [emailSentByServer, setEmailSentByServer] = useState(false);

  useEffect(() => {
    hrApiFetch<{ items: ApiDepartment[] }>("/departments")
      .then((res) => {
        if (Array.isArray(res.items)) saveDepartments(res.items);
      })
      .catch(() => {});
  }, []);

  const hours = useMemo(() => {
    const [a, b] = [f.workStart, f.workEnd].map((v) =>
      v ? Number(v.slice(0, 2)) * 60 + Number(v.slice(3, 5)) : NaN,
    );
    const m = b - a;
    return Number.isFinite(m) && m > 0 ? Math.round((m / 60) * 10) / 10 : null;
  }, [f.workStart, f.workEnd]);

  const errors: Partial<Record<keyof Form, string>> = {};
  if (f.fullName.trim().split(/\s+/).length < 2)
    errors.fullName = "أدخل الاسم الكامل (اسمان على الأقل).";
  if (!/^[A-Za-z][A-Za-z\s'-]*$/.test(f.firstNameEn.trim()))
    errors.firstNameEn = "أدخل الاسم الأول بالإنجليزية (حروف إنجليزية).";
  if (!/^[A-Za-z][A-Za-z\s'-]*$/.test(f.secondNameEn.trim()))
    errors.secondNameEn = "أدخل الاسم الثاني بالإنجليزية (حروف إنجليزية).";
  if (!/^[A-Za-z][A-Za-z\s'-]*$/.test(f.thirdNameEn.trim()))
    errors.thirdNameEn = "أدخل الاسم الثالث بالإنجليزية (حروف إنجليزية).";
  if (!/^\d{14}$/.test(f.nationalId))
    errors.nationalId = "أدخل الرقم القومي مكونًا من 14 رقمًا صحيحًا.";
  if (!f.branchId) errors.branchId = "اختر الفرع.";
  if (!/^\d{7,12}$/.test(f.phone))
    errors.phone = "أدخل رقم هاتف صحيح بالأرقام فقط.";
  if (!f.hireDate) errors.hireDate = "حدد تاريخ التعيين.";
  if (!f.jobTitle.trim()) errors.jobTitle = "أدخل المسمى الوظيفي.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email))
    errors.email = "صيغة البريد الإلكتروني غير صحيحة.";
  if (!f.departmentId) errors.departmentId = "اختر القسم.";
  if (
    f.isTeamLead &&
    f.leadAssignmentMode === "new_team" &&
    !f.managedTeamName.trim()
  )
    errors.managedTeamName = "أدخل اسم الفريق الذي سيقوده هذا الموظف.";
  if (hours === null)
    errors.workEnd = "وقت الانتهاء يجب أن يكون بعد وقت البدء.";
  if (!(Number(f.baseSalary.replace(/,/g, "")) > 0))
    errors.baseSalary = "أدخل راتبًا أكبر من صفر.";
  if (!f.effectiveDate) errors.effectiveDate = "حدد تاريخ سريان الراتب.";
  if (!f.role) errors.role = "اختر الدور داخل النظام.";
  const err = (k: keyof Form) => (submitted ? errors[k] : undefined);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setApiError(null);
    if (Object.keys(errors).length) {
      document
        .querySelector('[role="alert"]')
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setSavingApi(true);
    try {
      const res = await hrApiFetch<{
        temporaryPassword: string;
        emailDelivery: { sent: boolean; portalUrl?: string };
      }>("/employees", {
        method: "POST",
        body: JSON.stringify({
          fullName: f.fullName.trim(),
          firstNameEn: f.firstNameEn.trim(),
          secondNameEn: f.secondNameEn.trim(),
          thirdNameEn: f.thirdNameEn.trim(),
          email: f.email.trim(),
          branchId: f.branchId,
          departmentId: f.departmentId,
          roleId: f.role,
          workMode: f.workMode,
          isDepartmentLead: f.isTeamLead,
          sendOnboardingEmail: f.sendAppCredentialsEmail,
          permissions: customPermissions,
          bankAccountHolderName: f.bankAccountHolderName.trim(),
          bankName: f.bankName.trim(),
          bankAccountNumber: f.bankAccountNumber.trim(),
          bankIban: f.bankIban.replace(/\s+/g, "").toUpperCase(),
          bankSwiftCode: f.bankSwiftCode.replace(/\s+/g, "").toUpperCase(),
        }),
      });

      setEmailSentByServer(Boolean(res.emailDelivery?.sent));
      setOnboardingEmail({
        toEmail: f.email.trim(),
        employeeName: f.fullName.trim(),
        departmentName: dept?.name ?? f.departmentId,
        temporaryPassword:
          res.temporaryPassword || generateTemporaryPassword(),
        portalUrl: res.emailDelivery?.portalUrl || WEB_PORTAL_URL,
      });
      setCopiedPass(false);
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : "تعذر حفظ الموظف في قاعدة البيانات.",
      );
    } finally {
      setSavingApi(false);
    }
  }

  const steps = [
    ["section-basic", "البيانات الأساسية والفرع"],
    ["section-org", "الهيكل التنظيمي"],
    ["section-schedule", "مواعيد العمل"],
    ["section-salary", "المرتب والعقد"],
    ["section-access", "صلاحيات النظام"],
  ];

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <nav className="grid grid-cols-2 gap-2 rounded-xl bg-hr-surface-container-low/70 p-2.5 md:grid-cols-5">
        {steps.map(([id, label], i) => (
          <a
            key={id}
            href={`#${id}`}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-label-md text-hr-on-surface-variant transition-colors hover:bg-hr-surface-container-lowest hover:text-hr-primary"
          >
            <span className="grid size-5 place-items-center rounded-full bg-hr-surface-container-highest text-label-sm">
              {i + 1}
            </span>
            {label}
          </a>
        ))}
      </nav>

      {/* ================================================================= */}
      {/* القسم 1 – البيانات الأساسية (الاسم، الرقم القومي، الفرع، التواصل) */}
      {/* ================================================================= */}
      <Section
        id="section-basic"
        icon={User}
        tone="bg-hr-primary-fixed text-hr-primary"
        title="القسم 1 – البيانات الأساسية والفرع"
        subtitle="بيانات الموظف الشخصية، الرقم القومي، الفرع (القاهرة / دمياط)، وبيانات التواصل"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field
            label="الاسم الكامل بالعربية"
            htmlFor="fullName"
            required
            icon={User}
            className="md:col-span-2"
            error={err("fullName")}
            hint="يُحفظ الاسم الرباعي أو الثلاثي كما في بطاقة الرقم القومي."
          >
            <input
              id="fullName"
              className={input}
              value={f.fullName}
              onChange={(e) => set("fullName", e.target.value)}
              placeholder="مثال: سارة عبد الرحمن أحمد محمود"
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 md:col-span-2 md:grid-cols-3">
            <Field
              label="الاسم الأول بالإنجليزية (First Name)"
              htmlFor="firstNameEn"
              required
              icon={User}
              error={err("firstNameEn")}
            >
              <input
                id="firstNameEn"
                dir="ltr"
                className={input}
                value={f.firstNameEn}
                onChange={(e) => set("firstNameEn", e.target.value)}
                placeholder="Haithem"
              />
            </Field>
            <Field
              label="الاسم الثاني بالإنجليزية (Second Name)"
              htmlFor="secondNameEn"
              required
              icon={User}
              error={err("secondNameEn")}
            >
              <input
                id="secondNameEn"
                dir="ltr"
                className={input}
                value={f.secondNameEn}
                onChange={(e) => set("secondNameEn", e.target.value)}
                placeholder="Fouad"
              />
            </Field>
            <Field
              label="الاسم الثالث بالإنجليزية (Third Name)"
              htmlFor="thirdNameEn"
              required
              icon={User}
              error={err("thirdNameEn")}
            >
              <input
                id="thirdNameEn"
                dir="ltr"
                className={input}
                value={f.thirdNameEn}
                onChange={(e) => set("thirdNameEn", e.target.value)}
                placeholder="Abdallah"
              />
            </Field>
          </div>

          {/* خانة الرقم القومي (14 رقماً) */}
          <Field
            label="الرقم القومي (14 رقمًا)"
            htmlFor="nationalId"
            required
            icon={IdCard}
            error={err("nationalId")}
            hint={`عدد الأرقام المدخلة: ${f.nationalId.length} / 14 رقم`}
          >
            <input
              id="nationalId"
              dir="ltr"
              inputMode="numeric"
              maxLength={14}
              className={input + " text-right font-mono tracking-wider"}
              value={f.nationalId}
              onChange={(e) =>
                set("nationalId", e.target.value.replace(/\D/g, "").slice(0, 14))
              }
              placeholder="29901011234567"
            />
          </Field>

          {/* خانة اختيار الفرع: الفرع الرئيسي القاهرة / الفرع الثاني دمياط */}
          <Field
            label="الفرع التابع له الموظف"
            htmlFor="branchId"
            required
            icon={MapPin}
            error={err("branchId")}
            hint="حدد مقر عمل الموظف بين فرع القاهرة الرئيسي أو فرع دمياط."
          >
            <select
              id="branchId"
              className={select + " font-semibold"}
              value={f.branchId}
              onChange={(e) => set("branchId", e.target.value)}
            >
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.nameAr}
                </option>
              ))}
            </select>
            <Chevron />
          </Field>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="phone"
              className="flex items-center gap-1 text-label-lg text-hr-on-surface"
            >
              رقم الهاتف / واتساب<span className="text-hr-error">*</span>
            </label>
            <div className="flex gap-2">
              <div className="relative w-40 shrink-0">
                <select
                  aria-label="مفتاح الدولة"
                  className={select.replace("pr-11", "pr-3")}
                  value={f.countryCode}
                  onChange={(e) => set("countryCode", e.target.value)}
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <Chevron />
              </div>
              <div className="relative flex-1">
                <Phone
                  size={20}
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-hr-on-surface-variant"
                />
                <input
                  id="phone"
                  dir="ltr"
                  inputMode="numeric"
                  className={input + " text-right"}
                  value={f.phone}
                  onChange={(e) =>
                    set("phone", e.target.value.replace(/\D/g, ""))
                  }
                  placeholder="1012345678"
                />
              </div>
            </div>
            {err("phone") && (
              <div
                role="alert"
                className="flex items-center gap-1.5 rounded-lg bg-hr-error-container/40 p-2 text-label-md text-hr-error"
              >
                <CircleAlert size={16} />
                {errors.phone}
              </div>
            )}
          </div>

          <Field
            label="تاريخ التعيين / المباشرة"
            htmlFor="hireDate"
            required
            icon={CalendarDays}
            error={err("hireDate")}
          >
            <input
              id="hireDate"
              type="date"
              className={input}
              value={f.hireDate}
              onChange={(e) => set("hireDate", e.target.value)}
            />
          </Field>

          <Field
            label="المسمى الوظيفي"
            htmlFor="jobTitle"
            required
            icon={Briefcase}
            error={err("jobTitle")}
          >
            <input
              id="jobTitle"
              className={input}
              value={f.jobTitle}
              onChange={(e) => set("jobTitle", e.target.value)}
              placeholder="مثال: أخصائي دعم فني / قائد فريق برمجي"
            />
          </Field>

          <Field
            label="البريد الإلكتروني الرسمي"
            htmlFor="email"
            required
            icon={Mail}
            error={err("email")}
            hint="يُستخدم لتسجيل الدخول، ويجب ألا يكون مسجلًا لمستخدم آخر."
          >
            <input
              id="email"
              type="email"
              dir="ltr"
              className={
                input +
                " text-right" +
                (err("email")
                  ? " bg-hr-error-container/20 text-hr-error ring-2 ring-hr-error"
                  : "")
              }
              value={f.email}
              onChange={(e) => set("email", e.target.value)}
              placeholder="name@humanraising.com"
            />
          </Field>
        </div>
      </Section>

      {/* ================================================================= */}
      {/* القسم 2 – الهيكل التنظيمي (القسم وقائد القسم = قائد الفريق) */}
      {/* ================================================================= */}
      <Section
        id="section-org"
        icon={Building2}
        tone="bg-hr-secondary-container/30 text-hr-secondary"
        title="القسم 2 – الهيكل التنظيمي"
        subtitle="تحديد القسم (وقائد القسم هو نفسه قائد الفريق المباشر) مع ربط مواعيد الدوام الموحدة تلقائياً"
        aside={
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/admin/people/departments"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-hr-primary-fixed px-3.5 text-xs font-bold text-hr-primary hover:opacity-90"
            >
              <Building size={14} />
              <span>إدارة الأقسام</span>
            </a>
            <a
              href="/admin/people/transfers"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-hr-secondary-fixed px-3.5 text-xs font-bold text-hr-on-secondary-fixed hover:opacity-90"
            >
              <ArrowLeftRight size={14} />
              <span>نقل موظف</span>
            </a>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Field
            label="القسم"
            htmlFor="department"
            required
            icon={Building}
            error={err("departmentId")}
          >
            <select
              id="department"
              className={select}
              value={f.departmentId}
              onChange={(e) => {
                const nextDeptId = e.target.value;
                const matched = mergedDepartments.find((d) => d.id === nextDeptId);
                setF((prev) => ({
                  ...prev,
                  departmentId: nextDeptId,
                  teamId: "",
                  workStart: matched?.schedule?.shiftStartHHmm ?? prev.workStart,
                  workEnd: matched?.schedule?.shiftEndHHmm ?? prev.workEnd,
                }));
              }}
            >
              <option value="">اختر القسم</option>
              {mergedDepartments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <Chevron />
          </Field>

          <Field
            label="قائد القسم (قائد الفريق المباشر)"
            htmlFor="lead"
            icon={UserCheck}
            hint="قائد الفريق هو نفسه مسؤول القسم المحدد في صفحة الأقسام."
          >
            <input
              id="lead"
              readOnly
              value={
                f.isTeamLead
                  ? f.fullName.trim() || "الموظف الجديد (قائد القسم)"
                  : dept?.schedule?.managerName || team?.lead || "—"
              }
              className={
                input + " cursor-not-allowed bg-hr-surface-container-high pl-9"
              }
            />
            <Lock
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-hr-on-surface-variant"
            />
          </Field>

          <Field
            label="الفريق الفرعي (اختياري)"
            htmlFor="team"
            icon={Users}
            hint={
              f.departmentId && !teams.length
                ? "يتبع الموظف قائد القسم مباشرة."
                : undefined
            }
          >
            <select
              id="team"
              className={
                select + " disabled:cursor-not-allowed disabled:opacity-60"
              }
              disabled={!teams.length}
              value={f.teamId}
              onChange={(e) => set("teamId", e.target.value)}
            >
              <option value="">يتبع قائد القسم مباشرة</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <Chevron />
          </Field>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-hr-surface-container bg-hr-surface-container-low/60 p-4">
          <div className="flex items-center gap-3">
            <input
              id="isTeamLeadToggle"
              type="checkbox"
              checked={f.isTeamLead}
              onChange={(e) => set("isTeamLead", e.target.checked)}
              className="h-5 w-5 rounded accent-hr-primary"
            />
            <div>
              <label
                htmlFor="isTeamLeadToggle"
                className="cursor-pointer text-label-lg font-bold text-hr-on-surface"
              >
                تعيين هذا الموظف قائداً للقسم (وقائداً للفريق)
              </label>
              <p className="text-body-sm text-hr-on-surface-variant">
                عند التفعيل يصبح هذا الموظف هو المسؤول المباشر عن القسم وفريقه.
              </p>
            </div>
          </div>
          <Network size={20} className="text-hr-tertiary-container" />
        </div>
      </Section>

      {/* ================================================================= */}
      {/* القسم 3 – مواعيد العمل                                             */}
      {/* ================================================================= */}
      <Section
        id="section-schedule"
        icon={Clock}
        tone="bg-hr-tertiary-fixed text-hr-tertiary-container"
        title="القسم 3 – مواعيد العمل"
        subtitle="تحدد الموارد البشرية نمط العمل ووقت الحضور والانصراف لكل موظف"
      >
        <div className="mb-6 flex flex-col gap-2">
          <span className="text-label-lg text-hr-on-surface">نمط العمل</span>
          <div
            role="radiogroup"
            className="inline-flex w-full max-w-md rounded-2xl bg-hr-surface-container-low p-1.5"
          >
            {(
              [
                ["office", "مقر العمل / مكتبي", Building2],
                ["remote", "عن بُعد (Remote)", Laptop],
              ] as const
            ).map(([v, label, Icon]) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={f.workMode === v}
                onClick={() => set("workMode", v)}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-label-md transition-all ${f.workMode === v ? "bg-hr-primary-container font-bold text-hr-on-primary shadow-sm" : "text-hr-on-surface-variant hover:text-hr-on-surface"}`}
              >
                <Icon size={18} />
                {label}
              </button>
            ))}
          </div>
        </div>
        {f.workMode === "remote" && (
          <div className="mb-6 flex items-start gap-3 rounded-xl bg-hr-secondary-fixed/30 p-4">
            <Info size={22} className="mt-0.5 shrink-0 text-hr-secondary" />
            <p className="text-body-md text-hr-on-secondary-fixed">
              يُسجَّل حضور وانصراف الموظف عن بُعد من خلال النظام، مع تحقق إضافي
              عند الحاجة.
            </p>
          </div>
        )}
        {dept?.schedule ? (
          <div className="mb-4 flex items-center gap-2 rounded-xl bg-hr-primary-fixed/50 px-3.5 py-2.5 text-xs font-semibold text-hr-primary">
            <Clock size={16} className="shrink-0" />
            <span>
              تم ضبط مواعيد الحضور والانصراف تلقائياً وفق الجدول الموحد لقسم{" "}
              <strong>{dept.name}</strong> ({dept.schedule.shiftStartHHmm} –{" "}
              {dept.schedule.shiftEndHHmm} • حضور مبكر -
              {dept.schedule.earlyCheckInMinutes}د • سماح{" "}
              {dept.schedule.graceMinutes}د).
            </span>
          </div>
        ) : null}
        <div className="grid max-w-xl grid-cols-2 gap-3">
          <Field label="موعد بدء العمل" htmlFor="workStart" icon={Clock}>
            <input
              id="workStart"
              type="time"
              className={input + " text-center"}
              value={f.workStart}
              onChange={(e) => set("workStart", e.target.value)}
            />
          </Field>
          <Field
            label="موعد انتهاء العمل"
            htmlFor="workEnd"
            icon={Clock}
            error={err("workEnd")}
          >
            <input
              id="workEnd"
              type="time"
              className={input + " text-center"}
              value={f.workEnd}
              onChange={(e) => set("workEnd", e.target.value)}
            />
          </Field>
        </div>
        {hours !== null && (
          <p className="mt-2 text-label-sm text-hr-on-surface-variant">
            إجمالي ساعات اليوم: {hours} ساعة
          </p>
        )}
      </Section>

      {/* ================================================================= */}
      {/* القسم 4 – المرتب والعقد                                            */}
      {/* ================================================================= */}
      <Section
        id="section-salary"
        icon={Banknote}
        tone="bg-hr-tertiary-fixed text-hr-tertiary-container"
        title="القسم 4 – المرتب والعقد"
        subtitle="المبلغ والعملة وتاريخ السريان"
      >
        <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <Field
            label="الراتب الأساسي"
            htmlFor="baseSalary"
            required
            icon={Coins}
            error={err("baseSalary")}
          >
            <input
              id="baseSalary"
              inputMode="decimal"
              dir="ltr"
              className={input + " text-right font-bold"}
              value={f.baseSalary}
              onChange={(e) =>
                set("baseSalary", e.target.value.replace(/[^\d.,]/g, ""))
              }
              placeholder="0.00"
            />
          </Field>
          <Field
            label="عملة العقد والصرف"
            htmlFor="currency"
            required
            icon={Banknote}
            hint="تُقفل العملة طوال فترة سريان العقد."
          >
            <select
              id="currency"
              className={select}
              value={f.currency}
              onChange={(e) => set("currency", e.target.value)}
            >
              {CURRENCIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <Chevron />
          </Field>
          <Field
            label="تاريخ سريان الراتب"
            htmlFor="effectiveDate"
            required
            icon={CalendarDays}
            error={err("effectiveDate")}
          >
            <input
              id="effectiveDate"
              type="date"
              className={input}
              value={f.effectiveDate}
              onChange={(e) => set("effectiveDate", e.target.value)}
            />
          </Field>
        </div>
        <div className="mb-5 rounded-2xl border border-[color:var(--glass-border)] bg-hr-surface-container-low/50 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="grid size-9 place-items-center rounded-xl bg-hr-primary-fixed text-hr-primary">
                <Landmark size={18} />
              </div>
              <div>
                <h3 className="text-title-md font-bold text-hr-on-surface">
                  بيانات الحساب البنكي لتحويل الراتب
                </h3>
                <p className="text-body-sm text-hr-on-surface-variant">
                  تُستخدم لصرف الرواتب الشهرية والتحويلات البنكية للموظف
                </p>
              </div>
            </div>
            {f.bankAccountHolderName.trim() &&
            f.bankName.trim() &&
            f.bankAccountNumber.trim() &&
            f.bankIban.trim() &&
            f.bankSwiftCode.trim() ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-hr-tertiary-fixed px-3 py-1 text-label-sm font-bold text-hr-on-tertiary-fixed">
                <CheckCircle2 size={14} />
                مكتمل وجاهز للتحويل
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-hr-surface-container-high px-3 py-1 text-label-sm font-medium text-hr-on-surface-variant">
                اختياري (غير مكتمل)
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field
              label="اسم صاحب الحساب"
              htmlFor="bankAccountHolderName"
              icon={User}
            >
              <input
                id="bankAccountHolderName"
                className={input}
                value={f.bankAccountHolderName}
                onChange={(e) => set("bankAccountHolderName", e.target.value)}
                placeholder="مثال: أحمد محمد علي"
              />
            </Field>
            <Field label="اسم البنك" htmlFor="bankName" icon={Landmark}>
              <input
                id="bankName"
                className={input}
                value={f.bankName}
                onChange={(e) => set("bankName", e.target.value)}
                placeholder="مثال: البنك الأهلي المصري"
              />
            </Field>
            <Field
              label="رقم الحساب"
              htmlFor="bankAccountNumber"
              icon={CreditCard}
            >
              <input
                id="bankAccountNumber"
                dir="ltr"
                className={input + " text-right font-mono"}
                value={f.bankAccountNumber}
                onChange={(e) => set("bankAccountNumber", e.target.value)}
                placeholder="مثال: 4821 أو رقم الحساب الكامل"
              />
            </Field>
            <Field label="SWIFT Code" htmlFor="bankSwiftCode" icon={Globe}>
              <input
                id="bankSwiftCode"
                dir="ltr"
                className={input + " text-right font-mono uppercase"}
                value={f.bankSwiftCode}
                onChange={(e) =>
                  set("bankSwiftCode", e.target.value.toUpperCase())
                }
                placeholder="مثال: NBEGEGCX"
              />
            </Field>
            <Field
              label="IBAN"
              htmlFor="bankIban"
              icon={Hash}
              className="md:col-span-2"
            >
              <input
                id="bankIban"
                dir="ltr"
                className={input + " text-right font-mono uppercase"}
                value={f.bankIban}
                onChange={(e) => set("bankIban", e.target.value.toUpperCase())}
                placeholder="مثال: EG380003004810000000048219012"
              />
            </Field>
          </div>
        </div>

        <div className="mb-3 flex items-start gap-3 rounded-xl bg-hr-error-container/30 p-4">
          <TriangleAlert size={22} className="mt-0.5 shrink-0 text-hr-error" />
          <p className="text-body-sm text-hr-on-error-container">
            <b>تنبيه:</b> لا يوجد تحويل تلقائي بين العملات. يُصرف الراتب بعملة
            العقد فقط.
          </p>
        </div>
        <div className="flex items-start gap-3 rounded-xl bg-hr-surface-container-low p-4">
          <Lock size={22} className="mt-0.5 shrink-0 text-hr-primary" />
          <p className="text-body-sm text-hr-on-surface-variant">
            لا تُعدَّل العقود القديمة أبدًا. أي تغيير في الراتب لاحقًا يُنشئ
            نسخة جديدة بتاريخ سريان جديد، ويبقى السجل التاريخي كاملًا.
          </p>
        </div>
      </Section>

      {/* ================================================================= */}
      {/* القسم 5 – صلاحيات الدخول                                           */}
      {/* ================================================================= */}
      <Section
        id="section-access"
        icon={UserCog}
        tone="bg-hr-primary-fixed text-hr-primary"
        title="القسم 5 – صلاحيات الدخول"
        subtitle="دور الموظف داخل النظام وحالة حسابه"
      >
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Field
              label="الدور داخل النظام"
              htmlFor="role"
              required
              icon={UserCog}
              error={err("role")}
            >
              <select
                id="role"
                className={select}
                value={f.role}
                onChange={(e) => {
                  const nextRole = e.target.value;
                  set("role", nextRole);
                  setCustomPermissions(
                    nextRole === "ceo" || nextRole === "admin"
                      ? ["*"]
                      : [
                          "workspace.daily_report.view",
                          "workspace.tasks.view",
                          "workspace.advances.view",
                          "workspace.leaves.view",
                        ],
                  );
                }}
              >
                <option value="">اختر الدور</option>
                {ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
              <Chevron />
            </Field>
            <div className="mt-1 flex items-center gap-2 rounded-lg bg-hr-surface-container-low p-2.5">
              <Info size={18} className="shrink-0 text-hr-primary" />
              <span className="text-label-sm text-hr-on-surface-variant">
                دور الرئيس التنفيذي (CEO) غير متاح هنا، ويُعيَّن من الإدارة
                العليا فقط.
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-label-lg text-hr-on-surface">
              حالة الحساب
            </span>
            <div className="grid h-[46px] grid-cols-2 gap-2">
              {(
                [
                  [
                    "active",
                    "نشط",
                    "has-[:checked]:bg-hr-tertiary-fixed has-[:checked]:text-hr-on-tertiary-fixed",
                  ],
                  [
                    "inactive",
                    "غير نشط",
                    "has-[:checked]:bg-hr-error-container has-[:checked]:text-hr-on-error-container",
                  ],
                ] as const
              ).map(([v, label, cls]) => (
                <label
                  key={v}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-hr-surface-container-low p-2 text-label-md font-bold transition-all hover:bg-hr-surface-container ${cls}`}
                >
                  <input
                    type="radio"
                    name="status"
                    value={v}
                    checked={f.status === v}
                    onChange={() => set("status", v)}
                    className="size-4"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6">
          <EmployeePermissionsPicker
            roleId={f.role}
            departmentId={f.departmentId}
            value={customPermissions}
            onChange={setCustomPermissions}
          />
        </div>

        {/* إرسال بيانات الدخول للتطبيق عبر البريد الإلكتروني */}
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-hr-primary/20 bg-hr-primary-fixed/20 p-4">
          <input
            id="sendAppCredentialsEmail"
            type="checkbox"
            checked={f.sendAppCredentialsEmail}
            onChange={(e) => set("sendAppCredentialsEmail", e.target.checked)}
            className="mt-0.5 h-5 w-5 rounded accent-hr-primary"
          />
          <div>
            <label
              htmlFor="sendAppCredentialsEmail"
              className="flex cursor-pointer items-center gap-2 text-label-lg font-bold text-hr-on-surface"
            >
              <Send size={16} className="text-hr-primary" />
              <span>
                إنشاء كلمة مرور تلقائية وإرسال بيانات الدخول ورابط تطبيق الحضور
                للبريد الإلكتروني
              </span>
            </label>
            <p className="mt-1 text-body-sm text-hr-on-surface-variant">
              عند حفظ الموظف أو مسؤول القسم، يُنشئ النظام كلمة مرور مؤقتة ويرسلها
              على بريده الإلكتروني مع رابط تحميل تطبيق Android للحضور والانصراف.
            </p>
          </div>
        </div>
      </Section>

      {onboardingEmail ? (
        <div className="rounded-2xl border border-success/40 bg-success-soft p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 text-success">
              <CheckCircle2 size={22} className="shrink-0" />
              <div>
                <h3 className="text-base font-extrabold">
                  تم حفظ بيانات الموظف وتجهيز رسالة البريد الإلكتروني
                </h3>
                <p className="text-xs opacity-90">
                  تم توليد كلمة المرور المؤقتة ورابط بوابة الدخول وإعداد الإرسال إلى{" "}
                  <strong dir="ltr">{onboardingEmail.toEmail}</strong>
                </p>
              </div>
            </div>
            <span className="rounded-full bg-white/80 px-3 py-1 text-[11px] font-bold text-success">
              {emailSentByServer
                ? "تم إرسال البريد الإلكتروني فعلياً عبر SMTP"
                : "تم الحفظ في MongoDB (أضف SMTP_USER/PASS في backend/.env للإرسال)"}
            </span>
          </div>

          <div className="mt-4 grid gap-3 rounded-xl bg-hr-surface-container-lowest p-4 text-xs sm:grid-cols-3">
            <div>
              <span className="text-hr-on-surface-variant">البريد المرسل إليه:</span>
              <div className="mt-1 font-mono font-bold text-hr-on-surface" dir="ltr">
                {onboardingEmail.toEmail}
              </div>
            </div>
            <div>
              <span className="text-hr-on-surface-variant">
                كلمة المرور المؤقتة المولّدة:
              </span>
              <div className="mt-1 flex items-center gap-2">
                <code
                  dir="ltr"
                  className="rounded bg-hr-surface-container px-2 py-0.5 font-mono font-bold text-hr-primary"
                >
                  {onboardingEmail.temporaryPassword}
                </code>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(
                      onboardingEmail.temporaryPassword,
                    );
                    setCopiedPass(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-border-default px-2 py-0.5 text-[11px] font-bold text-hr-on-surface hover:bg-hr-surface-container cursor-pointer"
                >
                  <Copy size={12} />
                  <span>{copiedPass ? "تم النسخ" : "نسخ"}</span>
                </button>
              </div>
            </div>
            <div>
              <span className="text-hr-on-surface-variant">
                رابط بوابة دخول الموظفين:
              </span>
              <div className="mt-1 flex items-center gap-1.5 font-mono font-bold text-hr-secondary" dir="ltr">
                <span className="truncate">{onboardingEmail.portalUrl}</span>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {apiError ? (
        <div
          role="alert"
          className="rounded-2xl border border-danger/40 bg-danger-soft px-4 py-3 text-sm font-semibold text-danger"
        >
          {apiError}
        </div>
      ) : null}

      <div className="sticky bottom-4 z-30 flex items-center justify-end gap-2 rounded-2xl bg-hr-surface-container-lowest/95 p-4 shadow-xl backdrop-blur-md">
        <button
          type="button"
          onClick={() => router.back()}
          className="h-11 rounded-xl px-6 text-label-lg text-hr-on-surface-variant transition-all hover:bg-hr-surface-container hover:text-hr-on-surface"
        >
          إلغاء والعودة
        </button>
        <button
          type="submit"
          disabled={savingApi}
          className="flex h-11 items-center gap-2 rounded-xl bg-hr-primary px-8 text-label-lg font-semibold text-hr-on-primary shadow-sm transition-colors hover:bg-hr-primary/90 disabled:opacity-60 cursor-pointer"
        >
          <UserPlus size={18} strokeWidth={1.5} />
          {savingApi ? "جارٍ الحفظ..." : "حفظ الموظف"}
        </button>
      </div>

    </form>
  );
}
