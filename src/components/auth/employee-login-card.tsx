"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Layers,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { saveBranches, useBranchesStore } from "@/services/branches-store";
import {
  saveDepartments,
  useDepartmentsStore,
} from "@/services/departments-store";
import {
  hrApiFetch,
  type ApiBranch,
  type ApiDepartment,
} from "@/services/hr-api";

interface BranchOption {
  id: string;
  nameAr: string;
  type: "physical" | "virtual";
}

interface DepartmentOption {
  id: string;
  branchId: string;
  nameAr: string;
  shiftStartHHmm: string;
  shiftEndHHmm: string;
}

interface EmployeeLoginState {
  step: 1 | 2;
  branches: BranchOption[];
  filteredDepartments: DepartmentOption[];
  branchId: string;
  departmentId: string;
  email: string;
  password: string;
  rememberMe: boolean;
  showPassword: boolean;
  isSubmitting: boolean;
  isBootstrapping: boolean;
  errorMessage: string | null;
  successMessage: string | null;
  forgotNotice: boolean;
  selectedBranch: BranchOption | null;
  selectedDepartment: DepartmentOption | null;
}

interface EmployeeLoginActions {
  selectBranch: (nextBranchId: string) => void;
  selectDepartment: (nextDepartmentId: string) => void;
  setEmail: (value: string) => void;
  setPassword: (value: string) => void;
  toggleRememberMe: () => void;
  toggleShowPassword: () => void;
  goToStep2: () => void;
  goToStep1: () => void;
  showForgotNotice: () => void;
  submit: (e: FormEvent<HTMLFormElement>) => Promise<void>;
}

interface EmployeeLoginContextValue {
  state: EmployeeLoginState;
  actions: EmployeeLoginActions;
}

const EmployeeLoginContext = createContext<EmployeeLoginContextValue | null>(
  null,
);

function useEmployeeLogin(): EmployeeLoginContextValue {
  const ctx = use(EmployeeLoginContext);
  if (!ctx) {
    throw new Error(
      "EmployeeLogin components must be used inside EmployeeLoginProvider",
    );
  }
  return ctx;
}

