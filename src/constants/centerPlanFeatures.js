/**
 * Motafawweq — Center Subscription Plans, Quotas & Feature Gating Registry
 * Mirrors App\Enums\CenterPlanTier & CenterBillingService::getPlansCatalog().
 */

export const CENTER_TIER_RANK = {
  free: 0,
  plus: 1,
  pro: 2,
};

export const CENTER_PLANS = {
  free: {
    tier: 'free',
    nameAr: 'باقة السنتر المجانية',
    nameEn: 'Center Free',
    shortAr: 'مجاني',
    shortEn: 'Free',
    monthlyPriceEgp: 0,
  },
  plus: {
    tier: 'plus',
    nameAr: 'باقة السنتر بلس (Plus)',
    nameEn: 'Center Plus',
    shortAr: 'Plus',
    shortEn: 'Plus',
    monthlyPriceEgp: 200,
  },
  pro: {
    tier: 'pro',
    nameAr: 'باقة السنتر برو (Pro)',
    nameEn: 'Center Pro',
    shortAr: 'Pro',
    shortEn: 'Pro',
    monthlyPriceEgp: 400,
  },
};

export const CENTER_PLAN_QUOTAS = {
  free: {
    maxUsers: 100,
    maxGroups: 2,
    maxBranches: 1,
    maxRooms: 1,
    maxTeachers: 3,
    maxStaff: 0,
    allowsAi: false,
  },
  plus: {
    maxUsers: 500,
    maxGroups: 20,
    maxBranches: 5,
    maxRooms: 8,
    maxTeachers: 12,
    maxStaff: 15,
    allowsAi: false,
  },
  pro: {
    maxUsers: null,
    maxGroups: null,
    maxBranches: null,
    maxRooms: null,
    maxTeachers: null,
    maxStaff: null,
    allowsAi: false,
  },
};

