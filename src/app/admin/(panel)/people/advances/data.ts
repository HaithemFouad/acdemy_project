// app/admin/(panel)/hr/advance-requests/data.ts
// Mock data for HR Advance Requests (طلبات السلف المالية).

export type AdvanceStatus =
  | "new"
  | "review"
  | "accounting"
  | "approved"
  | "rejected"
  | "received";

export type DepartmentKey = "tech" | "growth" | "acad" | "support" | "finance";

export interface AdvanceRequest {
  id: string;
  employeeId?: string;
  employeeName: string;
  employeeInitials: string;
  employeeCode: string;
  jobTitle: string;
  jobTitleFull: string;
  departmentKey: DepartmentKey;
  departmentChip: string;
  departmentFull: string;
  amount: number;
  amountFormatted: string;
  installmentNote: string;
  installmentNoteTone?: "normal" | "error";
  installmentsSummary: string;
  monthlyInstallment: string;
  installmentMonths: string;
  salaryPercentLabel: string;
  baseSalary: string;
  hireDateLabel: string;
  previousAdvancesNote: string;
  reasonShort: string;
  reasonFull: string;
  submittedAt: string;
  submittedOrder: number;
  status: AdvanceStatus;
  avatarTone: "primary" | "secondary" | "neutral" | "tertiary" | "error";
  actionStatusChip?: {
    label: string;
    tone: "secondary" | "tertiary" | "error" | "neutral";
  };
}

