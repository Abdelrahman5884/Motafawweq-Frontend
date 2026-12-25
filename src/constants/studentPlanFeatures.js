/**
 * Motafawweq — Student Subscription Plans, AI Credits & Feature Gating Registry
 * Mirrors App\Enums\StudentPlanTier & StudentBillingService::getPlansCatalog().
 * 3 Tiers (Dec 2026):
 * - Free: 0 EGP/mo — 0 AI credits (Leagues, Gamification, Certificates, Analytics included free)
 * - Plus: 75 EGP/mo — 150 AI credits/mo (unlocks full AI study suite)
 * - Pro: 149 EGP/mo — 300 AI credits/mo (2x AI credits + priority processing)
 */

export const STUDENT_TIER_RANK = {
  free: 0,
  plus: 1,
  pro: 2,
};

export const AI_CREDIT_PACKS = [
  {
    key: 'pack_150',
    credits: 150,
    priceEgp: 69,
    costEgp: 47,
    nameAr: 'باقة 150 كريدت إضافي',
    nameEn: '150 Extra AI Credits',
    taglineAr: 'تكفي حوالي 150 دقيقة صوت أو ~1,150 صفحة نصية',
    taglineEn: 'Covers ~150 audio minutes or ~1,150 text pages',
    badgeAr: 'شحن سريع',
    badgeEn: 'Quick Top-Up',
    popular: false,
  },
  {
    key: 'pack_600',
    credits: 600,
    priceEgp: 249,
    costEgp: 188,
    nameAr: 'باقة 600 كريدت إضافي',
    nameEn: '600 Extra AI Credits',
    taglineAr: 'تكفي 10 ساعات صوت كاملة • توفير 10% على الكريدت',
    taglineEn: 'Covers 10 full audio hours • Save 10% per credit',
    badgeAr: 'الأكثر توفيراً',
    badgeEn: 'Best Value',
    popular: true,
  },
];

export const STUDENT_PLANS = {
  free: {
    tier: 'free',
    nameAr: 'باقة الطالب المجانية',
    nameEn: 'Student Free',
    shortAr: 'مجاني',
    shortEn: 'Free',
    monthlyPriceEgp: 0,
    monthlyAiCredits: 0,
  },
  plus: {
    tier: 'plus',
    nameAr: 'باقة الطالب بلس (Plus)',
    nameEn: 'Student Plus',
    shortAr: 'Plus',
    shortEn: 'Plus',
    monthlyPriceEgp: 75,
    monthlyAiCredits: 150,
  },
  pro: {
    tier: 'pro',
    nameAr: 'باقة الطالب برو (Pro)',
    nameEn: 'Student Pro',
    shortAr: 'Pro',
    shortEn: 'Pro',
    monthlyPriceEgp: 149,
    monthlyAiCredits: 300,
  },
};

