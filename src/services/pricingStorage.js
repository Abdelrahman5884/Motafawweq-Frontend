/**
 * Motafawweq — Platform Subscription & Package Pricing Service
 * Single source of truth for platform pricing management across:
 * - Centers (السناتر التعليمية)
 * - Teachers (المعلمون ومقدمو المحتوى)
 * - Students (الطلاب وأولياء الأمور)
 */

export const INITIAL_SUBSCRIPTION_PLANS = [
  // ── 1. Centers (السناتر التعليمية — بدون AI) ──
  {
    id: 'plan-center-free',
    targetRole: 'center',
    tierKey: 'free',
    nameAr: 'باقة السنتر المجانية',
    nameEn: 'Center Free',
    billingCycle: 'monthly',
    priceEgp: 0,
    annualPriceEgp: 0,
    monthlyAiCredits: 0,
    isActive: true,
    isPopular: false,
    badgeAr: '100 مستخدم • 3 مدرسين • بدون AI',
    badgeEn: '100 Users • 3 Teachers • No AI',
    featuresAr: [
      'سعة استيعاب حتى 100 مستخدم نشط (طلاب ومعلمون)',
      'إدارة حتى 3 مدرسين ومجموعاتهم الدراسية',
      'تسجيل الحضور اليدوي الأساسي وإدارة سجل الطلاب',
      'باقة إدارية بالكامل بدون أدوات ذكاء اصطناعي (AI)'
    ],
    featuresEn: [
      'Up to 100 active users (students & teachers)',
      'Manage up to 3 teachers and their study cohorts',
      'Basic manual student attendance & roster tracking',
      'Management plan — No AI tools included'
    ]
  },
  {
    id: 'plan-center-plus',
    targetRole: 'center',
    tierKey: 'plus',
    nameAr: 'باقة السنتر بلس (Plus)',
    nameEn: 'Center Plus',
    billingCycle: 'monthly',
    priceEgp: 200,
    annualPriceEgp: 2000,
    monthlyAiCredits: 0,
    isActive: true,
    isPopular: false,
    badgeAr: '500 مستخدم • 12 مدرس • بدون AI',
    badgeEn: '500 Users • 12 Teachers • No AI',
    featuresAr: [
      'سعة حتى 500 مستخدم نشط و 12 معلماً',
      'بوابة ولي الأمر لمتابعة الحضور والدرجات والمدفوعات',
      'ماسح الباركود و QR والجدول الأسبوعي الشامل',
      'نظام الماليات وتسويات المعلمين (بدون AI • متابعة تخزين الحصص)'
    ],
    featuresEn: [
      'Up to 500 active users and 12 teachers',
      'Parent Portal for attendance, grades & payments',
      'QR/Barcode scanner & weekly master schedule',
      'Financials ERP & settlements (No AI • storage tracking)'
    ]
  },
  {
    id: 'plan-center-pro',
    targetRole: 'center',
    tierKey: 'pro',
    nameAr: 'باقة السنتر برو (Pro)',
    nameEn: 'Center Pro',
    billingCycle: 'monthly',
    priceEgp: 400,
    annualPriceEgp: 4000,
    monthlyAiCredits: 0,
    isActive: true,
    isPopular: true,
    badgeAr: 'مفتوح بالكامل • White-label وواتساب',
    badgeEn: 'Unlimited • White-Label & WhatsApp',
    featuresAr: [
      'مستخدمون ومدرسون وفروع وقاعات بلا حدود',
      'الهوية المخصصة (White-label) وإشعارات واتساب لأولياء الأمور',
      'بوابة ولي الأمر وسجل الرقابة والأمان والتقرير التنفيذي',
      'باقة إدارية متكاملة بدون AI (متابعة تخزين الحصص فقط)'
    ],
    featuresEn: [
      'Unlimited users, teachers, branches & classrooms',
      'White-Label branding & WhatsApp parent alerts',
      'Parent Portal, Audit Logs & Executive Reports',
      'Complete management suite — No AI (storage tracking)'
    ]
  },

  // ── 2. Teachers (المعلمون — بنظام الكريدت) ──
  {
    id: 'plan-teacher-free',
    targetRole: 'teacher',
    tierKey: 'free',
    nameAr: 'الباقة المجانية للمعلم',
    nameEn: 'Teacher Free',
    billingCycle: 'monthly',
    priceEgp: 0,
    annualPriceEgp: 0,
    monthlyAiCredits: 0,
    isActive: true,
    isPopular: false,
    badgeAr: 'مجانية 100% • 0 كريدت AI',
    badgeEn: '100% Free • 0 AI Credits',
    featuresAr: [
      'إنشاء كورس واحد (حتى 3 حصص بدون AI)',
      'إنشاء مجموعة دراسية واحدة بحد أقصى 50 طالب',
      'إدارة قائمة طلاب المجموعة والحضور بالباركود',
      '0 كريدت ذكاء اصطناعي'
    ],
    featuresEn: [
      'Create 1 active course (up to 3 lessons without AI)',
      'Create 1 study group with up to 50 students',
      'Student roster and QR attendance tracking',
      '0 AI credits'
    ]
  },
  {
    id: 'plan-teacher-plus',
    targetRole: 'teacher',
    tierKey: 'plus',
    nameAr: 'باقة المعلم بلس (Plus)',
    nameEn: 'Teacher Plus',
    billingCycle: 'monthly',
    priceEgp: 199,
    annualPriceEgp: 1990,
    monthlyAiCredits: 150,
    isActive: true,
    isPopular: true,
    badgeAr: '150 كريدت AI شهرياً',
    badgeEn: '150 AI Credits / mo',
    featuresAr: [
      '150 كريدت ذكاء اصطناعي شهرياً (تفريغ وملخص وكويز وخرائط مفاهيم)',
      'إنشاء حتى 12 مجموعة دراسية وكورسات وحصص غير محدودة',
      'الجدول الأسبوعي، الامتحانات، الواجبات، الدوري، الشهادات والماليات',
      'إمكانية شراء كريدت زيادة (150 بـ 69 ج.م أو 600 بـ 249 ج.م)'
    ],
    featuresEn: [
      '150 monthly AI credits (transcript, summary, quiz & mind maps)',
      'Up to 12 study groups, unlimited courses & lessons',
      'Weekly schedule, Exams, Homework, Leagues, Certificates & Financials',
      'Extra credit packs anytime (150 for 69 EGP / 600 for 249 EGP)'
    ]
  },
  {
    id: 'plan-teacher-pro',
    targetRole: 'teacher',
    tierKey: 'pro',
    nameAr: 'باقة المعلم برو (Pro)',
    nameEn: 'Teacher Pro',
    billingCycle: 'monthly',
    priceEgp: 299,
    annualPriceEgp: 2990,
    monthlyAiCredits: 300,
    isActive: true,
    isPopular: false,
    badgeAr: '300 كريدت AI • مجموعات مفتوحة',
    badgeEn: '300 AI Credits • Unlimited Groups',
    featuresAr: [
      '300 كريدت ذكاء اصطناعي شهرياً (ضعف رصيد بلس)',
      'إنشاء عدد غير محدود من المجموعات الدراسية والكورسات والحصص',
      'التفريغ النصي الذكي وخرائط المفاهيم وفهرسة الفصول بالـ AI',
      'إمكانية شحن كريدت زيادة في أي وقت (69 ج.م / 249 ج.م)'
    ],
    featuresEn: [
      '300 monthly AI credits (2x Plus allowance)',
      'Unlimited study groups, courses & lessons',
      'AI Synchronized Transcripts, Concept Maps & Smart Chapters',
      'Extra credit packs anytime (69 EGP / 249 EGP)'
    ]
  },

  // ── 3. Students (الطلاب — بنظام الكريدت) ──
  {
    id: 'plan-student-free',
    targetRole: 'student',
    tierKey: 'free',
    nameAr: 'باقة الطالب المجانية',
    nameEn: 'Student Free',
    billingCycle: 'monthly',
    priceEgp: 0,
    annualPriceEgp: 0,
    monthlyAiCredits: 0,
    isActive: true,
    isPopular: false,
    badgeAr: 'مجانية 100% • 0 كريدت AI',
    badgeEn: '100% Free • 0 AI Credits',
    featuresAr: [
      'دخول كامل لكافة الحصص والواجبات والامتحانات والدوريات والشهادات',
      '0 كريدت ذكاء اصطناعي (الترقية أو الشحن يفتح أدوات AI)'
    ],
    featuresEn: [
      'Full access to lessons, homework, exams, leagues & QR certificates',
      '0 AI credits (upgrade or top up to unlock AI)'
    ]
  },
  {
    id: 'plan-student-plus',
    targetRole: 'student',
    tierKey: 'plus',
    nameAr: 'باقة الطالب بلس (Plus)',
    nameEn: 'Student Plus',
    billingCycle: 'monthly',
    priceEgp: 75,
    annualPriceEgp: 750,
    monthlyAiCredits: 150,
    isActive: true,
    isPopular: true,
    badgeAr: '150 كريدت AI شهرياً',
    badgeEn: '150 AI Credits / mo',
    featuresAr: [
      '150 كريدت ذكاء اصطناعي شهرياً (1 كريدت = دقيقة صوت • 0.13 لكل 100 كلمة)',
      'تحويل المحاضرات الذكي بالـ AI وتوليد كويزات البابل شيت الفورية',
      'مركز تقوية نقاط الضعف بالـ AI وخطة المراجعة الذكية',
      'إمكانية شراء كريدت زيادة (150 بـ 69 ج.م أو 600 بـ 249 ج.م)'
    ],
    featuresEn: [
      '150 monthly AI credits (1 audio min = 1 cr • 100 words = 0.13 cr)',
      'AI Smart Lecture Converter & instant Bubble-Sheet quizzes',
      'AI Weak-Areas Hub & Smart Revision Planner',
      'Extra credit packs anytime (150 for 69 EGP / 600 for 249 EGP)'
    ]
  },
  {
    id: 'plan-student-pro',
    targetRole: 'student',
    tierKey: 'pro',
    nameAr: 'باقة الطالب برو (Pro)',
    nameEn: 'Student Pro',
    billingCycle: 'monthly',
    priceEgp: 149,
    annualPriceEgp: 1490,
    monthlyAiCredits: 300,
    isActive: true,
    isPopular: false,
    badgeAr: '300 كريدت AI شهرياً • الأقوى',
    badgeEn: '300 AI Credits / mo • Best Value',
    featuresAr: [
      '300 كريدت ذكاء اصطناعي شهرياً (ضعف رصيد بلس)',
      'كافة أدوات الذكاء الاصطناعي للمذاكرة وتلخيص المحاضرات وتقوية نقاط الضعف',
      'كل مزايا الباقة المجانية والدوريات والشهادات بلا حدود',
      'أولوية في المعالجة وشحن كريدت إضافي في أي وقت'
    ],
    featuresEn: [
      '300 monthly AI credits (2x Plus allowance)',
      'Full AI study suite: lecture summaries, quizzes & weak-areas coach',
      'Everything in Student Free, leagues & QR certificates unlimited',
      'Priority AI processing & extra credit top-ups anytime'
    ]
  }
];

