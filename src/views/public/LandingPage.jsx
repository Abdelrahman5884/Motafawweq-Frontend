import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { publicPlatformApi } from '../../services/adminApi';
import {
  BookOpen,
  ClipboardCheck,
  Users,
  GraduationCap,
  Building2,
  ArrowRight,
  ArrowLeft,
  ChevronDown,
  Phone,
} from 'lucide-react';
import { MonthlyChampionsSlider } from '../../components/landing/MonthlyChampionsSlider';

const CONTACT_LINKS = {
  instagram: 'https://www.instagram.com/motafawweq?hvrq=MTlzaXM1ZjBocmp2OA==',
  facebook: 'https://www.facebook.com/share/1PzdEhW7YA/',
  whatsapp: 'https://wa.me/201093159370',
  phoneHref: 'tel:+201093159370',
  phoneDisplay: '01093159370',
};

const FacebookIcon = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.52 1.49-3.91 3.78-3.91 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.88h2.78l-.44 2.91h-2.34V22c4.78-.76 8.43-4.92 8.43-9.94Z" />
  </svg>
);

const InstagramIcon = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
    <circle cx="12" cy="12" r="4.2" />
    <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
  </svg>
);

const WhatsAppIcon = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.87 9.87 0 0 0 4.74 1.2h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.82 14.08c-.24.69-1.42 1.32-1.96 1.4-.5.08-1.14.11-1.84-.12-.43-.14-.98-.32-1.68-.62-2.95-1.27-4.88-4.24-5.03-4.44-.15-.2-1.2-1.6-1.2-3.05s.76-2.16 1.03-2.46c.27-.3.59-.37.79-.37.2 0 .39 0 .56.01.18.01.42-.07.66.5.24.59.83 2.04.9 2.19.08.15.13.32.03.52-.1.2-.15.32-.3.5-.15.17-.31.39-.44.52-.15.15-.3.31-.13.6.17.3.77 1.27 1.65 2.06 1.13 1.01 2.09 1.32 2.38 1.47.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.39-.25.66-.15.27.1 1.72.81 2.02.96.3.15.49.22.56.34.08.12.08.71-.16 1.4Z" />
  </svg>
);

