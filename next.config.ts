import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      { source: "/admin/hr", destination: "/admin/people/dashboard", permanent: true },
      { source: "/admin/hr/dashboard", destination: "/admin/people/dashboard", permanent: true },
      { source: "/admin/dashbord/hr", destination: "/admin/people/dashboard", permanent: true },
      { source: "/admin/hr/employees", destination: "/admin/people/employees", permanent: true },
      { source: "/admin/hr/add-employees/new", destination: "/admin/people/employees/new", permanent: true },
      { source: "/admin/hr/employees/:id", destination: "/admin/people/employees/:id", permanent: true },
      { source: "/admin/hr/employees/:id/edit", destination: "/admin/people/employees/:id?modal=edit", permanent: true },
      { source: "/admin/hr/employees/:id/documents", destination: "/admin/people/employees/:id?modal=documents", permanent: true },
      { source: "/admin/hr/attendance", destination: "/admin/people/attendance", permanent: true },
      { source: "/admin/hr/leave-requests", destination: "/admin/people/leaves", permanent: true },
      { source: "/admin/dashbord/hr/leave-requests", destination: "/admin/people/leaves", permanent: true },
      { source: "/admin/hr/leave-policies", destination: "/admin/people/leaves?tab=policies", permanent: true },
      { source: "/admin/hr/payroll", destination: "/admin/people/payroll", permanent: true },
      { source: "/admin/hr/deductions-bonuses", destination: "/admin/people/payroll?tab=adjustments", permanent: true },
      { source: "/admin/hr/employee-evaluations", destination: "/admin/people/performance", permanent: true },
      { source: "/admin/hr/violations", destination: "/admin/people/performance?tab=violations", permanent: true },
      { source: "/admin/hr/tasks-daily-reports", destination: "/admin/people/tasks-reports", permanent: true },
      { source: "/admin/hr/teachers-hr", destination: "/admin/people/teacher-affairs", permanent: true },
      { source: "/admin/hr/advance-requests", destination: "/admin/people/advances", permanent: true },
    ];
  },
};

export default nextConfig;
