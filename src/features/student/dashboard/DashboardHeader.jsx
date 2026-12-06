import React, { useState } from 'react';
import { AvatarLightboxModal } from '../../../components/common/AvatarCropperModal';
import { getInitials, getAvatarColor } from '../../../utils';

export const DashboardHeader = ({
  student,
  lang,
  isDark,
  themeAccent
}) => {
  const [isAvatarLightboxOpen, setIsAvatarLightboxOpen] = useState(false);
  const [failedAvatarSrc, setFailedAvatarSrc] = useState(null);

  const firstName = (lang === 'ar' ? (student.nameAr || student.name) : (student.name || student.nameAr) || '')
    .trim()
    .split(/\s+/)[0] || (lang === 'ar' ? 'بطل' : 'Student');

  const gradeBadge = student.gradeNameAr || (lang === 'ar' ? 'بوابة الطالب' : 'Student Portal');
  const showAvatarImage = Boolean(student.avatar) && failedAvatarSrc !== student.avatar;

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: '16px'
    }}>
      {/* Student Profile Info */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <div style={{
          position: 'relative',
          width: '52px',
          height: '52px',
          borderRadius: '14px',
          border: `2px solid ${isDark ? 'rgba(56, 189, 248, 0.35)' : 'rgba(2, 132, 199, 0.35)'}`,
          overflow: 'hidden',
          flexShrink: 0
        }}>
          {showAvatarImage ? (
            <button
              type="button"
              onClick={() => setIsAvatarLightboxOpen(true)}
              aria-label={lang === 'ar' ? 'تكبير الصورة الشخصية' : 'Enlarge profile photo'}
              title={lang === 'ar' ? 'اضغط لتكبير الصورة' : 'Click to enlarge'}
              style={{ width: '100%', height: '100%', padding: 0, border: 'none', background: 'transparent', cursor: 'zoom-in', display: 'block' }}
            >
              <img
                src={student.avatar}
                alt={student.name || 'Student'}
                onError={() => setFailedAvatarSrc(student.avatar)}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </button>
          ) : (
            <div style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: getAvatarColor(student.nameAr || student.name),
              color: '#FFFFFF',
              fontWeight: '800',
              fontSize: '18px',
              userSelect: 'none'
            }}>
              {getInitials(student.nameAr || student.name)}
            </div>
          )}
          <span style={{
            position: 'absolute',
            bottom: '3px',
            insetInlineEnd: '3px',
            width: '10px',
            height: '10px',
            backgroundColor: '#10B981',
            borderRadius: '50%',
            border: '2px solid var(--bg-surface)',
            boxShadow: '0 0 6px #10B981'
          }} />
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{
              fontSize: '11.5px',
              fontWeight: '700',
              padding: '2px 8px',
              borderRadius: '6px',
              backgroundColor: isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(2, 132, 199, 0.12)',
              color: themeAccent,
              border: `1px solid ${isDark ? 'rgba(56, 189, 248, 0.25)' : 'rgba(2, 132, 199, 0.25)'}`
            }}>
              {gradeBadge}
            </span>
            {student.trackAr && (
              <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>
                {student.trackAr}
              </span>
            )}
          </div>

          <h1 style={{
            fontSize: '24px',
            fontWeight: '800',
            color: 'var(--text-primary)',
            margin: '3px 0 0',
            fontFamily: 'var(--font-heading), var(--font-arabic)',
            letterSpacing: '-0.02em',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <span>{lang === 'ar' ? 'مرحباً' : 'Welcome,'}</span>
            <span style={{ color: themeAccent }}>{firstName}</span>
          </h1>
        </div>
      </div>

      {showAvatarImage && (
        <AvatarLightboxModal
          isOpen={isAvatarLightboxOpen}
          imageSrc={student.avatar}
          altText={student.nameAr || student.name || 'Student'}
          isAr={lang === 'ar'}
          onClose={() => setIsAvatarLightboxOpen(false)}
        />
      )}
    </div>
  );
};
