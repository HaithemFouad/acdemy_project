import type { EduTone } from "@/components/admin/educational/edu-ui";

export type EduModuleKey =
  | "cases"
  | "specialist-meetings"
  | "teacher-meetings"
  | "teacher-training"
  | "rehab-sessions"
  | "assessments"
  | "workshops"
  | "consultations"
  | "summer-courses"
  | "stations";

export interface EduModuleRow {
  id: string;
  code: string;
  primaryTitle: string;
  secondaryMeta?: string;
  category: string;
  ownerName: string;
  dateLabel: string;
  extraCol1?: string;
  extraCol2?: string;
  statusKey: string;
  statusLabel: string;
  statusTone: EduTone;
  notes?: string;
}

export interface EduTrackCard {
  title: string;
  subtitle: string;
  tone: EduTone;
}

export interface EduStatusTab {
  key: string;
  label: string;
}

export interface EduModuleConfig {
  key: EduModuleKey;
  badge: string;
  title: string;
  subtitle: string;
  createButtonLabel: string;
  exportLabel: string;
  searchPlaceholder: string;
  columns: {
    code: string;
    primary: string;
    category: string;
    owner: string;
    date: string;
    extra1?: string;
    extra2?: string;
    status: string;
  };
  tabs: EduStatusTab[];
  tracks?: EduTrackCard[];
  defaultCategoryOptions: string[];
  defaultStatusOptions: Array<{ key: string; label: string; tone: EduTone }>;
}

