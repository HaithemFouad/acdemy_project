"use client";

import { useState, type ReactNode } from "react";
import {
  AccessProvider,
  DEFAULT_SHELL_ACCESS_CONTEXT,
} from "@/lib/rbac/permission-checker";
import { Breadcrumbs } from "./breadcrumbs";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

export function AdminShell({ children }: { children: ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <AccessProvider value={DEFAULT_SHELL_ACCESS_CONTEXT}>
      <div className="flex min-h-screen w-full bg-canvas text-text-primary">
        <Sidebar
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

          <main className="flex-1 px-4 py-6 lg:px-8">
            <div className="mx-auto w-full max-w-7xl space-y-6">
              <Breadcrumbs />
              {children}
            </div>
          </main>
        </div>
      </div>
    </AccessProvider>
  );
}
