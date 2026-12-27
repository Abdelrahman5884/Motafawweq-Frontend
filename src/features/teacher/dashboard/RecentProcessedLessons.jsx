import React, { useMemo } from 'react';
import { Clock, Share2, Award, ArrowRight, BookOpen, Video, Mic, Layers, Plus } from 'lucide-react';
import { useTheme } from '../../../context/ThemeContext';

export const RecentProcessedLessons = ({
  lessons = [],
  lang,
  isRtl,
  onOpenLesson,
  onOpenStudio,
}) => {
  const { isDark } = useTheme();
  const isAr = lang === 'ar';

  const sortedLessons = useMemo(() => {
    return [...lessons].sort((a, b) => {
      const timeA = new Date(a.createdAt || a.recordedDate || 0).getTime();
      const timeB = new Date(b.createdAt || b.recordedDate || 0).getTime();
      return timeB - timeA;
    });
  }, [lessons]);

  const cardBorder = isDark ? 'var(--border-subtle)' : '#C2DCF0';
  const itemBg = isDark ? 'var(--bg-subtle)' : '#F5FAFE';

  return (
    <div style={{
      backgroundColor: isDark ? 'var(--bg-surface-elevated)' : '#FFFFFF',
      border: `1px solid ${cardBorder}`,
      borderRadius: '14px',
      padding: '18px 20px',
      display: 'flex',
      flexDirection: 'column',
      gap: '14px',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <BookOpen size={17} color={isDark ? 'var(--primary)' : '#0E6BA8'} />
          <h3 style={{ fontSize: '15.5px', fontWeight: '800', color: isDark ? 'var(--text-primary)' : '#06254E', margin: 0 }}>
            {isAr ? 'أحدث الحصص' : 'Recent Lessons'}
          </h3>
        </div>
        {onOpenStudio && (
          <button
            type="button"
            onClick={onOpenStudio}
            style={{
              border: `1px solid ${cardBorder}`,
              background: isDark ? 'var(--bg-subtle)' : '#EAF4FC',
              color: isDark ? 'var(--primary)' : '#0E6BA8',
              fontSize: '11.5px',
              fontWeight: '800',
              cursor: 'pointer',
              padding: '5px 10px',
              borderRadius: '8px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <Plus size={13} />
            <span>{isAr ? 'حصة جديدة' : 'New'}</span>
          </button>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {sortedLessons.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '28px 16px',
            color: 'var(--text-muted)',
            backgroundColor: itemBg,
            borderRadius: '12px',
            border: `1px dashed ${cardBorder}`,
          }}>
            <BookOpen size={28} style={{ margin: '0 auto 8px', opacity: 0.4, display: 'block' }} />
            <p style={{ margin: '0 0 12px', fontSize: '13px', fontWeight: '700', color: 'var(--text-secondary)' }}>
              {isAr ? 'لا توجد حصص بعد' : 'No lessons yet'}
            </p>
            {onOpenStudio && (
              <button
                type="button"
                onClick={onOpenStudio}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '7px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: isDark ? 'var(--primary)' : '#0E6BA8',
                  color: '#FFFFFF',
                  fontSize: '12px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                <Plus size={14} />
                <span>{isAr ? 'أضف حصة' : 'Add Lesson'}</span>
              </button>
            )}
          </div>
        ) : (
          sortedLessons.map((les, index) => {
            const isLatest = index === 0;
            const isVideo = les.mediaMode === 'video' || les.mediaMode === 'embed';
            const courseLabel = isAr ? les.courseTitleAr : (les.courseTitleEn || les.courseTitleAr);
            const defaultBorder = isLatest
              ? (isDark ? 'rgba(21, 136, 199, 0.4)' : '#8CC5E8')
              : cardBorder;

            return (
              <div
                key={les.id}
                role="button"
                tabIndex={0}
                onClick={() => onOpenLesson(les.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenLesson(les.id);
                  }
                }}
                style={{
                  padding: '13px 14px',
                  borderRadius: '12px',
                  backgroundColor: itemBg,
                  border: `1px solid ${defaultBorder}`,
                  cursor: 'pointer',
                  transition: 'border-color 0.16s ease, background-color 0.16s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = isDark ? 'var(--primary)' : '#0E6BA8';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = defaultBorder;
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', minWidth: 0 }}>
                    {isLatest && (
                      <span style={{
                        fontSize: '10px',
                        fontWeight: '800',
                        padding: '2px 7px',
                        borderRadius: '5px',
                        backgroundColor: isDark ? 'var(--primary)' : '#06254E',
                        color: '#FFFFFF',
                      }}>
                        {isAr ? 'الأحدث' : 'Latest'}
                      </span>
                    )}
                    {courseLabel && (
                      <span style={{
                        fontSize: '10.5px',
                        fontWeight: '700',
                        padding: '2px 7px',
                        borderRadius: '5px',
                        backgroundColor: isDark ? 'var(--bg-surface)' : '#EAF4FC',
                        color: isDark ? 'var(--text-secondary)' : '#0E6BA8',
                        border: `1px solid ${cardBorder}`,
                      }}>
                        {courseLabel}
                      </span>
                    )}
                  </div>

                  <ArrowRight
                    size={15}
                    color={isDark ? 'var(--primary)' : '#0E6BA8'}
                    style={{ flexShrink: 0, transform: isRtl ? 'rotate(180deg)' : 'none' }}
                  />
                </div>

                <div style={{
                  fontSize: '14px',
                  fontWeight: '800',
                  color: isDark ? 'var(--text-primary)' : '#06254E',
                  marginBottom: '8px',
                  lineHeight: 1.35,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                }}>
                  {isVideo ? (
                    <Video size={14} color={isDark ? 'var(--primary)' : '#0E6BA8'} style={{ flexShrink: 0 }} />
                  ) : (
                    <Mic size={14} color={isDark ? 'var(--primary)' : '#0E6BA8'} style={{ flexShrink: 0 }} />
                  )}
                  <span>{isAr ? (les.titleAr || les.title) : (les.titleEn || les.title || les.titleAr)}</span>
                </div>

                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                  fontSize: '11.5px',
                  color: 'var(--text-secondary)',
                }}>
                  {les.durationFormatted && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={12} color="var(--text-muted)" />
                      {les.durationFormatted}
                    </span>
                  )}

                  {les.stats?.conceptsCount > 0 && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Share2 size={12} color={isDark ? 'var(--primary)' : '#0E6BA8'} />
                      {les.stats.conceptsCount} {isAr ? 'مفهوم' : 'concepts'}
                    </span>
                  )}

                  {les.stats?.chaptersCount > 0 && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Layers size={12} color="var(--text-muted)" />
                      {les.stats.chaptersCount} {isAr ? 'فصل' : 'chapters'}
                    </span>
                  )}

                  {les.stats?.completionRate != null && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Award size={12} color="var(--success)" />
                      {les.stats.completionRate}%
                    </span>
                  )}

                  {les.stats?.avgQuizScore != null && (
                    <span style={{ fontWeight: '800', color: isDark ? 'var(--text-primary)' : '#06254E', marginInlineStart: 'auto' }}>
                      {les.stats.avgQuizScore}%
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