export const EDU_MODULES: Record<EduModuleKey, EduModuleConfig> = {
  cases: {
    key: "cases",
    badge: "الإدارة التربوية • الحالات والتقارير",
    title: "ملفات الحالات والتقارير التربوية",
    subtitle:
      "متابعة ملفات الأطفال، التقارير التربوية الشاملة، خطط التدخل، وسجل التطور الزمني",
    createButtonLabel: "إنشاء ملف حالة جديد",
    exportLabel: "تصدير التقارير",
    searchPlaceholder: "ابحث برقم الملف، اسم الطفل، أو الأخصائي المسؤول...",
    columns: {
      code: "رقم الملف",
      primary: "اسم الطفل",
      category: "نوع الملف",
      owner: "الأخصائي المسؤول",
      date: "آخر تحديث",
      extra1: "المرحلة / المستوى",
      status: "حالة الملف",
    },
    tabs: [
      { key: "all", label: "ملفات الأطفال" },
      { key: "active", label: "قيد المتابعة" },
      { key: "report_pending", label: "طلبات التقارير" },
      { key: "completed", label: "مكتملة" },
      { key: "archived", label: "الأرشيف" },
    ],
    defaultCategoryOptions: [
      "ملف حالة شاملة",
      "تقرير تربوي دوري",
      "خطة تدخل فردية",
      "متابعة سلوكية",
    ],
    defaultStatusOptions: [
      { key: "active", label: "قيد المتابعة", tone: "teal" },
      { key: "report_pending", label: "بانتظار التقرير", tone: "warning" },
      { key: "completed", label: "مكتمل ومعتمد", tone: "success" },
      { key: "archived", label: "مؤرشف", tone: "neutral" },
    ],
  },
  "specialist-meetings": {
    key: "specialist-meetings",
    badge: "الإدارة التربوية • الأخصائيون",
    title: "اجتماعات الأخصائيين",
    subtitle:
      "تنسيق الاجتماعات الدورية لقسم الأخصائيين، جدول الأعمال، الحضور، واعتماد المحاضر",
    createButtonLabel: "إنشاء اجتماع جديد",
    exportLabel: "تصدير المحاضر",
    searchPlaceholder: "ابحث برقم الاجتماع، العنوان، أو المشرف...",
    columns: {
      code: "رقم الاجتماع",
      primary: "عنوان الاجتماع",
      category: "نوع الاجتماع",
      owner: "المشرف",
      date: "التاريخ والوقت",
      extra1: "عدد المشاركين",
      extra2: "عدد الموضوعات",
      status: "حالة الاجتماع",
    },
    tabs: [
      { key: "all", label: "جميع الاجتماعات" },
      { key: "upcoming", label: "القادمة" },
      { key: "held", label: "المنعقدة" },
      { key: "draft", label: "المسودات" },
      { key: "cancelled", label: "المؤجلة أو الملغاة" },
    ],
    defaultCategoryOptions: [
      "اجتماع أسبوعي دوري",
      "مراجعة الحالات التأهيلية",
      "جلسة مناقشة خطط التخاطب",
    ],
    defaultStatusOptions: [
      { key: "upcoming", label: "قادم", tone: "primary" },
      { key: "held", label: "منعقد", tone: "success" },
      { key: "draft", label: "مسودة", tone: "warning" },
      { key: "cancelled", label: "مؤجل / ملغى", tone: "danger" },
    ],
  },
  "teacher-meetings": {
    key: "teacher-meetings",
    badge: "الإدارة التربوية • المعلمون",
    title: "اجتماعات المعلمين",
    subtitle:
      "سجل اجتماعات المعلمين، تنسيق الخطط التربوية، الحضور، واعتماد المحاضر",
    createButtonLabel: "جدولة اجتماع جديد",
    exportLabel: "تصدير المحاضر",
    searchPlaceholder: "ابحث برقم الاجتماع، العنوان، أو النوع...",
    columns: {
      code: "رقم الاجتماع",
      primary: "عنوان الاجتماع",
      category: "النوع",
      owner: "المشرف / المنسق",
      date: "التاريخ والوقت",
      extra1: "الانعقاد",
      extra2: "الحضور",
      status: "الحالة",
    },
    tabs: [
      { key: "all", label: "جميع الاجتماعات" },
      { key: "upcoming", label: "اجتماعات قادمة" },
      { key: "completed", label: "اجتماعات مكتملة" },
      { key: "urgent", label: "اجتماعات طارئة" },
      { key: "pending_approval", label: "بانتظار الاعتماد" },
    ],
    defaultCategoryOptions: [
      "تنسيق الخطط التربوية",
      "مراجعة الأداء الصفي",
      "اجتماع طارئ",
    ],
    defaultStatusOptions: [
      { key: "upcoming", label: "قادم", tone: "primary" },
      { key: "completed", label: "مكتمل", tone: "success" },
      { key: "urgent", label: "طارئ", tone: "danger" },
      { key: "pending_approval", label: "بانتظار الاعتماد", tone: "warning" },
    ],
  },
  "teacher-training": {
    key: "teacher-training",
    badge: "الإدارة التربوية • التأهيل",
    title: "تدريب المعلمين الجدد",
    subtitle:
      "برامج تأهيل المعلمين الجدد، متابعة المحاور التدريبية، التقييم العملي، واعتماد الجاهزية",
    createButtonLabel: "إنشاء برنامج تدريبي",
    exportLabel: "تصدير التقارير",
    searchPlaceholder: "ابحث باسم البرنامج أو المدرب المسؤول...",
    columns: {
      code: "رمز البرنامج",
      primary: "اسم البرنامج",
      category: "المحاور التدريبية",
      owner: "المدرب المسؤول",
      date: "تاريخ البداية",
      extra1: "المعلمون المشاركون",
      extra2: "نسبة الإنجاز",
      status: "الحالة",
    },
    tabs: [
      { key: "all", label: "جميع البرامج" },
      { key: "in_progress", label: "قيد التنفيذ" },
      { key: "not_started", label: "لم تبدأ" },
      { key: "completed", label: "مكتملة" },
      { key: "postponed", label: "مؤجلة" },
    ],
    tracks: [
      {
        title: "نفسية الطفل",
        subtitle: "فهم المراحل العمرية والاحتياجات النفسية",
        tone: "primary",
      },
      {
        title: "السلوكيات وأنماط الأطفال",
        subtitle: "تحليل السلوكيات والتعامل التربوي المتزن",
        tone: "teal",
      },
      {
        title: "مهارات التعامل مع الأطفال",
        subtitle: "التواصل الفعال وبناء الثقة داخل الحصة",
        tone: "success",
      },
      {
        title: "التطبيق العملي",
        subtitle: "محاكاة الحصص والتقييم الميداني المباشر",
        tone: "warning",
      },
    ],
    defaultCategoryOptions: [
      "التأهيل التربوي الأساسي",
      "نفسية الطفل والسلوك",
      "التطبيق العملي والملاحظة",
    ],
    defaultStatusOptions: [
      { key: "in_progress", label: "قيد التنفيذ", tone: "teal" },
      { key: "not_started", label: "لم يبدأ", tone: "neutral" },
      { key: "completed", label: "مكتمل ومعتمد", tone: "success" },
      { key: "postponed", label: "مؤجل", tone: "warning" },
    ],
  },
  "rehab-sessions": {
    key: "rehab-sessions",
    badge: "الإدارة التربوية • التأهيل والعلاج",
    title: "الجلسات التأهيلية والعلاجية",
    subtitle:
      "متابعة الخطط التأهيلية النشطة، جدول الجلسات والحضور، ومستويات التقدم لكل طفل",
    createButtonLabel: "إنشاء خطة جديدة",
    exportLabel: "تصدير التقارير",
    searchPlaceholder: "ابحث برقم الخطة، اسم الطفل، أو الأخصائي المسؤول...",
    columns: {
      code: "رقم الخطة",
      primary: "اسم الطفل",
      category: "نوع الجلسات",
      owner: "الأخصائي المسؤول",
      date: "تاريخ البداية",
      extra1: "عدد الجلسات",
      extra2: "مستوى التقدم",
      status: "حالة الخطة",
    },
    tabs: [
      { key: "all", label: "جميع الخطط التأهيلية" },
      { key: "scheduled", label: "الجلسات المجدولة" },
      { key: "today", label: "جلسات اليوم" },
      { key: "completed", label: "الجلسات المكتملة" },
    ],
    tracks: [
      {
        title: "جلسات تنمية المهارات",
        subtitle: "المهارات الإدراكية والحركية الدقيقة",
        tone: "primary",
      },
      {
        title: "العلاج المعرفي السلوكي (CBT)",
        subtitle: "تعديل السلوك والضبط الانفعالي",
        tone: "teal",
      },
      {
        title: "جلسات التخاطب",
        subtitle: "تطوير النطق واللغة والتواصل",
        tone: "success",
      },
      {
        title: "جلسات صعوبات التعلم",
        subtitle: "التركيز والقراءة والكتابة والحساب",
        tone: "warning",
      },
    ],
    defaultCategoryOptions: [
      "تنمية المهارات",
      "العلاج المعرفي السلوكي (CBT)",
      "التخاطب",
      "صعوبات التعلم",
    ],
    defaultStatusOptions: [
      { key: "scheduled", label: "مجدولة", tone: "primary" },
      { key: "today", label: "جلسة اليوم", tone: "teal" },
      { key: "completed", label: "مكتملة", tone: "success" },
    ],
  },
  assessments: {
    key: "assessments",
    badge: "الإدارة التربوية • القياس والتشخيص",
    title: "المقاييس والتقييمات",
    subtitle:
      "إدارة طلبات التقييم والمقاييس النفسية والتربوية ومواعيد الحضور والتقارير النهائية",
    createButtonLabel: "طلب تقييم جديد",
    exportLabel: "تصدير التقارير",
    searchPlaceholder: "ابحث برقم الطلب، اسم الطفل، أو نوع التقييم...",
    columns: {
      code: "رقم الطلب",
      primary: "اسم الطفل",
      category: "نوع التقييم",
      owner: "الأخصائي المسؤول",
      date: "موعد التقييم (حضوري)",
      status: "حالة التقييم",
    },
    tabs: [
      { key: "all", label: "جميع الطلبات" },
      { key: "new", label: "طلبات جديدة" },
      { key: "awaiting_docs", label: "بانتظار المستندات" },
      { key: "awaiting_schedule", label: "بانتظار الموعد" },
      { key: "scheduled", label: "مجدولة" },
      { key: "in_progress", label: "قيد التنفيذ" },
      { key: "completed", label: "مكتملة" },
    ],
    tracks: [
      {
        title: "تقييم فرط الحركة وتشتت الانتباه (ADHD)",
        subtitle: "مقياس الانتباه والاندفاعية والسلوك",
        tone: "primary",
      },
      {
        title: "التقييم الشامل للطفل",
        subtitle: "تقييم الجوانب النمائية والمعرفية",
        tone: "teal",
      },
      {
        title: "مقياس صعوبات التعلم",
        subtitle: "اختبارات المهارات الأكاديمية الأساسية",
        tone: "warning",
      },
      {
        title: "تقييم التخاطب",
        subtitle: "فحص اللغة الاستقبالية والتعبيرية",
        tone: "success",
      },
    ],
    defaultCategoryOptions: [
      "تقييم فرط الحركة وتشتت الانتباه (ADHD)",
      "التقييم الشامل للطفل",
      "مقياس صعوبات التعلم",
      "تقييم التخاطب",
    ],
    defaultStatusOptions: [
      { key: "new", label: "طلب جديد", tone: "primary" },
      { key: "awaiting_docs", label: "بانتظار المستندات", tone: "warning" },
      { key: "awaiting_schedule", label: "بانتظار الموعد", tone: "warning" },
      { key: "scheduled", label: "مجدول", tone: "teal" },
      { key: "in_progress", label: "قيد التنفيذ", tone: "primary" },
      { key: "completed", label: "مكتمل", tone: "success" },
    ],
  },
  workshops: {
    key: "workshops",
    badge: "الإدارة التربوية • الورش التدريبية",
    title: "إدارة ورش العمل",
    subtitle:
      "تنظيم ورش العمل التربوية لأولياء الأمور والمعلمين، متابعة التسجيل والحضور",
    createButtonLabel: "إنشاء ورشة جديدة",
    exportLabel: "تصدير البيانات",
    searchPlaceholder: "ابحث باسم الورشة أو المشارك أو المحاضر...",
    columns: {
      code: "كود الورشة",
      primary: "اسم الورشة / المشارك",
      category: "المسار التربوي",
      owner: "المحاضر / المنسق",
      date: "الموعد",
      extra1: "نوع المشارك",
      extra2: "الحضور",
      status: "حالة الورشة",
    },
    tabs: [
      { key: "all", label: "جميع الورش" },
      { key: "adhd", label: "فرط الحركة وتشتت الانتباه" },
      { key: "behavior", label: "السلوكيات والتربية" },
      { key: "school", label: "الاستعداد للمدارس" },
      { key: "parenting", label: "مهارات الوالدين" },
    ],
    tracks: [
      {
        title: "فهم فرط الحركة وتشتت الانتباه",
        subtitle: "استراتيجيات التوجيه الصفي والمنزلي",
        tone: "primary",
      },
      {
        title: "التعامل مع السلوكيات الصعبة",
        subtitle: "أدوات عملية لتعديل السلوك الإيجابي",
        tone: "teal",
      },
      {
        title: "استعد للمدرسة — Back to School",
        subtitle: "تهيئة الطفل للعام الدراسي الجديد",
        tone: "success",
      },
      {
        title: "مهارات التواصل الفعال مع طفلك",
        subtitle: "بناء علاقة أسرية داعمة ومستقرة",
        tone: "warning",
      },
    ],
    defaultCategoryOptions: [
      "فرط الحركة وتشتت الانتباه",
      "السلوكيات والتربية",
      "الاستعداد للمدارس",
      "مهارات الوالدين",
    ],
    defaultStatusOptions: [
      { key: "adhd", label: "مفتوحة للتسجيل", tone: "teal" },
      { key: "behavior", label: "جارية", tone: "primary" },
      { key: "school", label: "مكتملة", tone: "success" },
      { key: "parenting", label: "مجدولة", tone: "warning" },
    ],
  },
  consultations: {
    key: "consultations",
    badge: "الإدارة التربوية • الاستشارات",
    title: "إدارة الاستشارات",
    subtitle:
      "متابعة طلبات الاستشارات المجانية والمدفوعة وإحالات المدرسين وجدولة المواعيد والمخرجات",
    createButtonLabel: "استشارة جديدة",
    exportLabel: "تصدير البيانات",
    searchPlaceholder: "ابحث برقم الطلب، اسم الطفل، ولي الأمر، أو الأخصائي...",
    columns: {
      code: "رقم الطلب",
      primary: "اسم الطفل",
      category: "نوع الاستشارة",
      owner: "الأخصائي المسؤول",
      date: "تاريخ الطلب",
      extra1: "ولي الأمر",
      extra2: "مصدر الطلب",
      status: "الحالة",
    },
    tabs: [
      { key: "all", label: "جميع الاستشارات" },
      { key: "free", label: "استشارات مجانية" },
      { key: "paid", label: "استشارات مدفوعة" },
      { key: "referral", label: "إحالات المدرسين" },
    ],
    defaultCategoryOptions: [
      "استشارة تربوية أولية",
      "استشارة سلوكية",
      "استشارة أسرية",
      "إحالة مدرس",
    ],
    defaultStatusOptions: [
      { key: "free", label: "مجانية - قيد المراجعة", tone: "teal" },
      { key: "paid", label: "مدفوعة - مجدولة", tone: "primary" },
      { key: "referral", label: "إحالة مدرس", tone: "warning" },
    ],
  },
  "summer-courses": {
    key: "summer-courses",
    badge: "الإدارة التربوية • البرامج الموسمية",
    title: "الكورسات الصيفية",
    subtitle:
      "إدارة البرامج الصيفية لتنمية المهارات، توزيع المجموعات، التسجيلات، والتقييم الأولي والنهائي",
    createButtonLabel: "إنشاء كورس جديد",
    exportLabel: "تصدير التقارير",
    searchPlaceholder: "ابحث برقم التسجيل، اسم الطفل، ولي الأمر، أو المجموعة...",
    columns: {
      code: "رقم التسجيل",
      primary: "اسم الطفل",
      category: "البرنامج / المجموعة",
      owner: "ولي الأمر",
      date: "بداية البرنامج",
      extra1: "حالة الدفع",
      status: "حالة التسجيل",
    },
    tabs: [
      { key: "all", label: "جميع الكورسات" },
      { key: "active", label: "سارية" },
      { key: "pending", label: "قيد التأكيد" },
      { key: "completed", label: "مكتملة" },
    ],
    tracks: [
      {
        title: "تنمية المهارات الإبداعية والتركيز",
        subtitle: "أنشطة إبداعية وتطوير الذكاء البصري",
        tone: "primary",
      },
      {
        title: "مهارات التواصل الاجتماعي وبناء الثقة",
        subtitle: "العمل الجماعي والتعبير عن الذات",
        tone: "teal",
      },
      {
        title: "التركيز والانتباه والذاكرة العاملة",
        subtitle: "تدريبات ذهنية منظمة للفئات العمرية",
        tone: "success",
      },
      {
        title: "الاستقلالية والمهارات الحياتية اليومية",
        subtitle: "تنمية الاعتماد على النفس والمسؤولية",
        tone: "warning",
      },
    ],
    defaultCategoryOptions: [
      "تنمية المهارات الإبداعية والتركيز",
      "مهارات التواصل الاجتماعي",
      "التركيز والانتباه",
      "المهارات الحياتية اليومية",
    ],
    defaultStatusOptions: [
      { key: "active", label: "نشط", tone: "success" },
      { key: "pending", label: "قيد التأكيد", tone: "warning" },
      { key: "completed", label: "مكتمل", tone: "primary" },
    ],
  },
  stations: {
    key: "stations",
    badge: "الإدارة التربوية • الملاحظة الميدانية",
    title: "الملاحظون وتقارير Stations",
    subtitle:
      "متابعة محطات العمل النشطة (Stations)، توزيع الملاحظين، وتقارير الملاحظة السلوكية الميدانية",
    createButtonLabel: "إنشاء Station جديد",
    exportLabel: "تصدير التقارير",
    searchPlaceholder: "ابحث برقم Station، الاسم، البرنامج، أو الملاحظ المكلف...",
    columns: {
      code: "رقم Station",
      primary: "اسم Station",
      category: "البرنامج / النشاط",
      owner: "الملاحظ المكلف",
      date: "التاريخ والوقت",
      extra1: "الموقع",
      extra2: "حالة التقرير",
      status: "حالة Station",
    },
    tabs: [
      { key: "all", label: "إدارة Stations" },
      { key: "active", label: "محطات نشطة" },
      { key: "pending_report", label: "بانتظار التقرير" },
      { key: "completed", label: "تقارير مكتملة" },
    ],
    defaultCategoryOptions: [
      "الملاحظة السلوكية (6-8 سنوات)",
      "الملاحظة التفاعلية",
      "تقييم الاندماج الصفي",
    ],
    defaultStatusOptions: [
      { key: "active", label: "نشطة الآن", tone: "teal" },
      { key: "pending_report", label: "بانتظار التقرير", tone: "warning" },
      { key: "completed", label: "مكتمل ومعتمد", tone: "success" },
    ],
  },
};

