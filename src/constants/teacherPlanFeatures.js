/**
 * Motafawweq — Teacher Subscription Plans, Quotas & Feature Gating Registry
 * Mirrors App\Enums\TeacherPlanTier & TeacherBillingService::getPlansCatalog().
 */

export const TEACHER_TIER_RANK = {
  free: 0,
  plus: 1,
  pro: 2,
};

export const TEACHER_PLANS = {
  free: {
    tier: 'free',
    nameAr: 'الباقة المجانية للمعلم',
    nameEn: 'Teacher Free',
    shortAr: 'مجاني',
    shortEn: 'Free',
    monthlyPriceEgp: 0,
    monthlyAiCredits: 0,
  },
  plus: {
    tier: 'plus',
    nameAr: 'باقة المعلم بلس (Plus)',
    nameEn: 'Teacher Plus',
    shortAr: 'Plus',
    shortEn: 'Plus',
    monthlyPriceEgp: 199,
    monthlyAiCredits: 150,
  },
  pro: {
    tier: 'pro',
    nameAr: 'باقة المعلم برو (Pro)',
    nameEn: 'Teacher Pro',
    shortAr: 'Pro',
    shortEn: 'Pro',
    monthlyPriceEgp: 299,
    monthlyAiCredits: 300,
  },
};

export const TEACHER_PLAN_QUOTAS = {
  free: {
    maxCourses: 1,
    maxLessons: 3,
    maxGroups: 1,
    maxStudentsPerGroup: 50,
    maxStudents: 50,
    allowsAi: false,
    monthlyAiCredits: 0,
  },
  plus: {
    maxCourses: null,
    maxLessons: null,
    maxGroups: 12,
    maxStudentsPerGroup: null,
    maxStudents: null,
    allowsAi: true,
    monthlyAiCredits: 150,
  },
  pro: {
    maxCourses: null,
    maxLessons: null,
    maxGroups: null,
    maxStudentsPerGroup: null,
    maxStudents: null,
    allowsAi: true,
    monthlyAiCredits: 300,
  },
};