export const LandingPage = () => {
  const { lang, t, isRtl } = useLanguage();
  const { isDark } = useTheme();
  const isAr = lang === 'ar';

  const [openFaqIndex, setOpenFaqIndex] = useState(-1);
  const [liveStats, setLiveStats] = useState(null);

  useEffect(() => {
    let mounted = true;
    publicPlatformApi
      .stats()
      .then((res) => {
        if (mounted && res?.data) {
          setLiveStats(res.data);
        }
      })
      .catch(() => {
        if (mounted) setLiveStats(null);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const fmtCount = (value) => {
    if (value === null || value === undefined) return '0';
    const num = Number(value);
    if (!Number.isFinite(num)) return '0';
    return num.toLocaleString(isAr ? 'ar-EG' : 'en-US');
  };

  const features = [
    {
      icon: BookOpen,
      title: isAr ? 'حصص وملخصات مرتبة' : 'Organized Lessons & Notes',
      desc: isAr
        ? 'كل درس في مكانه بالشّرح والملخص والمرفقات، عشان الطالب يراجع بسرعة بدون تشتيت.'
        : 'Every lesson, summary, and attachment organized by chapter so students can revise without clutter.',
    },
    {
      icon: ClipboardCheck,
      title: isAr ? 'امتحانات وواجبات وتصحيح فوري' : 'Exams & Instant Grading',
      desc: isAr
        ? 'اختبارات بنظام البابل شيت وواجبات أسبوعية مع تصحيح فوري وتوضيح للأخطاء.'
        : 'Bubble-sheet quizzes and weekly homework with immediate grading and clear mistake reviews.',
    },
    {
      icon: Users,
      title: isAr ? 'مجموعات وحضور ومتابعة لولي الأمر' : 'Groups, Attendance & Parents',
      desc: isAr
        ? 'مواعيد المجموعات، تسجيل الحضور، وتقارير واضحة تخلّي ولي الأمر متابع مستوى ابنه أول بأول.'
        : 'Class schedules, attendance tracking, and clear progress updates that keep parents informed.',
    },
  ];

  const roles = [
    {
      icon: BookOpen,
      title: isAr ? 'الطالب' : 'Students',
      desc: isAr
        ? 'حصصك، ملخصاتك، امتحاناتك، وجدول مذاكرتك في مكان واحد.'
        : 'Your lessons, notes, exams, and study schedule in one place.',
      to: '/register',
    },
    {
      icon: GraduationCap,
      title: isAr ? 'المعلم' : 'Teachers',
      desc: isAr
        ? 'ارفع حصصك، اعمل امتحانات وواجبات، وتابع طلابك بسهولة.'
        : 'Publish lessons, run exams and homework, and track every student.',
      to: '/register',
    },
    {
      icon: Users,
      title: isAr ? 'ولي الأمر' : 'Parents',
      desc: isAr
        ? 'تابع حضور ابنك ودرجاته في الامتحانات والواجبات من موبايلك.'
        : 'Follow attendance, exam scores, and homework from your phone.',
      to: '/register',
    },
    {
      icon: Building2,
      title: isAr ? 'السنتر التعليمي' : 'Learning Centers',
      desc: isAr
        ? 'تنظيم القاعات، المجموعات، المدرسين، والحضور اليومي.'
        : 'Manage halls, groups, teachers, and daily check-ins smoothly.',
      to: '/register',
    },
  ];

  const faqs = [
    {
      qAr: 'هل المنصة شغالة على الموبايل وتابلت الوزارة؟',
      qEn: 'Does it work on phones and school tablets?',
      aAr: 'نعم، المنصة بتشتغل مباشرة من المتصفح على الموبايل أو التابلت أو الكمبيوتر بدون تحميل برامج.',
      aEn: 'Yes, it runs directly in the browser on phones, tablets, and desktops with no app download required.',
    },
    {
      qAr: 'إزاي أسجّل حساب جديد؟',
      qEn: 'How do I create an account?',
      aAr: 'سجّل في أقل من دقيقة برقم موبايلك أو إيميلك فقط، واختار مرحلتك الدراسية وتبدأ على طول.',
      aEn: 'Sign up in under a minute using either your phone number or email, pick your grade, and start right away.',
    },
    {
      qAr: 'إزاي ولي الأمر يتابع مستوى ابنه؟',
      qEn: 'How can parents follow their child’s progress?',
      aAr: 'ولي الأمر بيسجّل بكود الطالب، ويظهرله فوراً سجل الحضور والدرجات والواجبات.',
      aEn: 'Parents sign up with their child’s student code to view attendance, exam results, and homework.',
    },
    {
      qAr: 'إيه طرق الدفع المتاحة في مصر؟',
      qEn: 'What payment methods are supported in Egypt?',
      aAr: 'متاح الدفع بإنستاباي، فودافون كاش وباقي المحافظ الإلكترونية، فوري، والكروت البنكية وميزة.',
      aEn: 'We support InstaPay, mobile wallets (Vodafone/Orange/Etisalat Cash), Fawry, and bank/Meeza cards.',
    },
  ];

  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div style={{ backgroundColor: 'var(--bg-app)', color: 'var(--text-primary)' }}>
      {/* ── HERO ── */}
      <section style={{ padding: 'clamp(44px, 6vw, 76px) 20px clamp(44px, 6vw, 72px)' }}>
        <div style={{ maxWidth: '1160px', margin: '0 auto' }}>
          <div className="landing-hero-2col">
            <div>
              <h1
                className="landing-hero-headline"
                style={{
                  fontSize: 'clamp(2rem, 3.8vw, 3.1rem)',
                  fontWeight: '900',
                  lineHeight: 1.25,
                  letterSpacing: '-0.02em',
                  fontFamily: isRtl ? 'var(--font-arabic)' : 'var(--font-heading)',
                  margin: '0 0 16px',
                  color: 'var(--text-primary)',
                }}
              >
                {isAr ? (
                  <>
                    مذاكرتك وحصصك..{' '}
                    <span style={{ color: 'var(--primary)' }}>في مكان واحد</span>
                  </>
                ) : (
                  <>
                    Your classes and exams,{' '}
                    <span style={{ color: 'var(--primary)' }}>in one place</span>
                  </>
                )}
              </h1>

              <p
                className="landing-hero-subtitle"
                style={{
                  fontSize: 'clamp(0.98rem, 1.5vw, 1.12rem)',
                  lineHeight: 1.7,
                  color: 'var(--text-secondary)',
                  maxWidth: '540px',
                  margin: '0 0 28px',
                  fontWeight: '500',
                }}
              >
                {isAr
                  ? 'منصة متفوّق بتجمع الحصص، الملخصات، الامتحانات، ومتابعة ولي الأمر في تجربة بسيطة وسريعة لكل المراحل الدراسية في مصر.'
                  : 'Motafawweq brings lessons, notes, exams, and parent tracking together in one simple platform for all Egyptian school stages.'}
              </p>

              <div
                className="landing-hero-ctas"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '12px',
                  marginBottom: '22px',
                }}
              >
                <Link
                  to="/register"
                  className="btn btn-primary btn-lg"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '13px 26px',
                    fontSize: '15px',
                    fontWeight: '800',
                    borderRadius: 'var(--radius-md)',
                    textDecoration: 'none',
                  }}
                >
                  <span>{isAr ? 'إنشاء حساب مجاني' : 'Create Free Account'}</span>
                  <ArrowIcon size={16} />
                </Link>

                <Link
                  to="/marketplace"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '13px 22px',
                    fontSize: '14.5px',
                    fontWeight: '700',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-medium)',
                    textDecoration: 'none',
                  }}
                >
                  <span>{isAr ? 'تصفّح المعلمين والكورسات' : 'Browse Teachers & Courses'}</span>
                </Link>
              </div>

              <p
                style={{
                  fontSize: '13px',
                  color: 'var(--text-muted)',
                  margin: 0,
                  fontWeight: '600',
                }}
              >
                {isAr
                  ? 'الابتدائية • الإعدادية • الثانوية العامة — يعمل على الموبايل والتابلت'
                  : 'Primary • Preparatory • Secondary — Works on phone, tablet, and desktop'}
              </p>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <MonthlyChampionsSlider isRtl={isRtl} lang={lang} />
            </div>
          </div>
        </div>
      </section>

      {/* ── CORE VALUE (3 SIMPLE POINTS) ── */}
      <section
        style={{
          padding: 'clamp(44px, 5vw, 68px) 20px',
          backgroundColor: 'var(--bg-surface)',
          borderTop: '1px solid var(--border-subtle)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div style={{ maxWidth: '1160px', margin: '0 auto' }}>
          <h2
            style={{
              fontSize: 'clamp(1.45rem, 2.6vw, 1.95rem)',
              fontWeight: '900',
              color: 'var(--text-primary)',
              margin: '0 0 28px',
              textAlign: 'center',
            }}
          >
            {isAr ? 'كل اللي تحتاجه للدراسة والتدريس' : 'Everything you need to teach and study'}
          </h2>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
              gap: '20px',
            }}
          >
            {features.map((item) => {
              const IconComp = item.icon;
              return (
                <div
                  key={item.title}
                  style={{
                    padding: '24px 22px',
                    borderRadius: '16px',
                    backgroundColor: 'var(--bg-app)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '10px',
                      backgroundColor: 'var(--primary-surface)',
                      color: 'var(--primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: '14px',
                    }}
                  >
                    <IconComp size={20} />
                  </div>
                  <h3 style={{ fontSize: '16.5px', fontWeight: '800', color: 'var(--text-primary)', margin: '0 0 8px' }}>
                    {item.title}
                  </h3>
                  <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.65, margin: 0 }}>
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── WHO IT IS FOR (4 COMPACT ROLES) ── */}
      <section style={{ padding: 'clamp(44px, 5vw, 68px) 20px' }}>
        <div style={{ maxWidth: '1160px', margin: '0 auto' }}>
          <h2
            style={{
              fontSize: 'clamp(1.45rem, 2.6vw, 1.95rem)',
              fontWeight: '900',
              color: 'var(--text-primary)',
              margin: '0 0 28px',
              textAlign: 'center',
            }}
          >
            {isAr ? 'لكل أطراف العملية التعليمية' : 'Built for everyone in the classroom'}
          </h2>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
              gap: '16px',
            }}
          >
            {roles.map((item) => {
              const IconComp = item.icon;
              return (
                <Link
                  key={item.title}
                  to={item.to}
                  style={{
                    padding: '22px 20px',
                    borderRadius: '14px',
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    textDecoration: 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    transition: 'border-color 0.16s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--primary)' }}>
                    <IconComp size={19} />
                    <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                      {item.title}
                    </h3>
                  </div>
                  <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
                    {item.desc}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── REAL ACTIVE TEACHERS (ONLY WHEN DATA EXISTS) ── */}
      {Array.isArray(liveStats?.featuredTeachers) && liveStats.featuredTeachers.length > 0 && (
        <section
          style={{
            padding: 'clamp(40px, 5vw, 64px) 20px',
            backgroundColor: 'var(--bg-surface)',
            borderTop: '1px solid var(--border-subtle)',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ maxWidth: '1160px', margin: '0 auto' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
                marginBottom: '24px',
              }}
            >
              <h2 style={{ fontSize: 'clamp(1.35rem, 2.4vw, 1.8rem)', fontWeight: '900', color: 'var(--text-primary)', margin: 0 }}>
                {isAr ? 'معلمون على متفوّق' : 'Teachers on Motafawweq'}
              </h2>
              <Link
                to="/marketplace"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  color: 'var(--primary)',
                  fontWeight: '700',
                  fontSize: '13.5px',
                  textDecoration: 'none',
                }}
              >
                <span>{isAr ? 'عرض الكل' : 'View all'}</span>
                <ArrowIcon size={15} />
              </Link>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
                gap: '16px',
              }}
            >
              {liveStats.featuredTeachers.map((teacher) => {
                const displayName = isAr
                  ? (teacher.nameAr || teacher.nameEn)
                  : (teacher.nameEn || teacher.nameAr);
                const subjectLabel = isAr
                  ? (teacher.subjectAr || teacher.subjectEn || 'معلم')
                  : (teacher.subjectEn || teacher.subjectAr || 'Teacher');
                const initial = (displayName || 'م').trim().charAt(0).toUpperCase();

                return (
                  <div
                    key={teacher.id}
                    style={{
                      padding: '20px',
                      borderRadius: '14px',
                      backgroundColor: 'var(--bg-app)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '14px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      {teacher.avatar ? (
                        <img
                          src={teacher.avatar}
                          alt={displayName}
                          style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '42px',
                            height: '42px',
                            borderRadius: '50%',
                            backgroundColor: 'var(--primary-surface)',
                            color: 'var(--primary)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: '800',
                            fontSize: '15px',
                            flexShrink: 0,
                          }}
                        >
                          {initial}
                        </div>
                      )}
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '14.5px', fontWeight: '800', color: 'var(--text-primary)' }}>
                          {displayName}
                        </div>
                        <div style={{ fontSize: '12.5px', fontWeight: '600', color: 'var(--primary)' }}>
                          {subjectLabel}
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingTop: '10px',
                        borderTop: '1px solid var(--border-subtle)',
                        fontSize: '12px',
                        fontWeight: '600',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <span>{isAr ? `${fmtCount(teacher.coursesCount || 0)} مقرر` : `${fmtCount(teacher.coursesCount || 0)} Courses`}</span>
                      <span>{isAr ? `${fmtCount(teacher.studentsCount || 0)} طالب` : `${fmtCount(teacher.studentsCount || 0)} Students`}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ── SIMPLE FAQ (4 SHORT QUESTIONS) ── */}
      <section style={{ padding: 'clamp(44px, 5vw, 68px) 20px' }}>
        <div style={{ maxWidth: '760px', margin: '0 auto' }}>
          <h2
            style={{
              fontSize: 'clamp(1.45rem, 2.6vw, 1.9rem)',
              fontWeight: '900',
              color: 'var(--text-primary)',
              margin: '0 0 24px',
              textAlign: 'center',
            }}
          >
            {isAr ? 'أسئلة متكررة' : 'Common Questions'}
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {faqs.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: isOpen ? '1px solid var(--primary)' : '1px solid var(--border-subtle)',
                    borderRadius: '14px',
                    overflow: 'hidden',
                    transition: 'border-color 0.16s ease',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    style={{
                      width: '100%',
                      padding: '15px 18px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      border: 'none',
                      backgroundColor: 'transparent',
                      cursor: 'pointer',
                      textAlign: isRtl ? 'right' : 'left',
                      fontFamily: 'inherit',
                    }}
                  >
                    <span style={{ fontSize: '14.5px', fontWeight: '700', color: 'var(--text-primary)' }}>
                      {isAr ? faq.qAr : faq.qEn}
                    </span>
                    <ChevronDown
                      size={17}
                      style={{
                        transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.18s ease',
                        color: isOpen ? 'var(--primary)' : 'var(--text-muted)',
                        flexShrink: 0,
                      }}
                    />
                  </button>
                  {isOpen && (
                    <div
                      style={{
                        padding: '0 18px 16px',
                        fontSize: '13.5px',
                        color: 'var(--text-secondary)',
                        lineHeight: 1.65,
                      }}
                    >
                      {isAr ? faq.aAr : faq.aEn}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── SIMPLE CTA ── */}
      <section style={{ padding: '0 20px clamp(48px, 6vw, 72px)' }}>
        <div
          style={{
            maxWidth: '900px',
            margin: '0 auto',
            padding: 'clamp(28px, 4vw, 44px) 24px',
            borderRadius: '18px',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            textAlign: 'center',
          }}
        >
          <h2
            style={{
              fontSize: 'clamp(1.4rem, 2.5vw, 1.85rem)',
              fontWeight: '900',
              color: 'var(--text-primary)',
              margin: '0 0 8px',
            }}
          >
            {isAr ? 'جاهز تبدأ مع متفوّق؟' : 'Ready to get started?'}
          </h2>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: '0 0 22px' }}>
            {isAr ? 'اعمل حسابك المجاني في خطوات بسيطة وابدأ فوراً.' : 'Create your free account in a few simple steps.'}
          </p>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <Link
              to="/register"
              className="btn btn-primary"
              style={{
                padding: '12px 26px',
                fontSize: '14.5px',
                fontWeight: '800',
                borderRadius: 'var(--radius-md)',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <span>{t('navRegister')}</span>
              <ArrowIcon size={16} />
            </Link>
            <Link
              to="/pricing"
              style={{
                padding: '12px 22px',
                fontSize: '14px',
                fontWeight: '700',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-medium)',
                textDecoration: 'none',
              }}
            >
              {t('navPricing')}
            </Link>
          </div>
        </div>
      </section>

      {/* ── CLEAN FOOTER ── */}
      <footer
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderTop: '1px solid var(--border-subtle)',
          padding: '36px 20px 24px',
        }}
      >
        <div
          style={{
            maxWidth: '1160px',
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '28px',
            paddingBottom: '26px',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <img
                src={isDark ? '/logo-dark.png' : '/logo-light.png'}
                alt="متفوّق"
                style={{ width: '36px', height: '36px', objectFit: 'contain' }}
              />
              <span style={{ fontSize: '16px', fontWeight: '900', color: 'var(--text-primary)' }}>
                {isAr ? 'متفوّق' : 'Motafawweq'}
              </span>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
              {isAr
                ? 'منصة تعليمية للطلاب والمعلمين والسناتر في مصر.'
                : 'An educational platform for students, teachers, and centers in Egypt.'}
            </p>
          </div>

          <div>
            <div style={{ fontSize: '13.5px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '10px' }}>
              {isAr ? 'روابط سريعة' : 'Links'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', fontSize: '13px' }}>
              <Link to="/features" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>{t('navFeatures')}</Link>
              <Link to="/marketplace" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>{t('navMarketplace')}</Link>
              <Link to="/pricing" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>{t('navPricing')}</Link>
              <Link to="/login" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>{t('navLogin')}</Link>
              <Link to="/register" style={{ color: 'var(--primary)', fontWeight: '700', textDecoration: 'none' }}>{t('navRegister')}</Link>
            </div>
          </div>

          <div>
            <div style={{ fontSize: '13.5px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '12px' }}>
              {isAr ? 'تواصل معنا' : 'Contact Us'}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
              <a
                href={CONTACT_LINKS.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                title="Facebook"
                className="contact-social-btn is-facebook"
              >
                <FacebookIcon />
              </a>
              <a
                href={CONTACT_LINKS.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                title="Instagram"
                className="contact-social-btn is-instagram"
              >
                <InstagramIcon />
              </a>
              <a
                href={CONTACT_LINKS.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                title="WhatsApp"
                className="contact-social-btn is-whatsapp"
              >
                <WhatsAppIcon />
              </a>
            </div>
            <a
              href={CONTACT_LINKS.phoneHref}
              dir="ltr"
              className="contact-phone-link"
            >
              <Phone size={15} />
              <span>{CONTACT_LINKS.phoneDisplay}</span>
            </a>
          </div>

          <div>
            <div style={{ fontSize: '13.5px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '10px' }}>
              {isAr ? 'طرق الدفع في مصر' : 'Payment Methods'}
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>
              {isAr
                ? 'إنستاباي • فودافون كاش • فوري • كروت ميزة والبطاقات البنكية'
                : 'InstaPay • Mobile Wallets • Fawry • Bank & Meeza Cards'}
            </p>
          </div>
        </div>

        <div
          style={{
            maxWidth: '1160px',
            margin: '18px auto 0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            fontSize: '12px',
            color: 'var(--text-muted)',
          }}
        >
          <span>
            © {new Date().getFullYear()} {isAr ? 'منصة متفوّق. جميع الحقوق محفوظة.' : 'Motafawweq. All rights reserved.'}
          </span>
        </div>
      </footer>
    </div>
  );
};
