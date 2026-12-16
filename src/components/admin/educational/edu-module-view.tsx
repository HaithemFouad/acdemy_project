"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  FolderOpen,
  Plus,
  Sparkles,
} from "lucide-react";
import {
  EduBadge,
  EduHeroHeader,
  EduModal,
  EduSearchBar,
  EduStatCard,
  EduToast,
} from "@/components/admin/educational/edu-ui";
import {
  EDU_INITIAL_ROWS,
  EDU_MODULES,
  type EduModuleKey,
  type EduModuleRow,
} from "@/app/admin/(panel)/educational/data";

export function EduModuleView({ moduleKey }: { moduleKey: EduModuleKey }) {
  const config = EDU_MODULES[moduleKey];

  const [rows, setRows] = useState<EduModuleRow[]>(
    () => EDU_INITIAL_ROWS[moduleKey] ?? [],
  );
  const [activeTab, setActiveTab] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRow, setSelectedRow] = useState<EduModuleRow | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Create form state
  const [formTitle, setFormTitle] = useState("");
  const [formCategory, setFormCategory] = useState(
    config.defaultCategoryOptions[0] ?? "",
  );
  const [formOwner, setFormOwner] = useState("");
  const [formDate, setFormDate] = useState("");
  const [formExtra1, setFormExtra1] = useState("");
  const [formStatus, setFormStatus] = useState(
    config.defaultStatusOptions[0]?.key ?? "active",
  );
  const [formNotes, setFormNotes] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((r) => {
      if (activeTab !== "all" && r.statusKey !== activeTab) return false;
      if (q) {
        const hay =
          `${r.code} ${r.primaryTitle} ${r.category} ${r.ownerName} ${r.extraCol1 ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, activeTab, searchQuery]);

  const stats = useMemo(() => {
    const total = rows.length;
    const completed = rows.filter(
      (r) => r.statusKey === "completed" || r.statusKey === "held",
    ).length;
    const pending = rows.filter(
      (r) =>
        r.statusKey.includes("pending") ||
        r.statusKey.includes("awaiting") ||
        r.statusKey === "draft" ||
        r.statusKey === "new",
    ).length;
    const active = Math.max(0, total - completed - pending);
    return { total, completed, pending, active };
  }, [rows]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      showToast("يرجى إدخال البيانات الأساسية أولاً.");
      return;
    }
    const statusOpt =
      config.defaultStatusOptions.find((s) => s.key === formStatus) ??
      config.defaultStatusOptions[0];
    const nextRow: EduModuleRow = {
      id: `edu-${Date.now()}`,
      code: `${config.key.slice(0, 3).toUpperCase()}-${String(rows.length + 1).padStart(3, "0")}`,
      primaryTitle: formTitle.trim(),
      category: formCategory,
      ownerName: formOwner.trim() || "غير محدد",
      dateLabel: formDate || new Date().toLocaleDateString("ar-EG"),
      extraCol1: formExtra1.trim() || "—",
      extraCol2: "—",
      statusKey: statusOpt.key,
      statusLabel: statusOpt.label,
      statusTone: statusOpt.tone,
      notes: formNotes.trim(),
    };
    setRows((prev) => [nextRow, ...prev]);
    setCreateOpen(false);
    setFormTitle("");
    setFormOwner("");
    setFormDate("");
    setFormExtra1("");
    setFormNotes("");
    showToast(`تمت إضافة السجل (${nextRow.code}) بنجاح.`);
  };

  const handleExport = () => {
    if (filteredRows.length === 0) {
      showToast("لا توجد سجلات للتصدير حاليًا.");
      return;
    }
    const headers = [
      config.columns.code,
      config.columns.primary,
      config.columns.category,
      config.columns.owner,
      config.columns.date,
      config.columns.status,
    ];
    const csvRows = filteredRows.map((r) => [
      r.code,
      r.primaryTitle,
      r.category,
      r.ownerName,
      r.dateLabel,
      r.statusLabel,
    ]);
    const csv = [headers, ...csvRows]
      .map((line) =>
        line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","),
      )
      .join("\n");
    const blob = new Blob([`\uFEFF${csv}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `educational-${config.key}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("تم تصدير السجلات بنجاح.");
  };

  return (
    <div className="flex w-full flex-col space-y-6">
      <EduHeroHeader
        badge={config.badge}
        title={config.title}
        subtitle={config.subtitle}
        actions={
          <>
            <button
              type="button"
              onClick={handleExport}
              className="btn-glass inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold"
            >
              <Download size={17} />
              <span>{config.exportLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold"
            >
              <Plus size={17} />
              <span>{config.createButtonLabel}</span>
            </button>
          </>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <EduStatCard
          label="إجمالي السجلات"
          value={stats.total}
          hint="الكل"
          icon={FolderOpen}
          tone="primary"
        />
        <EduStatCard
          label="نشط / قيد المتابعة"
          value={stats.active}
          hint="مفتوح"
          icon={Sparkles}
          tone="teal"
        />
        <EduStatCard
          label="بانتظار إجراء"
          value={stats.pending}
          hint="مراجعة"
          icon={Clock}
          tone="warning"
        />
        <EduStatCard
          label="مكتمل ومعتمد"
          value={stats.completed}
          hint="منجز"
          icon={CheckCircle2}
          tone="success"
        />
      </div>

      {/* Optional Track Cards (from Stitch designs) */}
      {config.tracks && config.tracks.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {config.tracks.map((track) => (
            <div
              key={track.title}
              className="glass-interactive flex flex-col justify-between p-5"
            >
              <div className="space-y-1.5">
                <EduBadge tone={track.tone}>{track.title}</EduBadge>
                <p className="pt-1 text-xs leading-relaxed text-text-secondary">
                  {track.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFormCategory(track.title);
                  setCreateOpen(true);
                }}
                className="mt-4 inline-flex w-fit items-center gap-1 text-xs font-bold text-[color:var(--accent-text)] hover:underline"
              >
                <Plus size={14} />
                <span>إضافة سجل في هذا المسار</span>
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {/* Tabs + Search */}
      <div className="space-y-3">
        <div className="glass flex items-center gap-2 overflow-x-auto p-2">
          {config.tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={
                  active
                    ? "chip-active shrink-0 whitespace-nowrap px-4 py-2 text-xs font-bold"
                    : "chip shrink-0 whitespace-nowrap px-4 py-2 text-xs font-semibold"
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <EduSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder={config.searchPlaceholder}
        />
      </div>

      {/* Data Table */}
      <div className="glass overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-right text-sm">
            <thead className="border-b border-[color:var(--glass-border)] bg-hr-surface-container-low/60 text-xs font-bold text-text-secondary">
              <tr>
                <th className="px-4 py-3.5">{config.columns.code}</th>
                <th className="px-4 py-3.5">{config.columns.primary}</th>
                <th className="px-4 py-3.5">{config.columns.category}</th>
                <th className="px-4 py-3.5">{config.columns.owner}</th>
                <th className="px-4 py-3.5">{config.columns.date}</th>
                {config.columns.extra1 ? (
                  <th className="px-4 py-3.5">{config.columns.extra1}</th>
                ) : null}
                <th className="px-4 py-3.5">{config.columns.status}</th>
                <th className="px-4 py-3.5 text-center">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--glass-border)]">
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={config.columns.extra1 ? 8 : 7}
                    className="px-6 py-12 text-center"
                  >
                    <div className="mx-auto flex max-w-md flex-col items-center gap-2">
                      <div className="grid size-12 place-items-center rounded-2xl bg-primary-soft text-[color:var(--accent-text)]">
                        <FileText size={22} />
                      </div>
                      <p className="text-sm font-bold text-text-primary">
                        لا توجد سجلات مسجلة حاليًا
                      </p>
                      <p className="text-xs text-text-secondary">
                        يمكنك إضافة سجل جديد من الزر أعلاه، وسيتم ربط هذا القسم
                        بقاعدة البيانات في الخطوة التالية.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr
                    key={row.id}
                    className="transition-colors hover:bg-hr-surface-container-low/40"
                  >
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-bold text-[color:var(--accent-text)]">
                      {row.code}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-text-primary">
                      {row.primaryTitle}
                    </td>
                    <td className="px-4 py-3.5 text-text-secondary">
                      {row.category}
                    </td>
                    <td className="px-4 py-3.5 text-text-secondary">
                      {row.ownerName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-text-muted">
                      {row.dateLabel}
                    </td>
                    {config.columns.extra1 ? (
                      <td className="px-4 py-3.5 text-text-secondary">
                        {row.extraCol1 || "—"}
                      </td>
                    ) : null}
                    <td className="px-4 py-3.5">
                      <EduBadge tone={row.statusTone}>
                        {row.statusLabel}
                      </EduBadge>
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => setSelectedRow(row)}
                        className="btn-glass inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold"
                      >
                        <Eye size={14} />
                        <span>عرض</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Modal */}
      <EduModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={config.createButtonLabel}
        subtitle={config.title}
        footer={
          <>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="btn-glass px-4 py-2 text-xs font-semibold"
            >
              إلغاء
            </button>
            <button
              type="submit"
              form={`create-form-${config.key}`}
              className="btn-primary px-5 py-2 text-xs font-bold"
            >
              حفظ السجل
            </button>
          </>
        }
      >
        <form
          id={`create-form-${config.key}`}
          onSubmit={handleCreate}
          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          <label className="flex flex-col gap-1 text-xs font-semibold text-text-secondary sm:col-span-2">
            <span>{config.columns.primary} *</span>
            <input
              required
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              className="field-glass px-3 text-sm text-text-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-text-secondary">
            <span>{config.columns.category}</span>
            <select
              value={formCategory}
              onChange={(e) => setFormCategory(e.target.value)}
              className="field-glass px-3 text-sm text-text-primary focus:outline-none"
            >
              {config.defaultCategoryOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-text-secondary">
            <span>{config.columns.owner}</span>
            <input
              value={formOwner}
              onChange={(e) => setFormOwner(e.target.value)}
              className="field-glass px-3 text-sm text-text-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-text-secondary">
            <span>{config.columns.date}</span>
            <input
              type="date"
              value={formDate}
              onChange={(e) => setFormDate(e.target.value)}
              className="field-glass px-3 text-sm text-text-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-text-secondary">
            <span>{config.columns.status}</span>
            <select
              value={formStatus}
              onChange={(e) => setFormStatus(e.target.value)}
              className="field-glass px-3 text-sm text-text-primary focus:outline-none"
            >
              {config.defaultStatusOptions.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
          {config.columns.extra1 ? (
            <label className="flex flex-col gap-1 text-xs font-semibold text-text-secondary sm:col-span-2">
              <span>{config.columns.extra1}</span>
              <input
                value={formExtra1}
                onChange={(e) => setFormExtra1(e.target.value)}
                className="field-glass px-3 text-sm text-text-primary focus:outline-none"
              />
            </label>
          ) : null}
          <label className="flex flex-col gap-1 text-xs font-semibold text-text-secondary sm:col-span-2">
            <span>ملاحظات إضافية</span>
            <textarea
              rows={3}
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
              className="glass rounded-xl p-3 text-sm text-text-primary focus:outline-none"
            />
          </label>
        </form>
      </EduModal>

      {/* Detail Modal */}
      <EduModal
        open={Boolean(selectedRow)}
        onClose={() => setSelectedRow(null)}
        title={selectedRow?.primaryTitle ?? ""}
        subtitle={selectedRow ? `${selectedRow.code} • ${selectedRow.category}` : ""}
        footer={
          <button
            type="button"
            onClick={() => setSelectedRow(null)}
            className="btn-primary px-5 py-2 text-xs font-bold"
          >
            إغلاق
          </button>
        }
      >
        {selectedRow ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-hr-surface-container-low p-3">
              <span className="block text-xs text-text-muted">
                {config.columns.owner}
              </span>
              <span className="text-sm font-bold text-text-primary">
                {selectedRow.ownerName}
              </span>
            </div>
            <div className="rounded-xl bg-hr-surface-container-low p-3">
              <span className="block text-xs text-text-muted">
                {config.columns.date}
              </span>
              <span className="text-sm font-bold text-text-primary">
                {selectedRow.dateLabel}
              </span>
            </div>
            <div className="rounded-xl bg-hr-surface-container-low p-3">
              <span className="block text-xs text-text-muted">الحالة</span>
              <div className="mt-1">
                <EduBadge tone={selectedRow.statusTone}>
                  {selectedRow.statusLabel}
                </EduBadge>
              </div>
            </div>
            {config.columns.extra1 ? (
              <div className="rounded-xl bg-hr-surface-container-low p-3">
                <span className="block text-xs text-text-muted">
                  {config.columns.extra1}
                </span>
                <span className="text-sm font-bold text-text-primary">
                  {selectedRow.extraCol1 || "—"}
                </span>
              </div>
            ) : null}
            {selectedRow.notes ? (
              <div className="rounded-xl bg-hr-surface-container-low p-3 sm:col-span-2">
                <span className="block text-xs text-text-muted">الملاحظات</span>
                <p className="mt-1 text-sm text-text-primary">
                  {selectedRow.notes}
                </p>
              </div>
            ) : null}
          </div>
        ) : null}
      </EduModal>

      <EduToast message={toast} />
    </div>
  );
}
