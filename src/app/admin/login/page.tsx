import { ThemeToggle } from "@/components/admin/theme-toggle";
import {
  EmployeeLoginProvider,
  EmployeeLoginShell,
} from "@/components/auth/employee-login-card";

export default function AdminLoginPage() {
  return (
    <div
      dir="rtl"
      className="relative grid min-h-screen place-items-center overflow-hidden px-4 py-8 text-text-primary sm:px-6"
    >
      {/* Background & Ambient Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-20"
        style={{ background: "var(--bg)" }}
      />
      <div
        aria-hidden="true"
        className="ambient-orb ambient-orb-purple -top-28 right-[8%] size-[480px]"
      />
      <div
        aria-hidden="true"
        className="ambient-orb ambient-orb-teal -bottom-36 left-[4%] size-[420px]"
      />

      <div className="fixed start-5 top-5 z-20">
        <ThemeToggle />
      </div>

      <EmployeeLoginProvider>
        <EmployeeLoginShell />
      </EmployeeLoginProvider>
    </div>
  );
}