export const TEACHER_SUBSCRIPTION_CATALOG = [
  {
    id: 'teacher-plan-free',
    tier: 'free',
    nameAr: 'الباقة المجانية للمعلم',
    nameEn: 'Teacher Free',
    subtitleAr: 'ابدأ تجربتك على المنصة بإنشاء كورس واحد ومجموعة واحدة مجاناً.',
    subtitleEn: 'Start on the platform with 1 course, up to 3 lessons, and 1 study group for free.',
    color: 'var(--text-secondary)',
    popular: false,
    pricing: {
      monthly: {
        priceEgp: 0,
        originalPriceEgp: null,
        periodAr: 'مجاناً مدى الحياة',
        periodEn: 'Forever Free',
        badgeAr: 'مجانية 100%',
        badgeEn: '100% Free',
      },
      term: {
        priceEgp: 0,
        originalPriceEgp: null,
        periodAr: 'مجاناً مدى الحياة',
        periodEn: 'Forever Free',
        badgeAr: 'مجانية 100%',
        badgeEn: '100% Free',
      },
      annual: {
        priceEgp: 0,
        originalPriceEgp: null,
        periodAr: 'مجاناً مدى الحياة',
        periodEn: 'Forever Free',
        badgeAr: 'مجانية 100%',
        badgeEn: '100% Free',
      },
    },
    featuresAr: [
      'إنشاء كورس دراسي واحد (1 كورس فقط)',
      'رفع حتى 3 حصص دراسية (صوت أو فيديو أو PDF) بدون AI',
      'إنشاء مجموعة دراسية واحدة فقط بحد أقصى 50 طالب',
      'إدارة قائمة طلاب المجموعة وتسجيل الحضور والغياب بالباركود',
    ],
    featuresEn: [
      'Create 1 active course',
      'Upload up to 3 lessons (Audio, Video, or PDF) without AI',
      'Create 1 study group with up to 50 students max',
      'Student roster management and QR attendance tracking',
    ],
    limitationsAr: [
      'الجدول الأسبوعي المنظّم للمجموعات والحصص',
      'الامتحانات الإلكترونية والواجبات ودوري الكورس والشهادات والماليات',
      'كافة أدوات الذكاء الاصطناعي (AI) على الحصص',
    ],
    limitationsEn: [
      'Weekly timetable organizer for groups & sessions',
      'Exams, Homework grading, Course Leagues, Certificates & Financials',
      'All lesson AI capabilities (Transcript, Mind Map & Smart Chapters)',
    ],
  },
  {
    id: 'teacher-plan-plus',
    tier: 'plus',
    nameAr: 'باقة المعلم بلس (Plus)',
    nameEn: 'Teacher Plus',
    subtitleAr: '150 كريدت ذكاء اصطناعي شهرياً + كل أدوات التدريس والمجموعات والامتحانات والماليات.',
    subtitleEn: '150 monthly AI credits + full teaching suite (up to 12 groups, unlimited courses & lessons, exams & financials).',
    monthlyAiCredits: 150,
    color: '#0284C7',
    popular: true,
    pricing: {
      monthly: {
        priceEgp: 199,
        originalPriceEgp: null,
        periodAr: 'اشتراك شهري (30 يوماً)',
        periodEn: 'Monthly (30 days)',
        badgeAr: '150 كريدت AI شهرياً',
        badgeEn: '150 AI Credits / mo',
      },
      term: {
        priceEgp: 995,
        originalPriceEgp: null,
        periodAr: 'نصف سنة دراسية (5 شهور)',
        periodEn: 'Semester Pass (5 Months)',
        badgeAr: '150 كريدت / شهر × 5 شهور',
        badgeEn: '150 credits/mo × 5 mo',
      },
      annual: {
        priceEgp: 1990,
        originalPriceEgp: null,
        periodAr: 'سنة دراسية كاملة (10 شهور)',
        periodEn: 'Full Academic Year',
        badgeAr: '150 كريدت / شهر × 10 شهور',
        badgeEn: '150 credits/mo × 10 mo',
      },
    },
    featuresAr: [
      '150 كريدت ذكاء اصطناعي شهرياً (التفريغ النصي، الملخصات، خرائط المفاهيم والفصول الذكية)',
      'إنشاء حتى 12 مجموعة دراسية بعدد طلاب مفتوح وكورسات وحصص غير محدودة',
      'الجدول الأسبوعي الكامل لتنظيم مواعيد المجموعات والملاحظات بدون تعارض',
      'الامتحانات الإلكترونية وبنك الأسئلة + الواجبات والتصحيح الكامل',
      'دوري الكورس التنافسي، الشهادات المعتمدة بكود QR، وإدارة المدفوعات والماليات',
      'إمكانية شراء كريدت إضافي في أي وقت (150 كريدت بـ 69 ج.م أو 600 كريدت بـ 249 ج.م)',
    ],
    featuresEn: [
      '150 AI credits/month (AI Transcript, Summaries, Concept Maps & Smart Chapters)',
      'Create up to 12 study groups with unlimited students, courses & lessons',
      'Full Weekly Schedule organizer with conflict detection & notes',
      'Online Exams, Question Bank & Homework grading workflows',
      'Course Leagues, QR-verified Certificates & Direct Financials',
      'Buy extra credit packs anytime (150 for 69 EGP or 600 for 249 EGP)',
    ],
    limitationsAr: [
      'الحد الأقصى 12 مجموعة دراسية (أكثر من ذلك متاح في برو)',
    ],
    limitationsEn: [
      'Up to 12 study groups (unlimited in Teacher Pro)',
    ],
  },
  {
    id: 'teacher-plan-pro',
    tier: 'pro',
    nameAr: 'باقة المعلم برو (Pro)',
    nameEn: 'Teacher Pro',
    subtitleAr: '300 كريدت ذكاء اصطناعي شهرياً + مجموعات غير محدودة + كافة أدوات التدريس والـ AI.',
    subtitleEn: '300 monthly AI credits + unlimited study groups + the complete AI lesson studio & workspace.',
    monthlyAiCredits: 300,
    color: '#1588C7',
    popular: false,
    pricing: {
      monthly: {
        priceEgp: 299,
        originalPriceEgp: null,
        periodAr: 'اشتراك شهري (30 يوماً)',
        periodEn: 'Monthly (30 days)',
        badgeAr: '300 كريدت AI • مجموعات مفتوحة',
        badgeEn: '300 AI Credits • Unlimited Groups',
      },
      term: {
        priceEgp: 1495,
        originalPriceEgp: null,
        periodAr: 'نصف سنة دراسية (5 شهور)',
        periodEn: 'Semester Pass (5 Months)',
        badgeAr: '300 كريدت / شهر × 5 شهور',
        badgeEn: '300 credits/mo × 5 mo',
      },
      annual: {
        priceEgp: 2990,
        originalPriceEgp: null,
        periodAr: 'سنة دراسية كاملة (10 شهور)',
        periodEn: 'Full Academic Year',
        badgeAr: '300 كريدت / شهر × 10 شهور',
        badgeEn: '300 credits/mo × 10 mo',
      },
    },
    featuresAr: [
      '300 كريدت ذكاء اصطناعي شهرياً (ضعف رصيد بلس — مع إمكانية شراء كريدت زيادة)',
      'إنشاء عدد غير محدود من المجموعات الدراسية والكورسات والحصص',
      'التفريغ النصي الذكي المتزامن للحصص بالذكاء الاصطناعي (AI Speech-to-Text)',
      'توليد خرائط المفاهيم التفاعلية (NotebookLM Concept Graph) وفهرسة الفصول الذكية',
      'أقل عمولة منصة (5%) + حماية العلامة المائية وتنبيهات أولياء الأمور',
    ],
    featuresEn: [
      '300 AI credits/month (2x Plus allowance + extra credit packs anytime)',
      'Unlimited study groups, courses and lesson uploads',
      'AI Synchronized Lesson Transcript (Speech-to-Text)',
      'AI Interactive Concept Mind Maps & Smart Chapter Indexing',
      'Lowest platform commission (5%), dynamic DRM watermark & parent alerts',
    ],
    limitationsAr: [],
    limitationsEn: [],
  },
];