export const STUDENT_FEATURE_GATES = {
  league: {
    key: 'league',
    requiredTier: 'free',
    titleAr: 'دوري المتفوقين والترتيب',
    titleEn: 'Honors League & Leaderboard',
    descAr: 'دوري المعلمين ودوري أبطال الجمهورية ونظام النقاط والترتيب متاح مجاناً لجميع الطلاب.',
    descEn: 'Teacher Course Leagues, Republic League, and official rankings are included free for all students.',
  },
  gamification: {
    key: 'gamification',
    requiredTier: 'free',
    titleAr: 'الإنجازات والجوائز والتحديات',
    titleEn: 'Achievements, Badges & Challenges',
    descAr: 'لوحة إنجازاتك، التحديات الأسبوعية، شارات التميز، وخريطة الالتزام اليومي متاحة مجاناً لجميع الطلاب.',
    descEn: 'Achievements hub, weekly challenges, badges, and activity heatmap are included free for all students.',
  },
  certificates: {
    key: 'certificates',
    requiredTier: 'free',
    titleAr: 'الشهادات المعتمدة بكود QR',
    titleEn: 'Verified QR Certificates',
    descAr: 'إصدار وتحميل شهادات الإتمام والتفوق الرسمية الموثّقة برقم تسلسلي وكود QR متاح مجاناً لجميع الطلاب.',
    descEn: 'Official verified certificates with serial numbers and QR verification are included free for all students.',
  },
  quiz: {
    key: 'quiz',
    requiredTier: 'free',
    titleAr: 'الكويزات والتدريبات الذكية',
    titleEn: 'Practice Quizzes & Question Banks',
    descAr: 'الاختبارات التدريبية متاحة لجميع الطلاب، وتوليد الكويزات بالذكاء الاصطناعي يعمل بنظام الكريدت (Plus / Pro أو رصيد إضافي).',
    descEn: 'Practice quizzes are available to all students; AI quiz generation uses AI credits (Plus / Pro or extra credit packs).',
  },
  'smart-lecture': {
    key: 'smart-lecture',
    requiredTier: 'plus',
    isAiFeature: true,
    titleAr: 'تحويل المحاضرة بالذكاء الاصطناعي (AI)',
    titleEn: 'AI Smart Lecture Converter',
    descAr:
      'تحويل محاضرات الصوت والفيديو وملفات PDF إلى ملخصات وخرائط مفاهيم وكويزات يعمل بنظام الكريدت — متاح في باقة الطالب بلس (75 ج.م • 150 كريدت) وبرو (149 ج.م • 300 كريدت) أو بشراء باقة كريدت إضافية.',
    descEn:
      'Converting audio, video, and PDF lectures into summaries, mind maps, and quizzes uses AI credits — available on Student Plus (75 EGP • 150 credits), Student Pro (149 EGP • 300 credits), or with an extra credit pack.',
  },
  'converted-lectures': {
    key: 'converted-lectures',
    requiredTier: 'plus',
    isAiFeature: true,
    titleAr: 'أرشيف المحاضرات المحولة بالـ AI',
    titleEn: 'AI Converted Lectures Archive',
    descAr:
      'الوصول إلى أرشيف المحاضرات المحولة بالذكاء الاصطناعي متاح لمشتركي باقة الطالب بلس (150 كريدت) أو برو (300 كريدت) أو أصحاب رصيد الكريدت الإضافي.',
    descEn:
      'Accessing your AI-converted lectures archive is available on Student Plus (150 credits), Student Pro (300 credits), or with extra AI credits.',
  },
  revision: {
    key: 'revision',
    requiredTier: 'plus',
    isAiFeature: true,
    titleAr: 'المراجعة الذكية وخطة التفوق',
    titleEn: 'Smart Revision Planner',
    descAr:
      'خطة المراجعة الشخصية الذكية وبنك الأخطاء متاحة لمشتركي باقة الطالب بلس (75 ج.م • 150 كريدت) أو برو (149 ج.م • 300 كريدت).',
    descEn:
      'Personalized AI revision planning and mistake bank review are available on Student Plus (75 EGP • 150 credits) or Student Pro (149 EGP • 300 credits).',
  },
  'weak-areas': {
    key: 'weak-areas',
    requiredTier: 'plus',
    isAiFeature: true,
    titleAr: 'مركز تقوية نقاط الضعف بالـ AI',
    titleEn: 'AI Weak-Areas Diagnostics Hub',
    descAr:
      'تشخيص نقاط الضعف وتحليل الأخطاء بالذكاء الاصطناعي يعمل بنظام الكريدت — متاح في باقة الطالب بلس (75 ج.م • 150 كريدت) أو برو (149 ج.م • 300 كريدت).',
    descEn:
      'AI weak-areas diagnostics uses AI credits — available on Student Plus (75 EGP • 150 credits) or Student Pro (149 EGP • 300 credits).',
  },
};

export function normalizeStudentPlanTier(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  if (clean === 'pro') return 'pro';
  if (clean === 'plus') return 'plus';
  return 'free';
}

export function getStudentFeatureGate(featureKey) {
  return STUDENT_FEATURE_GATES[featureKey] || null;
}

export function hasStudentFeatureAccess(planTier, featureKey, remainingCredits = 0) {
  const gate = getStudentFeatureGate(featureKey);
  if (!gate) return true;
  if (gate.isAiFeature && Number(remainingCredits) > 0) return true;
  const currentRank = STUDENT_TIER_RANK[normalizeStudentPlanTier(planTier)] ?? 0;
  const requiredRank = STUDENT_TIER_RANK[gate.requiredTier] ?? 0;
  return currentRank >= requiredRank;
}