export function EmployeeLoginProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const storedBranches = useBranchesStore();
  const storedDepartments = useDepartmentsStore();

  const [step, setStep] = useState<1 | 2>(1);
  const [branchId, setBranchId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [forgotNotice, setForgotNotice] = useState(false);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      const [meResult, branchesResult, departmentsResult] =
        await Promise.allSettled([
          hrApiFetch<{ user?: { fullName?: string; dashboardRoute?: string } }>(
            "/auth/me",
          ),
          hrApiFetch<{ items: ApiBranch[] }>("/branches"),
          hrApiFetch<{ items: ApiDepartment[] }>("/departments"),
        ]);

      if (!active) return;

      if (
        branchesResult.status === "fulfilled" &&
        Array.isArray(branchesResult.value.items)
      ) {
        saveBranches(branchesResult.value.items);
      }
      if (
        departmentsResult.status === "fulfilled" &&
        Array.isArray(departmentsResult.value.items)
      ) {
        saveDepartments(departmentsResult.value.items);
      }

      if (meResult.status === "fulfilled" && meResult.value?.user) {
        const name = meResult.value.user.fullName ?? "";
        setSuccessMessage(
          name
            ? `جلستك نشطة يا ${name}، جارٍ الانتقال إلى مساحة عملك`
            : "جلستك نشطة، جارٍ الانتقال إلى مساحة عملك",
        );
        const target =
          meResult.value.user.dashboardRoute ||
          "/admin/workspace/daily-report";
        router.replace(target);
        return;
      }

      setIsBootstrapping(false);
    }

    void bootstrap();

    return () => {
      active = false;
    };
  }, [router]);

  const branches = useMemo<BranchOption[]>(
    () =>
      storedBranches.map((b) => ({
        id: b.id,
        nameAr: b.nameAr,
        type: b.type,
      })),
    [storedBranches],
  );

  const departments = useMemo<DepartmentOption[]>(
    () =>
      storedDepartments.map((d) => ({
        id: d.id,
        branchId: d.branchId,
        nameAr: d.nameAr,
        shiftStartHHmm: d.shiftStartHHmm,
        shiftEndHHmm: d.shiftEndHHmm,
      })),
    [storedDepartments],
  );

  const selectedBranch = useMemo(
    () => branches.find((b) => b.id === branchId) ?? null,
    [branches, branchId],
  );

  const filteredDepartments = useMemo(() => {
    if (!branchId) return [];
    const byBranch = departments.filter((d) => d.branchId === branchId);
    if (selectedBranch?.type === "virtual" || byBranch.length === 0) {
      return departments;
    }
    return byBranch;
  }, [departments, branchId, selectedBranch?.type]);

  const selectedDepartment = useMemo(
    () => filteredDepartments.find((d) => d.id === departmentId) ?? null,
    [filteredDepartments, departmentId],
  );

  const selectBranch = useCallback(
    (nextBranchId: string) => {
      setBranchId(nextBranchId);
      setErrorMessage(null);
      const nextBranch = branches.find((b) => b.id === nextBranchId);
      const byBranch = departments.filter((d) => d.branchId === nextBranchId);
      const available =
        nextBranch?.type === "virtual" || byBranch.length === 0
          ? departments
          : byBranch;
      const stillValid = available.some((d) => d.id === departmentId);
      if (!stillValid) {
        setDepartmentId("");
      }
    },
    [branches, departments, departmentId],
  );

  const selectDepartment = useCallback((nextDepartmentId: string) => {
    setDepartmentId(nextDepartmentId);
    setErrorMessage(null);
  }, []);

  const toggleRememberMe = useCallback(() => {
    setRememberMe((prev) => !prev);
  }, []);

  const toggleShowPassword = useCallback(() => {
    setShowPassword((prev) => !prev);
  }, []);

  const goToStep2 = useCallback(() => {
    setErrorMessage(null);
    if (!branchId) {
      setErrorMessage("يرجى اختيار الفرع التابع له أولاً");
      return;
    }
    if (!departmentId) {
      setErrorMessage("يرجى اختيار القسم التابع له أولاً");
      return;
    }
    setStep(2);
  }, [branchId, departmentId]);

  const goToStep1 = useCallback(() => {
    setErrorMessage(null);
    setForgotNotice(false);
    setStep(1);
  }, []);

  const showForgotNotice = useCallback(() => {
    setForgotNotice(true);
  }, []);

  const submit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setErrorMessage(null);
      setForgotNotice(false);

      if (!branchId || !departmentId) {
        setStep(1);
        setErrorMessage("يرجى اختيار الفرع والقسم أولاً");
        return;
      }

      if (!email.trim() || !password) {
        setErrorMessage(
          "يرجى إدخال البريد الإلكتروني أو كود الموظف وكلمة المرور",
        );
        return;
      }

      setIsSubmitting(true);
      try {
        let coords: { lat: number; lng: number } | null = null;
        if (typeof navigator !== "undefined" && "geolocation" in navigator) {
          coords = await new Promise<{ lat: number; lng: number } | null>(
            (resolve) => {
              navigator.geolocation.getCurrentPosition(
                (pos) =>
                  resolve({
                    lat: pos.coords.latitude,
                    lng: pos.coords.longitude,
                  }),
                () => resolve(null),
                { enableHighAccuracy: true, timeout: 6000, maximumAge: 30000 },
              );
            },
          );
        }

        const res = await fetch("/api/backend/auth/login", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: email.trim(),
            password,
            branchId,
            departmentId,
            ...(coords ? { lat: coords.lat, lng: coords.lng } : {}),
          }),
        });

        const data = (await res.json().catch(() => ({}))) as {
          user?: { fullName?: string; dashboardRoute?: string };
          message?: string | string[];
        };

        if (!res.ok || !data.user) {
          const msg = Array.isArray(data.message)
            ? data.message[0]
            : data.message;
          setErrorMessage(
            msg ?? "تعذر تسجيل الدخول، تأكد من البيانات والفرع والقسم",
          );
          setIsSubmitting(false);
          return;
        }

        const name = data.user.fullName ?? "";
        setSuccessMessage(
          name
            ? `تم التحقق بنجاح، مرحباً ${name}`
            : "تم التحقق من البيانات بنجاح، جارٍ الدخول",
        );
        const target =
          data.user.dashboardRoute || "/admin/workspace/daily-report";
        router.push(target);
        router.refresh();
      } catch {
        setErrorMessage("تعذر الاتصال بالخادم، يرجى المحاولة مرة أخرى");
        setIsSubmitting(false);
      }
    },
    [branchId, departmentId, email, password, router],
  );

  const value = useMemo<EmployeeLoginContextValue>(
    () => ({
      state: {
        step,
        branches,
        filteredDepartments,
        branchId,
        departmentId,
        email,
        password,
        rememberMe,
        showPassword,
        isSubmitting,
        isBootstrapping,
        errorMessage,
        successMessage,
        forgotNotice,
        selectedBranch,
        selectedDepartment,
      },
      actions: {
        selectBranch,
        selectDepartment,
        setEmail,
        setPassword,
        toggleRememberMe,
        toggleShowPassword,
        goToStep2,
        goToStep1,
        showForgotNotice,
        submit,
      },
    }),
    [
      step,
      branches,
      filteredDepartments,
      branchId,
      departmentId,
      email,
      password,
      rememberMe,
      showPassword,
      isSubmitting,
      isBootstrapping,
      errorMessage,
      successMessage,
      forgotNotice,
      selectedBranch,
      selectedDepartment,
      selectBranch,
      selectDepartment,
      toggleRememberMe,
      toggleShowPassword,
      goToStep2,
      goToStep1,
      showForgotNotice,
      submit,
    ],
  );

  return (
    <EmployeeLoginContext.Provider value={value}>
      {children}
    </EmployeeLoginContext.Provider>
  );
}