export const TEACHER_FEATURE_GATES = {
  schedule: {
    key: 'schedule',
    requiredTier: 'plus',
    titleAr: 'جدول المواعيد والقاعات الأسبوعي',
    titleEn: 'Weekly Schedule & Timetable Organizer',
    descAr:
      'الجدول الأسبوعي لتنظيم مواعيد المجموعات والقاعات ومنع تعارض الحصص وتدوين الملاحظات اليومية متاح لمشتركي باقة المعلم بلس (Plus) أو باقة المعلم برو (Pro).',
    descEn:
      'The interactive weekly schedule organizer with conflict detection and daily notes requires an active Teacher Plus or Teacher Pro subscription.',
  },
  exams: {
    key: 'exams',
    requiredTier: 'plus',
    titleAr: 'بنك الأسئلة والامتحانات الإلكترونية',
    titleEn: 'Question Bank & Online Exams',
    descAr:
      'إنشاء الامتحانات الإلكترونية وبنك الأسئلة ونظام البابل شيت والتصحيح التلقائي والمقالي متاح لمشتركي باقة المعلم بلس (Plus) أو باقة المعلم برو (Pro).',
    descEn:
      'Building online exams, Bubble Sheet tests, question banks, and grading workflows requires an active Teacher Plus or Teacher Pro subscription.',
  },
  homework: {
    key: 'homework',
    requiredTier: 'plus',
    titleAr: 'الواجبات المنزلية والتصحيح',
    titleEn: 'Homework Management & Grading',
    descAr:
      'إنشاء الواجبات الدراسية واستقبال تسليمات الطلاب وتصحيحها ورصد الدرجات والملاحظات متاح لمشتركي باقة المعلم بلس (Plus) أو باقة المعلم برو (Pro).',
    descEn:
      'Assigning homework, reviewing student submissions, and grading with feedback requires an active Teacher Plus or Teacher Pro subscription.',
  },
  leagues: {
    key: 'leagues',
    requiredTier: 'plus',
    titleAr: 'دوري الكورس والتحديات التنافسية',
    titleEn: 'Course Leagues & XP Leaderboards',
    descAr:
      'إطلاق دوري الكورس التنافسي ومنح نقاط XP وتتويج أوائل الطلاب بلوحة المتصدرين متاح لمشتركي باقة المعلم بلس (Plus) أو باقة المعلم برو (Pro).',
    descEn:
      'Launching competitive course leagues, awarding XP, and crowning top students requires an active Teacher Plus or Teacher Pro subscription.',
  },
  certificates: {
    key: 'certificates',
    requiredTier: 'plus',
    titleAr: 'الشهادات المعتمدة بكود QR',
    titleEn: 'QR-Verified Academic Certificates',
    descAr:
      'إصدار شهادات الإتمام والتفوق الرقمية الموثّقة برقم تسلسلي وكود تحقق QR لطلابك متاح لمشتركي باقة المعلم بلس (Plus) أو باقة المعلم برو (Pro).',
    descEn:
      'Issuing verified digital completion and excellence certificates with serial numbers and QR codes requires an active Teacher Plus or Teacher Pro subscription.',
  },
  financials: {
    key: 'financials',
    requiredTier: 'plus',
    titleAr: 'الأرباح والمحفظة ومتابعة المدفوعات',
    titleEn: 'Earnings, Payouts & Direct Student Payments',
    descAr:
      'متابعة إيرادات الكورسات ومراجعة تحويلات الطلاب المباشرة وتأكيد الاشتراكات متاح لمشتركي باقة المعلم بلس (Plus) أو باقة المعلم برو (Pro).',
    descEn:
      'Tracking course revenue, reviewing direct student transfers, and confirming enrollments requires an active Teacher Plus or Teacher Pro subscription.',
  },
  ai_processing: {
    key: 'ai_processing',
    requiredTier: 'plus',
    isAiFeature: true,
    titleAr: 'معالجة الحصص بالذكاء الاصطناعي (AI)',
    titleEn: 'AI Lesson Processing Studio',
    descAr:
      'معالجة الحصص بالذكاء الاصطناعي تعمل بنظام الكريدت — متاحة في باقة المعلم بلس (199 ج.م • 150 كريدت) وبرو (299 ج.م • 300 كريدت) أو بشراء باقة كريدت إضافية.',
    descEn:
      'Automated AI lesson processing uses AI credits — available on Teacher Plus (199 EGP • 150 credits), Teacher Pro (299 EGP • 300 credits), or with an extra credit pack.',
  },
  ai_studio: {
    key: 'ai_studio',
    requiredTier: 'plus',
    isAiFeature: true,
    titleAr: 'أدوات الذكاء الاصطناعي في استوديو التسجيل',
    titleEn: 'AI Recording Studio Capabilities',
    descAr:
      'تفعيل الذكاء الاصطناعي على الحصص أثناء التسجيل والرفع متاح برصيد الكريدت في باقة المعلم بلس (150 كريدت) أو برو (300 كريدت).',
    descEn:
      'Enabling AI lesson analysis during recording and upload uses AI credits on Teacher Plus (150 credits) or Teacher Pro (300 credits).',
  },
  ai_transcript: {
    key: 'ai_transcript',
    requiredTier: 'plus',
    isAiFeature: true,
    titleAr: 'التفريغ النصي الذكي للحصة (AI Speech-to-Text)',
    titleEn: 'AI Synchronized Lesson Transcript',
    descAr:
      'التفريغ النصي المتزامن للحصص بالذكاء الاصطناعي (1 كريدت = دقيقة صوت) متاح في باقة المعلم بلس (150 كريدت) أو برو (300 كريدت).',
    descEn:
      'AI synchronized lesson transcription (1 credit = 1 audio minute) is available on Teacher Plus (150 credits) or Teacher Pro (300 credits).',
  },
  ai_mindmap: {
    key: 'ai_mindmap',
    requiredTier: 'plus',
    isAiFeature: true,
    titleAr: 'خريطة المفاهيم الذكية (AI Concept Mind Map)',
    titleEn: 'AI Interactive Concept Mind Map',
    descAr:
      'توليد خرائط المفاهيم التفاعلية (NotebookLM) على الحصص بالذكاء الاصطناعي متاح في باقة المعلم بلس (150 كريدت) أو برو (300 كريدت).',
    descEn:
      'Generating interactive NotebookLM concept mind maps for lessons is available on Teacher Plus (150 credits) or Teacher Pro (300 credits).',
  },
};

export function normalizeTeacherPlanTier(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  return clean === 'pro' || clean === 'plus' ? clean : 'free';
}

export function getTeacherFeatureGate(featureKey) {
  return TEACHER_FEATURE_GATES[featureKey] || null;
}

export function hasTeacherFeatureAccess(planTier, featureKey, remainingCredits = 0) {
  const gate = getTeacherFeatureGate(featureKey);
  if (!gate) return true;
  if (gate.isAiFeature && Number(remainingCredits) > 0) return true;
  const currentRank = TEACHER_TIER_RANK[normalizeTeacherPlanTier(planTier)] ?? 0;
  const requiredRank = TEACHER_TIER_RANK[gate.requiredTier] ?? 0;
  return currentRank >= requiredRank;
}

export function getTeacherPlanQuotas(planTier) {
  const tier = normalizeTeacherPlanTier(planTier);
  return TEACHER_PLAN_QUOTAS[tier] || TEACHER_PLAN_QUOTAS.free;
}
