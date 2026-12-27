import React from 'react';
import { Calendar, ShieldCheck } from 'lucide-react';
import { Avatar } from '../../../components/common/Avatar';
import { useTheme } from '../../../context/ThemeContext';

export const TeacherWelcomeBanner = ({
  currentUser,
  welcomeData,
  lang,
}) => {
  const { isDark } = useTheme();
  const isAr = lang === 'ar';

  const displayName = isAr
    ? (welcomeData?.nameAr || welcomeData?.teacherName || currentUser?.nameAr || currentUser?.name || 'المعلم')
    : (welcomeData?.nameEn || welcomeData?.teacherName || currentUser?.name || 'Teacher');

  const avatarSrc = welcomeData && Object.prototype.hasOwnProperty.call(welcomeData, 'avatar')
    ? welcomeData.avatar
    : (currentUser?.avatar || null);

  const subjectText = isAr
    ? (welcomeData?.subjectAr || welcomeData?.titleAr || '')
    : (welcomeData?.subjectEn || welcomeData?.titleEn || '');

  const subtitleParts = [subjectText, welcomeData?.teacherCode].filter(Boolean);
  const planLabel = isAr ? welcomeData?.planLabelAr : welcomeData?.planLabelEn;
  const isVerified = Boolean(welcomeData?.isVerified);

  const currentDateFormatted = new Date().toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
    day: 'numeric',
    month: 'short',
  });

  return (
    <div style={{
      backgroundColor: isDark ? 'var(--bg-surface-elevated)' : '#FFFFFF',
      border: `1px solid ${isDark ? 'var(--border-subtle)' : '#C2DCF0'}`,
      borderRadius: '14px',
      padding: '16px 20px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: '12px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
        <Avatar
          src={avatarSrc}
          name={displayName}
          size={46}
          border={`2px solid ${isDark ? 'var(--primary)' : '#0E6BA8'}`}
          online
        />

        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <h1 style={{
              fontSize: '18px',
              fontWeight: '900',
              color: isDark ? 'var(--text-primary)' : '#06254E',
              margin: 0,
              fontFamily: 'var(--font-heading), var(--font-arabic)',
            }}>
              {isAr ? `مرحباً، ${displayName}` : `Hi, ${displayName}`}
            </h1>

            {isVerified && (
              <span
                title={isAr ? 'معلم معتمد' : 'Verified'}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  fontSize: '11px',
                  fontWeight: '800',
                  padding: '2px 7px',
                  borderRadius: '6px',
                  backgroundColor: isDark ? 'rgba(21, 136, 199, 0.14)' : '#EAF4FC',
                  color: isDark ? 'var(--primary)' : '#0E6BA8',
                }}
              >
                <ShieldCheck size={12} />
                <span>{isAr ? 'معتمد' : 'Verified'}</span>
              </span>
            )}

            {planLabel && (
              <span style={{
                fontSize: '11px',
                fontWeight: '700',
                padding: '2px 7px',
                borderRadius: '6px',
                backgroundColor: isDark ? 'var(--bg-subtle)' : '#F1F7FC',
                color: isDark ? 'var(--text-secondary)' : '#06254E',
                border: `1px solid ${isDark ? 'var(--border-subtle)' : '#C2DCF0'}`,
              }}>
                {planLabel}
              </span>
            )}
          </div>

          {subtitleParts.length > 0 && (
            <div style={{
              fontSize: '12px',
              color: 'var(--text-secondary)',
              marginTop: '2px',
            }}>
              {subtitleParts.join(' • ')}
            </div>
          )}
        </div>
      </div>

      <div style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        fontSize: '12px',
        fontWeight: '700',
        color: isDark ? 'var(--text-secondary)' : '#06254E',
        backgroundColor: isDark ? 'var(--bg-subtle)' : '#EAF4FC',
        padding: '6px 11px',
        borderRadius: '8px',
        border: `1px solid ${isDark ? 'var(--border-subtle)' : '#C2DCF0'}`,
      }}>
        <Calendar size={13} color={isDark ? 'var(--primary)' : '#0E6BA8'} />
        <span>{currentDateFormatted}</span>
      </div>
    </div>
  );
};
