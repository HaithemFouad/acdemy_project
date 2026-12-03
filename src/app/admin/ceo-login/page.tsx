"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { activateCeoSession } from "@/services/ceo-session";
import "./ceo-login.css";

const API_BASE = "/api/backend";

const ROLES = [
  "القيادة التنفيذية (CEO)",
  "إدارة العمليات (Admin)",
  "الموارد البشرية (HR)",
  "الشؤون المالية (Accountant)",
  "الفريق التقني (Technical)",
  "خدمة العملاء (CS)",
  "قادة المسارات (Team Lead)",
  "المساعدون (Assist)",
];

const svgProps = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export default function CeoAcademyLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!email.trim() || !password) {
      setError("من فضلك أدخل البريد الإلكتروني وكلمة المرور.");
      return;
    }

    setError("");
    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        user?: { roleId?: string };
        message?: string;
      };

      if (!res.ok || !data.user) {
        setError(data.message ?? "البريد الإلكتروني أو كلمة المرور غير صحيحة.");
        setIsLoading(false);
        return;
      }

      if (data.user.roleId !== "ceo") {
        setError("هذا الحساب لا يملك صلاحيات CEO Academy.");
        setIsLoading(false);
        return;
      }

      activateCeoSession();
      setSuccess(true);
      setTimeout(() => {
        router.push("/admin/overview");
        router.refresh();
      }, 450);
    } catch {
      setError("تعذر الاتصال بخادم الباك إند (تأكد من تشغيل NestJS على المنفذ 4000).");
      setIsLoading(false);
    }
  }

  return (
    <div className="ceo-login-root">
      <div className="bg" aria-hidden="true">
        <div className="blob b1" />
        <div className="blob b2" />
        <div className="blob b3" />
        <div className="blob b4" />
        <div className="blob b5" />
        <div className="blob b6" />

        <div className="dots d1">
          {Array.from({ length: 12 }).map((_, i) => (
            <i key={i} />
          ))}
        </div>

        <div className="dots d2">
          {Array.from({ length: 25 }).map((_, i) => (
            <i key={i} />
          ))}
        </div>
      </div>

      <main className="page">
        <section className="card-col">
          <div className="card">
            <div className="card-head">
              <div className="avatar" aria-hidden="true">
                R
              </div>

              <div>
                <div className="t1">Human Raising Academy</div>
                <div className="t2">بوابة الإدارة التنفيذية — CEO Academy</div>
              </div>
            </div>

            <h1>تسجيل الدخول</h1>
            <p className="lead">
              أدخل بيانات القيادة التنفيذية للوصول الكامل إلى جميع الأقسام والفروع
            </p>

            <form onSubmit={handleSubmit} noValidate>
              <label htmlFor="u">البريد الإلكتروني</label>

              <div className="field">
                <svg width="26" height="26" viewBox="0 0 24 24" {...svgProps}>
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4.5 20c.8-3.6 3.9-5.5 7.5-5.5s6.7 1.9 7.5 5.5" />
                </svg>

                <input
                  id="u"
                  type="email"
                  placeholder="ceo@humanraising.com"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <label className="l2" htmlFor="p">
                كلمة المرور
              </label>

              <div className="field">
                <svg width="26" height="26" viewBox="0 0 24 24" {...svgProps}>
                  <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
                  <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
                  <circle cx="12" cy="15.5" r="1.2" fill="currentColor" />
                </svg>

                <input
                  id="p"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />

                <button
                  type="button"
                  className="eye"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={
                    showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"
                  }
                >
                  <svg width="26" height="26" viewBox="0 0 24 24" {...svgProps}>
                    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </button>
              </div>

              {error ? (
                <div className="err" role="alert">
                  {error}
                </div>
              ) : null}

              {success ? (
                <div className="ok-msg" role="status">
                  تم التحقق من صلاحيات CEO Academy — جارٍ تحويلك للوحة التحكم...
                </div>
              ) : null}

              <button className="btn" type="submit" disabled={isLoading}>
                <svg
                  width="26"
                  height="26"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#fff"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M20 12H4M10 6l-6 6 6 6" />
                </svg>

                {isLoading ? "جاري الدخول..." : "دخول"}
              </button>
            </form>

            <div className="note">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
              >
                <circle cx="12" cy="12" r="9.5" />
                <path d="M12 11v6M12 7.5v.01" />
              </svg>

              <span>
                هذه البوابة مخصصة للقيادة التنفيذية فقط، ويتم تسجيل جميع عمليات
                الدخول عبر جلسة HttpOnly آمنة.
              </span>
            </div>
          </div>
        </section>

        <section className="brand-col">
          <div className="pill">
            <b />
            بوابة الكادر الإداري والتشغيلي الموحدة
          </div>

          <div className="logo-wrap">
            <div className="logo-tile">
              <svg
                width="84"
                height="84"
                viewBox="0 0 84 84"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="g" x1="0" y1="1" x2="1" y2="0">
                    <stop offset="0" stopColor="#22c9f5" />
                    <stop offset="1" stopColor="#3b6cf6" />
                  </linearGradient>
                </defs>

                <path
                  d="M20 68V18h22c9 0 15 5 15 13 0 7-5 12-12 13l17 24H47L33 46h-5v22z M28 26v14h13c4 0 7-3 7-7s-3-7-7-7z"
                  fill="#fff"
                  fillRule="evenodd"
                />

                <path
                  d="M40 62c10-4 20-14 26-34"
                  stroke="url(#g)"
                  strokeWidth={5}
                  fill="none"
                  strokeLinecap="round"
                />

                <path d="M60 14l14 4-8 12z" fill="#2f7cf6" />
              </svg>
            </div>
          </div>

          <div className="brand-en">Human Raising Academy</div>
          <h2 className="brand-ar">بوابة القيادة التنفيذية</h2>
          <p className="brand-sub">
            منصة واحدة لإدارة الأكاديمية بكل أقسامها
          </p>

          <div className="sep" />

          <div className="roles-title">الصلاحيات المعتمدة للوصول:</div>

          <div className="roles">
            {ROLES.map((role) => (
              <span className="role" key={role}>
                {role}
              </span>
            ))}
          </div>

          <div className="foot">
            <div className="sep2" />

            <div className="ok">
              <i />
              <span>حالة الخادم: متصل</span>
            </div>

            <div className="cloud">
              مركز البيانات: سحابي آمن
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#1f8fe8"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 10a4 4 0 0 1 0 8z" />
                <path d="M12 11v6M9.5 14.5 12 17l2.5-2.5" />
              </svg>
            </div>
          </div>
        </section>

        <div className="copy">
          © Human Raising Academy، جميع الحقوق محفوظة 2026
        </div>
      </main>
    </div>
  );
}
