import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  Check,
  ArrowRight,
  ArrowLeft,
  Building2,
  GraduationCap,
  Users,
  Clock,
  Gift,
} from 'lucide-react';
import { CENTER_SUBSCRIPTION_PLANS } from '../../data/centerData';
import { TEACHER_SUBSCRIPTION_PLANS } from '../../data/teacherData';
import { publicPlatformApi } from '../../services/adminApi';

export const PricingPage = () => {
  const { navigate, switchRole } = useAuth();
  const { lang, isRtl } = useLanguage();
  const isAr = lang === 'ar';

  const [selectedRole, setSelectedRole] = useState('student'); // 'student' | 'teacher' | 'center'
  const [billingCycle, setBillingCycle] = useState('monthly'); // 'monthly' | 'yearly'
  const [livePlans, setLivePlans] = useState([]);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('motafawweq:page-role', { detail: { role: selectedRole } }));
    return () => {
      window.dispatchEvent(new CustomEvent('motafawweq:page-role', { detail: { role: null } }));
    };
  }, [selectedRole]);

  useEffect(() => {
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

  const ActionArrow = isRtl ? ArrowLeft : ArrowRight;

  const studentPlans = [
    {
      id: 'student-free',
      nameAr: 'مجاني',
      nameEn: 'Free',
      tier: 'free',
      taglineAr: 'كل أساسيات المذاكرة والحصص مجاناً',
      taglineEn: 'All core study tools and lessons for free',
      price: 0,
      periodAr: 'مجاناً دائماً',
      periodEn: 'Forever Free',
      popular: false,
      featuresAr: [
        'الوصول للحصص والواجبات والجدول الأسبوعي',
        'دوري المتفوّقين ولوحة الشرف والأوسمة',
        'شهادات إتمام وتفوق موثّقة',
        'بدون أدوات التحويل والتلخيص التلقائي',
      ],
      featuresEn: [
        'Access recorded lessons, homework & weekly schedule',
        'Course leagues, rankings & achievement badges',
        'Verified completion certificates',
        'Does not include smart lecture tools',
      ],
      role: 'student',
      ctaAr: 'ابدأ مجاناً',
      ctaEn: 'Start Free',
    },
    {
      id: 'student-plus',
      nameAr: 'بلس',
      nameEn: 'Plus',
      tier: 'plus',
      taglineAr: 'أدوات المذاكرة والتلخيص السريع (150 وحدة شهرياً)',
      taglineEn: 'Smart summaries & quizzes (150 monthly credits)',
      price: 75,
      periodAr: 'ج.م / شهرياً',
      periodEn: 'EGP / mo',
      popular: true,
      featuresAr: [
        'كل مزايا الباقة المجانية',
        '150 وحدة شهرياً لتحويل المحاضرات وملخصات الدروس',
        'توليد اختبارات بابل شيت فورية مع الشرح',
        'خطة مراجعة وتحديد نقاط الضعف',
      ],
      featuresEn: [
        'Everything in Free',
        '150 monthly credits for lecture conversion & summaries',
        'Instant bubble-sheet practice quizzes with explanations',
        'Weak-area diagnostics & revision planner',
      ],
      role: 'student',
      ctaAr: 'اشترك في بلس',
      ctaEn: 'Choose Plus',
    },
    {
      id: 'student-pro',
      nameAr: 'برو',
      nameEn: 'Pro',
      tier: 'pro',
      taglineAr: 'سعة مضاعفة للمذاكرة المكثفة (300 وحدة شهرياً)',
      taglineEn: 'Double capacity for heavy study (300 monthly credits)',
      price: 149,
      periodAr: 'ج.م / شهرياً',
      periodEn: 'EGP / mo',
      popular: false,
      featuresAr: [
        'كل مزايا باقة بلس بالكامل',
        '300 وحدة شهرياً (ضعف سعة بلس)',
        'بنك أخطاء ومراجعة مخصصة للامتحانات',
        'أولوية في المعالجة والدعم السريع',
      ],
      featuresEn: [
        'Everything in Plus',
        '300 monthly credits (2× Plus capacity)',
        'Personal mistake bank & targeted exam review',
        'Priority processing & fast support',
      ],
      role: 'student',
      ctaAr: 'اشترك في برو',
      ctaEn: 'Choose Pro',
    },
  ];

  const teacherCards = TEACHER_SUBSCRIPTION_PLANS.map((p) => ({
    id: p.id,
    nameAr: p.nameAr,
    nameEn: p.nameEn,
    tier: p.tier,
    taglineAr:
      p.tier === 'free'
        ? 'ابدأ بكورس واحد و3 حصص ومجموعة واحدة'
        : p.tier === 'plus'
          ? 'حتى 12 مجموعة + 150 وحدة شهرية'
          : 'مجموعات مفتوحة + 300 وحدة شهرية',
    taglineEn:
      p.tier === 'free'
        ? 'Start with 1 course, 3 lessons & 1 group'
        : p.tier === 'plus'
          ? 'Up to 12 groups + 150 monthly credits'
          : 'Unlimited groups + 300 monthly credits',
    price: p.pricing.monthly.priceEgp,
    periodAr: p.tier === 'free' ? 'مجاناً دائماً' : 'ج.م / شهرياً',
    periodEn: p.tier === 'free' ? 'Forever Free' : 'EGP / mo',
    popular: Boolean(p.popular),
    featuresAr: p.featuresAr.slice(0, 5),
    featuresEn: p.featuresEn.slice(0, 5),
    role: 'teacher',
    ctaAr: p.tier === 'free' ? 'ابدأ مجاناً' : 'اشترك الآن',
    ctaEn: p.tier === 'free' ? 'Start Free' : 'Subscribe Now',
  }));

  const centerCards = CENTER_SUBSCRIPTION_PLANS.map((p) => ({
    id: p.id,
    nameAr: p.nameAr,
    nameEn: p.nameEn,
    tier: p.tier,
    taglineAr: p.taglineAr,
    taglineEn: p.taglineEn,
    price: billingCycle === 'yearly' ? Math.round(p.pricing.annual.priceEgp / 10) : p.pricing.monthly.priceEgp,
    periodAr:
      p.tier === 'free'
        ? 'مجاناً دائماً'
        : billingCycle === 'yearly'
          ? 'ج.م / شهرياً (دفع سنوي)'
          : 'ج.م / شهرياً',
    periodEn:
      p.tier === 'free'
        ? 'Forever Free'
        : billingCycle === 'yearly'
          ? 'EGP / mo (billed yearly)'
          : 'EGP / mo',
    popular: Boolean(p.popular),
    featuresAr: p.featuresAr.slice(0, 5),
    featuresEn: p.featuresEn.slice(0, 5),
    role: 'center',
    ctaAr: p.tier === 'free' ? 'ابدأ مجاناً' : 'اشترك الآن',
    ctaEn: p.tier === 'free' ? 'Start Free' : 'Subscribe Now',
  }));

  const buildLiveCardsForRole = (role, fallbackCards) => {
    const matching = livePlans.filter((p) => p.targetRole === role && p.isActive !== false);
    if (matching.length === 0) return fallbackCards;

    return matching.map((p, idx) => {
      const tier = p.tierKey || (Number(p.priceEgp) === 0 ? 'free' : p.isPopular ? 'pro' : 'plus');
      const matchedFallback = fallbackCards.find((f) => f.tier === tier) || fallbackCards[idx] || {};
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
            ? annualPrice > 0
              ? Math.round(annualPrice / 10)
              : Math.round(monthlyPrice * 0.8)
            : monthlyPrice;

      const displayPrice = isFreePromoActive ? 0 : regularDisplayPrice;
      const compareAtPrice = isFreePromoActive
        ? rawOriginalMonthly && rawOriginalMonthly > 0
          ? rawOriginalMonthly
          : regularDisplayPrice > 0
            ? regularDisplayPrice
            : null
        : billingCycle === 'yearly'
          ? rawOriginalAnnual && Math.round(rawOriginalAnnual / 10) > displayPrice
            ? Math.round(rawOriginalAnnual / 10)
            : null
          : rawOriginalMonthly && rawOriginalMonthly > displayPrice
            ? rawOriginalMonthly
            : null;

      const discountPct =
        isFreePromoActive && compareAtPrice
          ? 100
          : compareAtPrice && compareAtPrice > displayPrice
            ? Math.round(((compareAtPrice - displayPrice) / compareAtPrice) * 100)
            : null;

      return {
        id: p.id,
        nameAr: p.nameAr || matchedFallback.nameAr,
        nameEn: p.nameEn || p.nameAr || matchedFallback.nameEn,
        tier,
        taglineAr: isFreePromoActive
          ? p.freePromoLabelAr || 'مجانية لفترة محدودة'
          : matchedFallback.taglineAr || p.badgeAr || '',
        taglineEn: isFreePromoActive
          ? p.freePromoLabelEn || 'Free for a Limited Time'
          : matchedFallback.taglineEn || p.badgeEn || '',
        price: displayPrice,
        originalPrice: compareAtPrice,
        discountPercent: discountPct,
        isFreePromoActive,
        freePromoUntil: p.freePromoUntil ? String(p.freePromoUntil).slice(0, 10) : null,
        freePromoLabelAr: p.freePromoLabelAr || 'مجانية لفترة محدودة',
        freePromoLabelEn: p.freePromoLabelEn || 'Free for a Limited Time',
        periodAr: isFreePromoActive
          ? 'لفترة محدودة'
          : displayPrice === 0
            ? 'مجاناً دائماً'
            : billingCycle === 'yearly'
              ? 'ج.م / شهرياً (دفع سنوي)'
              : 'ج.م / شهرياً',
        periodEn: isFreePromoActive
          ? 'Limited offer'
          : displayPrice === 0
            ? 'Forever Free'
            : billingCycle === 'yearly'
              ? 'EGP / mo (billed yearly)'
              : 'EGP / mo',
        popular: Boolean(p.isPopular),
        featuresAr:
          Array.isArray(p.featuresAr) && p.featuresAr.length > 0
            ? p.featuresAr.slice(0, 5)
            : matchedFallback.featuresAr || [],
        featuresEn:
          Array.isArray(p.featuresEn) && p.featuresEn.length > 0
            ? p.featuresEn.slice(0, 5)
            : matchedFallback.featuresEn || p.featuresAr?.slice(0, 5) || [],
        role,
        ctaAr: isFreePromoActive
          ? 'فعّل مجاناً الآن'
          : displayPrice === 0
            ? 'ابدأ مجاناً'
            : 'اشترك الآن',
        ctaEn: isFreePromoActive
          ? 'Activate Free Now'
          : displayPrice === 0
            ? 'Start Free'
            : 'Subscribe Now',
      };
    });
  };

  const activePlans =
    selectedRole === 'center'
      ? buildLiveCardsForRole('center', centerCards)
      : selectedRole === 'teacher'
        ? buildLiveCardsForRole('teacher', teacherCards)
        : buildLiveCardsForRole('student', studentPlans);

  const roleOptions = [
    { id: 'student', labelAr: 'للطلاب', labelEn: 'Students', icon: GraduationCap },
    { id: 'teacher', labelAr: 'للمعلمين', labelEn: 'Teachers', icon: Users },
    { id: 'center', labelAr: 'للسناتر', labelEn: 'Centers', icon: Building2 },
  ];

  const faqs = [
    {
      qAr: 'هل أقدر أبدأ مجاناً؟',
      qEn: 'Can I start for free?',
      aAr: 'نعم، كل نوع حساب فيه باقة مجانية دائمة تقدر تجرب بيها المنصة وترقّي في أي وقت.',
      aEn: 'Yes, every role includes a free plan so you can try Motafawweq and upgrade whenever you need.',
    },
    {
      qAr: 'إيه طرق الدفع المتاحة؟',
      qEn: 'What payment methods are accepted?',
      aAr: 'بنقبل إنستاباي، فودافون كاش وباقي المحافظ الإلكترونية، فوري، والبطاقات البنكية وميزة.',
      aEn: 'We accept InstaPay, mobile wallets, Fawry, and bank/Meeza cards.',
    },
    {
      qAr: 'هل أقدر أغيّر الباقة أو ألغي في أي وقت؟',
      qEn: 'Can I switch or cancel anytime?',
      aAr: 'أيوة، تقدر ترقّي أو تلغي اشتراكك في أي وقت من إعدادات الحساب بدون التزام.',
      aEn: 'Yes, you can upgrade or cancel anytime from your billing settings with no lock-in.',
    },
  ];

  return (
    <div
      style={{
        maxWidth: '1120px',
        margin: '0 auto',
        padding: 'clamp(36px, 5vw, 56px) 20px 80px',
        direction: isRtl ? 'rtl' : 'ltr',
      }}
    >
      {/* Clean Header */}
      <div style={{ textAlign: 'center', maxWidth: '600px', margin: '0 auto 32px' }}>
        <h1
          style={{
            fontSize: 'clamp(26px, 3.6vw, 36px)',
            fontWeight: '900',
            color: 'var(--text-primary)',
            margin: '0 0 10px',
            lineHeight: 1.25,
          }}
        >
          {isAr ? 'الباقات والأسعار' : 'Plans & Pricing'}
        </h1>
        <p style={{ fontSize: '15px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.6 }}>
          {isAr
            ? 'اختر الباقة المناسبة ليك بالجنيه المصري — ابدأ مجاناً ورقّي وقت ما تحب.'
            : 'Simple EGP pricing for students, teachers, and centers. Start free and upgrade anytime.'}
        </p>

        {/* Clean 3-Tab Role Switcher */}
        <div
          className="pricing-role-switcher"
          role="tablist"
          aria-label={isAr ? 'اختر نوع الباقة' : 'Select plan category'}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: '5px',
            maxWidth: '420px',
            margin: '24px auto 0',
            padding: '5px',
            borderRadius: '14px',
            backgroundColor: 'var(--bg-subtle)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {roleOptions.map((item) => {
            const IconComp = item.icon;
            const isActive = selectedRole === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className="pricing-role-tab"
                onClick={() => setSelectedRole(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  minHeight: '40px',
                  padding: '8px 12px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: isActive ? 'var(--bg-surface)' : 'transparent',
                  color: isActive ? 'var(--primary)' : 'var(--text-secondary)',
                  fontSize: '13.5px',
                  fontWeight: isActive ? '800' : '600',
                  fontFamily: 'inherit',
                  cursor: 'pointer',
                  boxShadow: isActive ? 'var(--shadow-xs)' : 'none',
                  transition: 'background-color 0.16s ease, color 0.16s ease',
                }}
              >
                <IconComp size={15} />
                <span>{isAr ? item.labelAr : item.labelEn}</span>
              </button>
            );
          })}
        </div>

        {/* Billing Cycle Toggle */}
        <div style={{ marginTop: '18px', display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
          <span
            style={{
              fontSize: '13px',
              color: billingCycle === 'monthly' ? 'var(--text-primary)' : 'var(--text-muted)',
              fontWeight: billingCycle === 'monthly' ? '700' : '500',
            }}
          >
            {isAr ? 'شهري' : 'Monthly'}
          </span>

          <button
            type="button"
            role="switch"
            aria-checked={billingCycle === 'yearly'}
            aria-label={isAr ? 'التبديل بين الشهري والسنوي' : 'Toggle monthly or yearly billing'}
            onClick={() => setBillingCycle((b) => (b === 'monthly' ? 'yearly' : 'monthly'))}
            style={{
              width: '46px',
              height: '26px',
              borderRadius: '9999px',
              backgroundColor: 'var(--primary)',
              border: 'none',
              padding: '3px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: billingCycle === 'yearly' ? 'flex-end' : 'flex-start',
            }}
          >
            <div style={{ width: '20px', height: '20px', borderRadius: '50%', backgroundColor: '#FFFFFF' }} />
          </button>

          <span
            style={{
              fontSize: '13px',
              color: billingCycle === 'yearly' ? 'var(--text-primary)' : 'var(--text-muted)',
              fontWeight: billingCycle === 'yearly' ? '700' : '500',
            }}
          >
            {isAr ? 'سنوي (10 شهور)' : 'Yearly (10 mo)'}
          </span>
        </div>
      </div>

      {/* Pricing Cards Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
          gap: '20px',
          alignItems: 'stretch',
          marginBottom: '48px',
        }}
      >
        {activePlans.map((plan) => {
          const isPop = plan.popular;
          const accentColor = plan.isFreePromoActive ? 'var(--success)' : 'var(--primary)';

          return (
            <div
              key={plan.id}
              style={{
                position: 'relative',
                backgroundColor: 'var(--bg-surface)',
                border: isPop || plan.isFreePromoActive ? `1.5px solid ${accentColor}` : '1px solid var(--border-subtle)',
                borderRadius: '18px',
                padding: '28px 24px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '22px',
              }}
            >
              <div>
                {/* Plan Title + Optional Single Pill */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' }}>
                  <h2 style={{ fontSize: '20px', fontWeight: '900', color: 'var(--text-primary)', margin: 0 }}>
                    {isAr ? plan.nameAr : plan.nameEn}
                  </h2>
                  {(isPop || plan.isFreePromoActive) && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '3px 10px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        fontWeight: '800',
                        backgroundColor: plan.isFreePromoActive ? 'var(--success-light)' : 'var(--primary-surface)',
                        color: accentColor,
                      }}
                    >
                      {plan.isFreePromoActive && <Gift size={12} />}
                      <span>
                        {plan.isFreePromoActive
                          ? isAr
                            ? plan.freePromoLabelAr
                            : plan.freePromoLabelEn
                          : isAr
                            ? 'الأكثر اختياراً'
                            : 'Popular'}
                      </span>
                    </span>
                  )}
                </div>

                {Boolean(isAr ? plan.taglineAr : plan.taglineEn) && (
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 18px', lineHeight: 1.5 }}>
                    {isAr ? plan.taglineAr : plan.taglineEn}
                  </p>
                )}

                {/* Price */}
                <div style={{ paddingBottom: '18px', marginBottom: '18px', borderBottom: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontSize: '36px',
                        fontWeight: '900',
                        color: plan.isFreePromoActive ? 'var(--success)' : 'var(--text-primary)',
                        fontFamily: 'var(--font-heading, inherit)',
                      }}
                    >
                      {plan.isFreePromoActive || plan.price === 0 ? (isAr ? 'مجاناً' : 'Free') : plan.price}
                    </span>
                    <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: '600' }}>
                      {isAr ? plan.periodAr : plan.periodEn}
                    </span>
                    {plan.originalPrice > plan.price && (
                      <span style={{ fontSize: '14px', color: 'var(--text-muted)', textDecoration: 'line-through', fontWeight: '700' }}>
                        {plan.originalPrice} {isAr ? 'ج.م' : 'EGP'}
                      </span>
                    )}
                  </div>

                  {plan.isFreePromoActive && plan.freePromoUntil && (
                    <div style={{ marginTop: '6px', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', color: 'var(--text-secondary)', fontWeight: '600' }}>
                      <Clock size={12} />
                      <span>{isAr ? `حتى ${plan.freePromoUntil}` : `Until ${plan.freePromoUntil}`}</span>
                    </div>
                  )}
                </div>

                {/* Clean Feature Bullets */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {(isAr ? plan.featuresAr : plan.featuresEn).map((feat, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '9px' }}>
                      <Check size={15} color="var(--success)" style={{ marginTop: '3px', flexShrink: 0 }} />
                      <span style={{ fontSize: '13.5px', color: 'var(--text-primary)', lineHeight: 1.5 }}>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  switchRole(plan.role);
                  if (plan.role === 'center') navigate('/center/dashboard');
                  else if (plan.role === 'teacher') {
                    navigate(plan.tier === 'free' ? '/teacher/dashboard' : `/teacher/billing?plan=${plan.tier}`);
                  } else {
                    navigate(plan.tier === 'free' ? '/student/dashboard' : `/student/billing?plan=${plan.tier}`);
                  }
                }}
                className={isPop || plan.isFreePromoActive ? 'btn btn-primary' : undefined}
                style={{
                  width: '100%',
                  minHeight: '44px',
                  padding: '11px 16px',
                  borderRadius: '11px',
                  ...(isPop || plan.isFreePromoActive
                    ? {}
                    : {
                        backgroundColor: 'var(--bg-subtle)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-medium)',
                      }),
                  fontSize: '13.5px',
                  fontWeight: '800',
                  fontFamily: 'inherit',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '7px',
                }}
              >
                <span>{isAr ? plan.ctaAr : plan.ctaEn}</span>
                <ActionArrow size={15} />
              </button>
            </div>
          );
        })}
      </div>

      {/* Compact Universal FAQ */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '16px',
          padding: '26px 24px',
        }}
      >
        <h2 style={{ fontSize: '18px', fontWeight: '900', color: 'var(--text-primary)', margin: '0 0 18px', textAlign: 'center' }}>
          {isAr ? 'أسئلة سريعة عن الاشتراك' : 'Quick Billing Questions'}
        </h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))',
            gap: '16px',
          }}
        >
          {faqs.map((faq) => (
            <div
              key={faq.qEn}
              style={{
                padding: '16px',
                borderRadius: '12px',
                backgroundColor: 'var(--bg-app)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <h3 style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-primary)', margin: '0 0 6px' }}>
                {isAr ? faq.qAr : faq.qEn}
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
                {isAr ? faq.aAr : faq.aEn}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
