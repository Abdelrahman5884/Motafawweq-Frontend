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
      'حتى 100 مستخدم نشط',
      'حتى 3 معلمين ومجموعتين',
      'فرع واحد وقاعة واحدة',
      'حضور يدوي ولوحة تحكم أساسية',
    ],
    featuresEn: [
      'Up to 100 active users',
      'Up to 3 teachers & 2 groups',
      '1 branch & 1 hall',
      'Manual attendance & core dashboard',
    ],
    limitationsAr: [
      'ماسح الباركود و QR للحضور',
      'الجدول الأسبوعي ومنع التعارض',
      'الموظفون وسجل العمليات والتقارير',
    ],
    limitationsEn: [
      'QR & Barcode scanner',
      'Weekly schedule & conflict detection',
      'Staff, audit logs & reports',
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
      'حتى 500 مستخدم و12 معلماً',
      '5 فروع · 8 قاعات · 15 موظفاً · 20 مجموعة',
      'ماسح الباركود و QR والجدول الأسبوعي',
      'بوابة ولي الأمر',
    ],
    featuresEn: [
      'Up to 500 users & 12 teachers',
      '5 branches · 8 halls · 15 staff · 20 groups',
      'QR scanner & weekly master schedule',
      'Parent Portal access',
    ],
    limitationsAr: [
      'سجل العمليات والتقرير التنفيذي',
      'إشعارات واتساب والهوية المخصصة',
    ],
    limitationsEn: [
      'Audit logs & executive reports',
      'WhatsApp alerts & White-Label',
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
      'مستخدمون ومعلمون وفروع وقاعات بلا حدود',
      'هوية مخصصة (White-label) وإشعارات واتساب',
      'سجل العمليات والتقرير التنفيذي',
      'ماسح الباركود، الجدول الشامل، وبوابة ولي الأمر',
    ],
    featuresEn: [
      'Unlimited users, teachers, branches & halls',
      'White-Label branding & WhatsApp alerts',
      'Audit logs & executive reports',
      'QR scanner, master schedule & Parent Portal',
    ],
    limitationsAr: [],
    limitationsEn: [],
  },
];

export const CENTER_FEATURE_GATES = {
  qr_scanner: {
    key: 'qr_scanner',
    requiredTier: 'plus',
    titleAr: 'ماسح الباركود و QR',
    titleEn: 'QR & Barcode Scanner',
    descAr: 'تسجيل الحضور بالباركود أو الكاميرا متاح على باقة بلس وبرو.',
    descEn: 'Barcode and camera attendance scanning requires Center Plus or Pro.',
  },
  master_schedule: {
    key: 'master_schedule',
    requiredTier: 'plus',
    titleAr: 'الجدول الأسبوعي',
    titleEn: 'Weekly Schedule',
    descAr: 'الجدول الأسبوعي وحجز المواعيد بدون تعارض متاح على باقة بلس وبرو.',
    descEn: 'The weekly schedule and conflict-free booking require Center Plus or Pro.',
  },
  staff_management: {
    key: 'staff_management',
    requiredTier: 'plus',
    titleAr: 'إدارة الموظفين',
    titleEn: 'Staff Management',
    descAr: 'إضافة الموظفين وتحديد صلاحياتهم متاح على باقة بلس وبرو.',
    descEn: 'Managing staff and permissions requires Center Plus or Pro.',
  },
  financials: {
    key: 'financials',
    requiredTier: 'plus',
    titleAr: 'النظام المالي',
    titleEn: 'Financials',
    descAr: 'المصروفات وتسويات المعلمين متاحة على باقة بلس وبرو.',
    descEn: 'Expenses and teacher settlements require Center Plus or Pro.',
  },
  audit_logs: {
    key: 'audit_logs',
    requiredTier: 'pro',
    titleAr: 'سجل العمليات',
    titleEn: 'Audit Log',
    descAr: 'سجل العمليات والرقابة متاح على باقة برو.',
    descEn: 'Security audit logs require Center Pro.',
  },
  executive_reports: {
    key: 'executive_reports',
    requiredTier: 'pro',
    titleAr: 'التقرير التنفيذي',
    titleEn: 'Executive Report',
    descAr: 'التقرير الشامل للفروع والقاعات متاح على باقة برو.',
    descEn: 'Executive operational reports require Center Pro.',
  },
  whatsapp_alerts: {
    key: 'whatsapp_alerts',
    requiredTier: 'pro',
    titleAr: 'إشعارات واتساب',
    titleEn: 'WhatsApp Alerts',
    descAr: 'إرسال تنبيهات الغياب عبر واتساب متاح على باقة برو.',
    descEn: 'WhatsApp parent alerts require Center Pro.',
  },
  cloud_backup: {
    key: 'cloud_backup',
    requiredTier: 'pro',
    titleAr: 'النسخ الاحتياطي السحابي',
    titleEn: 'Cloud Backups',
    descAr: 'النسخ الاحتياطي السحابي متاح على باقة برو.',
    descEn: 'Cloud backups require Center Pro.',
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