export const CENTER_SUBSCRIPTION_CATALOG = [
  {
    id: 'plan-center-free',
    tier: 'free',
    nameAr: 'باقة السنتر المجانية',
    nameEn: 'Center Free',
    taglineAr: '100 مستخدم · 3 مدرسين · بدون AI',
    taglineEn: '100 users · 3 teachers · No AI',
    popular: false,
    pricing: {
      monthly: {
        priceEgp: 0,
        originalPriceEgp: null,
        periodAr: 'دائم مجاناً',
        periodEn: 'Free Forever',
        badgeAr: '100 مستخدم • 3 مدرسين • بدون AI',
        badgeEn: '100 Users • 3 Teachers • No AI',
      },
      term: {
        priceEgp: 0,
        originalPriceEgp: null,
        periodAr: 'دائم مجاناً',
        periodEn: 'Free Forever',
        badgeAr: 'مجانية 100%',
        badgeEn: '100% Free',
      },
      annual: {
        priceEgp: 0,
        originalPriceEgp: null,
        periodAr: 'دائم مجاناً',
        periodEn: 'Free Forever',
        badgeAr: 'مجانية 100%',
        badgeEn: '100% Free',
      },
    },
    featuresAr: [
      'سعة استيعاب حتى 100 مستخدم نشط (طلاب ومعلمون)',
      'إدارة حتى 3 مدرسين ومجموعاتهم الدراسية',
      'فرع واحد رئيسي وقاعة دراسية واحدة وتسجيل حضور يدوي',
      'لوحة تحكم أساسية لمتابعة المجموعات والامتحانات',
      'باقة إدارية بالكامل بدون أدوات ذكاء اصطناعي (AI)',
    ],
    featuresEn: [
      'Up to 100 active users (students & teachers)',
      'Manage up to 3 teachers and their study cohorts',
      '1 main branch, 1 classroom & manual attendance tracking',
      'Essential center overview dashboard',
      'Management-focused plan — No AI tools included',
    ],
    limitationsAr: [
      'ماسح الباركود و QR للحضور الفوري (USB والكاميرا)',
      'الجدول الأسبوعي الشامل ومنع تعارض القاعات',
      'إدارة الموظفين الإداريين والصلاحيات',
      'سجل العمليات والرقابة والأمان والتقرير التنفيذي',
      'الماليات وتسويات المعلمين والنسخ الاحتياطي السحابي',
    ],
    limitationsEn: [
      'Instant QR & Barcode attendance scanner (USB & Camera)',
      'Weekly master schedule & conflict detection',
      'Administrative staff accounts & permissions',
      'Security audit logs & executive performance reports',
      'Financials ERP, settlements & cloud backups',
    ],
  },
  {
    id: 'plan-center-plus',
    tier: 'plus',
    nameAr: 'باقة السنتر بلس',
    nameEn: 'Center Plus',
    taglineAr: '500 مستخدم · 12 مدرس · بوابة ولي الأمر · بدون AI',
    taglineEn: '500 users · 12 teachers · Parent Portal · No AI',
    popular: false,
    pricing: {
      monthly: {
        priceEgp: 200,
        originalPriceEgp: null,
        periodAr: 'شهرياً (30 يوماً)',
        periodEn: 'Monthly (30 days)',
        badgeAr: '500 مستخدم • 12 مدرس • بدون AI',
        badgeEn: '500 Users • 12 Teachers • No AI',
      },
      term: {
        priceEgp: 1000,
        originalPriceEgp: null,
        periodAr: 'للترم (5 شهور)',
        periodEn: 'Semester (5 mo)',
        badgeAr: '5 شهور متصلة',
        badgeEn: '5 Months',
      },
      annual: {
        priceEgp: 2000,
        originalPriceEgp: null,
        periodAr: 'سنة دراسية (10 شهور)',
        periodEn: 'Full Year (10 mo)',
        badgeAr: '10 شهور متصلة',
        badgeEn: '10 Months',
      },
    },
    featuresAr: [
      'سعة حتى 500 مستخدم نشط مسجل بالسنتر',
      'حتى 12 معلماً، 5 فروع، 8 قاعات، 15 موظفاً و 20 مجموعة',
      'بوابة ولي الأمر لمتابعة الحضور والدرجات والمدفوعات',
      'ماسح الباركود و QR الفوري (USB + كاميرا) والجدول الأسبوعي الشامل',
      'نظام الماليات وتسويات المعلمين (بدون AI • متابعة تخزين الحصص)',
    ],
    featuresEn: [
      'Up to 500 active center users capacity',
      'Up to 12 teachers, 5 branches, 8 classrooms, 15 staff & 20 cohorts',
      'Parent Portal access for attendance, grades & payment tracking',
      'High-speed QR / Barcode scanner & conflict-free master schedule',
      'Financials ERP & settlements (No AI • session storage tracking)',
    ],
    limitationsAr: [
      'سجل العمليات والرقابة والأمان (Audit Log)',
      'التقرير التنفيذي الشامل لأداء السنتر والفروع',
      'إشعارات واتساب، الهوية المستقلة، والنسخ الاحتياطي السحابي',
    ],
    limitationsEn: [
      'Security Audit Log trail',
      'Executive Performance Report',
      'WhatsApp parent alerts, White-Label & Cloud Backups',
    ],
  },
  {
    id: 'plan-center-pro',
    tier: 'pro',
    nameAr: 'باقة السنتر برو',
    nameEn: 'Center Pro',
    taglineAr: 'مستخدمون ومدرسون بلا حد · White-label وواتساب · بدون AI',
    taglineEn: 'Unlimited users & teachers · White-Label & WhatsApp · No AI',
    popular: true,
    pricing: {
      monthly: {
        priceEgp: 400,
        originalPriceEgp: null,
        periodAr: 'شهرياً (30 يوماً)',
        periodEn: 'Monthly (30 days)',
        badgeAr: 'مفتوح بالكامل • White-label وواتساب',
        badgeEn: 'Unlimited • White-Label & WhatsApp',
      },
      term: {
        priceEgp: 2000,
        originalPriceEgp: null,
        periodAr: 'للترم (5 شهور)',
        periodEn: 'Semester (5 mo)',
        badgeAr: '5 شهور متصلة',
        badgeEn: '5 Months',
      },
      annual: {
        priceEgp: 4000,
        originalPriceEgp: null,
        periodAr: 'سنة دراسية (10 شهور)',
        periodEn: 'Full Year (10 mo)',
        badgeAr: '10 شهور متصلة',
        badgeEn: '10 Months',
      },
    },
    featuresAr: [
      'عدد غير محدود من المستخدمين، الطلاب، المعلمين، الفروع والقاعات',
      'الهوية المخصصة بالكامل (White-label) وإشعارات واتساب لأولياء الأمور',
      'بوابة ولي الأمر الكاملة، سجل الرقابة والأمان (Audit Log) والتقرير التنفيذي',
      'ماسح الباركود، الجدول الشامل، الماليات والنسخ الاحتياطي السحابي',
      'باقة إدارية متكاملة بدون AI (متابعة تخزين الحصص 0.3 ج.م/حصة فقط)',
    ],
    featuresEn: [
      'Unlimited active users, students, teachers, branches & classrooms',
      'Full White-Label branding & automated WhatsApp parent alerts',
      'Parent Portal, Security Audit Logs & Executive Performance Reports',
      'QR scanner, master schedule, financials ERP & cloud backups',
      'Complete management suite — No AI (0.3 EGP/session storage tracking)',
    ],
    limitationsAr: [],
    limitationsEn: [],
  },
];

