import React, { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import {
  Home,
  ArrowRight,
  ArrowLeft,
  Compass,
  BookOpen,
  Sparkles,
  CreditCard,
  LogIn,
  LayoutDashboard,
} from 'lucide-react';

export const NotFoundPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, currentUser } = useAuth();
  const { lang, isRtl } = useLanguage();
  const { theme } = useTheme();
  const isAr = lang === 'ar';

  useEffect(() => {
    const prevTitle = document.title;
    document.title = isAr ? '404 — الصفحة غير موجودة | متفوّق' : '404 — Page Not Found | Motafawweq';

    let robotsMeta = document.querySelector('meta[name="robots"]');
    const createdMeta = !robotsMeta;
    const prevContent = robotsMeta?.getAttribute('content') || '';
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.setAttribute('name', 'robots');
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.setAttribute('content', 'noindex, nofollow');

    return () => {
      document.title = prevTitle;
      if (createdMeta && robotsMeta?.parentNode) {
        robotsMeta.parentNode.removeChild(robotsMeta);
      } else if (robotsMeta) {
        robotsMeta.setAttribute('content', prevContent);
      }
    };
  }, [isAr]);

  const primaryTarget = isAuthenticated && currentUser?.defaultRoute ? currentUser.defaultRoute : '/';
  const primaryLabel = isAuthenticated && currentUser?.defaultRoute
    ? (isAr ? 'العودة إلى لوحة التحكم' : 'Back to Dashboard')
    : (isAr ? 'العودة للصفحة الرئيسية' : 'Back to Home');
  const PrimaryIcon = isAuthenticated && currentUser?.defaultRoute ? LayoutDashboard : Home;
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;
  const logoSrc = theme === 'dark' ? '/logo-dark.png' : '/logo-light.png';

  const quickLinks = [
    {
      to: '/marketplace',
      icon: BookOpen,
      titleAr: 'سوق المعلمين والمقررات',
      titleEn: 'Teachers & Courses',
      descAr: 'تصفح أفضل المعلمين والمقررات المتاحة',
      descEn: 'Browse verified educators and courses',
    },
    {
      to: '/features',
      icon: Sparkles,
      titleAr: 'مميزات منصة متفوّق',
      titleEn: 'Platform Features',
      descAr: 'اكتشف أدوات المذاكرة الذكية وخرائط المفاهيم',
      descEn: 'Explore smart lectures and concept maps',
    },
    {
      to: '/pricing',
      icon: CreditCard,
      titleAr: 'الباقات والأسعار',
      titleEn: 'Plans & Pricing',
      descAr: 'خطط الطلاب والمعلمين والسناتر التعليمية',
      descEn: 'Plans for students, teachers & centers',
    },
    isAuthenticated
      ? {
          to: '/',
          icon: Home,
          titleAr: 'الصفحة الرئيسية',
          titleEn: 'Landing Page',
          descAr: 'الرجوع إلى الواجهة الرئيسية للمنصة',
          descEn: 'Return to the main Motafawweq homepage',
        }
      : {
          to: '/login',
          icon: LogIn,
          titleAr: 'تسجيل الدخول',
          titleEn: 'Sign In',
          descAr: 'ادخل إلى بوابة الطالب أو المعلم أو السنتر',
          descEn: 'Access your Student, Teacher, or Center portal',
        },
  ];

  return (
    <div
      style={{
        minHeight: 'calc(100vh - 72px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'clamp(32px, 5vw, 64px) 16px',
        background:
          'radial-gradient(circle at 50% 0%, rgba(14, 107, 168, 0.10) 0%, transparent 55%), var(--bg-app)',
      }}
    >
      <div style={{ width: '100%', maxWidth: '720px', textAlign: 'center' }}>
        {/* Main Branded 404 Card */}
        <div
          style={{
            backgroundColor: 'var(--bg-surface-elevated, var(--bg-surface))',
            border: '1px solid var(--border-subtle)',
            borderRadius: '28px',
            padding: 'clamp(28px, 5vw, 48px) clamp(20px, 4vw, 40px)',
            boxShadow: 'var(--shadow-lg)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Brand Logo + Status Pill */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px', marginBottom: '20px' }}>
            <div
              style={{
                width: '68px',
                height: '68px',
                borderRadius: '20px',
                backgroundColor: 'var(--primary-surface)',
                border: '1.5px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 8px 24px rgba(14, 107, 168, 0.14)',
              }}
            >
              <img
                src={logoSrc}
                alt={isAr ? 'شعار منصة متفوّق' : 'Motafawweq Logo'}
                width="44"
                height="44"
                style={{ width: '44px', height: '44px', objectFit: 'contain' }}
              />
            </div>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '5px 14px',
                borderRadius: '9999px',
                backgroundColor: 'var(--primary-surface)',
                color: 'var(--primary)',
                fontSize: '12px',
                fontWeight: '800',
                letterSpacing: '0.4px',
              }}
            >
              <Compass size={14} />
              <span>{isAr ? 'خطأ 404 • الصفحة غير موجودة' : 'Error 404 • Page Not Found'}</span>
            </div>
          </div>

          {/* Giant 404 Numeral */}
          <div
            aria-hidden="true"
            style={{
              fontSize: 'clamp(4.2rem, 11vw, 6.5rem)',
              fontWeight: '900',
              lineHeight: 1,
              letterSpacing: '-3px',
              fontFamily: 'var(--font-heading, inherit)',
              color: 'var(--primary)',
              marginBottom: '12px',
            }}
          >
            404
          </div>

          {/* Headline & Copy */}
          <h1
            style={{
              fontSize: 'clamp(1.35rem, 3vw, 1.9rem)',
              fontWeight: '900',
              color: 'var(--text-primary)',
              margin: '0 0 12px',
              lineHeight: 1.35,
            }}
          >
            {isAr ? 'عذراً، الصفحة التي تبحث عنها غير موجودة' : "Oops! We couldn't find that page"}
          </h1>

          <p
            style={{
              fontSize: '14.5px',
              color: 'var(--text-secondary)',
              lineHeight: 1.75,
              maxWidth: '500px',
              margin: '0 auto 18px',
            }}
          >
            {isAr
              ? 'يبدو أن الرابط الذي أدخلته غير صحيح أو تم نقل الصفحة إلى مسار آخر داخل منصة متفوّق. يمكنك العودة بضغطة واحدة أو تصفح أقسام المنصة بالأسفل.'
              : 'The link you entered may be mistyped, moved, or no longer available on Motafawweq. Head back in one click or jump straight to a section below.'}
          </p>

          {/* Mistyped Path Pill */}
          <div style={{ marginBottom: '26px' }}>
            <code
              dir="ltr"
              style={{
                display: 'inline-block',
                maxWidth: '100%',
                overflowWrap: 'anywhere',
                padding: '6px 14px',
                borderRadius: '10px',
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
                fontSize: '12.5px',
                fontWeight: '700',
                fontFamily: 'var(--font-mono, monospace)',
              }}
            >
              {location.pathname}
            </code>
          </div>

          {/* Primary & Secondary Action Buttons */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
              flexWrap: 'wrap',
              marginBottom: '30px',
            }}
          >
            <Link
              to={primaryTarget}
              className="btn btn-primary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 26px',
                borderRadius: '14px',
                fontSize: '14px',
                fontWeight: '800',
                textDecoration: 'none',
              }}
            >
              <PrimaryIcon size={17} />
              <span>{primaryLabel}</span>
            </Link>

            <button
              type="button"
              onClick={() => navigate(-1)}
              className="btn btn-outline"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 22px',
                borderRadius: '14px',
                fontSize: '14px',
                fontWeight: '700',
                cursor: 'pointer',
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-medium)',
              }}
            >
              <BackArrow size={16} />
              <span>{isAr ? 'الرجوع للصفحة السابقة' : 'Go Back'}</span>
            </button>
          </div>

          {/* Quick Platform Links Grid */}
          <div
            style={{
              borderTop: '1px solid var(--border-subtle)',
              paddingTop: '24px',
              textAlign: isRtl ? 'right' : 'left',
            }}
          >
            <h2
              style={{
                fontSize: '13px',
                fontWeight: '800',
                color: 'var(--text-secondary)',
                margin: '0 0 14px',
                textAlign: 'center',
              }}
            >
              {isAr ? 'روابط سريعة داخل منصة متفوّق' : 'Popular destinations on Motafawweq'}
            </h2>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
                gap: '10px',
              }}
            >
              {quickLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '12px 14px',
                      borderRadius: '14px',
                      backgroundColor: 'var(--bg-subtle)',
                      border: '1px solid var(--border-subtle)',
                      textDecoration: 'none',
                      transition: 'border-color 0.15s ease, transform 0.15s ease',
                    }}
                  >
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '11px',
                        backgroundColor: 'var(--primary-surface)',
                        color: 'var(--primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={18} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '13.5px', fontWeight: '800', color: 'var(--text-primary)' }}>
                        {isAr ? item.titleAr : item.titleEn}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        {isAr ? item.descAr : item.descEn}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