export function EmployeeLoginShell() {
  const { state, actions } = useEmployeeLogin();

  return (
    <main className="relative z-10 mx-auto flex w-full max-w-[1060px] flex-col overflow-hidden rounded-[26px] border border-[color:var(--glass-border)] bg-[image:var(--glass-fill)] p-3.5 shadow-[0_20px_60px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-[22px] backdrop-saturate-150 lg:min-h-[600px] lg:flex-row">
      {/* Form Side (Right in RTL) */}
      <section
        aria-label={
          state.step === 1 ? "تحقق من الفرع والقسم" : "تسجيل الدخول"
        }
        className="flex flex-1 flex-col justify-center px-5 py-7 sm:px-10 sm:py-8"
      >
        {/* Top 2-Step Progress Bars */}
        <div className="mb-4.5 flex gap-1.5" aria-hidden="true">
          <i className="h-1 flex-1 rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#2dd4bf]" />
          <i
            className={`h-1 flex-1 rounded-full transition-all duration-300 ${
              state.step === 2
                ? "bg-gradient-to-r from-[#8b5cf6] to-[#2dd4bf]"
                : "bg-white/14 html.light:bg-slate-900/12"
            }`}
          />
        </div>

        {/* Step Pill + Selected Branch/Dept Summary on Step 2 */}
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5">
          <span className="tag-teal">الخطوة {state.step} من 2</span>

          {state.step === 2 ? (
            <span className="flex items-center gap-2.5 text-[13px] text-text-secondary">
              <span>
                <bdi>{state.selectedBranch?.nameAr}</bdi> ·{" "}
                <bdi>{state.selectedDepartment?.nameAr}</bdi>
              </span>
              <button
                type="button"
                onClick={actions.goToStep1}
                className="cursor-pointer text-[13px] font-medium text-[color:var(--accent-text)] underline underline-offset-4 hover:opacity-85"
              >
                تغيير
              </button>
            </span>
          ) : null}
        </div>

        {state.step === 1 ? (
          <>
            <h1 className="mb-2 text-[28px] font-bold leading-snug tracking-normal text-text-primary sm:text-[30px]">
              تحقق من الفرع والقسم
            </h1>
            <p className="mb-6.5 text-sm leading-relaxed text-text-secondary">
              اختر الفرع والقسم التابع لهما حسابك قبل متابعة تسجيل الدخول
            </p>

            <div className="mb-6.5 flex flex-col gap-4.5">
              <div>
                <label
                  htmlFor="emp-login-branch"
                  className="mb-2 block text-sm font-semibold text-text-primary"
                >
                  الفرع
                </label>
                <div className="relative">
                  <Building2
                    size={18}
                    strokeWidth={1.6}
                    className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-text-muted"
                    aria-hidden="true"
                  />
                  <select
                    id="emp-login-branch"
                    value={state.branchId}
                    onChange={(e) => actions.selectBranch(e.target.value)}
                    disabled={state.isBootstrapping}
                    className="field-glass h-[52px] cursor-pointer ps-11 pe-10 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <option value="">اختر الفرع</option>
                    {state.branches.map((branch) => (
                      <option key={branch.id} value={branch.id}>
                        {branch.nameAr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="emp-login-department"
                  className="mb-2 block text-sm font-semibold text-text-primary"
                >
                  القسم
                </label>
                <div className="relative">
                  <Layers
                    size={18}
                    strokeWidth={1.6}
                    className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-text-muted"
                    aria-hidden="true"
                  />
                  <select
                    id="emp-login-department"
                    value={state.departmentId}
                    onChange={(e) => actions.selectDepartment(e.target.value)}
                    disabled={!state.branchId || state.isBootstrapping}
                    className="field-glass h-[52px] cursor-pointer ps-11 pe-10 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <option value="">
                      {state.branchId ? "اختر القسم" : "اختر الفرع أولاً"}
                    </option>
                    {state.filteredDepartments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.nameAr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {state.errorMessage ? (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-danger/35 bg-danger-soft px-4 py-3 text-sm text-danger"
              >
                <AlertCircle
                  size={18}
                  strokeWidth={1.6}
                  className="mt-0.5 shrink-0"
                />
                <span>{state.errorMessage}</span>
              </div>
            ) : null}

            <button
              type="button"
              onClick={actions.goToStep2}
              disabled={state.isBootstrapping}
              className="btn-primary h-[54px] w-full rounded-[14px] text-base font-bold"
            >
              <span>التالي</span>
              <ArrowLeft size={19} strokeWidth={1.8} />
            </button>

            <p className="mt-4.5 flex items-center gap-2 text-xs text-text-muted">
              <ShieldCheck size={15} strokeWidth={1.6} className="shrink-0" />
              <span>
                يتم التحقق من انتمائك للفرع والقسم تلقائياً بعد تسجيل الدخول
              </span>
            </p>

            {state.selectedDepartment ? (
              <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface-secondary/70 px-4 py-3 text-xs">
                <span className="flex items-center gap-2 text-text-secondary">
                  <Clock
                    size={15}
                    strokeWidth={1.6}
                    className="shrink-0 text-[color:var(--teal-text)]"
                    aria-hidden="true"
                  />
                  <span>موعد الحضور والانصراف للقسم</span>
                </span>
                <span
                  dir="ltr"
                  className="font-semibold tabular-nums text-[color:var(--teal-text)]"
                >
                  {state.selectedDepartment.shiftStartHHmm} –{" "}
                  {state.selectedDepartment.shiftEndHHmm}
                </span>
              </div>
            ) : null}
          </>
        ) : (
          <form onSubmit={actions.submit} noValidate>
            <h1 className="mb-2 text-[28px] font-bold leading-snug tracking-normal text-text-primary sm:text-[30px]">
              تسجيل الدخول
            </h1>
            <p className="mb-6.5 text-sm leading-relaxed text-text-secondary">
              أدخل بريدك الإلكتروني أو كود الموظف وكلمة المرور للدخول إلى لوحة
              الإدارة
            </p>

            <div className="mb-6.5 flex flex-col gap-4.5">
              <div>
                <label
                  htmlFor="emp-login-email"
                  className="mb-2 block text-sm font-semibold text-text-primary"
                >
                  البريد الإلكتروني أو كود الموظف
                </label>
                <div className="relative">
                  <Mail
                    size={18}
                    strokeWidth={1.6}
                    className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="emp-login-email"
                    type="text"
                    dir="ltr"
                    autoComplete="username"
                    value={state.email}
                    onChange={(e) => actions.setEmail(e.target.value)}
                    placeholder="name@humanraising.com أو EMP-1094"
                    className="field-glass h-[52px] pr-11 pl-4 text-right"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="emp-login-password"
                  className="mb-2 block text-sm font-semibold text-text-primary"
                >
                  كلمة المرور
                </label>
                <div className="relative">
                  <Lock
                    size={18}
                    strokeWidth={1.6}
                    className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="emp-login-password"
                    type={state.showPassword ? "text" : "password"}
                    dir="ltr"
                    autoComplete="current-password"
                    value={state.password}
                    onChange={(e) => actions.setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="field-glass h-[52px] pr-11 pl-11 text-right"
                  />
                  <button
                    type="button"
                    onClick={actions.toggleShowPassword}
                    aria-label={
                      state.showPassword
                        ? "إخفاء كلمة المرور"
                        : "إظهار كلمة المرور"
                    }
                    className="absolute end-3 top-1/2 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-surface-secondary hover:text-text-primary"
                  >
                    {state.showPassword ? (
                      <EyeOff size={18} strokeWidth={1.6} />
                    ) : (
                      <Eye size={18} strokeWidth={1.6} />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-[13px] text-text-secondary">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={state.rememberMe}
                    onChange={actions.toggleRememberMe}
                    className="size-4 accent-[#8b5cf6]"
                  />
                  <span>تذكرني</span>
                </label>
                <button
                  type="button"
                  onClick={actions.showForgotNotice}
                  className="cursor-pointer text-[13px] text-[color:var(--accent-text)] underline underline-offset-4 hover:opacity-85"
                >
                  نسيت كلمة المرور؟
                </button>
              </div>
            </div>

            {state.forgotNotice ? (
              <div
                role="status"
                className="mb-4 rounded-xl border border-primary-border bg-primary-soft px-4 py-2.5 text-xs text-text-primary"
              >
                لإعادة تعيين كلمة المرور، يرجى التواصل مع مسؤول الموارد البشرية
                في فرعك.
              </div>
            ) : null}

            {state.errorMessage ? (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-danger/35 bg-danger-soft px-4 py-3 text-sm text-danger"
              >
                <AlertCircle
                  size={18}
                  strokeWidth={1.6}
                  className="mt-0.5 shrink-0"
                />
                <span>{state.errorMessage}</span>
              </div>
            ) : null}

            {state.successMessage ? (
              <div
                role="status"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-success/35 bg-success-soft px-4 py-3 text-sm text-success"
              >
                <CheckCircle2
                  size={18}
                  strokeWidth={1.6}
                  className="mt-0.5 shrink-0"
                />
                <span>{state.successMessage}</span>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={state.isSubmitting}
              className="btn-primary h-[54px] w-full rounded-[14px] text-base font-bold disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogIn size={19} strokeWidth={1.8} />
              <span>
                {state.isSubmitting ? "جارٍ التحقق" : "تسجيل الدخول"}
              </span>
            </button>
          </form>
        )}
      </section>

      {/* Brand Artwork Panel (Left in RTL) */}
      <div
        aria-hidden="true"
        className="relative flex min-h-[260px] flex-1 flex-col justify-between overflow-hidden rounded-[18px] p-6.5 text-white lg:min-h-full"
        style={{
          background:
            "linear-gradient(180deg, #2a2160 0%, #5a43b8 55%, #8b6fe6 100%)",
        }}
      >
        <svg
          viewBox="0 0 400 600"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <defs>
            <linearGradient id="login-wave-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#4a3a99" />
              <stop offset="1" stopColor="#1e1650" />
            </linearGradient>
          </defs>
          <path
            d="M0 330C90 300 170 300 260 380S360 470 400 450V600H0z"
            fill="url(#login-wave-grad)"
            opacity="0.75"
          />
          <path
            d="M0 420C100 380 220 420 300 480S380 520 400 520V600H0z"
            fill="#150f3a"
          />
        </svg>

        <div className="relative flex items-center gap-3">
          <div className="relative size-12 shrink-0 overflow-hidden rounded-[14px] bg-white p-1.5 shadow-md">
            <Image
              src="/brand/logo.png"
              alt="شعار أكاديمية هيومان ريزينج"
              width={48}
              height={48}
              priority
              className="h-full w-full object-contain"
            />
          </div>
          <div className="leading-snug">
            <div className="text-[17px] font-extrabold">هيومان ريزينج</div>
            <div className="text-xs text-[#d9d2ff]">Human Raising Academy</div>
          </div>
        </div>

        <div className="relative pt-10 text-center">
          <div className="mb-4.5 text-2xl font-bold leading-relaxed">
            منصة الإدارة الموحدة
            <br />
            للأكاديمية
          </div>
          <div className="flex justify-center gap-1.5">
            <i
              className={`h-1 w-[34px] rounded-full transition-colors ${
                state.step === 1 ? "bg-white" : "bg-white/35"
              }`}
            />
            <i
              className={`h-1 w-[34px] rounded-full transition-colors ${
                state.step === 2 ? "bg-white" : "bg-white/35"
              }`}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
