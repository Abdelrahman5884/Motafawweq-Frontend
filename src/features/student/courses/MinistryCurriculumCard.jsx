import React from 'react';
import {
  BookOpen,
  Layers,
  ClipboardCheck,
  Landmark,
  Award,
  Video,
  Network,
  Play,
  ExternalLink,
  BookMarked,
} from 'lucide-react';

const TERM_LABELS = {
  first: { ar: 'الترم الأول', en: 'Term 1' },
  second: { ar: 'الترم الثاني', en: 'Term 2' },
};

export const MinistryCurriculumCard = ({
  item,
  lang = 'ar',
  onOpenModal,
  onStartStudying = null,
  onTakeMinistryExam,
}) => {
  const isAr = lang === 'ar';
  const progress = Math.min(100, Math.max(0, Number(item.progressPercent || 0)));
  const lessonsTotal = Number(item.lessonsCount || item.videosCount || 0);
  const hasPlayableLessons = lessonsTotal > 0;
  const externalBooks = Array.isArray(item.externalBooks) ? item.externalBooks : [];

  return (
    <div
      className="clean-course-card"
      style={{
        backgroundColor: 'var(--bg-surface-elevated)',
        border: '1px solid var(--border-subtle)',
        borderRadius: '18px',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxShadow: 'var(--shadow-xs)',
        minWidth: 0,
        transition: 'transform 0.18s ease, box-shadow 0.18s ease',
      }}
    >
      {/* Subtle Top Accent Bar */}
      <div
        style={{
          height: '4px',
          background: hasPlayableLessons
            ? 'linear-gradient(90deg, #059669 0%, #1588C7 100%)'
            : 'linear-gradient(90deg, #059669 0%, #10B981 100%)',
        }}
      />

      <div style={{ padding: '16px 17px 14px', display: 'flex', flexDirection: 'column', gap: '12px', flex: 1 }}>
        {/* Compact Header: Subject Icon + Short Title + Term & MOE Pills */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '11px' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              background: hasPlayableLessons
                ? 'linear-gradient(135deg, rgba(5, 150, 105, 0.14) 0%, rgba(21, 136, 199, 0.14) 100%)'
                : 'rgba(5, 150, 105, 0.1)',
              border: '1px solid rgba(5, 150, 105, 0.22)',
              color: '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <BookOpen size={19} />
          </div>

          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '3px' }}>
              <h3
                title={isAr ? item.titleAr : item.titleEn || item.titleAr}
                style={{
                  fontSize: '15px',
                  fontWeight: '900',
                  color: 'var(--text-primary)',
                  margin: 0,
                  lineHeight: 1.3,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  maxWidth: '100%',
                }}
              >
                {isAr ? item.titleAr : item.titleEn || item.titleAr}
              </h3>

              {TERM_LABELS[item.term] && (
                <span
                  style={{
                    fontSize: '10.5px',
                    fontWeight: '800',
                    padding: '2px 8px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(21, 136, 199, 0.1)',
                    color: 'var(--primary)',
                    border: '1px solid rgba(21, 136, 199, 0.2)',
                    flexShrink: 0,
                  }}
                >
                  {isAr ? TERM_LABELS[item.term].ar : TERM_LABELS[item.term].en}
                </span>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '11.5px',
                color: 'var(--text-secondary)',
                flexWrap: 'wrap',
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  color: '#059669',
                  fontWeight: '700',
                }}
              >
                <Landmark size={11} />
                <span>{isAr ? 'الوزارة' : 'MOE'}</span>
              </span>
              <span>•</span>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {isAr ? item.gradeAr : item.gradeSubtitleEn || item.gradeAr}
              </span>
            </div>
          </div>
        </div>

        {/* Compact Structured Stats Row */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: hasPlayableLessons ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)',
            gap: '6px',
          }}
        >
          <div
            style={{
              padding: '7px 8px',
              borderRadius: '10px',
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px',
              fontSize: '11.5px',
              fontWeight: '800',
              color: 'var(--text-primary)',
            }}
          >
            <Layers size={12} color="var(--text-muted)" />
            <span>
              {item.unitsCount} {isAr ? 'وحدات' : 'units'}
            </span>
          </div>

          {hasPlayableLessons ? (
            <>
              <div
                style={{
                  padding: '7px 8px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(21, 136, 199, 0.08)',
                  border: '1px solid rgba(21, 136, 199, 0.16)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                  fontSize: '11.5px',
                  fontWeight: '800',
                  color: 'var(--primary)',
                }}
              >
                <Video size={12} />
                <span>
                  {lessonsTotal} {isAr ? 'حصة' : 'lessons'}
                </span>
              </div>

              <div
                style={{
                  padding: '7px 8px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(124, 58, 237, 0.08)',
                  border: '1px solid rgba(124, 58, 237, 0.16)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                  fontSize: '11.5px',
                  fontWeight: '800',
                  color: '#7C3AED',
                }}
              >
                <Network size={12} />
                <span>
                  {item.mindmapsCount || item.lessonExamsCount || lessonsTotal}{' '}
                  {isAr ? 'خريطة' : 'maps'}
                </span>
              </div>
            </>
          ) : (
            <div
              style={{
                padding: '7px 8px',
                borderRadius: '10px',
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                fontSize: '11.5px',
                fontWeight: '800',
                color: 'var(--text-secondary)',
              }}
            >
              <ClipboardCheck size={12} color="#059669" />
              <span>
                {item.chaptersCount} {isAr ? 'فصل' : 'chapters'}
              </span>
            </div>
          )}
        </div>

        {/* Active Unit & Progress Bar */}
        <div
          style={{
            padding: '10px 12px',
            borderRadius: '12px',
            backgroundColor: 'var(--bg-subtle)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              fontSize: '11px',
              fontWeight: '700',
              color: 'var(--text-secondary)',
              marginBottom: '5px',
            }}
          >
            <span
              style={{
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
              title={item.activeUnitAr}
            >
              {item.activeUnitAr
                ? isAr
                  ? item.activeUnitAr
                  : item.activeUnitEn || item.activeUnitAr
                : isAr
                  ? `التقدم (${item.completedUnitsCount || 0}/${item.unitsCount || 0})`
                  : `Progress (${item.completedUnitsCount || 0}/${item.unitsCount || 0})`}
            </span>
            <strong style={{ color: progress >= 100 ? '#059669' : 'var(--primary)', flexShrink: 0 }}>
              {progress}%
            </strong>
          </div>

          <div
            style={{
              width: '100%',
              height: '5px',
              borderRadius: '99px',
              backgroundColor: 'var(--bg-surface)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${progress}%`,
                height: '100%',
                borderRadius: '99px',
                backgroundColor: progress >= 100 ? '#059669' : 'var(--primary)',
                transition: 'width 0.35s ease',
              }}
            />
          </div>

          {item.examBestPercentage !== null && item.examBestPercentage !== undefined && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '11px',
                fontWeight: '800',
                color: '#059669',
                marginTop: '6px',
              }}
            >
              <Award size={12} />
              <span>
                {isAr
                  ? `أعلى درجة بالاختبار: ${Math.round(item.examBestPercentage)}%`
                  : `Best Exam: ${Math.round(item.examBestPercentage)}%`}
              </span>
            </div>
          )}
        </div>

        {/* Direct Quick Links: Official MOE Library + External Study Book */}
        {(item.textbookUrl || externalBooks.length > 0) && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {item.textbookUrl && (
              <a
                href={item.textbookUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '4px 9px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(5, 150, 105, 0.08)',
                  border: '1px solid rgba(5, 150, 105, 0.2)',
                  color: '#047857',
                  fontSize: '11px',
                  fontWeight: '800',
                  textDecoration: 'none',
                }}
              >
                <Landmark size={11} />
                <span>{isAr ? 'كتاب الوزارة' : 'MOE Book'}</span>
                <ExternalLink size={10} />
              </a>
            )}

            {externalBooks.slice(0, 2).map((book) => (
              <a
                key={book.id}
                href={book.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '4px 9px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(217, 119, 6, 0.09)',
                  border: '1px solid rgba(217, 119, 6, 0.24)',
                  color: '#B45309',
                  fontSize: '11px',
                  fontWeight: '800',
                  textDecoration: 'none',
                }}
              >
                <BookMarked size={11} />
                <span>{book.publisherAr || (isAr ? 'كتاب خارجي' : 'External Book')}</span>
                <ExternalLink size={10} />
              </a>
            ))}
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div
        style={{
          padding: '12px 17px 15px',
          borderTop: '1px solid var(--border-subtle)',
          backgroundColor: 'var(--bg-subtle)',
          display: 'flex',
          gap: '7px',
          flexWrap: 'wrap',
        }}
      >
        {hasPlayableLessons && onStartStudying ? (
          <>
            <button
              type="button"
              onClick={() => onStartStudying(item)}
              className="clean-btn"
              style={{
                flex: '1 1 130px',
                padding: '9px 12px',
                borderRadius: '10px',
                backgroundColor: 'var(--primary)',
                color: '#FFFFFF',
                border: 'none',
                fontSize: '12.5px',
                fontWeight: '800',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                boxShadow: '0 2px 8px rgba(21, 136, 199, 0.22)',
              }}
            >
              <Play size={13} fill="currentColor" />
              <span>{isAr ? 'ابدأ المذاكرة' : 'Start Studying'}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal?.(item)}
              style={{
                padding: '9px 11px',
                borderRadius: '10px',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
                fontSize: '12px',
                fontWeight: '800',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                whiteSpace: 'nowrap',
              }}
            >
              <BookOpen size={13} />
              <span>{isAr ? 'الفهرس' : 'Units'}</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => onOpenModal?.(item)}
            className="clean-btn"
            style={{
              flex: '1 1 130px',
              padding: '9px 12px',
              borderRadius: '10px',
              backgroundColor: 'var(--primary)',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '12.5px',
              fontWeight: '800',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              boxShadow: '0 2px 8px rgba(21, 136, 199, 0.22)',
            }}
          >
            <BookOpen size={13} />
            <span>{isAr ? 'الوحدات والكتاب' : 'Units & Book'}</span>
          </button>
        )}

        {item.examCode && (
          <button
            type="button"
            onClick={() => onTakeMinistryExam?.(item)}
            style={{
              padding: '9px 11px',
              borderRadius: '10px',
              backgroundColor: 'rgba(5, 150, 105, 0.1)',
              border: '1px solid rgba(5, 150, 105, 0.28)',
              color: '#059669',
              fontSize: '12px',
              fontWeight: '800',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px',
              whiteSpace: 'nowrap',
            }}
          >
            <ClipboardCheck size={13} />
            <span>{isAr ? 'الاختبار' : 'Exam'}</span>
          </button>
        )}
      </div>
    </div>
  );
};