export const CENTER_FEATURE_GATES = {
  qr_scanner: {
    key: 'qr_scanner',
    requiredTier: 'plus',
    titleAr: 'ماسح الباركود و QR للحضور الفوري',
    titleEn: 'Instant QR & Barcode Attendance Scanner',
    descAr:
      'تسجيل الحضور الفوري بمسح الباركود (جهاز USB، الكاميرا المباشرة، أو صورة الباركود) متاح لمشتركي باقة السنتر بلس (Plus) أو برو (Pro). يمكنك متابعة الحضور يدوياً على الباقة المجانية.',
    descEn:
      'High-speed barcode & QR attendance scanning (USB gun, live camera, or photo scan) requires Center Plus or Center Pro. Manual attendance remains available on Free.',
  },
  master_schedule: {
    key: 'master_schedule',
    requiredTier: 'plus',
    titleAr: 'الجدول الأسبوعي الشامل ومنع التعارض',
    titleEn: 'Weekly Master Schedule & Conflict Prevention',
    descAr:
      'الجدول الأسبوعي التفاعلي لعرض جميع الحصص، المواعيد الشاغرة بالقاعات، ومنع تعارض القاعات والمعلمين تلقائياً متاح لمشتركي باقة السنتر بلس (Plus) أو برو (Pro).',
    descEn:
      'The interactive weekly master schedule, open slot booking, and automated conflict detection require Center Plus or Center Pro.',
  },
  staff_management: {
    key: 'staff_management',
    requiredTier: 'plus',
    titleAr: 'إدارة الموظفين الإداريين والصلاحيات',
    titleEn: 'Administrative Staff & Permissions',
    descAr:
      'إضافة موظفي الاستقبال والخزينة وتعيين الصلاحيات وربطهم بالفروع متاح لمشتركي باقة السنتر بلس (Plus — حتى 15 موظفاً) أو برو (Pro — بلا حدود).',
    descEn:
      'Managing receptionists, cashiers, and staff permissions across branches requires Center Plus (up to 15 staff) or Center Pro (unlimited).',
  },
  financials: {
    key: 'financials',
    requiredTier: 'plus',
    titleAr: 'النظام المالي وتسويات المعلمين',
    titleEn: 'Financials ERP & Teacher Settlements',
    descAr:
      'إدارة الإيرادات والمصروفات وتسوية مستحقات المعلمين ومتابعة المتأخرات متاحة لمشتركي باقة السنتر بلس (Plus) أو برو (Pro).',
    descEn:
      'Center revenue ledgers, expenses, teacher commission settlements, and dues tracking require Center Plus or Center Pro.',
  },
  audit_logs: {
    key: 'audit_logs',
    requiredTier: 'pro',
    titleAr: 'سجل العمليات والرقابة والأمان (Audit Log)',
    titleEn: 'Immutable Security Audit Trail',
    descAr:
      'توثيق ومراقبة جميع العمليات الإدارية والأمنية بالسنتر مع البحث والترقيم والتدقيق الكامل متاح حصرياً لمشتركي باقة السنتر برو (Pro).',
    descEn:
      'Full immutable audit trail logging all administrative and security actions is exclusively available on Center Pro.',
  },
  executive_reports: {
    key: 'executive_reports',
    requiredTier: 'pro',
    titleAr: 'التقرير التنفيذي لأداء السنتر والفروع',
    titleEn: 'Executive Performance Report',
    descAr:
      'استخراج التقرير التنفيذي الشامل لمقارنة أداء الفروع ونسب إشغال القاعات والمجموعات متاح حصرياً لمشتركي باقة السنتر برو (Pro).',
    descEn:
      'Generating executive reports benchmarking branches, classroom utilization, and operations is exclusively available on Center Pro.',
  },
  whatsapp_alerts: {
    key: 'whatsapp_alerts',
    requiredTier: 'pro',
    titleAr: 'إشعارات واتساب الفورية لأولياء الأمور',
    titleEn: 'Automated WhatsApp Parent Alerts',
    descAr:
      'إرسال تنبيهات الحضور والغياب التلقائية لأولياء الأمور عبر واتساب متاح حصرياً لمشتركي باقة السنتر برو (Pro).',
    descEn:
      'Automated WhatsApp attendance and absence alerts for parents are exclusively available on Center Pro.',
  },
  cloud_backup: {
    key: 'cloud_backup',
    requiredTier: 'pro',
    titleAr: 'النسخ الاحتياطي السحابي المشفّر',
    titleEn: 'Encrypted Cloud Backups',
    descAr:
      'إنشاء واستعادة النسخ الاحتياطية السحابية لبيانات السنتر متاح حصرياً لمشتركي باقة السنتر برو (Pro).',
    descEn:
      'Automated encrypted cloud backups for center data are exclusively available on Center Pro.',
  },
};

export function normalizeCenterPlanTier(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  if (clean === 'pro' || clean === 'plan-center-pro') return 'pro';
  if (clean === 'plus' || clean === 'plan-center-plus') return 'plus';
  return 'free';
}

export function getCenterFeatureGate(featureKey) {
  return CENTER_FEATURE_GATES[featureKey] || null;
}

export function hasCenterFeatureAccess(planTier, featureKey) {
  const gate = getCenterFeatureGate(featureKey);
  if (!gate) return true;
  const currentRank = CENTER_TIER_RANK[normalizeCenterPlanTier(planTier)] ?? 0;
  const requiredRank = CENTER_TIER_RANK[gate.requiredTier] ?? 0;
  return currentRank >= requiredRank;
}

export function getCenterPlanQuotas(planTier) {
  const tier = normalizeCenterPlanTier(planTier);
  return CENTER_PLAN_QUOTAS[tier] || CENTER_PLAN_QUOTAS.free;
}
