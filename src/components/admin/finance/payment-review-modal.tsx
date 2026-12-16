"use client";
// components/admin/finance/payment-review-modal.tsx
// الفورم الموحد لمراجعة المدفوعة / إيصال التحويل البنكي (مأخوذ من لوحة التحكم المالية)
// ويُستخدم في: لوحة التحكم المالية + إدارة المدفوعات.

import { useState } from "react";
import {
  BadgeCheck,
  CheckSquare,
  Download,
  ExternalLink,
  HelpCircle,
  Landmark,
  NotebookPen,
  QrCode,
  Receipt,
  X,
  XCircle,
  ZoomIn,
} from "lucide-react";

export interface PaymentReviewData {
  code: string;
  isApproved: boolean;
  channelLabel: string;
  bankReferenceCode: string;
  amount: number;
  currency: string;
  parentName: string;
  parentPhone: string;
  studentNameOnly: string;
  studentGradeAndCode: string;
  serviceDescription: string;
  targetBankAccount: string;
  dateLabel: string;
  timeLabel: string;
}

export function PaymentReviewModal({
  txn,
  onClose,
  onApprove,
  onReject,
  onToast,
}: {
  txn: PaymentReviewData;
  onClose: () => void;
  onApprove: (note: string) => void;
  onReject: () => void;
  onToast: (msg: string) => void;
}) {
  const [checklist, setChecklist] = useState({
    amountMatch: true,
    bankStatementMatch: true,
    parentNameMatch: true,
    uniqueHashMatch: true,
  });
  const [accountantNote, setAccountantNote] = useState(
    "تمت المطابقة مع كشف حساب البنك الأهلي المصري - السجل متطابق تماماً",
  );

  return (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => onClose()}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-strong relative z-10 flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-[color:var(--glass-border)] shadow-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-hr-surface-container-low bg-hr-surface-container-lowest px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-hr-primary-fixed text-hr-primary shadow-xs">
                  <Receipt size={24} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-headline-sm font-bold text-hr-on-surface">
                      تفاصيل العملية وإيصال التحويل البنكي -{" "}
                      {txn.code}
                    </h2>
                    <span className="flex items-center gap-1 rounded-full bg-hr-error-container px-2.5 py-0.5 text-label-sm font-bold text-hr-on-error-container">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-hr-error" />
                      {txn.isApproved
                        ? "معتمد ومسدد"
                        : "مقبول وتحت المراجعة"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-body-sm text-hr-on-surface-variant">
                    فحص ومطابقة بيانات التحويل البنكي مع كشف الحساب المصرفي قبل
                    الاعتماد المالي
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => onClose()}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-hr-surface-container-low text-hr-on-surface-variant transition-colors hover:bg-hr-surface-container hover:text-hr-on-surface"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body (2 Columns) */}
            <div className="overflow-y-auto p-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Column 1 (Right in RTL): معاينة إيصال الإيداع البنكي المرفق */}
                <div className="flex flex-col gap-4 lg:col-span-6">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-label-lg font-semibold text-hr-on-surface">
                      <Landmark size={20} className="text-hr-primary" />
                      معاينة إيصال الإيداع البنكي المرفق
                    </span>
                    <span className="flex items-center gap-1 text-label-sm font-bold text-hr-tertiary">
                      <BadgeCheck size={16} />
                      تم التحقق آلياً من التنسيق
                    </span>
                  </div>

                  <div className="relative overflow-hidden rounded-xl border border-hr-surface-container-high bg-gradient-to-br from-hr-surface-container-low via-hr-surface-container-lowest to-hr-surface-container-low p-4 shadow-xs">
                    {/* Watermark Stamp */}
                    <div className="pointer-events-none absolute -bottom-10 -left-10 flex h-44 w-44 items-center justify-center rounded-full border-4 border-dashed border-hr-primary/10">
                      <span className="rotate-12 text-headline-lg font-bold text-hr-primary/10 select-none">
                        NBE PAID
                      </span>
                    </div>

                    {/* Bank Header */}
                    <div className="mb-3 flex items-center justify-between border-b border-hr-surface-container pb-3">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-hr-tertiary-container text-[14px] font-bold text-hr-on-tertiary">
                          NBE
                        </div>
                        <div>
                          <span className="block text-label-md font-bold text-hr-on-surface">
                            {txn.channelLabel}
                          </span>
                          <span className="text-label-sm text-hr-on-surface-variant">
                            إشعار تحويل فوري (InstaPay)
                          </span>
                        </div>
                      </div>
                      <div className="text-left">
                        <span className="block text-label-sm text-hr-outline">
                          الرقم المرجعي
                        </span>
                        <span className="text-label-sm font-bold text-hr-primary">
                          {txn.bankReferenceCode}
                        </span>
                      </div>
                    </div>

                    {/* Visual Receipt Document Preview Box */}
                    <div className="group relative mb-3 flex h-44 flex-col justify-between overflow-hidden rounded-lg border border-hr-surface-container-highest bg-hr-surface-container-lowest p-4">
                      <div className="flex items-center justify-between border-b border-dashed border-hr-surface-container pb-2">
                        <span className="text-label-sm font-bold text-hr-tertiary">
                          إيصال معاملة مصرفية معتمد • INSTAPAY EGYPT
                        </span>
                        <span className="font-mono text-label-sm text-hr-outline">
                          #99281742
                        </span>
                      </div>
                      <div className="my-auto grid grid-cols-2 gap-2 text-label-sm">
                        <div>
                          <span className="text-hr-outline">حساب المرسل:</span>
                          <span className="block font-bold text-hr-on-surface">
                            ahmed.rajhi@instapay
                          </span>
                        </div>
                        <div className="text-left">
                          <span className="text-hr-outline">قيمة التحويل:</span>
                          <span className="block text-label-lg font-bold text-hr-primary">
                            {txn.amount.toLocaleString("en-US")}.00 EGP
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-hr-on-surface-variant">
                        <span>حالة التحويل: ناجح (Succeeded)</span>
                        <span>البنك الأهلي المصري NBE</span>
                      </div>

                      {/* Hover Overlay */}
                      <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() =>
                            onToast("تم تكبير صورة إيصال التحويل البنكي")
                          }
                          className="flex items-center gap-1 rounded-lg bg-hr-surface-container-lowest px-3 py-1.5 text-label-sm font-semibold text-hr-on-surface shadow-sm hover:bg-hr-surface-container"
                        >
                          <ZoomIn size={15} />
                          تكبير الإيصال
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onToast("جاري تحميل نسخة PDF الأصلية للإيصال")
                          }
                          className="flex items-center gap-1 rounded-lg bg-hr-surface-container-lowest px-3 py-1.5 text-label-sm font-semibold text-hr-on-surface shadow-sm hover:bg-hr-surface-container"
                        >
                          <Download size={15} />
                          تحميل النسخة الأصلية PDF
                        </button>
                      </div>
                    </div>

                    {/* Receipt Metadata Grid */}
                    <div className="grid grid-cols-2 gap-2 text-body-sm">
                      <div className="rounded-lg border border-hr-surface-container-low bg-hr-surface-container-lowest p-2">
                        <span className="block text-label-sm text-hr-outline">
                          المرسل (المودع):
                        </span>
                        <span className="text-label-md font-semibold text-hr-on-surface">
                          {txn.parentName}
                        </span>
                      </div>
                      <div className="rounded-lg border border-hr-surface-container-low bg-hr-surface-container-lowest p-2">
                        <span className="block text-label-sm text-hr-outline">
                          المستفيد:
                        </span>
                        <span className="text-label-md font-semibold text-hr-on-surface">
                          أكاديمية هيومان رايزينج
                        </span>
                      </div>
                      <div className="rounded-lg border border-hr-surface-container-low bg-hr-surface-container-lowest p-2">
                        <span className="block text-label-sm text-hr-outline">
                          الحساب المحول إليه:
                        </span>
                        <span className="text-label-md font-semibold text-hr-on-surface">
                          {txn.targetBankAccount}
                        </span>
                      </div>
                      <div className="rounded-lg border border-hr-surface-container-low bg-hr-surface-container-lowest p-2">
                        <span className="block text-label-sm text-hr-outline">
                          المبلغ الصافي:
                        </span>
                        <span className="text-headline-sm font-bold text-hr-primary">
                          {txn.amount.toLocaleString("en-US")}{" "}
                          {txn.currency}
                        </span>
                      </div>
                      <div className="col-span-2 flex items-center justify-between rounded-lg border border-hr-surface-container-low bg-hr-surface-container-lowest p-2">
                        <span className="text-label-sm text-hr-outline">
                          تاريخ ووقت العملية:
                        </span>
                        <span className="text-label-md font-medium text-hr-on-surface">
                          {txn.dateLabel} -{" "}
                          {txn.timeLabel}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3">
                      <button
                        type="button"
                        onClick={() =>
                          onToast(
                            "تم فتح كشف حساب البنك الأهلي المرتبط للمطابقة",
                          )
                        }
                        className="flex items-center gap-1 text-label-sm font-semibold text-hr-primary hover:text-hr-primary-container"
                      >
                        <ExternalLink size={15} />
                        فتح كشف حساب البنك الأهلي المرتبط
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onToast(
                            "تم التحقق من رمز QR للإيصال البنكي بنجاح",
                          )
                        }
                        className="flex items-center gap-1 text-label-sm text-hr-on-surface-variant hover:text-hr-on-surface"
                      >
                        <QrCode size={15} />
                        رمز مطابقة QR
                      </button>
                    </div>
                  </div>
                </div>

                {/* Column 2 (Left in RTL): بيانات الطالب + قائمة التحقق للمحاسب */}
                <div className="flex flex-col gap-4 lg:col-span-6">
                  {/* Student / Payer Info Box */}
                  <div className="rounded-xl border border-hr-surface-container-high bg-hr-surface-container-low p-4">
                    <div className="flex items-start justify-between border-b border-hr-surface-container pb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-hr-primary text-headline-sm font-bold text-hr-on-primary">
                          {txn.studentNameOnly.slice(0, 1)}
                        </div>
                        <div>
                          <span className="block text-label-lg font-bold text-hr-on-surface">
                            {txn.studentNameOnly}
                          </span>
                          <span className="text-label-sm text-hr-on-surface-variant">
                            {txn.studentGradeAndCode}
                          </span>
                        </div>
                      </div>
                      <span className="rounded-md bg-hr-tertiary-fixed px-2 py-0.5 text-label-sm font-semibold text-hr-on-tertiary-fixed-variant">
                        حساب نشط
                      </span>
                    </div>

                    <div className="space-y-1.5 pt-3 text-body-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-hr-on-surface-variant">
                          ولي الأمر:
                        </span>
                        <span className="font-semibold text-hr-on-surface">
                          {txn.parentName} (
                          {txn.parentPhone})
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-hr-on-surface-variant">
                          البند / الخدمة:
                        </span>
                        <span className="font-medium text-hr-on-surface">
                          {txn.serviceDescription}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-hr-on-surface-variant">
                          طريقة الدفع:
                        </span>
                        <span className="font-medium text-hr-on-surface">
                          تحويل مصرفي مباشر (InstaPay / الأهلي)
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-hr-on-surface-variant">
                          القيمة المستحقة:
                        </span>
                        <span className="text-headline-sm font-bold text-hr-on-surface">
                          {txn.amount.toLocaleString("en-US")}{" "}
                          {txn.currency}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Verification Checklist */}
                  <div className="rounded-xl border border-hr-surface-container-high bg-hr-surface-container-lowest p-4">
                    <span className="mb-2.5 flex items-center gap-1.5 text-label-lg font-semibold text-hr-on-surface">
                      <CheckSquare size={18} className="text-hr-tertiary" />
                      قائمة التحقق للمحاسب المالي (Verification Checklist)
                    </span>
                    <div className="space-y-2 text-body-sm">
                      <label className="flex cursor-pointer items-center gap-2.5 rounded-lg bg-hr-surface-container-low px-3 py-2">
                        <input
                          type="checkbox"
                          checked={checklist.amountMatch}
                          onChange={(e) =>
                            setChecklist((p) => ({
                              ...p,
                              amountMatch: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 rounded accent-hr-primary"
                        />
                        <span className="text-hr-on-surface">
                          تطابق المبلغ المحول (
                          {txn.amount.toLocaleString("en-US")} ج.م) مع
                          القيمة المستحقة
                        </span>
                      </label>

                      <label className="flex cursor-pointer items-center gap-2.5 rounded-lg bg-hr-surface-container-low px-3 py-2">
                        <input
                          type="checkbox"
                          checked={checklist.bankStatementMatch}
                          onChange={(e) =>
                            setChecklist((p) => ({
                              ...p,
                              bankStatementMatch: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 rounded accent-hr-primary"
                        />
                        <span className="text-hr-on-surface">
                          ظهور المبلغ في كشف الحساب البنكي للأكاديمية
                        </span>
                      </label>

                      <label className="flex cursor-pointer items-center gap-2.5 rounded-lg bg-hr-surface-container-low px-3 py-2">
                        <input
                          type="checkbox"
                          checked={checklist.parentNameMatch}
                          onChange={(e) =>
                            setChecklist((p) => ({
                              ...p,
                              parentNameMatch: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 rounded accent-hr-primary"
                        />
                        <span className="text-hr-on-surface">
                          مطابقة اسم المحول مع ولي الأمر المسجل في المنظومة
                        </span>
                      </label>

                      <label className="flex cursor-pointer items-center gap-2.5 rounded-lg bg-hr-surface-container-low px-3 py-2">
                        <input
                          type="checkbox"
                          checked={checklist.uniqueHashMatch}
                          onChange={(e) =>
                            setChecklist((p) => ({
                              ...p,
                              uniqueHashMatch: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 rounded accent-hr-primary"
                        />
                        <span className="text-hr-on-surface">
                          عدم تكرار كود الإشعار المصرفي في النظام (Unique Hash)
                        </span>
                      </label>
                    </div>
                  </div>

                  {/* Accountant Notes */}
                  <div>
                    <label className="mb-1 flex items-center gap-1 text-label-sm font-semibold text-hr-on-surface-variant">
                      <NotebookPen size={16} />
                      ملاحظات المحاسب المالي (تدرج تلقائياً بسجل التدقيق):
                    </label>
                    <textarea
                      rows={2}
                      value={accountantNote}
                      onChange={(e) => setAccountantNote(e.target.value)}
                      placeholder="تمت المطابقة بنجاح مع كشف الحساب المصرفي وجاهز للترحيل القياسي..."
                      className="w-full rounded-xl border border-hr-surface-container-high bg-hr-surface-container-low p-2.5 text-body-sm text-hr-on-surface focus:outline-none focus:ring-2 focus:ring-hr-primary/20"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hr-surface-container-low bg-hr-surface-container-low/60 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onReject}
                  className="flex items-center gap-1.5 rounded-xl bg-hr-error-container px-3.5 py-2.5 text-label-md font-semibold text-hr-on-error-container transition-colors hover:bg-hr-error/20"
                >
                  <XCircle size={18} />
                  <span>رفض المعاملة / طلب إعادة الرفع</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onToast(
                      `تم إرسال طلب توضيح مالي لولي الأمر (${txn.parentName})`,
                    )
                  }
                  className="flex items-center gap-1.5 rounded-xl border border-hr-surface-container-high bg-hr-surface-container-lowest px-3.5 py-2.5 text-label-md font-semibold text-hr-on-surface transition-colors hover:bg-hr-surface-container"
                >
                  <HelpCircle size={18} />
                  <span>طلب توضيح من ولي الأمر</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onApprove(accountantNote)}
                  className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-hr-primary to-hr-primary-container px-5 py-2.5 text-label-lg font-bold text-hr-on-primary shadow-md transition-all hover:shadow-lg"
                >
                  <BadgeCheck size={20} />
                  <span>اعتماد الدفعة وترحيل القيد المحاسبي</span>
                </button>
              </div>
            </div>
          </div>
        </div>
  );
}
