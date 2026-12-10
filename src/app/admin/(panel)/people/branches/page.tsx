"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  Compass,
  Edit3,
  Globe,
  MapPin,
  Plus,
  Trash2,
  Users,
  Wifi,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { saveBranches, useBranchesStore } from "@/services/branches-store";
import { hrApiFetch, type ApiBranch } from "@/services/hr-api";

export default function BranchesPage() {
  const branches = useBranchesStore();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [nameAr, setNameAr] = useState("");
  const [type, setType] = useState<"physical" | "virtual">("physical");
  const [lat, setLat] = useState("30.06896");
  const [lng, setLng] = useState("31.35229");
  const [radiusMeters, setRadiusMeters] = useState("150");
  const [timezone, setTimezone] = useState("Africa/Cairo");
  const [allowedIpsText, setAllowedIpsText] = useState("");
  const [capturingIp, setCapturingIp] = useState(false);
  const [mapsUrl, setMapsUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    hrApiFetch<{ items: ApiBranch[] }>("/branches")
      .then((res) => {
        if (active && Array.isArray(res.items) && res.items.length > 0) {
          saveBranches(res.items);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const physical = branches.filter((b) => b.type === "physical").length;
    const virtual = branches.filter((b) => b.type === "virtual").length;
    const totalEmployees = branches.reduce(
      (sum, b) => sum + (b.employeesCount ?? 0),
      0,
    );
    return { total: branches.length, physical, virtual, totalEmployees };
  }, [branches]);

  const resetForm = () => {
    setEditingId(null);
    setNameAr("");
    setType("physical");
    setLat("30.06896");
    setLng("31.35229");
    setRadiusMeters("150");
    setTimezone("Africa/Cairo");
    setAllowedIpsText("");
    setMapsUrl("");
    setError(null);
  };

  const handleEdit = (branch: ApiBranch) => {
    setEditingId(branch.id);
    setNameAr(branch.nameAr);
    setType(branch.type);
    setLat(String(branch.lat));
    setLng(String(branch.lng));
    setRadiusMeters(String(branch.radiusMeters));
    setTimezone(branch.timezone || "Africa/Cairo");
    setAllowedIpsText((branch.allowedIps ?? []).join(", "));
    setMapsUrl("");
    setError(null);
    setNotice(null);
  };

  const handleMapsUrlChange = (url: string) => {
    setMapsUrl(url);
    const match =
      url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) ||
      url.match(/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/) ||
      url.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
    if (match) {
      setLat(match[1]);
      setLng(match[2]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!nameAr.trim()) {
      setError("أدخل اسم الفرع");
      return;
    }

    const parsedLat = Number(lat);
    const parsedLng = Number(lng);
    const parsedRadius = type === "virtual" ? 0 : Number(radiusMeters);

    if (
      Number.isNaN(parsedLat) ||
      parsedLat < -90 ||
      parsedLat > 90 ||
      Number.isNaN(parsedLng) ||
      parsedLng < -180 ||
      parsedLng > 180
    ) {
      setError("إحداثيات خط العرض أو الطول غير صالحة");
      return;
    }

    if (Number.isNaN(parsedRadius) || parsedRadius < 0 || parsedRadius > 5000) {
      setError("نصف القطر المسموح يجب أن يكون بين 0 و 5000 متر");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        nameAr: nameAr.trim(),
        type,
        lat: parsedLat,
        lng: parsedLng,
        radiusMeters: parsedRadius,
        timezone: timezone.trim() || "Africa/Cairo",
        allowedIps: allowedIpsText
          .split(/[\s,]+/)
          .map((s) => s.trim())
          .filter(Boolean),
      };

      const res = editingId
        ? await hrApiFetch<{ branch: ApiBranch }>(`/branches/${editingId}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
          })
        : await hrApiFetch<{ branch: ApiBranch }>("/branches", {
            method: "POST",
            body: JSON.stringify(payload),
          });

      const updated = editingId
        ? branches.map((b) => (b.id === editingId ? res.branch : b))
        : [...branches, res.branch];

      saveBranches(updated);
      setNotice(
        editingId
          ? `تم تحديث بيانات «${res.branch.nameAr}» وحفظها`
          : `تمت إضافة «${res.branch.nameAr}» ويمكن الآن إسناد الأقسام والموظفين إليه`,
      );
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر حفظ بيانات الفرع");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (branch: ApiBranch) => {
    setError(null);
    setNotice(null);
    try {
      await hrApiFetch(`/branches/${branch.id}`, { method: "DELETE" });
      saveBranches(branches.filter((b) => b.id !== branch.id));
      if (editingId === branch.id) resetForm();
      setNotice(`تم حذف «${branch.nameAr}»`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر حذف الفرع");
    }
  };

  const previewRadius = Math.max(
    24,
    Math.min(68, Math.round((Number(radiusMeters) || 150) / 8)),
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border-subtle bg-hr-surface-container-lowest p-6 lg:flex-row lg:items-center">
        <div className="flex items-start gap-3">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-hr-surface-container text-hr-on-surface">
            <MapPin size={18} strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-hr-on-surface">
              إدارة الفروع والمواقع الجغرافية
            </h1>
            <p className="mt-1 text-sm text-hr-on-surface-variant">
              تحديد إحداثيات GPS ونطاق التحقق المسموح لكل فرع لربط الأقسام والموظفين وعمليات النقل
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/people/departments"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border-default bg-hr-surface-container-low px-4 text-xs font-medium text-hr-on-surface hover:bg-hr-surface-container"
          >
            <Building2 size={16} strokeWidth={1.5} />
            <span>الأقسام والمواعيد</span>
          </Link>
          <Link
            href="/admin/people/employees/new"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border-default bg-hr-surface-container-low px-4 text-xs font-medium text-hr-on-surface hover:bg-hr-surface-container"
          >
            <Users size={16} strokeWidth={1.5} />
            <span>إضافة موظف</span>
          </Link>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-border-subtle bg-hr-surface-container-lowest p-5">
          <div className="text-xs text-hr-on-surface-variant">إجمالي الفروع</div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-hr-on-surface">
            {stats.total}
          </div>
        </div>
        <div className="rounded-2xl border border-border-subtle bg-hr-surface-container-lowest p-5">
          <div className="text-xs text-hr-on-surface-variant">مقار فعلية (GPS)</div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-hr-on-surface">
            {stats.physical}
          </div>
        </div>
        <div className="rounded-2xl border border-border-subtle bg-hr-surface-container-lowest p-5">
          <div className="text-xs text-hr-on-surface-variant">فروع افتراضية</div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-hr-on-surface">
            {stats.virtual}
          </div>
        </div>
        <div className="rounded-2xl border border-border-subtle bg-hr-surface-container-lowest p-5">
          <div className="text-xs text-hr-on-surface-variant">الموظفون المرتبطون</div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-hr-on-surface">
            {stats.totalEmployees}
          </div>
        </div>
      </div>

      {notice ? (
        <div className="flex items-center gap-2 rounded-xl border border-border-subtle bg-hr-surface-container-lowest px-4 py-3 text-sm font-medium text-hr-success">
          <CheckCircle2 size={18} strokeWidth={1.5} className="shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Form Column */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-border-subtle bg-hr-surface-container-lowest p-6 lg:col-span-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-hr-on-surface">
              {editingId ? "تعديل بيانات الفرع" : "إضافة فرع جديد"}
            </h2>
            {editingId ? (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-medium text-hr-primary hover:underline cursor-pointer"
              >
                إلغاء التعديل
              </button>
            ) : null}
          </div>

          {/* Spatial Geofence Preview Moment */}
          <div className="flex items-center justify-between gap-4 rounded-xl border border-border-subtle bg-hr-surface-container-low p-4">
            <div className="space-y-1">
              <div className="text-xs font-medium text-hr-on-surface-variant">
                معاينة النطاق الجغرافي
              </div>
              <div className="text-sm font-semibold text-hr-on-surface">
                {type === "virtual"
                  ? "بدون تقييد جغرافي (عن بُعد)"
                  : `نطاق ${radiusMeters || "0"} متر`}
              </div>
              <div className="text-xs text-hr-on-surface-variant">
                <bdi dir="ltr" className="tabular-nums">
                  {lat}, {lng}
                </bdi>
              </div>
            </div>

            <svg
              width="84"
              height="84"
              viewBox="0 0 84 84"
              className="shrink-0 text-hr-primary"
              aria-hidden="true"
            >
              <circle
                cx="42"
                cy="42"
                r="38"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.14"
                strokeWidth="1"
              />
              <circle
                cx="42"
                cy="42"
                r={type === "virtual" ? 18 : previewRadius / 2}
                fill="currentColor"
                fillOpacity={type === "virtual" ? "0.04" : "0.10"}
                stroke="currentColor"
                strokeOpacity={type === "virtual" ? "0.3" : "0.75"}
                strokeWidth="1.5"
                strokeDasharray={type === "virtual" ? "4 3" : undefined}
              />
              <circle cx="42" cy="42" r="3.5" fill="currentColor" />
            </svg>
          </div>

          <label className="block space-y-1.5 text-xs font-medium text-hr-on-surface-variant">
            <span>اسم الفرع</span>
            <input
              type="text"
              value={nameAr}
              onChange={(e) => setNameAr(e.target.value)}
              placeholder="مثال: فرع الإسكندرية (سموحة)"
              className="h-10 w-full rounded-xl border border-border-default bg-hr-surface-container-low px-3 text-sm text-hr-on-surface outline-none focus:border-hr-primary"
              required
            />
          </label>

          <label className="block space-y-1.5 text-xs font-medium text-hr-on-surface-variant">
            <span>رابط خرائط Google (لاستخراج الإحداثيات تلقائياً)</span>
            <input
              type="text"
              value={mapsUrl}
              onChange={(e) => handleMapsUrlChange(e.target.value)}
              placeholder="https://www.google.com/maps/@30.06896,31.35229,17z"
              dir="ltr"
              className="h-10 w-full rounded-xl border border-border-default bg-hr-surface-container-low px-3 text-end text-xs text-hr-on-surface outline-none focus:border-hr-primary"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5 text-xs font-medium text-hr-on-surface-variant">
              <span>نوع الموقع</span>
              <select
                value={type}
                onChange={(e) =>
                  setType(e.target.value as "physical" | "virtual")
                }
                className="h-10 w-full rounded-xl border border-border-default bg-hr-surface-container-low px-3 text-sm text-hr-on-surface"
              >
                <option value="physical">مقر فعلي (GPS)</option>
                <option value="virtual">افتراضي (عن بُعد)</option>
              </select>
            </label>

            <label className="block space-y-1.5 text-xs font-medium text-hr-on-surface-variant">
              <span>نصف القطر المسموح (متر)</span>
              <input
                type="number"
                min={0}
                max={5000}
                value={radiusMeters}
                disabled={type === "virtual"}
                onChange={(e) => setRadiusMeters(e.target.value)}
                dir="ltr"
                className="h-10 w-full rounded-xl border border-border-default bg-hr-surface-container-low px-3 text-end text-sm tabular-nums text-hr-on-surface disabled:opacity-50"
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5 text-xs font-medium text-hr-on-surface-variant">
              <span>خط العرض (Latitude)</span>
              <input
                type="text"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                dir="ltr"
                className="h-10 w-full rounded-xl border border-border-default bg-hr-surface-container-low px-3 text-end text-sm tabular-nums text-hr-on-surface"
              />
            </label>
            <label className="block space-y-1.5 text-xs font-medium text-hr-on-surface-variant">
              <span>خط الطول (Longitude)</span>
              <input
                type="text"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                dir="ltr"
                className="h-10 w-full rounded-xl border border-border-default bg-hr-surface-container-low px-3 text-end text-sm tabular-nums text-hr-on-surface"
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-xs font-medium text-hr-on-surface-variant">
            <span>المنطقة الزمنية</span>
            <input
              type="text"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              dir="ltr"
              className="h-10 w-full rounded-xl border border-border-default bg-hr-surface-container-low px-3 text-end text-sm text-hr-on-surface"
            />
          </label>

          {type === "physical" ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-hr-on-surface-variant">
                  عناوين IP شبكة المكتب (لأجهزة اللابتوب)
                </label>
                <button
                  type="button"
                  disabled={capturingIp}
                  onClick={async () => {
                    setCapturingIp(true);
                    setError(null);
                    try {
                      const res = await hrApiFetch<{ ip: string }>("/branches/my-ip");
                      if (res.ip) {
                        const existing = allowedIpsText
                          .split(/[\s,]+/)
                          .map((s) => s.trim())
                          .filter(Boolean);
                        if (!existing.includes(res.ip)) {
                          setAllowedIpsText([...existing, res.ip].join(", "));
                        }
                      }
                    } catch {
                      setError("تعذر قراءة IP الشبكة الحالية");
                    } finally {
                      setCapturingIp(false);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-hr-primary/10 px-2.5 py-1 text-[11px] font-semibold text-hr-primary hover:bg-hr-primary/15 cursor-pointer disabled:opacity-50"
                >
                  <Wifi size={12} />
                  <span>
                    {capturingIp ? "جارٍ الالتقاط..." : "التقاط IP الشبكة الحالية"}
                  </span>
                </button>
              </div>
              <input
                type="text"
                value={allowedIpsText}
                onChange={(e) => setAllowedIpsText(e.target.value)}
                placeholder="مثال: 197.55.120.42"
                dir="ltr"
                className="h-10 w-full rounded-xl border border-border-default bg-hr-surface-container-low px-3 text-end text-sm text-hr-on-surface"
              />
              <p className="text-[11px] text-hr-on-surface-variant">
                عند تحديد IP شبكة الفرع، يُسمح لموظفي المقر بتسجيل الدخول فقط من داخل هذه الشبكة.
              </p>
            </div>
          ) : null}

          {error ? (
            <div className="rounded-xl bg-hr-error-container px-3 py-2.5 text-xs font-medium text-hr-error">
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={saving}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-hr-primary text-sm font-medium text-hr-on-primary transition-colors hover:bg-hr-primary/90 disabled:opacity-60 cursor-pointer"
          >
            <Plus size={16} strokeWidth={1.5} />
            <span>
              {saving
                ? "جارٍ الحفظ"
                : editingId
                  ? "حفظ تعديلات الفرع"
                  : "إضافة الفرع إلى النظام"}
            </span>
          </button>
        </form>

        {/* Directory Column */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-hr-on-surface">
              الفروع المعتمدة (<span className="tabular-nums">{branches.length}</span>)
            </h2>
            <span className="text-xs text-hr-on-surface-variant">
              متاحة تلقائياً في الأقسام والموظفين والنقل
            </span>
          </div>

          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-28 w-full rounded-2xl" />
              <Skeleton className="h-28 w-full rounded-2xl" />
            </div>
          ) : (
            <div className="grid gap-4">
              {branches.map((b) => (
                <div
                  key={b.id}
                  className="rounded-2xl border border-border-subtle bg-hr-surface-container-lowest p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-block size-2 rounded-full ${
                            b.type === "physical"
                              ? "bg-hr-success"
                              : "bg-hr-on-surface-variant/50"
                          }`}
                        />
                        <h3 className="text-base font-semibold text-hr-on-surface">
                          <bdi>{b.nameAr}</bdi>
                        </h3>
                      </div>
                      <div className="text-xs text-hr-on-surface-variant">
                        <bdi dir="ltr">{b.branchId}</bdi>
                        {" • "}
                        <bdi dir="ltr">{b.timezone}</bdi>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleEdit(b)}
                        className="inline-flex size-8 items-center justify-center rounded-lg border border-border-default text-hr-on-surface-variant hover:text-hr-on-surface cursor-pointer"
                        aria-label={`تعديل ${b.nameAr}`}
                      >
                        <Edit3 size={16} strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(b)}
                        className="inline-flex size-8 items-center justify-center rounded-lg border border-border-default text-hr-on-surface-variant hover:border-hr-error/40 hover:text-hr-error cursor-pointer"
                        aria-label={`حذف ${b.nameAr}`}
                      >
                        <Trash2 size={16} strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
                    <div className="flex items-center gap-2 rounded-xl bg-hr-surface-container-low px-3 py-2.5">
                      {b.type === "virtual" ? (
                        <Globe
                          size={16}
                          strokeWidth={1.5}
                          className="shrink-0 text-hr-on-surface-variant"
                        />
                      ) : (
                        <Compass
                          size={16}
                          strokeWidth={1.5}
                          className="shrink-0 text-hr-on-surface-variant"
                        />
                      )}
                      <div>
                        <div className="text-hr-on-surface-variant">النطاق</div>
                        <div className="font-medium tabular-nums text-hr-on-surface">
                          {b.type === "virtual"
                            ? "افتراضي (عن بُعد)"
                            : `${b.radiusMeters} متر`}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 rounded-xl bg-hr-surface-container-low px-3 py-2.5">
                      <MapPin
                        size={16}
                        strokeWidth={1.5}
                        className="shrink-0 text-hr-on-surface-variant"
                      />
                      <div>
                        <div className="text-hr-on-surface-variant">الإحداثيات</div>
                        <div className="font-medium tabular-nums text-hr-on-surface">
                          <bdi dir="ltr">
                            {b.lat.toFixed(4)}, {b.lng.toFixed(4)}
                          </bdi>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 rounded-xl bg-hr-surface-container-low px-3 py-2.5">
                      <Users
                        size={16}
                        strokeWidth={1.5}
                        className="shrink-0 text-hr-on-surface-variant"
                      />
                      <div>
                        <div className="text-hr-on-surface-variant">
                          الأقسام / الموظفون
                        </div>
                        <div className="font-medium tabular-nums text-hr-on-surface">
                          {b.departmentsCount ?? 0} قسم • {b.employeesCount ?? 0} موظف
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