export const EDU_INITIAL_ROWS: Record<EduModuleKey, EduModuleRow[]> = {
  cases: [
    {
      id: "case-1",
      code: "CAS-001",
      primaryTitle: "فيصل بن سعود العتيبي",
      category: "ملف حالة شاملة",
      ownerName: "أ. سارة المنصور",
      dateLabel: "2026-12-14",
      extraCol1: "المرحلة الابتدائية • 8 سنوات",
      statusKey: "active",
      statusLabel: "قيد المتابعة",
      statusTone: "teal",
      notes: "خطة تدخل سلوكي وتنمية مهارات التركيز أسبوعيًا.",
    },
    {
      id: "case-2",
      code: "CAS-002",
      primaryTitle: "جنى خالد السعيد",
      category: "تقرير تربوي دوري",
      ownerName: "د. نورة القحطاني",
      dateLabel: "2026-12-12",
      extraCol1: "التمهيدي • 6 سنوات",
      statusKey: "report_pending",
      statusLabel: "بانتظار التقرير",
      statusTone: "warning",
      notes: "تحديث التقرير التربوي الفصلي بعد تقييم النطق.",
    },
  ],
  "specialist-meetings": [
    {
      id: "spm-1",
      code: "SPM-001",
      primaryTitle: "الاجتماع الأسبوعي الدوري لقسم الأخصائيين",
      category: "اجتماع أسبوعي دوري",
      ownerName: "د. نورة القحطاني",
      dateLabel: "2026-12-17",
      extraCol1: "8 مشاركين",
      statusKey: "upcoming",
      statusLabel: "قادم",
      statusTone: "primary",
      notes: "مراجعة تقدم الحالات التأهيلية وخطط التخاطب.",
    },
    {
      id: "spm-2",
      code: "SPM-002",
      primaryTitle: "مراجعة خطط التدخل لحالات صعوبات التعلم",
      category: "مراجعة الحالات التأهيلية",
      ownerName: "أ. ريم الشهري",
      dateLabel: "2026-12-10",
      extraCol1: "6 مشاركين",
      statusKey: "held",
      statusLabel: "منعقد",
      statusTone: "success",
      notes: "تم اعتماد محضر الاجتماع وتوزيع الجلسات.",
    },
  ],
  "teacher-meetings": [
    {
      id: "tcm-1",
      code: "TCM-001",
      primaryTitle: "الاجتماع الدوري لتنسيق الخطط التربوية",
      category: "تنسيق الخطط التربوية",
      ownerName: "أ. سارة المنصور",
      dateLabel: "2026-12-18",
      extraCol1: "حضوري • القاعة الرئيسية",
      statusKey: "upcoming",
      statusLabel: "قادم",
      statusTone: "primary",
    },
    {
      id: "tcm-2",
      code: "TCM-002",
      primaryTitle: "مراجعة مؤشرات الانضباط والتفاعل الصفي",
      category: "مراجعة الأداء الصفي",
      ownerName: "أ. خالد العتيبي",
      dateLabel: "2026-12-09",
      extraCol1: "عن بُعد • Zoom",
      statusKey: "completed",
      statusLabel: "مكتمل",
      statusTone: "success",
    },
  ],
  "teacher-training": [
    {
      id: "trn-1",
      code: "TRN-001",
      primaryTitle: "برنامج التأهيل التربوي الشامل - الدفعة الرابعة",
      category: "نفسية الطفل والسلوك",
      ownerName: "د. نورة القحطاني",
      dateLabel: "2026-12-01",
      extraCol1: "12 معلمًا • 75%",
      statusKey: "in_progress",
      statusLabel: "قيد التنفيذ",
      statusTone: "teal",
    },
    {
      id: "trn-2",
      code: "TRN-002",
      primaryTitle: "مهارات التطبيق العملي وإدارة الصف التفاعلي",
      category: "التطبيق العملي والملاحظة",
      ownerName: "أ. سارة المنصور",
      dateLabel: "2026-11-15",
      extraCol1: "9 معلمين • 100%",
      statusKey: "completed",
      statusLabel: "مكتمل ومعتمد",
      statusTone: "success",
    },
  ],
  "rehab-sessions": [
    {
      id: "reh-1",
      code: "REH-001",
      primaryTitle: "فيصل بندر الحربي",
      category: "العلاج المعرفي السلوكي (CBT)",
      ownerName: "أ. ريم الشهري",
      dateLabel: "2026-12-16",
      extraCol1: "12 جلسة • تقدم 70%",
      statusKey: "today",
      statusLabel: "جلسة اليوم",
      statusTone: "teal",
    },
    {
      id: "reh-2",
      code: "REH-002",
      primaryTitle: "تميم عبد الله الدوسري",
      category: "جلسات التخاطب",
      ownerName: "أ. ليلى الغامدي",
      dateLabel: "2026-12-19",
      extraCol1: "8 جلسات • تقدم 45%",
      statusKey: "scheduled",
      statusLabel: "مجدولة",
      statusTone: "primary",
    },
  ],
  assessments: [
    {
      id: "ass-1",
      code: "ASS-001",
      primaryTitle: "سعود فهد المري",
      category: "تقييم فرط الحركة وتشتت الانتباه (ADHD)",
      ownerName: "د. نورة القحطاني",
      dateLabel: "2026-12-17",
      statusKey: "scheduled",
      statusLabel: "مجدول",
      statusTone: "teal",
    },
    {
      id: "ass-2",
      code: "ASS-002",
      primaryTitle: "ليان محمد السبيعي",
      category: "التقييم الشامل للطفل",
      ownerName: "أ. ريم الشهري",
      dateLabel: "2026-12-16",
      statusKey: "in_progress",
      statusLabel: "قيد التنفيذ",
      statusTone: "primary",
    },
  ],
  workshops: [
    {
      id: "wrk-1",
      code: "WRK-001",
      primaryTitle: "ورشة فهم فرط الحركة وتشتت الانتباه لأولياء الأمور",
      category: "فرط الحركة وتشتت الانتباه",
      ownerName: "د. نورة القحطاني",
      dateLabel: "2026-12-20",
      extraCol1: "أولياء الأمور (24 مسجل)",
      statusKey: "adhd",
      statusLabel: "مفتوحة للتسجيل",
      statusTone: "teal",
    },
    {
      id: "wrk-2",
      code: "WRK-002",
      primaryTitle: "استراتيجيات التعامل مع السلوكيات الصعبة",
      category: "السلوكيات والتربية",
      ownerName: "أ. سارة المنصور",
      dateLabel: "2026-12-15",
      extraCol1: "المعلمون (18 مشارك)",
      statusKey: "behavior",
      statusLabel: "جارية",
      statusTone: "primary",
    },
  ],
  consultations: [
    {
      id: "con-1",
      code: "CON-001",
      primaryTitle: "ريان طارق الزهراني",
      category: "استشارة تربوية أولية",
      ownerName: "د. نورة القحطاني",
      dateLabel: "2026-12-16",
      extraCol1: "م. طارق الزهراني",
      statusKey: "free",
      statusLabel: "مجانية - قيد المراجعة",
      statusTone: "teal",
    },
    {
      id: "con-2",
      code: "CON-002",
      primaryTitle: "نواف بندر الشمري",
      category: "استشارة سلوكية",
      ownerName: "أ. ريم الشهري",
      dateLabel: "2026-12-18",
      extraCol1: "د. بندر الشمري",
      statusKey: "paid",
      statusLabel: "مدفوعة - مجدولة",
      statusTone: "primary",
    },
  ],
  "summer-courses": [
    {
      id: "sum-1",
      code: "SUM-001",
      primaryTitle: "راشد فيصل العنزي",
      category: "تنمية المهارات الإبداعية والتركيز",
      ownerName: "أ. فيصل العنزي",
      dateLabel: "2026-06-15",
      extraCol1: "مسدد بالكامل",
      statusKey: "active",
      statusLabel: "نشط",
      statusTone: "success",
    },
    {
      id: "sum-2",
      code: "SUM-002",
      primaryTitle: "جود عبد الرحمن السالم",
      category: "مهارات التواصل الاجتماعي",
      ownerName: "أ. عبد الرحمن السالم",
      dateLabel: "2026-06-20",
      extraCol1: "بانتظار التأكيد",
      statusKey: "pending",
      statusLabel: "قيد التأكيد",
      statusTone: "warning",
    },
  ],
  stations: [
    {
      id: "stn-1",
      code: "STN-001",
      primaryTitle: "Station الملاحظة السلوكية - الفئة العمرية 6-8",
      category: "الملاحظة السلوكية (6-8 سنوات)",
      ownerName: "أ. ليلى الغامدي",
      dateLabel: "2026-12-16",
      extraCol1: "فرع القاهرة • القاعة B",
      statusKey: "active",
      statusLabel: "نشطة الآن",
      statusTone: "teal",
    },
    {
      id: "stn-2",
      code: "STN-002",
      primaryTitle: "Station التفاعل الصفي والاندماج",
      category: "تقييم الاندماج الصفي",
      ownerName: "أ. ريم الشهري",
      dateLabel: "2026-12-14",
      extraCol1: "فرع دمياط • القاعة A",
      statusKey: "pending_report",
      statusLabel: "بانتظار التقرير",
      statusTone: "warning",
    },
  ],
};
