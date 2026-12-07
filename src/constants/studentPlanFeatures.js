/**
 * Motafawweq — Student Subscription Plans & Feature Gating Registry
 * Mirrors App\Enums\StudentPlanTier & StudentBillingService::getPlansCatalog().
 * Student plans consist of 2 tiers: Free (includes Leagues, Gamification, Certificates, Quizzes & Analytics)
 * and Pro (unlocks the complete AI study suite).
 */

export const STUDENT_TIER_RANK = {
  free: 0,
  pro: 1,
};

export const STUDENT_PLANS = {
  free: {
    tier: 'free',
    nameAr: 'باقة الطالب المجانية',
    nameEn: 'Student Free',
    shortAr: 'مجاني',
    shortEn: 'Free',
    monthlyPriceEgp: 0,
  },
  pro: {
    tier: 'pro',
    nameAr: 'باقة الطالب برو (Pro)',
    nameEn: 'Student Pro',
    shortAr: 'Pro',
    shortEn: 'Pro',
    monthlyPriceEgp: 80,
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
    descAr: 'الاختبارات التدريبية وبنوك الأسئلة غير المحدودة متاحة مجاناً لجميع الطلاب.',
    descEn: 'Unlimited practice quizzes and question banks are included free for all students.',
  },
  'smart-lecture': {
    key: 'smart-lecture',
    requiredTier: 'pro',
    titleAr: 'تحويل المحاضرة بالذكاء الاصطناعي (AI)',
    titleEn: 'AI Smart Lecture Converter',
    descAr:
      'تحويل محاضرات الصوت والفيديو وملفات PDF إلى ملخصات وخرائط مفاهيم وكويزات بابل شيت فورية متاح حصرياً لمشتركي باقة الطالب برو (Pro).',
    descEn:
      'Converting audio, video, and PDF lectures into summaries, mind maps, and Bubble-Sheet quizzes is exclusively available on Student Pro.',
  },
  'converted-lectures': {
    key: 'converted-lectures',
    requiredTier: 'pro',
    titleAr: 'أرشيف المحاضرات المحولة بالـ AI',
    titleEn: 'AI Converted Lectures Archive',
    descAr:
      'الوصول إلى أرشيف المحاضرات المحولة بالذكاء الاصطناعي وملخصاتها وخرائطها الذهنية متاح حصرياً لمشتركي باقة الطالب برو (Pro).',
    descEn:
      'Accessing your AI-converted lectures archive, summaries, and mind maps is exclusively available on Student Pro.',
  },
  revision: {
    key: 'revision',
    requiredTier: 'pro',
    titleAr: 'المراجعة الذكية وخطة التفوق',
    titleEn: 'Smart Revision Planner',
    descAr:
      'خطة المراجعة الشخصية الذكية وبنك الأخطاء متاح حصرياً لمشتركي باقة الطالب برو (Pro).',
    descEn:
      'Personalized AI revision planning and mistake bank review are exclusively available on Student Pro.',
  },
  'weak-areas': {
    key: 'weak-areas',
    requiredTier: 'pro',
    titleAr: 'مركز تقوية نقاط الضعف بالـ AI',
    titleEn: 'AI Weak-Areas Diagnostics Hub',
    descAr:
      'تشخيص نقاط الضعف وتحليل الأخطاء بالذكاء الاصطناعي متاح حصرياً لمشتركي باقة الطالب برو (Pro).',
    descEn:
      'AI weak-areas diagnostics and targeted error analysis are exclusively available on Student Pro.',
  },
};

export function normalizeStudentPlanTier(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  return clean === 'pro' ? 'pro' : 'free';
}

export function getStudentFeatureGate(featureKey) {
  return STUDENT_FEATURE_GATES[featureKey] || null;
}

export function hasStudentFeatureAccess(planTier, featureKey) {
  const gate = getStudentFeatureGate(featureKey);
  if (!gate) return true;
  const currentRank = STUDENT_TIER_RANK[normalizeStudentPlanTier(planTier)] ?? 0;
  const requiredRank = STUDENT_TIER_RANK[gate.requiredTier] ?? 0;
  return currentRank >= requiredRank;
}
