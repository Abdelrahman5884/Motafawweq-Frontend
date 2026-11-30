import React from 'react';
import { Trophy, Star, Crown, Award } from 'lucide-react';

export const LeaguePrizesTab = ({ prizes = [], durationLabelAr = '', lang = 'ar' }) => {
  const isAr = lang === 'ar';

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-subtle)',
        borderRadius: '20px',
        padding: '24px',
        boxShadow: 'var(--shadow-xs)',
        animation: 'lgFadeIn 0.2s ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
        <Trophy size={18} color="#D97706" />
        <h3 style={{ fontSize: '16.5px', fontWeight: '900', color: 'var(--text-primary)', margin: 0 }}>
          {isAr ? 'جوائز وتكريمات أبطال الدوري' : 'League Honors & Prizes'}
        </h3>
      </div>
      <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 18px 0' }}>
        {isAr
          ? `يحصل المتصدرون وفق ترتيب ${durationLabelAr || 'الدوري'} على الأوسمة والشهادات المعتمدة تلقائياً:`
          : 'Top ranked competitors receive verified honor badges and certificate eligibility automatically:'}
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {prizes.map((prize, idx) => (
          <div
            key={prize.rankRange || idx}
            style={{
              padding: '15px 18px',
              borderRadius: '14px',
              backgroundColor: idx === 0 ? 'rgba(245, 158, 11, 0.08)' : 'var(--bg-subtle)',
              border: `1px solid ${idx === 0 ? 'rgba(245, 158, 11, 0.4)' : 'var(--border-subtle)'}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0, flex: 1 }}>
              <span
                style={{
                  fontSize: '14px',
                  fontWeight: '900',
                  color: idx === 0 ? '#D97706' : 'var(--text-primary)',
                }}
              >
                {isAr ? prize.rankAr : prize.rankEn}
              </span>
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {isAr ? prize.titleAr : prize.titleEn}
              </span>

              {/* Reward Highlights */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: '4px' }}>
                {prize.featuredInSlider && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '11px',
                      fontWeight: '800',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      backgroundColor: 'rgba(245, 158, 11, 0.15)',
                      color: '#B45309',
                      border: '1px solid rgba(245, 158, 11, 0.3)',
                    }}
                  >
                    <Star size={12} />
                    <span>{isAr ? 'في سلايدر الصفحة الرئيسية' : 'Featured in Homepage Slider'}</span>
                  </span>
                )}
                {prize.planAward && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '11px',
                      fontWeight: '800',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      backgroundColor: 'rgba(59, 130, 246, 0.12)',
                      color: '#2563EB',
                      border: '1px solid rgba(59, 130, 246, 0.3)',
                    }}
                  >
                    <Crown size={12} />
                    <span>{isAr ? `باقة المتفوقين ${prize.planAward === 'pro' ? 'برو (PRO)' : 'بلس (PLUS)'}` : `${prize.planAward.toUpperCase()} Plan`}</span>
                  </span>
                )}
                {prize.hasCertificate && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '11px',
                      fontWeight: '800',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      backgroundColor: 'rgba(16, 185, 129, 0.12)',
                      color: '#059669',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                    }}
                  >
                    <Award size={12} />
                    <span>{isAr ? 'شهادة تفوق معتمدة' : 'Verified Certificate'}</span>
                  </span>
                )}
                {prize.pointsBonus > 0 && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '11px',
                      fontWeight: '900',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      backgroundColor: 'rgba(217, 119, 6, 0.12)',
                      color: '#D97706',
                      border: '1px solid rgba(217, 119, 6, 0.3)',
                    }}
                  >
                    <span>+{prize.pointsBonus} {isAr ? 'نقطة في الإنجازات' : 'Achievement XP'}</span>
                  </span>
                )}
              </div>
            </div>

            <span
              style={{
                fontSize: '11px',
                fontWeight: '800',
                padding: '4px 10px',
                borderRadius: '8px',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-secondary)',
                border: '1px solid var(--border-subtle)',
                flexShrink: 0,
              }}
            >
              {isAr ? prize.cadenceAr : prize.cadenceEn}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