const STORAGE_KEY = 'motafawweq_subscription_plans_v1';

export const getSubscriptionPlans = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_SUBSCRIPTION_PLANS));
      return INITIAL_SUBSCRIPTION_PLANS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_SUBSCRIPTION_PLANS));
      return INITIAL_SUBSCRIPTION_PLANS;
    }
    return parsed;
  } catch (e) {
    console.error('Failed to read subscription plans from localStorage:', e);
    return INITIAL_SUBSCRIPTION_PLANS;
  }
};

export const saveSubscriptionPlans = (plans) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('pricing-updated', { detail: plans }));
    }
  } catch (e) {
    console.error('Failed to save subscription plans:', e);
  }
};

export const updateSubscriptionPlan = (id, fields) => {
  const current = getSubscriptionPlans();
  const updated = current.map(item => item.id === id ? { ...item, ...fields } : item);
  saveSubscriptionPlans(updated);
  return updated;
};

export const addSubscriptionPlan = (plan) => {
  const current = getSubscriptionPlans();
  const newPlan = {
    ...plan,
    id: plan.id || `plan-${plan.targetRole}-${Date.now()}`,
    isActive: plan.isActive !== undefined ? plan.isActive : true
  };
  const updated = [newPlan, ...current];
  saveSubscriptionPlans(updated);
  return updated;
};

export const deleteSubscriptionPlan = (id) => {
  const current = getSubscriptionPlans();
  const updated = current.filter(item => item.id !== id);
  saveSubscriptionPlans(updated);
  return updated;
};

export const togglePlanActive = (id) => {
  const current = getSubscriptionPlans();
  const updated = current.map(item => item.id === id ? { ...item, isActive: !item.isActive } : item);
  saveSubscriptionPlans(updated);
  return updated;
};

export const resetPlansToDefault = () => {
  saveSubscriptionPlans(INITIAL_SUBSCRIPTION_PLANS);
  return INITIAL_SUBSCRIPTION_PLANS;
};

