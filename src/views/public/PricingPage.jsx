import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  Check,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Building2,
  GraduationCap,
  Users,
  Crown,
  Clock,
  Gift,
  Percent,
} from 'lucide-react';
import { CENTER_SUBSCRIPTION_PLANS } from '../../data/centerData';
import { TEACHER_SUBSCRIPTION_PLANS } from '../../data/teacherData';
import { publicPlatformApi } from '../../services/adminApi';

export const PricingPage = () => {
  const { navigate, switchRole } = useAuth();
  const { lang, isRtl } = useLanguage();
  const [selectedRole, setSelectedRole] = useState('center'); // 'center' | 'teacher' | 'student'
  const [billingCycle, setBillingCycle] = useState('monthly'); // 'monthly' | 'yearly'
  const [livePlans, setLivePlans] = useState([]);

  React.useEffect(() => {
    let active = true;
    const fetchPlans = async () => {
      try {
        const res = await publicPlatformApi.pricingPlans();
        if (active && Array.isArray(res?.data) && res.data.length > 0) {
          setLivePlans(res.data);
        }
      } catch {
        // Keep static defaults if backend catalog is temporarily unreachable
      }
    };
    fetchPlans();
    const handleSync = () => fetchPlans();
    window.addEventListener('pricing-updated', handleSync);
    return () => {
      active = false;
      window.removeEventListener('pricing-updated', handleSync);
    };
  }, []);

  const discount = billingCycle === 'yearly' ? 0.8 : 1;
  const ActionArrow = isRtl ? ArrowLeft : ArrowRight;

  // Student specific plans
  const studentPlans = [
    {
      id: 'student-free',
      nameAr: 'طالب مجاني',
      nameEn: 'Student Free',
      tier: 'free',
      taglineAr: 'للاطلاع على الحصص والمحتوى الأساسي',
      taglineEn: 'Access base lecture materials & recordings',
      price: 0,
      periodAr: 'دائماً مجاناً',
      periodEn: 'Forever Free',
      color: 'var(--text-secondary)',
      popular: false,
      usersLimitAr: 'حساب شخصي لطالب واحد',
      usersLimitEn: 'Single student account',
      featuresAr: [
        'الوصول للحصص المسجلة والمرفوعة من المدرسين',
        'حل الواجبات الأساسية واستلام الدرجات',
        'متابعة جدول الحصص الأسبوعي',
        'دعم عبر مجتمع الطلاب'
      ],
      featuresEn: [
        'Access recorded lessons uploaded by tutors',
        'Submit standard homework & view scores',
        'View weekly sessions schedule',
        'Community forum support'
      ],
      role: 'student',
      ctaAr: 'ابدأ كطالب مجاناً',
      ctaEn: 'Start Free as Student'
    },
    {
      id: 'student-plus',
      nameAr: 'طالب بلس (Student Plus)',
      nameEn: 'Student Plus',
      tier: 'plus',
      taglineAr: 'الدوريات والتحديات والأوسمة والشهادات المعتمدة',
      taglineEn: 'Honors Leagues, badges, challenges & verified certificates',
      price: Math.round(50 * discount),
      periodAr: 'جنيه مصري / شهرياً',
      periodEn: 'EGP / month',
      color: '#0E6BA8',
      popular: false,
      usersLimitAr: 'حساب طالب متميز',
      usersLimitEn: 'Plus Student account',
      featuresAr: [
        'المنافسة الكاملة في دوري المعلمين ودوري أبطال الجمهورية ونظام النقاط',
        'لوحة إنجازاتي الكاملة: التحديات الأسبوعية وشارات التميز وخريطة الالتزام',
        'شهادات إتمام وتفوق رسمية موثّقة برقم تسلسلي وكود QR',
        'اختبارات تدريبية وبنوك أسئلة غير محدودة مع تحليلات الأداء',
        'تقارير أسبوعية منتظمة لولي الأمر بمتابعة الالتزام والدرجات'
      ],
      featuresEn: [
        'Full access to Course Leagues, Republic League & official rankings',
        'Achievements hub: weekly challenges, badges & study activity heatmap',
        'Verified certificates with serial ID and QR verification',
        'Unlimited practice exams & detailed subject analytics',
        'Weekly parent progress & attendance reports'
      ],
      role: 'student',
      ctaAr: `اشترك كطالب بلس (${Math.round(50 * discount)} ج.م)`,
      ctaEn: `Upgrade to Student Plus (${Math.round(50 * discount)} EGP)`
    },
    {
      id: 'student-pro',
      nameAr: 'طالب برو (Student Pro)',
      nameEn: 'Student Pro',
      tier: 'pro',
      taglineAr: 'كل مزايا بلس والدوريات + كامل أدوات الذكاء الاصطناعي AI',
      taglineEn: 'Everything in Plus & Leagues + full AI study suite',
      price: Math.round(80 * discount),
      periodAr: 'جنيه مصري / شهرياً',
      periodEn: 'EGP / month',
      color: 'var(--primary, #1588C7)',
      popular: true,
      usersLimitAr: 'حساب طالب VIP شامل AI',
      usersLimitEn: 'VIP Student Pro + AI account',
      featuresAr: [
        'كل مزايا باقة طالب بلس (الدوريات والأوسمة والشهادات) بلا حدود',
        'تحويل المحاضرات الذكي بالـ AI (تفريغ صوت وفيديو وPDF إلى ملخصات)',
        'توليد كويزات البابل شيت الفورية من المحاضرات مع شرح كل إجابة',
        'مركز تقوية نقاط الضعف الذكي وخرائط المفاهيم وخطة المراجعة الشخصية',
        'أولوية كاملة في معسكرات المراجعة النهائية ودعم فني سريع'
      ],
      featuresEn: [
        'Everything in Student Plus (Leagues, Badges & Certificates) unlimited',
        'AI Smart Lecture Converter (Audio, Video & PDF to smart summaries)',
        'Instant Bubble-Sheet quizzes generated from lectures with explanations',
        'AI Weak Areas Diagnostics, concept maps & personalized revision plan',
        'Priority access to final revision bootcamps & fast support'
      ],
      role: 'student',
      ctaAr: `اشترك كطالب برو (${Math.round(80 * discount)} ج.م)`,
      ctaEn: `Upgrade to Student Pro (${Math.round(80 * discount)} EGP)`
    }
  ];

  // Convert teacher plans to display cards
  const teacherCards = TEACHER_SUBSCRIPTION_PLANS.map(p => ({
    id: p.id,
    nameAr: p.nameAr,
    nameEn: p.nameEn,
    tier: p.tier,
    taglineAr: p.subtitleAr || (p.tier === 'free' ? 'ابدأ بكورس واحد و3 حصص ومجموعة واحدة' : (p.tier === 'plus' ? 'كل أدوات التدريس ماعدا الذكاء الاصطناعي AI' : 'كل مزايا بلس + مجموعات مفتوحة + كامل أدوات AI')),
    taglineEn: p.subtitleEn || (p.tier === 'free' ? 'Start with 1 course, 3 lessons & 1 group' : (p.tier === 'plus' ? 'All teaching tools except AI' : 'Everything in Plus + unlimited groups + AI')),
    price: Math.round(p.pricing[billingCycle === 'yearly' ? 'annual' : 'monthly'].priceEgp * (billingCycle === 'yearly' ? (1/10) : 1)),
    periodAr: p.tier === 'free' ? 'دائماً مجاناً' : (billingCycle === 'yearly' ? 'ج.م / شهرياً (تدفع سنوياً)' : 'جنيه مصري / شهرياً'),
    periodEn: p.tier === 'free' ? 'Forever Free' : (billingCycle === 'yearly' ? 'EGP / mo (billed yearly)' : 'EGP / month'),
    usersLimitAr: p.tier === 'free' ? 'كورس واحد • 3 حصص • مجموعة (50 طالب)' : (p.tier === 'plus' ? 'حتى 12 مجموعة • كورسات وحصص غير محدودة' : 'مجموعات غير محدودة • شامل AI بالكامل'),
    usersLimitEn: p.tier === 'free' ? '1 course • 3 lessons • 1 group (50 students)' : (p.tier === 'plus' ? 'Up to 12 groups • Unlimited courses & lessons' : 'Unlimited groups • Full AI included'),
    color: p.color || (p.tier === 'pro' ? '#0E6BA8' : p.tier === 'plus' ? '#0E6BA8' : 'var(--text-secondary)'),
    popular: p.popular,
    featuresAr: p.featuresAr.slice(0, 6),
    featuresEn: p.featuresEn.slice(0, 6),
    role: 'teacher',
    ctaAr: p.tier === 'free' ? 'ابدأ كمعلم مجاناً' : (p.tier === 'plus' ? 'اشترك في بلس (120 ج.م)' : 'اشترك في برو (150 ج.م)'),
    ctaEn: p.tier === 'free' ? 'Start as Teacher Free' : (p.tier === 'plus' ? 'Get Teacher Plus (120 EGP)' : 'Get Teacher Pro (150 EGP)')
  }));

  // Convert center plans to display cards (Free, Plus 200 EGP, Pro 400 EGP)
  const centerCards = CENTER_SUBSCRIPTION_PLANS.map(p => ({
    id: p.id,
    nameAr: p.nameAr,
    nameEn: p.nameEn,
    tier: p.tier,
    taglineAr: p.taglineAr,
    taglineEn: p.taglineEn,
    price: billingCycle === 'yearly' ? Math.round(p.pricing.annual.priceEgp / 10) : p.pricing.monthly.priceEgp,
    periodAr: p.tier === 'free' ? 'دائماً مجاناً' : (billingCycle === 'yearly' ? 'ج.م / شهرياً (تدفع سنوياً)' : 'جنيه مصري / شهرياً'),
    periodEn: p.tier === 'free' ? 'Forever Free' : (billingCycle === 'yearly' ? 'EGP / mo (billed yearly)' : 'EGP / month'),
    usersLimitAr: p.usersLimitAr,
    usersLimitEn: p.usersLimitEn,
    color: p.color,
    popular: p.popular,
    featuresAr: p.featuresAr,
    featuresEn: p.featuresEn,
    role: 'center',
    ctaAr: p.tier === 'free' ? 'ابدأ للسنتر مجاناً' : (p.tier === 'plus' ? 'اشترك في سنتر بلس (200 ج.م)' : 'اشترك في سنتر برو (400 ج.م)'),
    ctaEn: p.tier === 'free' ? 'Start Center Free' : (p.tier === 'plus' ? 'Get Center Plus (200 EGP)' : 'Get Center Pro (400 EGP)')
  }));

  // Merge live admin-configured pricing plans when available for the selected role
  const buildLiveCardsForRole = (role, fallbackCards) => {
    const matching = livePlans.filter(p => p.targetRole === role && p.isActive !== false);
    if (matching.length === 0) return fallbackCards;

    return matching.map((p, idx) => {
      const tier = p.tierKey || (Number(p.priceEgp) === 0 ? 'free' : (p.isPopular ? 'pro' : 'plus'));
      const matchedFallback = fallbackCards.find(f => f.tier === tier) || fallbackCards[idx] || {};
      const isFreePromoActive = Boolean(p.isFreePromoActive);
      const monthlyPrice = Math.round(Number(p.priceEgp || 0));
      const annualPrice = Math.round(Number(p.annualPriceEgp || 0));
      const rawOriginalMonthly =
        p.originalPriceEgp !== null && p.originalPriceEgp !== undefined ? Math.round(Number(p.originalPriceEgp)) : null;
      const rawOriginalAnnual =
        p.originalAnnualPriceEgp !== null && p.originalAnnualPriceEgp !== undefined
          ? Math.round(Number(p.originalAnnualPriceEgp))
          : null;

      const regularDisplayPrice =
        monthlyPrice === 0
          ? 0
          : billingCycle === 'yearly'
            ? (annualPrice > 0 ? Math.round(annualPrice / 10) : Math.round(monthlyPrice * 0.8))
            : monthlyPrice;

      const displayPrice = isFreePromoActive ? 0 : regularDisplayPrice;
      const compareAtPrice = isFreePromoActive
        ? (rawOriginalMonthly && rawOriginalMonthly > 0
            ? rawOriginalMonthly
            : regularDisplayPrice > 0
              ? regularDisplayPrice
              : null)
        : billingCycle === 'yearly'
          ? (rawOriginalAnnual && Math.round(rawOriginalAnnual / 10) > displayPrice
              ? Math.round(rawOriginalAnnual / 10)
              : null)
          : (rawOriginalMonthly && rawOriginalMonthly > displayPrice ? rawOriginalMonthly : null);

      const discountPct =
        isFreePromoActive && compareAtPrice
          ? 100
          : compareAtPrice && compareAtPrice > displayPrice
            ? Math.round(((compareAtPrice - displayPrice) / compareAtPrice) * 100)
            : null;

      const color = isFreePromoActive
        ? '#047857'
        : matchedFallback.color ||
          (tier === 'pro' ? '#0E6BA8' : tier === 'plus' ? '#0E6BA8' : 'var(--text-secondary)');

      return {
        id: p.id,
        nameAr: p.nameAr || matchedFallback.nameAr,
        nameEn: p.nameEn || p.nameAr || matchedFallback.nameEn,
        tier,
        taglineAr: isFreePromoActive
          ? (p.freePromoLabelAr || 'مجانية لفترة محدودة')
          : (p.badgeAr || matchedFallback.taglineAr || (monthlyPrice === 0 ? 'ابدأ مجاناً على منصة متفوق' : 'باقة رسمية معتمدة على منصة متفوق')),
        taglineEn: isFreePromoActive
          ? (p.freePromoLabelEn || 'Free for a Limited Time')
          : (p.badgeEn || matchedFallback.taglineEn || (monthlyPrice === 0 ? 'Start free on Motafawweq' : 'Official verified Motafawweq plan')),
        price: displayPrice,
        originalPrice: compareAtPrice,
        discountPercent: discountPct,
        isFreePromoActive,
        freePromoUntil: p.freePromoUntil ? String(p.freePromoUntil).slice(0, 10) : null,
        freePromoLabelAr: p.freePromoLabelAr || 'مجانية لفترة محدودة',
        freePromoLabelEn: p.freePromoLabelEn || 'Free for a Limited Time',
        periodAr: isFreePromoActive
          ? 'مجاناً لفترة محدودة'
          : displayPrice === 0
            ? 'دائماً مجاناً'
            : (billingCycle === 'yearly' ? 'ج.م / شهرياً (تدفع سنوياً)' : 'جنيه مصري / شهرياً'),
        periodEn: isFreePromoActive
          ? 'Free for a limited time'
          : displayPrice === 0
            ? 'Forever Free'
            : (billingCycle === 'yearly' ? 'EGP / mo (billed yearly)' : 'EGP / month'),
        usersLimitAr: matchedFallback.usersLimitAr || (p.commissionPercent !== null && p.commissionPercent !== undefined ? `عمولة المنصة: ${p.commissionPercent}%` : 'وصول كامل لمزايا الباقة'),
        usersLimitEn: matchedFallback.usersLimitEn || (p.commissionPercent !== null && p.commissionPercent !== undefined ? `Platform commission: ${p.commissionPercent}%` : 'Full tier entitlements'),
        color,
        popular: Boolean(p.isPopular),
        featuresAr: Array.isArray(p.featuresAr) && p.featuresAr.length > 0 ? p.featuresAr : (matchedFallback.featuresAr || []),
        featuresEn: Array.isArray(p.featuresEn) && p.featuresEn.length > 0 ? p.featuresEn : (matchedFallback.featuresEn || p.featuresAr || []),
        role,
        ctaAr: isFreePromoActive
          ? 'فعّل مجاناً الآن — عرض مؤقت'
          : displayPrice === 0
            ? (matchedFallback.ctaAr || 'ابدأ مجاناً')
            : `اشترك الآن (${displayPrice} ج.م)`,
        ctaEn: isFreePromoActive
          ? 'Activate Free Now — Limited Offer'
          : displayPrice === 0
            ? (matchedFallback.ctaEn || 'Start Free')
            : `Subscribe Now (${displayPrice} EGP)`,
      };
    });
  };

  // Active cards according to selected role (live backend with static fallback)
  const activePlans =
    selectedRole === 'center'
      ? buildLiveCardsForRole('center', centerCards)
      : selectedRole === 'teacher'
        ? buildLiveCardsForRole('teacher', teacherCards)
        : buildLiveCardsForRole('student', studentPlans);

  return (
    <div style={{
      maxWidth: '1280px',
      margin: '0 auto',
      padding: '50px 20px 100px',
      fontFamily: isRtl ? 'var(--font-arabic, "Cairo", sans-serif)' : 'var(--font-sans, "Inter", sans-serif)'
    }}>
      {/* ══════════════════ HERO SECTION ══════════════════ */}
      <div style={{ textAlign: 'center', maxWidth: '780px', margin: '0 auto 40px' }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '6px 16px',
          borderRadius: '9999px',
          backgroundColor: 'rgba(21, 136, 199, 0.12)',
          border: '1px solid rgba(21, 136, 199, 0.28)',
          color: 'var(--primary, #1588C7)',
          fontSize: '12.5px',
          fontWeight: '700',
          marginBottom: '16px'
        }}>
          <Sparkles size={15} />
          <span>{lang === 'ar' ? 'أسعار عادلة وشفافة بالجنيه المصري 🇪🇬' : 'Transparent Pricing in Egyptian Pounds 🇪🇬'}</span>
        </div>

        <h1 style={{
          fontSize: 'clamp(30px, 4vw, 42px)',
          fontWeight: '900',
          color: 'var(--text-primary)',
          marginBottom: '16px',
          lineHeight: 1.25
        }}>
          {lang === 'ar' ? 'باقات مرنة تناسب السناتر، المدرسين، والطلاب' : 'Flexible Plans Tailored for Centers, Teachers & Students'}
        </h1>

        <p style={{ fontSize: '16px', color: 'var(--text-secondary)', lineHeight: 1.65, maxWidth: '680px', margin: '0 auto' }}>
          {lang === 'ar' 
            ? 'اختر باقة السنتر المناسبة لحجم طلابك، أو باقات المعلم الفردي، مع فترة تجربة مجانية وإمكانية الإلغاء أو الترقية في أي وقت.'
            : 'Select the ideal plan for your learning center capacity or individual tutoring, with free trial access and flexible scaling.'}
        </p>

        {/* ══════════════════ ROLE SELECTOR TABS ══════════════════ */}
        <div 
          className="responsive-tabs-bar"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px',
            borderRadius: '16px',
            backgroundColor: 'var(--bg-subtle, #f1f5f9)',
            border: '1px solid var(--border-medium)',
            marginTop: '28px',
            boxShadow: 'var(--shadow-sm)',
            maxWidth: '100%',
            overflowX: 'auto',
            WebkitOverflowScrolling: 'touch'
          }}
        >
          <button
            onClick={() => setSelectedRole('center')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 22px',
              borderRadius: '12px',
              border: 'none',
              backgroundColor: selectedRole === 'center' ? 'var(--primary, #1588C7)' : 'transparent',
              color: selectedRole === 'center' ? '#FFFFFF' : 'var(--text-primary)',
              fontSize: '13.5px',
              fontWeight: '800',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              boxShadow: selectedRole === 'center' ? '0 4px 12px rgba(21, 136, 199, 0.35)' : 'none'
            }}
          >
            <Building2 size={16} />
            <span>{lang === 'ar' ? 'باقات السناتر التعليمية' : 'Center Academy Plans'}</span>
            <span style={{
              fontSize: '11px',
              padding: '2px 7px',
              borderRadius: '9999px',
              backgroundColor: selectedRole === 'center' ? '#0B4D7A' : 'var(--bg-surface-elevated, #FFFFFF)',
              color: selectedRole === 'center' ? '#FFFFFF' : 'var(--primary)'
            }}>
              {lang === 'ar' ? 'جديد 200 & 400 ج.م' : 'New 200/400'}
            </span>
          </button>

          <button
            onClick={() => setSelectedRole('teacher')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 22px',
              borderRadius: '12px',
              border: 'none',
              backgroundColor: selectedRole === 'teacher' ? 'var(--primary, #1588C7)' : 'transparent',
              color: selectedRole === 'teacher' ? '#FFFFFF' : 'var(--text-primary)',
              fontSize: '13.5px',
              fontWeight: '800',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              boxShadow: selectedRole === 'teacher' ? '0 4px 12px rgba(21, 136, 199, 0.35)' : 'none'
            }}
          >
            <Users size={16} />
            <span>{lang === 'ar' ? 'باقات المعلمين' : 'Teacher Plans'}</span>
          </button>

          <button
            onClick={() => setSelectedRole('student')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 22px',
              borderRadius: '12px',
              border: 'none',
              backgroundColor: selectedRole === 'student' ? 'var(--primary, #1588C7)' : 'transparent',
              color: selectedRole === 'student' ? '#FFFFFF' : 'var(--text-primary)',
              fontSize: '13.5px',
              fontWeight: '800',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              boxShadow: selectedRole === 'student' ? '0 4px 12px rgba(21, 136, 199, 0.35)' : 'none'
            }}
          >
            <GraduationCap size={16} />
            <span>{lang === 'ar' ? 'باقات الطلاب' : 'Student Plans'}</span>
          </button>
        </div>

        {/* ══════════════════ BILLING CYCLE TOGGLE (MONTHLY / YEARLY) ══════════════════ */}
        <div style={{ marginTop: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
          <span style={{ fontSize: '13px', color: billingCycle === 'monthly' ? 'var(--text-primary)' : 'var(--text-muted)', fontWeight: billingCycle === 'monthly' ? '700' : '500' }}>
            {lang === 'ar' ? 'الدفع شهرياً' : 'Monthly'}
          </span>

          <button
            type="button"
            role="switch"
            aria-checked={billingCycle === 'yearly'}
            aria-label={lang === 'ar' ? 'التبديل بين الدفع الشهري والسنوي' : 'Toggle monthly or yearly billing'}
            onClick={() => setBillingCycle(b => b === 'monthly' ? 'yearly' : 'monthly')}
            style={{
              width: '52px',
              height: '28px',
              borderRadius: '9999px',
              backgroundColor: 'var(--primary, #1588C7)',
              border: 'none',
              padding: '3px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: billingCycle === 'yearly' ? 'flex-end' : 'flex-start',
              transition: 'all 0.2s ease'
            }}
          >
            <div style={{
              width: '22px',
              height: '22px',
              borderRadius: '50%',
              backgroundColor: '#FFFFFF',
              boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
            }} />
          </button>

          <span style={{ fontSize: '13px', color: billingCycle === 'yearly' ? 'var(--text-primary)' : 'var(--text-muted)', fontWeight: billingCycle === 'yearly' ? '700' : '500' }}>
            {lang === 'ar' ? 'الدفع سنوياً' : 'Yearly'}
          </span>

          <span style={{
            fontSize: '11px',
            fontWeight: '800',
            padding: '3px 9px',
            borderRadius: '9999px',
            backgroundColor: 'rgba(21, 136, 199, 0.15)',
            color: 'var(--primary)',
            border: '1px solid rgba(21, 136, 199, 0.3)'
          }}>
            {lang === 'ar' ? 'وفر 20% - 25%' : 'Save up to 25%'}
          </span>
        </div>
      </div>

      {/* ══════════════════ ROLE INTRO BANNER ══════════════════ */}
      {selectedRole === 'center' && (
        <div style={{
          backgroundColor: 'var(--primary-surface, rgba(21, 136, 199, 0.08))',
          border: '1px solid var(--primary-light, rgba(21, 136, 199, 0.25))',
          borderRadius: '16px',
          padding: '18px 24px',
          maxWidth: '820px',
          margin: '0 auto 36px',
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          textAlign: isRtl ? 'right' : 'left'
        }}>
          <Building2 size={28} color="var(--primary, #1588C7)" style={{ flexShrink: 0 }} />
          <div>
            <h2 style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-primary)', margin: '0 0 4px' }}>
              {lang === 'ar' ? 'تقسيمة باقات السنتر التعليمي (مجاني — بلس 200 ج.م — برو 400 ج.م)' : 'Learning Center Pricing Tiers (Free — Plus 200 EGP — Pro 400 EGP)'}
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
              {lang === 'ar'
                ? 'تم تصميم باقة بلس (200 ج.م/شهر) للسناتر المتوسطة بسعة محددة حتى 500 مستخدم، وباقة برو (400 ج.م/شهر) بعدد مستخدمين وطلاب غير محدود وبكامل ميزات الهوية الخاصة والربط مع واتساب.'
                : 'Plus plan (200 EGP/mo) is optimized for medium centers with up to 500 users, while Pro plan (400 EGP/mo) provides unlimited users, white-label branding, and WhatsApp integration.'}
            </p>
          </div>
        </div>
      )}

      {/* ══════════════════ PRICING CARDS GRID ══════════════════ */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
        gap: '26px',
        alignItems: 'stretch',
        marginBottom: '60px'
      }}>
        {activePlans.map(plan => {
          const isPop = plan.popular;
          return (
            <div
              key={plan.id}
              style={{
                position: 'relative',
                backgroundColor: 'var(--bg-surface-elevated, #FFFFFF)',
                border: isPop ? `2px solid ${plan.color}` : '1px solid var(--border-medium)',
                borderRadius: '20px',
                padding: '34px 28px',
                boxShadow: isPop ? `0 16px 36px ${plan.color}30` : 'var(--shadow-sm)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease'
              }}
            >
              {(isPop || plan.isFreePromoActive) && (
                <div style={{
                  position: 'absolute',
                  top: '-13px',
                  [isRtl ? 'right' : 'left']: '28px',
                  backgroundColor: plan.isFreePromoActive ? '#059669' : plan.color,
                  color: '#FFFFFF',
                  padding: '4px 14px',
                  borderRadius: '9999px',
                  fontSize: '11px',
                  fontWeight: '800',
                  letterSpacing: '0.4px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  boxShadow: `0 4px 12px ${plan.isFreePromoActive ? 'rgba(5,150,105,0.4)' : `${plan.color}40`}`
                }}>
                  {plan.isFreePromoActive ? <Gift size={13} /> : <Crown size={13} />}
                  <span>
                    {plan.isFreePromoActive
                      ? (lang === 'ar' ? plan.freePromoLabelAr : plan.freePromoLabelEn)
                      : (lang === 'ar' ? 'الباقة الأكثر طلباً' : 'MOST POPULAR')}
                  </span>
                </div>
              )}

              <div>
                {/* Header & Tagline */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <h2 style={{ fontSize: '21px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                    {lang === 'ar' ? plan.nameAr : plan.nameEn}
                  </h2>
                  <span style={{
                    fontSize: '11px',
                    fontWeight: '700',
                    padding: '3px 9px',
                    borderRadius: '8px',
                    backgroundColor: `${plan.color}15`,
                    color: plan.color
                  }}>
                    {plan.tier.toUpperCase()}
                  </span>
                </div>

                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '18px', minHeight: '36px', lineHeight: 1.5 }}>
                  {lang === 'ar' ? plan.taglineAr : plan.taglineEn}
                </p>

                {/* Capacity User Limit Pill */}
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--bg-subtle, #f8fafc)',
                  border: '1px solid var(--border-medium)',
                  color: 'var(--text-primary)',
                  fontSize: '12px',
                  fontWeight: '700',
                  marginBottom: '20px',
                  width: '100%',
                  boxSizing: 'border-box'
                }}>
                  <Users size={14} color={plan.color} />
                  <span>{lang === 'ar' ? plan.usersLimitAr : plan.usersLimitEn}</span>
                </div>

                {/* Price Tag */}
                <div style={{
                  marginBottom: '24px',
                  paddingBottom: '20px',
                  borderBottom: '1px solid var(--border-medium)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{
                      fontSize: '44px',
                      fontWeight: '900',
                      color: plan.isFreePromoActive ? '#059669' : 'var(--text-primary)',
                      fontFamily: 'var(--font-heading, inherit)'
                    }}>
                      {plan.isFreePromoActive || plan.price === 0 ? (lang === 'ar' ? 'مجاناً' : 'Free') : plan.price}
                    </span>
                    <span style={{ fontSize: '13.5px', color: 'var(--text-secondary)', fontWeight: '600' }}>
                      {lang === 'ar' ? plan.periodAr : plan.periodEn}
                    </span>
                    {plan.originalPrice > plan.price && (
                      <span style={{
                        fontSize: '15px',
                        color: 'var(--text-muted)',
                        textDecoration: 'line-through',
                        fontWeight: '700'
                      }}>
                        {plan.originalPrice} {lang === 'ar' ? 'ج.م' : 'EGP'}
                      </span>
                    )}
                  </div>

                  {(plan.discountPercent > 0 || plan.isFreePromoActive) && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
                      {plan.isFreePromoActive ? (
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '11.5px',
                          fontWeight: '800',
                          padding: '3px 9px',
                          borderRadius: '8px',
                          backgroundColor: 'rgba(16, 185, 129, 0.14)',
                          color: '#059669',
                          border: '1px solid rgba(16, 185, 129, 0.35)'
                        }}>
                          <Gift size={12} />
                          <span>{lang === 'ar' ? 'خصم 100% — تفعيل فوري' : '100% OFF — Instant'}</span>
                        </span>
                      ) : (
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          fontSize: '11.5px',
                          fontWeight: '800',
                          padding: '3px 9px',
                          borderRadius: '8px',
                          backgroundColor: 'rgba(239, 68, 68, 0.1)',
                          color: '#B91C1C',
                          border: '1px solid rgba(239, 68, 68, 0.28)'
                        }}>
                          <Percent size={11} />
                          <span>{lang === 'ar' ? `خصم ${plan.discountPercent}%` : `${plan.discountPercent}% OFF`}</span>
                        </span>
                      )}

                      {plan.isFreePromoActive && plan.freePromoUntil && (
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '11px',
                          color: 'var(--text-secondary)',
                          fontWeight: '700'
                        }}>
                          <Clock size={11} />
                          <span>{lang === 'ar' ? `حتى ${plan.freePromoUntil}` : `Until ${plan.freePromoUntil}`}</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Feature List */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '32px' }}>
                  {(lang === 'ar' ? plan.featuresAr : plan.featuresEn).map((feat, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                      <div style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        backgroundColor: 'rgba(16, 185, 129, 0.15)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginTop: '2px',
                        flexShrink: 0
                      }}>
                        <Check size={12} color="#10B981" />
                      </div>
                      <span style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.45 }}>
                        {feat}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Call to action button */}
              <button
                onClick={() => {
                  switchRole(plan.role);
                  if (plan.role === 'center') navigate('/center/dashboard');
                  else if (plan.role === 'teacher') {
                    navigate(plan.tier === 'free' ? '/teacher/dashboard' : `/teacher/billing?plan=${plan.tier}`);
                  } else {
                    navigate(plan.tier === 'free' ? '/student/dashboard' : `/student/billing?plan=${plan.tier}`);
                  }
                }}
                style={{
                  width: '100%',
                  padding: '13px 18px',
                  borderRadius: '12px',
                  backgroundColor: isPop ? plan.color : 'var(--bg-subtle, #f1f5f9)',
                  color: isPop ? '#FFFFFF' : 'var(--text-primary)',
                  border: isPop ? 'none' : '1px solid var(--border-medium)',
                  fontSize: '13.5px',
                  fontWeight: '800',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: isPop ? `0 6px 18px ${plan.color}40` : 'none',
                  transition: 'all 0.15s ease'
                }}
              >
                <span>{lang === 'ar' ? plan.ctaAr : plan.ctaEn}</span>
                <ActionArrow size={15} />
              </button>
            </div>
          );
        })}
      </div>

      {/* ══════════════════ FAQ & ASSURANCE ══════════════════ */}
      <div style={{
        backgroundColor: 'var(--bg-surface-elevated, #FFFFFF)',
        border: '1px solid var(--border-medium)',
        borderRadius: '20px',
        padding: '36px 30px',
        maxWidth: '920px',
        margin: '0 auto',
        boxShadow: 'var(--shadow-sm)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '8px' }}>
            {lang === 'ar' ? 'الأسئلة الشائعة حول باقات السناتر والاشتراكات' : 'Frequently Asked Questions about Center Pricing'}
          </h2>
          <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)' }}>
            {lang === 'ar' ? 'كل ما تحتاج معرفته عن ترقية اشتراك السنتر وطرق الدفع المتاحة' : 'Everything you need to know about center tiers and payment options'}
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '20px' }}>
          {[
            {
              qAr: 'ما الفرق الرئيسي بين باقة السنتر بلس (200 ج.م) والبرو (400 ج.م)؟',
              qEn: 'What is the main difference between Center Plus (200 EGP) and Pro (400 EGP)?',
              aAr: 'باقة بلس (200 ج.م) تمنحك حتى 500 مستخدم مع قارئ الباركود وجداول القاعات، بينما باقة برو (400 ج.م) تمنحك عدد مستخدمين وطلاب غير محدود، مع إشعارات واتساب فورية لأولياء الأمور وهوية السنتر الخاصة ودومين مخصص.',
              aEn: 'Center Plus (200 EGP) covers up to 500 users with QR gate scanning, while Center Pro (400 EGP) unlocks unlimited users, automated WhatsApp gate alerts to parents, and custom domain white-labeling.'
            },
            {
              qAr: 'ما هي طرق الدفع المتاحة لتجديد اشتراك السنتر؟',
              qEn: 'Which payment methods are accepted in Egypt?',
              aAr: 'نوفر الدفع الفوري والمحلي عبر إنستاباي (InstaPay)، فودافون كاش ومحافظ المحمول، فوري باي (Fawry Pay)، والبطاقات الائتمانية والبنكية (Visa / Mastercard).',
              aEn: 'We support local Egyptian payment options including InstaPay, Vodafone Cash, Fawry Pay, and Credit/Debit cards.'
            },
            {
              qAr: 'هل يمكنني تجربة المنصة مجاناً قبل الاشتراك في باقة بلس أو برو؟',
              qEn: 'Can we try the platform before subscribing to Plus or Pro?',
              aAr: 'نعم بالتأكيد! تتيح لك الباقة المجانية تجربة إدارة حتى 3 مدرسين و100 طالب وقاعتين لتتأكد من ملاءمة النظام لسنترك بالكامل.',
              aEn: 'Yes! The Free Center plan gives you full access to test with up to 3 teachers, 100 students, and 2 classrooms.'
            },
            {
              qAr: 'هل يحصل السنتر على تدريب لفريق العمل وموظفي الاستقبال؟',
              qEn: 'Does the center staff receive onboarding and training?',
              aAr: 'مشتركو باقة السنتر برو (400 ج.م) يحصلون على مدير حساب مخصص وجلسة تدريب مباشرة لموظفي الاستقبال على مسح الباركود وتنظيم الخزينة.',
              aEn: 'Center Pro subscribers get a dedicated account manager and specialized training for reception staff on QR gate check-ins.'
            }
          ].map((faq, i) => (
            <div
              key={i}
              style={{
                padding: '18px 20px',
                borderRadius: '14px',
                backgroundColor: 'var(--bg-subtle, #f8fafc)',
                border: '1px solid var(--border-medium)'
              }}
            >
              <h3 style={{ fontSize: '14.5px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '8px' }}>
                {lang === 'ar' ? faq.qAr : faq.qEn}
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
                {lang === 'ar' ? faq.aAr : faq.aEn}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PricingPage;
