"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ChevronLeft,
  FolderOpen,
  GraduationCap,
  Headset,
  LayoutDashboard,
  PanelRightClose,
  PanelRightOpen,
  Search,
  Settings,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { ADMIN_NAV_SECTIONS, type NavSection } from "@/lib/navigation/admin-nav";
import { hasPermission, useAccess } from "@/lib/rbac/permission-checker";
import { cn } from "@/lib/utils/cn";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { BrandLogo } from "./brand-logo";

const SECTION_ICONS: Record<NavSection["iconName"], typeof LayoutDashboard> = {
  "layout-dashboard": LayoutDashboard,
  "graduation-cap": GraduationCap,
  users: Users,
  wallet: Wallet,
  headset: Headset,
  "bar-chart-3": BarChart3,
  settings: Settings,
};

function findActiveSectionKey(pathname: string): string {
  for (const section of ADMIN_NAV_SECTIONS) {
    if (
      section.items.some(
        (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
      )
    ) {
      return section.key;
    }
  }
  return "overview";
}

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const activeSectionKey = useMemo(
    () => findActiveSectionKey(pathname),
    [pathname],
  );

  // 3-state desktop rail:
  // 1) railExpanded=false (76px icon rail)
  // 2) railExpanded=true (228px expanded rail)
  // 3) activePanelKey !== null (secondary contextual sub-panel open beside rail)
  const [railExpanded, setRailExpanded] = useState(true);
  const [activePanelKey, setActivePanelKey] = useState<string | null>(null);
  const [selectedSectionKey, setSelectedSectionKey] = useState<string>(
    activeSectionKey,
  );
  const [panelQuery, setPanelQuery] = useState("");

  const containerRef = useRef<HTMLDivElement>(null);
  const access = useAccess();

  const visibleSections = useMemo(() => {
    return ADMIN_NAV_SECTIONS.map((section) => {
      if (section.deferred) {
        return access.permissions.has("*") ? section : null;
      }
      const allowedItems = section.items.filter(
        (item) =>
          !item.requiredPermission ||
          hasPermission(access, item.requiredPermission),
      );
      if (allowedItems.length === 0) return null;
      return { ...section, items: allowedItems };
    }).filter((s): s is NavSection => s !== null);
  }, [access]);

  const primaryGroup = useMemo(
    () => visibleSections.filter((s) => s.key === "overview"),
    [visibleSections],
  );
  const operationalGroup = useMemo(
    () =>
      visibleSections.filter(
        (s) => !s.deferred && s.key !== "overview",
      ),
    [visibleSections],
  );
  const deferredGroup = useMemo(
    () => visibleSections.filter((s) => s.deferred),
    [visibleSections],
  );

  const selectedPanelSection = useMemo(
    () => visibleSections.find((s) => s.key === activePanelKey) ?? null,
    [visibleSections, activePanelKey],
  );

  const filteredPanelItems = useMemo(() => {
    if (!selectedPanelSection) return [];
    const q = panelQuery.trim().toLowerCase();
    if (!q) return selectedPanelSection.items;
    return selectedPanelSection.items.filter((item) =>
      item.label.toLowerCase().includes(q),
    );
  }, [selectedPanelSection, panelQuery]);

  // Close secondary sub-panel on Escape or outside click on desktop
  useEffect(() => {
    if (!activePanelKey) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActivePanelKey(null);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setActivePanelKey(null);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [activePanelKey]);

  const handleSelectSection = (section: NavSection) => {
    if (section.deferred) return;
    setSelectedSectionKey(section.key);
    if (section.key === "overview") {
      setActivePanelKey(null);
      setPanelQuery("");
      onCloseMobile();
      return;
    }
    setPanelQuery("");
    setActivePanelKey((prev) => (prev === section.key ? null : section.key));
  };

  const renderSectionButton = (section: NavSection) => {
    const Icon = SECTION_ICONS[section.iconName];
    const isPanelOpen = activePanelKey === section.key;
    const isHighlighted =
      isPanelOpen || (activePanelKey === null && selectedSectionKey === section.key);
    const isDirectLink = section.key === "overview";

    const baseClasses = cn(
      "group relative flex w-full items-center rounded-xl transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 cursor-pointer",
      railExpanded
        ? selectedPanelSection
          ? "justify-center p-2.5 sm:justify-between sm:gap-2.5 sm:px-3"
          : "justify-between gap-2.5 px-3 py-2.5"
        : "justify-center p-2.5",
      section.deferred
        ? "opacity-55 cursor-not-allowed text-text-muted"
        : isHighlighted
          ? "bg-[image:var(--accent)] text-white shadow-[0_8px_24px_-6px_rgba(124,77,255,0.55)]"
          : "text-text-secondary hover:bg-surface-muted hover:text-text-primary",
    );

    const content = (
      <>
        <span className="flex min-w-0 items-center gap-2.5">
          <Icon
            size={18}
            className={cn(
              "shrink-0 transition-colors",
              isHighlighted
                ? "text-text-on-accent"
                : section.deferred
                  ? "text-text-muted"
                  : "text-secondary group-hover:text-primary",
            )}
          />
          {railExpanded ? (
            <span
              className={cn(
                "truncate text-[13px] font-semibold",
                selectedPanelSection ? "hidden sm:inline" : "",
              )}
            >
              {section.label}
            </span>
          ) : null}
        </span>
        {railExpanded && !section.deferred && !isDirectLink ? (
          <ChevronLeft
            size={14}
            className={cn(
              "shrink-0 transition-transform duration-150",
              selectedPanelSection ? "hidden sm:inline-block" : "",
              isHighlighted ? "text-text-on-accent" : "text-text-muted",
              isPanelOpen ? "-translate-x-0.5" : "",
            )}
            aria-hidden="true"
          />
        ) : null}
      </>
    );

    if (isDirectLink) {
      return (
        <Link
          key={section.key}
          href={section.items[0].href}
          title={!railExpanded ? section.label : undefined}
          onClick={() => {
            setSelectedSectionKey(section.key);
            setActivePanelKey(null);
            onCloseMobile();
          }}
          className={baseClasses}
        >
          {content}
        </Link>
      );
    }

    return (
      <button
        key={section.key}
        type="button"
        disabled={section.deferred}
        title={!railExpanded ? section.label : undefined}
        aria-expanded={!section.deferred ? isPanelOpen : undefined}
        onClick={() => handleSelectSection(section)}
        className={baseClasses}
      >
        {content}
      </button>
    );
  };

  return (
    <>
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 bg-overlay backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      ) : null}

      <div
        ref={containerRef}
        className={cn(
          "fixed inset-y-0 start-0 z-50 flex shrink-0 transition-transform duration-200 lg:static lg:visible lg:translate-x-0",
          mobileOpen
            ? "visible translate-x-0"
            : "invisible translate-x-full lg:visible lg:translate-x-0",
        )}
      >
        {/* Primary Navigation Rail (State 1: 76px Icon Rail / State 2: 228px Expanded Rail) */}
        <aside
          aria-label="القائمة الرئيسية"
          className={cn(
            "glass flex h-full shrink-0 flex-col rounded-none transition-[width] duration-200 ease-out lg:m-4 lg:h-[calc(100vh-2rem)] lg:rounded-[24px]",
            selectedPanelSection
              ? railExpanded
                ? "w-[72px] sm:w-[228px]"
                : "w-[76px]"
              : railExpanded
                ? "w-[228px]"
                : "w-[76px]",
          )}
        >
          {/* Brand Header & Rail Collapse Toggle */}
          <div
            className={cn(
              "flex h-[72px] shrink-0 items-center border-b border-border-subtle",
              railExpanded ? "justify-between gap-2 px-4" : "justify-center px-2",
            )}
          >
              {selectedPanelSection ? (
              <>
                <span className="sm:hidden">
                  <BrandLogo iconOnly />
                </span>
                <span className="hidden sm:inline-flex">
                  <BrandLogo iconOnly={!railExpanded} />
                </span>
              </>
            ) : (
              <BrandLogo iconOnly={!railExpanded} />
            )}

            {railExpanded ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setRailExpanded(false)}
                  aria-label="طي الشريط الجانبي"
                  title="طي الشريط الجانبي إلى أيقونات"
                  className="hidden size-8 place-items-center rounded-lg text-text-secondary hover:bg-surface-muted hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 lg:grid cursor-pointer"
                >
                  <PanelRightClose size={16} />
                </button>
                <button
                  type="button"
                  aria-label="إغلاق القائمة"
                  onClick={onCloseMobile}
                  className="grid size-8 place-items-center rounded-lg text-text-secondary hover:bg-surface-muted hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 lg:hidden"
                >
                  <X size={18} />
                </button>
              </div>
            ) : null}
          </div>

          {/* Expand button when collapsed to Icon Rail */}
          {!railExpanded ? (
            <div className="flex justify-center border-b border-border-subtle py-2.5">
              <button
                type="button"
                onClick={() => setRailExpanded(true)}
                aria-label="توسيع الشريط الجانبي"
                title="توسيع الشريط الجانبي"
                className="grid size-9 place-items-center rounded-xl border border-border-default bg-surface-elevated text-text-secondary hover:border-primary-border hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 cursor-pointer"
              >
                <PanelRightOpen size={16} />
              </button>
            </div>
          ) : null}

          {/* Navigation Groups */}
          <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
            {/* Group 1: Overview */}
            <div className="space-y-1.5">
              {railExpanded ? (
                <div
                  className={cn(
                    "px-2.5 text-[11px] font-bold tracking-wide text-text-muted",
                    selectedPanelSection ? "hidden sm:block" : "",
                  )}
                >
                  نظرة عامة
                </div>
              ) : null}
              {primaryGroup.map(renderSectionButton)}
            </div>

            {/* Group 2: Core Operational Modules */}
            <div className="space-y-1.5">
              {railExpanded ? (
                <div
                  className={cn(
                    "px-2.5 text-[11px] font-bold tracking-wide text-text-muted",
                    selectedPanelSection ? "hidden sm:block" : "",
                  )}
                >
                  الوحدات التشغيلية
                </div>
              ) : (
                <div className="mx-2 border-t border-border-subtle" />
              )}
              {operationalGroup.map(renderSectionButton)}
            </div>

            {/* Group 3: Deferred Phase 5 */}
            <div className="space-y-1.5">
              {railExpanded ? (
                <div
                  className={cn(
                    "px-2.5 text-[11px] font-bold tracking-wide text-text-muted",
                    selectedPanelSection ? "hidden sm:block" : "",
                  )}
                >
                  المرحلة 5 (مؤجل)
                </div>
              ) : (
                <div className="mx-2 border-t border-border-subtle" />
              )}
              {deferredGroup.map(renderSectionButton)}
            </div>
          </nav>

          {/* Footer Phase Indicator */}
          <div className="border-t border-border-subtle p-3">
            {railExpanded ? (
              <div
                className={cn(
                  "flex items-center px-1 text-xs text-text-muted",
                  selectedPanelSection
                    ? "justify-center sm:justify-between"
                    : "justify-between",
                )}
              >
                <span
                  className={
                    selectedPanelSection ? "hidden sm:inline" : undefined
                  }
                >
                  المرحلة الحالية
                </span>
                <Badge variant="primary">Phase 0</Badge>
              </div>
            ) : (
              <div className="flex justify-center">
                <Badge variant="primary" className="px-1.5 text-[10px]">
                  P0
                </Badge>
              </div>
            )}
          </div>
        </aside>

        {/* State 3: Secondary Contextual Sub-Panel (Appears beside Rail when a module is selected) */}
        {selectedPanelSection ? (
          <section
            aria-label={`مسارات ${selectedPanelSection.label}`}
            className="glass-strong flex h-full w-[min(264px,calc(100vw-76px))] shrink-0 flex-col rounded-none lg:my-4 lg:h-[calc(100vh-2rem)] lg:rounded-[24px]"
          >
            {/* Sub-Panel Header */}
            <div className="flex h-[72px] shrink-0 items-center justify-between gap-2 border-b border-border-subtle px-4">
              <div className="min-w-0">
                <div className="truncate text-sm font-extrabold text-text-primary">
                  {selectedPanelSection.label}
                </div>
                <div className="text-[11px] text-text-muted">
                  {selectedPanelSection.items.length} مسارات متاحة في الخارطة
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActivePanelKey(null)}
                aria-label="إغلاق القائمة الفرعية"
                className="grid size-8 shrink-0 place-items-center rounded-lg text-text-secondary hover:bg-surface-muted hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Sub-Panel Search Filter (matches reference image) */}
            <div className="border-b border-border-subtle p-3">
              <Input
                type="search"
                value={panelQuery}
                onChange={(e) => setPanelQuery(e.target.value)}
                placeholder="بحث في المسارات..."
                startIcon={<Search size={14} />}
                aria-label="بحث في مسارات القسم"
                className="h-9 bg-surface text-xs"
              />
            </div>

            {/* Sub-Panel Route List */}
            <div className="flex-1 space-y-2 overflow-y-auto p-3">
              <div className="flex items-center justify-between px-2 py-1">
                <span className="flex items-center gap-1.5 text-xs font-bold text-text-secondary">
                  <FolderOpen size={14} className="text-secondary" />
                  <span>مسارات القسم</span>
                </span>
                <span className="rounded-md bg-surface-muted px-2 py-0.5 text-[11px] font-bold text-text-secondary">
                  {filteredPanelItems.length}
                </span>
              </div>

              {filteredPanelItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border-default p-4 text-center text-xs text-text-muted">
                  لا توجد مسارات مطابقة للبحث.
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredPanelItems.map((item) => {
                    const isItemActive =
                      pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);
                    const isImplemented =
                      item.href === "/admin/overview" ||
                      item.href.startsWith("/admin/people") ||
                      item.href.startsWith("/admin/workspace") ||
                      item.href.startsWith("/admin/finance") ||
                      item.href.startsWith("/admin/educational") ||
                      item.href === "/admin/customer-service/dashboard";

                    if (!isImplemented) {
                      return (
                        <div
                          key={item.key}
                          title="مجدول في مرحلة لاحقة"
                          className="flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-[13px] text-text-secondary transition-colors hover:bg-surface-muted/50"
                        >
                          <span className="truncate font-medium">
                            {item.label}
                          </span>
                          {item.phase ? (
                            <Badge variant="secondary" className="text-[10px]">
                              {item.phase}
                            </Badge>
                          ) : null}
                        </div>
                      );
                    }

                    return (
                      <Link
                        key={item.key}
                        href={item.href}
                        onClick={() => {
                          setActivePanelKey(null);
                          onCloseMobile();
                        }}
                        className={cn(
                          "flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
                          isItemActive
                            ? "border border-primary-border bg-primary-soft text-primary"
                            : "text-text-secondary hover:bg-surface-muted hover:text-text-primary",
                        )}
                      >
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}