export const ADVANCE_REQUESTS: AdvanceRequest[] = [
  {
    id: "ADV-2024-094",
    employeeId: "e4",
    employeeName: "م. زياد إبراهيم",
    employeeInitials: "زي",
    employeeCode: "EMP-0104",
    jobTitle: "أخصائي تسويق رقمي",
    jobTitleFull: "أخصائي تسويق رقمي",
    departmentKey: "growth",
    departmentChip: "النمو والتسويق",
    departmentFull: "النمو والتسويق",
    amount: 4500,
    amountFormatted: "4,500",
    installmentNote: "قسط مقترح: 900 ر.س (5 أشهر)",
    installmentsSummary: "5 أشهر (900 ر.س/شهرياً)",
    monthlyInstallment: "900 ر.س",
    installmentMonths: "5 أشهر",
    salaryPercentLabel: "37.5% (ضمن الحد 50%)",
    baseSalary: "12,000 ر.س",
    hireDateLabel: "10 نوفمبر 2022 (أكثر من سنتين)",
    previousAdvancesNote: "لا توجد سلف نشطة (مستحق)",
    reasonShort: "مصاريف صيانة سيارة خاصة وتكاليف انتقال ضرورية",
    reasonFull: "مصاريف صيانة سيارة خاصة وتكاليف انتقال ضرورية لضمان انتظام الحضور اليومي.",
    submittedAt: "25 أكتوبر 2024",
    submittedOrder: 6,
    status: "new",
    avatarTone: "primary",
  },
  {
    id: "ADV-2024-093",
    employeeId: "e0",
    employeeName: "داليا مصطفى",
    employeeInitials: "دا",
    employeeCode: "EMP-1094",
    jobTitle: "مصممة تجربة المستخدم (UI/UX)",
    jobTitleFull: "مصممة تجربة المستخدم (UI/UX)",
    departmentKey: "tech",
    departmentChip: "التقنية والحلول",
    departmentFull: "التقنية والحلول الرقمية",
    amount: 6000,
    amountFormatted: "6,000",
    installmentNote: "قسط مقترح: 1,000 ر.س (6 أشهر)",
    installmentsSummary: "6 أشهر (1,000 ر.س/شهرياً)",
    monthlyInstallment: "1,000 ر.س",
    installmentMonths: "6 أشهر",
    salaryPercentLabel: "42.2% (ضمن الحد 50%)",
    baseSalary: "14,200 ر.س",
    hireDateLabel: "12 يناير 2022 (أكثر من سنتين)",
    previousAdvancesNote: "لا توجد سلف نشطة (مستحق)",
    reasonShort: "سداد رسوم دورة مهنية متقدمة معتمدة (UI/UX)",
    reasonFull:
      "سداد رسوم دورة مهنية متقدمة معتمدة في تصميم المنتجات والحلول الرقمية لرفع كفاءة مخرجات قسم تجربة المستخدم بالأكاديمية.",
    submittedAt: "24 أكتوبر 2024",
    submittedOrder: 5,
    status: "review",
    avatarTone: "secondary",
  },
  {
    id: "ADV-2024-091",
    employeeId: "e6",
    employeeName: "عمر طارق",
    employeeInitials: "عم",
    employeeCode: "EMP-0106",
    jobTitle: "مشرف دعم الطلاب",
    jobTitleFull: "مشرف تجربة الطلاب",
    departmentKey: "support",
    departmentChip: "خدمة العملاء",
    departmentFull: "خدمة العملاء والمساندة",
    amount: 3000,
    amountFormatted: "3,000",
    installmentNote: "قسط مقترح: 600 ر.س (5 أشهر)",
    installmentsSummary: "5 أشهر (600 ر.س/شهرياً)",
    monthlyInstallment: "600 ر.س",
    installmentMonths: "5 أشهر",
    salaryPercentLabel: "33.3% (ضمن الحد 50%)",
    baseSalary: "9,000 ر.س",
    hireDateLabel: "1 سبتمبر 2023 (أكثر من سنة)",
    previousAdvancesNote: "لا توجد سلف نشطة (مستحق)",
    reasonShort: "ظرف عائلي صحي طارئ يستلزم مصاريف إضافية",
    reasonFull: "ظرف عائلي صحي طارئ يستلزم مصاريف إضافية عاجلة.",
    submittedAt: "22 أكتوبر 2024",
    submittedOrder: 4,
    status: "accounting",
    avatarTone: "neutral",
    actionStatusChip: {
      label: "بانتظار رد المالية",
      tone: "secondary",
    },
  },
  {
    id: "ADV-2024-088",
    employeeId: "e7",
    employeeName: "رنا فهد العلي",
    employeeInitials: "رن",
    employeeCode: "EMP-0107",
    jobTitle: "رئيسة قسم المناهج",
    jobTitleFull: "رئيسة قسم المناهج",
    departmentKey: "acad",
    departmentChip: "الشؤون الأكاديمية",
    departmentFull: "الشؤون الأكاديمية والتعليم",
    amount: 5000,
    amountFormatted: "5,000",
    installmentNote: "استقطاع: 1,000 ر.س (5 أشهر)",
    installmentsSummary: "5 أشهر (1,000 ر.س/شهرياً)",
    monthlyInstallment: "1,000 ر.س",
    installmentMonths: "5 أشهر",
    salaryPercentLabel: "38.5% (ضمن الحد 50%)",
    baseSalary: "13,000 ر.س",
    hireDateLabel: "12 أبريل 2023 (أكثر من سنة)",
    previousAdvancesNote: "لا توجد سلف نشطة (مستحق)",
    reasonShort: "مصاريف تسجيل ودراسة مدرسية للأبناء",
    reasonFull: "مصاريف تسجيل ودراسة مدرسية للأبناء لافتتاح الفصل الدراسي الجديد.",
    submittedAt: "20 أكتوبر 2024",
    submittedOrder: 3,
    status: "approved",
    avatarTone: "tertiary",
    actionStatusChip: {
      label: "معتمد مالياً",
      tone: "tertiary",
    },
  },
  {
    id: "ADV-2024-085",
    employeeId: "e8",
    employeeName: "ماجد فاروق",
    employeeInitials: "مج",
    employeeCode: "EMP-0108",
    jobTitle: "منسق فعاليات ميدانية",
    jobTitleFull: "منسق فعاليات وتسويق ميداني",
    departmentKey: "growth",
    departmentChip: "النمو والتسويق",
    departmentFull: "النمو والتسويق",
    amount: 8000,
    amountFormatted: "8,000",
    installmentNote: "تجاوز الحد الائتماني للراتب",
    installmentNoteTone: "error",
    installmentsSummary: "6 أشهر (1,333 ر.س/شهرياً)",
    monthlyInstallment: "1,333 ر.س",
    installmentMonths: "6 أشهر",
    salaryPercentLabel: "66.7% (يتجاوز الحد 50%)",
    baseSalary: "12,000 ر.س",
    hireDateLabel: "15 مايو 2023 (أكثر من سنة)",
    previousAdvancesNote: "تجاوز سقف 50% من الصافي",
    reasonShort: "تجديد عقد إيجار سكن سنوي",
    reasonFull: "دفعة تجديد عقد إيجار سكن سنوي.",
    submittedAt: "18 أكتوبر 2024",
    submittedOrder: 2,
    status: "rejected",
    avatarTone: "error",
    actionStatusChip: {
      label: "قرار الحسابات",
      tone: "error",
    },
  },
  {
    id: "ADV-2024-082",
    employeeId: "e5",
    employeeName: "كريم الشافعي",
    employeeInitials: "كر",
    employeeCode: "EMP-0105",
    jobTitle: "محاسب عام وتكاليف",
    jobTitleFull: "محاسب عام وتكاليف",
    departmentKey: "finance",
    departmentChip: "الشؤون المالية",
    departmentFull: "الشؤون المالية",
    amount: 4000,
    amountFormatted: "4,000",
    installmentNote: "استقطاع: 800 ر.س (5 أشهر)",
    installmentsSummary: "5 أشهر (800 ر.س/شهرياً)",
    monthlyInstallment: "800 ر.س",
    installmentMonths: "5 أشهر",
    salaryPercentLabel: "34.8% (ضمن الحد 50%)",
    baseSalary: "11,500 ر.س",
    hireDateLabel: "20 يناير 2023 (أكثر من سنة)",
    previousAdvancesNote: "تم الصرف والاستلام بالكامل",
    reasonShort: "مصاريف علاج وتدخل جراحي وفحوصات",
    reasonFull: "مصاريف علاج وتدخل جراحي وفحوصات عاجلة.",
    submittedAt: "15 أكتوبر 2024",
    submittedOrder: 1,
    status: "received",
    avatarTone: "neutral",
    actionStatusChip: {
      label: "حوالة بنكية منفذة",
      tone: "neutral",
    },
  },
  {
    id: "ADV-2024-095",
    employeeId: "e10",
    employeeName: "حسام النجار",
    employeeInitials: "حن",
    employeeCode: "EMP-0112",
    jobTitle: "مهندس برمجيات سحابية",
    jobTitleFull: "مهندس برمجيات سحابية",
    departmentKey: "tech",
    departmentChip: "التقنية والحلول",
    departmentFull: "التقنية والحلول الرقمية",
    amount: 3500,
    amountFormatted: "3,500",
    installmentNote: "قسط مقترح: 700 ر.س (5 أشهر)",
    installmentsSummary: "5 أشهر (700 ر.س/شهرياً)",
    monthlyInstallment: "700 ر.س",
    installmentMonths: "5 أشهر",
    salaryPercentLabel: "29.2% (ضمن الحد 50%)",
    baseSalary: "12,000 ر.س",
    hireDateLabel: "14 أكتوبر 2023 (أكثر من سنة)",
    previousAdvancesNote: "لا توجد سلف نشطة (مستحق)",
    reasonShort: "شراء معدات عمل مكتبية متخصصة ومحطة عمل",
    reasonFull: "شراء معدات عمل مكتبية متخصصة ومحطة عمل تقنية.",
    submittedAt: "اليوم 09:30 ص",
    submittedOrder: 7,
    status: "new",
    avatarTone: "primary",
  },
];

export const INITIAL_KPI_SUMMARY = {
  totalRequests: 24,
  totalAmountFormatted: "86,500 ر.س",
  newCount: 5,
  reviewCount: 4,
  accountingCount: 6,
  approvedCount: 7,
  rejectedCount: 2,
  pendingAmountFormatted: "38,500 ر.س",
};
