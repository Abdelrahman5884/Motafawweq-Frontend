import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { Trophy, ChevronRight, ChevronLeft, ArrowLeft, ArrowRight } from 'lucide-react';
import { publicPlatformApi } from '../../services/adminApi';

export const MonthlyChampionsSlider = ({ isRtl: propIsRtl, lang: propLang }) => {
  const languageContext = useLanguage?.() || {};
  const lang = propLang || languageContext.lang || 'ar';
  const isRtl = propIsRtl !== undefined ? propIsRtl : (lang === 'ar');

  const [champions, setChampions] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadChampions = useCallback(async () => {
    try {
      const res = await publicPlatformApi.champions();
      const list = Array.isArray(res?.data) ? res.data : [];
      setChampions(list);
    } catch {
      setChampions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadChampions();
    const handleUpdate = () => loadChampions();
    window.addEventListener('champions-updated', handleUpdate);
    return () => window.removeEventListener('champions-updated', handleUpdate);
  }, [loadChampions]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const timerRef = useRef(null);
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);

  const activeChampions = champions;
  const safeIndex = activeChampions.length > 0 && currentIndex >= activeChampions.length ? 0 : currentIndex;
  const currentChamp = activeChampions[safeIndex] || null;

  const handleNext = useCallback(() => {
    if (activeChampions.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % activeChampions.length);
  }, [activeChampions.length]);

  const handlePrev = useCallback(() => {
    if (activeChampions.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + activeChampions.length) % activeChampions.length);
  }, [activeChampions.length]);

  // Touch Swipe Handlers for Mobile & Tablet
  const handleTouchStart = (e) => {
    touchStartX.current = e.targetTouches[0].clientX;
    touchEndX.current = e.targetTouches[0].clientX;
    setIsPaused(true);
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    setIsPaused(false);
    const diff = touchStartX.current - touchEndX.current;
    if (Math.abs(diff) > 40) {
      if (isRtl) {
        if (diff > 0) handlePrev();
        else handleNext();
      } else {
        if (diff > 0) handleNext();
        else handlePrev();
      }
    }
  };

  // Auto-play timer
  useEffect(() => {
    if (isPaused || activeChampions.length <= 1) return;
    timerRef.current = setInterval(() => {
      handleNext();
    }, 5500);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPaused, handleNext, activeChampions.length]);

  // Honest real state when no pinned champions have been published yet
  if (!currentChamp) {
    return (
      <div
        className="monthly-champions-slider-container"
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: '410px',
          margin: '0 auto',
          padding: '8px'
        }}
      >
        <div
          style={{
            position: 'relative',
            backgroundColor: 'var(--bg-surface)',
            background: 'linear-gradient(180deg, var(--bg-surface) 0%, var(--bg-subtle) 100%)',
            borderRadius: '24px',
            border: '1.5px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-md)',
            padding: '28px 22px',
            minHeight: '420px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            gap: '14px'
          }}
        >
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '18px',
              backgroundColor: 'rgba(21, 136, 199, 0.12)',
              border: '1.5px solid rgba(21, 136, 199, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--primary)'
            }}
          >
            <Trophy size={30} />
          </div>
          <h2 style={{ margin: 0, fontSize: '19px', fontWeight: '900', color: 'var(--text-primary)' }}>
            {loading
              ? (lang === 'ar' ? 'جارٍ تحميل أبطال الدوري...' : 'Loading League Champions...')
              : (lang === 'ar' ? 'لوحة أبطال دوري المتفوّقين' : 'Motafawweq League Champions')}
          </h2>
          <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.65, color: 'var(--text-secondary)', maxWidth: '300px' }}>
            {loading
              ? (lang === 'ar' ? 'يتم جلب أحدث نتائج أوائل الجمهورية من المنصة.' : 'Fetching the latest verified league standings.')
              : (lang === 'ar'
                ? 'تُعرض هنا أسماء أوائل دوري الجمهورية المعتمدين شهرياً. سجّل الآن وابدأ المذاكرة لتكون من أوائل هذا الشهر.'
                : 'Verified monthly Republic League winners appear here. Register now and start studying to claim the top spot.')}
          </p>
          {!loading && (
            <Link
              to="/register"
              className="btn btn-primary"
              style={{
                marginTop: '4px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 22px',
                borderRadius: 'var(--radius-full)',
                fontSize: '13.5px',
                fontWeight: '800',
                textDecoration: 'none'
              }}
            >
              <span>{lang === 'ar' ? 'انضم للدوري الآن' : 'Join the League'}</span>
              {isRtl ? <ArrowLeft size={15} /> : <ArrowRight size={15} />}
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div 
      className="monthly-champions-slider-container"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{
        position: 'relative',
        width: '100%',
        maxWidth: '410px',
        margin: '0 auto',
        padding: '8px'
      }}
    >
      {/* Decorative Outer Platform Accent Frame */}
      <div 
        className="monthly-champions-slider-frame"
        style={{
          position: 'absolute',
          top: '0px',
          insetInlineStart: '0px',
          width: 'calc(100% - 16px)',
          height: 'calc(100% - 16px)',
          border: '1.5px solid var(--border-subtle)',
          borderRadius: '26px',
          pointerEvents: 'none',
          zIndex: 1,
          transform: isRtl ? 'translate(-8px, -8px)' : 'translate(8px, -8px)',
          opacity: 0.7
        }} 
      />

      {/* Main Champion Card - Fully Adaptive to Platform Colors (Dark & Light) */}
      <div
        style={{
          position: 'relative',
          backgroundColor: 'var(--bg-surface)',
          background: 'linear-gradient(180deg, var(--bg-surface) 0%, var(--bg-subtle) 100%)',
          borderRadius: '24px',
          border: '1.5px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-md)',
          overflow: 'hidden',
          zIndex: 2,
          minHeight: '460px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between'
        }}
      >
        {/* Ambient Radial Platform Glow behind Student */}
        <div style={{
          position: 'absolute',
          top: '35%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '280px',
          height: '280px',
          borderRadius: '50%',
          backgroundColor: 'rgba(21, 136, 199, 0.12)',
          filter: 'blur(50px)',
          pointerEvents: 'none'
        }} />

        {/* Top Header inside Card */}
        <div style={{
          position: 'relative',
          zIndex: 3,
          padding: '16px 18px 10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          borderBottom: '1px solid var(--border-subtle)'
        }}>
          {/* League Cup Badge */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '13px',
            fontWeight: '800',
            color: 'var(--text-primary)'
          }}>
            <div style={{
              width: '28px',
              height: '28px',
              borderRadius: '8px',
              backgroundColor: 'rgba(21, 136, 199, 0.12)',
              border: '1px solid rgba(21, 136, 199, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Trophy size={15} color="var(--primary)" />
            </div>
            <span>{lang === 'ar' ? 'لوحة أبطال الدوري' : 'League Champions'}</span>
          </div>

          {/* Month Indicator Pill */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 10px',
            borderRadius: '20px',
            backgroundColor: 'var(--bg-subtle)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--primary)',
            fontSize: '11.5px',
            fontWeight: '700'
          }}>
            <span>{lang === 'ar' ? currentChamp.monthAr : currentChamp.monthEn}</span>
          </div>
        </div>

        {/* Center: Real Student Photo with Transparent Background (No background box) */}
        <div style={{
          position: 'relative',
          zIndex: 2,
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '12px 16px 4px',
          minHeight: '290px'
        }}>
          <img
            key={currentChamp.id}
            src={currentChamp.image}
            alt={lang === 'ar' ? currentChamp.nameAr : currentChamp.nameEn}
            onError={(e) => {
              e.currentTarget.src = '/characters/real-male-champ-1.png';
            }}
            style={{
              maxHeight: 'min(300px, 36vh)',
              maxWidth: '92%',
              borderRadius: '18px',
              objectFit: 'contain',
              filter: 'drop-shadow(0 10px 20px rgba(0, 0, 0, 0.15))',
              animation: 'championFadeIn 0.4s ease-out both'
            }}
          />
        </div>

        {/* Bottom Student Info & Controls */}
        <div style={{
          position: 'relative',
          zIndex: 3,
          padding: '14px 18px 16px',
          backgroundColor: 'var(--bg-surface)',
          borderTop: '1px solid var(--border-subtle)'
        }}>
          {/* Winner Details */}
          <div style={{ marginBottom: '12px' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '4px',
              gap: '8px'
            }}>
              <div style={{
                fontSize: '15.5px',
                fontWeight: '800',
                color: 'var(--text-primary)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}>
                {lang === 'ar' ? currentChamp.nameAr : currentChamp.nameEn}
              </div>

              <div style={{
                fontSize: '12px',
                fontWeight: '800',
                color: 'var(--primary)',
                backgroundColor: 'rgba(21, 136, 199, 0.1)',
                padding: '3px 8px',
                borderRadius: '6px',
                border: '1px solid rgba(21, 136, 199, 0.25)',
                flexShrink: 0
              }}>
                {lang === 'ar' ? currentChamp.scoreAr : currentChamp.scoreEn}
              </div>
            </div>

            <div style={{
              fontSize: '11.5px',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px'
            }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {lang === 'ar'
                  ? [currentChamp.gradeAr, currentChamp.schoolAr].filter(Boolean).join(' • ')
                  : [currentChamp.gradeEn || currentChamp.gradeAr, currentChamp.schoolEn || currentChamp.schoolAr].filter(Boolean).join(' • ')}
              </span>
              <span style={{ 
                color: 'var(--primary-light, #5CB6DB)', 
                fontWeight: '800', 
                flexShrink: 0,
                backgroundColor: 'rgba(92, 182, 219, 0.12)',
                padding: '2px 7px',
                borderRadius: '5px',
                border: '1px solid rgba(92, 182, 219, 0.25)'
              }}>
                {lang === 'ar' ? currentChamp.rankAr : currentChamp.rankEn}
              </span>
            </div>
          </div>

          {/* Controls: Prev/Next Buttons and Month Dots */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: '8px',
            borderTop: '1px solid var(--border-subtle)'
          }}>
            {/* Prev Arrow */}
            <button
              onClick={handlePrev}
              aria-label={lang === 'ar' ? 'السابق' : 'Previous'}
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--primary)';
                e.currentTarget.style.borderColor = 'var(--primary)';
                e.currentTarget.style.color = '#FFFFFF';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--bg-subtle)';
                e.currentTarget.style.borderColor = 'var(--border-subtle)';
                e.currentTarget.style.color = 'var(--text-primary)';
              }}
            >
              {isRtl ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>

            {/* Indicator Dots */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {activeChampions.map((champ, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <button
                    key={champ.id}
                    onClick={() => setCurrentIndex(idx)}
                    title={lang === 'ar' ? champ.titleAr : champ.titleEn}
                    aria-label={lang === 'ar' ? champ.titleAr : champ.titleEn}
                    style={{
                      width: isActive ? '22px' : '8px',
                      height: '8px',
                      borderRadius: '4px',
                      backgroundColor: isActive ? 'var(--primary)' : 'var(--border-medium)',
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'all 0.25s ease',
                      boxShadow: isActive ? '0 0 8px rgba(21, 136, 199, 0.4)' : 'none',
                      padding: 0
                    }}
                  />
                );
              })}
            </div>

            {/* Next Arrow */}
            <button
              onClick={handleNext}
              aria-label={lang === 'ar' ? 'التالي' : 'Next'}
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--primary)';
                e.currentTarget.style.borderColor = 'var(--primary)';
                e.currentTarget.style.color = '#FFFFFF';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--bg-subtle)';
                e.currentTarget.style.borderColor = 'var(--border-subtle)';
                e.currentTarget.style.color = 'var(--text-primary)';
              }}
            >
              {isRtl ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes championFadeIn {
          0% {
            opacity: 0;
            transform: scale(0.96) translateY(6px);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        @media (max-width: 480px) {
          .monthly-champions-slider-frame {
            transform: none !important;
            opacity: 0.4 !important;
          }
        }
      `}</style>
    </div>
  );
};
