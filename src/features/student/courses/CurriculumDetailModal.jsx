import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Check,
  ExternalLink,
  ClipboardCheck,
  Landmark,
  BookOpen,
  Video,
  Play,
  FileText,
  Clock,
  Paperclip,
  Network,
  Award,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  BookMarked,
} from 'lucide-react';
import { NotebookMindMapCanvas } from '../../../components/knowledge-map/NotebookMindMapCanvas';

const TERM_BADGES = {
  first: { ar: 'الفصل الدراسي الأول', en: 'Term 1' },
  second: { ar: 'الفصل الدراسي الثاني', en: 'Term 2' },
};

/**
 * Render clean structured Arabic/English lesson notes (supports ## headings, ### subheadings, **bold**, and bullets).
 */
const StructuredExplanation = ({ text }) => {
  if (!text) return null;
  const lines = String(text).split(/\r?\n/);

  const renderInlineBold = (line) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={idx} style={{ color: 'var(--text-primary)', fontWeight: '800' }}>
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13.5px', lineHeight: 1.8, color: 'var(--text-primary)' }}>
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} style={{ height: '4px' }} />;

        if (line.startsWith('## ')) {
          return (
            <h4
              key={idx}
              style={{
                margin: '10px 0 4px',
                padding: '6px 12px',
                borderRadius: '10px',
                backgroundColor: 'rgba(21, 136, 199, 0.09)',
                borderInlineStart: '3.5px solid var(--primary)',
                fontSize: '14.5px',
                fontWeight: '900',
                color: 'var(--primary)',
              }}
            >
              {line.slice(3)}
            </h4>
          );
        }

        if (line.startsWith('### ')) {
          return (
            <h5
              key={idx}
              style={{
                margin: '8px 0 2px',
                fontSize: '13.5px',
                fontWeight: '800',
                color: 'var(--text-primary)',
              }}
            >
              {line.slice(4)}
            </h5>
          );
        }

        if (line.startsWith('- ') || line.startsWith('• ')) {
          return (
            <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', paddingInlineStart: '6px' }}>
              <span style={{ color: 'var(--primary)', fontWeight: '900', marginTop: '1px' }}>•</span>
              <span style={{ flex: 1 }}>{renderInlineBold(line.slice(2))}</span>
            </div>
          );
        }

        return (
          <p key={idx} style={{ margin: 0 }}>
            {renderInlineBold(line)}
          </p>
        );
      })}
    </div>
  );
};

export const CurriculumDetailModal = ({
  item,
  lang = 'ar',
  isRtl = true,
  onClose,
  onToggleUnit,
  togglingUnitKey = '',
  onTakeMinistryExam,
  onOpenLessonInStudyView = null,
}) => {
  const isAr = lang === 'ar';
  const [activeLessonId, setActiveLessonId] = useState(null);
  const [lessonTab, setLessonTab] = useState('video'); // 'video' | 'explanation' | 'mindmap'

  useEffect(() => {
    if (!item) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [item, onClose]);

  const units = useMemo(() => (Array.isArray(item?.units) ? item.units : []), [item]);

  // Flat ordered lessons list for smooth Previous / Next navigation
  const allLessons = useMemo(() => {
    const list = [];
    units.forEach((unit) => {
      const unitLessons =
        Array.isArray(unit.lessons) && unit.lessons.length > 0
          ? unit.lessons
          : Array.isArray(unit.videos)
            ? unit.videos
            : [];
      unitLessons.forEach((les, lIdx) => {
        list.push({
          ...les,
          _key: les.id || `${unit.index}-${lIdx}`,
          _unitTitleAr: unit.titleAr || '',
          _unitTitleEn: unit.titleEn || unit.titleAr || '',
        });
      });
    });
    return list;
  }, [units]);

  const activeLessonIdx = useMemo(
    () => (activeLessonId ? allLessons.findIndex((l) => l._key === activeLessonId) : -1),
    [allLessons, activeLessonId]
  );
  const activeLesson = activeLessonIdx >= 0 ? allLessons[activeLessonIdx] : null;

  if (!item) return null;

  const progress = Math.min(100, Math.max(0, Number(item.progressPercent || 0)));

  const openLesson = (lesKey, defaultTab = 'video') => {
    setActiveLessonId(lesKey);
    setLessonTab(defaultTab);
  };

  const handleLaunchExam = (examCode) => {
    if (!examCode) return;
    onClose?.();
    onTakeMinistryExam?.({ ...item, examCode });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(6px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--bg-surface-elevated)',
          border: '1px solid var(--border-medium)',
          borderRadius: '22px',
          maxWidth: activeLesson ? '960px' : '760px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '24px',
          boxShadow: '0 24px 50px rgba(0, 0, 0, 0.25)',
          position: 'relative',
          direction: isRtl ? 'rtl' : 'ltr',
          transition: 'max-width 0.22s ease',
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={isAr ? 'إغلاق' : 'Close'}
          style={{
            position: 'absolute',
            top: '18px',
            insetInlineEnd: '18px',
            width: '34px',
            height: '34px',
            borderRadius: '50%',
            border: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-subtle)',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            zIndex: 2,
          }}
        >
          <X size={16} />
        </button>

        {/* Source & Term Badges */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '10px', paddingInlineEnd: '40px' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '11.5px',
              fontWeight: '800',
              color: '#059669',
              backgroundColor: 'rgba(5, 150, 105, 0.1)',
              padding: '4px 10px',
              borderRadius: '999px',
            }}
          >
            <Landmark size={13} />
            <span>{isAr ? item.sourceAr : item.sourceEn || item.sourceAr}</span>
          </span>
          {TERM_BADGES[item.term] && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '11.5px',
                fontWeight: '800',
                color: 'var(--primary)',
                backgroundColor: 'rgba(21, 136, 199, 0.1)',
                padding: '4px 10px',
                borderRadius: '999px',
              }}
            >
              <GraduationCap size={13} />
              <span>{isAr ? TERM_BADGES[item.term].ar : TERM_BADGES[item.term].en}</span>
            </span>
          )}
        </div>

        <h3 style={{ fontSize: '16.5px', fontWeight: '900', color: 'var(--text-primary)', margin: '0 0 4px 0' }}>
          {isAr ? item.titleAr : item.titleEn || item.titleAr}
        </h3>
        <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', margin: '0 0 12px 0' }}>
          {isAr ? item.gradeSubtitleAr || item.gradeAr : item.gradeSubtitleEn || item.gradeAr}
        </p>

        {item.descriptionAr && !activeLesson && (
          <p style={{ fontSize: '13px', color: 'var(--text-primary)', backgroundColor: 'var(--bg-subtle)', padding: '10px 14px', borderRadius: '12px', margin: '0 0 14px 0', lineHeight: 1.65 }}>
            {isAr ? item.descriptionAr : item.descriptionEn || item.descriptionAr}
          </p>
        )}

        {/* Active Lesson Interactive Workspace (Video + Full Explanation + Concept Map + 30-Q Exam) */}
        {activeLesson && (
          <div
            style={{
              marginBottom: '18px',
              borderRadius: '18px',
              overflow: 'hidden',
              border: '1.5px solid var(--primary)',
              backgroundColor: 'var(--bg-surface)',
              boxShadow: '0 10px 30px rgba(21, 136, 199, 0.14)',
            }}
          >
            {/* Lesson Workspace Top Bar */}
            <div
              style={{
                padding: '12px 16px',
                background: 'linear-gradient(135deg, #06254E 0%, #0E4D8A 100%)',
                color: '#FFFFFF',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
              }}
            >
              <div style={{ minWidth: 0, flex: '1 1 260px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: '900' }}>
                    <Video size={16} color="#5CB6DB" />
                    {activeLesson.titleAr}
                  </span>
                  {activeLesson.branchAr && (
                    <span style={{ fontSize: '10.5px', fontWeight: '800', padding: '2px 8px', borderRadius: '999px', backgroundColor: 'rgba(92, 182, 219, 0.2)', color: '#BAE6FD' }}>
                      {activeLesson.branchAr}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '11.5px', color: 'rgba(255,255,255,0.78)', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span>{isAr ? activeLesson._unitTitleAr : activeLesson._unitTitleEn}</span>
                  {activeLesson.teacherNameAr && (
                    <span>• {isAr ? `شرح: ${activeLesson.teacherNameAr}` : `By: ${activeLesson.teacherNameAr}`}</span>
                  )}
                  {activeLesson.durationMinutes ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                      <Clock size={11} /> {activeLesson.durationMinutes} {isAr ? 'دقيقة' : 'min'}
                    </span>
                  ) : null}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                {activeLessonIdx > 0 && (
                  <button
                    type="button"
                    onClick={() => openLesson(allLessons[activeLessonIdx - 1]._key, lessonTab)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3px',
                      background: 'rgba(255,255,255,0.14)',
                      border: 'none',
                      color: '#FFF',
                      padding: '5px 9px',
                      borderRadius: '8px',
                      fontSize: '11.5px',
                      fontWeight: '700',
                      cursor: 'pointer',
                    }}
                  >
                    {isRtl ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
                    <span>{isAr ? 'السابقة' : 'Prev'}</span>
                  </button>
                )}
                {activeLessonIdx >= 0 && activeLessonIdx < allLessons.length - 1 && (
                  <button
                    type="button"
                    onClick={() => openLesson(allLessons[activeLessonIdx + 1]._key, lessonTab)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3px',
                      background: 'rgba(255,255,255,0.14)',
                      border: 'none',
                      color: '#FFF',
                      padding: '5px 9px',
                      borderRadius: '8px',
                      fontSize: '11.5px',
                      fontWeight: '700',
                      cursor: 'pointer',
                    }}
                  >
                    <span>{isAr ? 'التالية' : 'Next'}</span>
                    {isRtl ? <ChevronLeft size={13} /> : <ChevronRight size={13} />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveLessonId(null)}
                  style={{
                    background: 'rgba(255,255,255,0.18)',
                    border: 'none',
                    color: '#FFF',
                    padding: '5px 11px',
                    borderRadius: '8px',
                    fontSize: '11.5px',
                    fontWeight: '800',
                    cursor: 'pointer',
                  }}
                >
                  {isAr ? 'إغلاق الحصة' : 'Close'}
                </button>
              </div>
            </div>

            {/* Active Lesson Mode Tabs + Direct 30-Q Lesson Exam CTA */}
            <div
              style={{
                padding: '10px 14px',
                backgroundColor: 'var(--bg-subtle)',
                borderBottom: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setLessonTab('video')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '7px 13px',
                    borderRadius: '10px',
                    border: lessonTab === 'video' ? '1.5px solid var(--primary)' : '1px solid var(--border-subtle)',
                    backgroundColor: lessonTab === 'video' ? 'var(--primary)' : 'var(--bg-surface)',
                    color: lessonTab === 'video' ? '#FFFFFF' : 'var(--text-primary)',
                    fontSize: '12px',
                    fontWeight: '800',
                    cursor: 'pointer',
                  }}
                >
                  <Video size={14} />
                  <span>{isAr ? 'فيديو الشرح' : 'Video Lesson'}</span>
                </button>

                {(activeLesson.contentAr || activeLesson.notesAr) && (
                  <button
                    type="button"
                    onClick={() => setLessonTab('explanation')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '7px 13px',
                      borderRadius: '10px',
                      border: lessonTab === 'explanation' ? '1.5px solid var(--primary)' : '1px solid var(--border-subtle)',
                      backgroundColor: lessonTab === 'explanation' ? 'var(--primary)' : 'var(--bg-surface)',
                      color: lessonTab === 'explanation' ? '#FFFFFF' : 'var(--text-primary)',
                      fontSize: '12px',
                      fontWeight: '800',
                      cursor: 'pointer',
                    }}
                  >
                    <FileText size={14} />
                    <span>{isAr ? 'شرح الحصة الكامل' : 'Full Explanation'}</span>
                  </button>
                )}

                {activeLesson.mindmap && (
                  <button
                    type="button"
                    onClick={() => setLessonTab('mindmap')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '7px 13px',
                      borderRadius: '10px',
                      border: lessonTab === 'mindmap' ? '1.5px solid #7C3AED' : '1px solid rgba(124, 58, 237, 0.3)',
                      backgroundColor: lessonTab === 'mindmap' ? '#7C3AED' : 'rgba(124, 58, 237, 0.08)',
                      color: lessonTab === 'mindmap' ? '#FFFFFF' : '#7C3AED',
                      fontSize: '12px',
                      fontWeight: '800',
                      cursor: 'pointer',
                    }}
                  >
                    <Network size={14} />
                    <span>{isAr ? 'خريطة المفاهيم' : 'Concept Map'}</span>
                  </button>
                )}
              </div>

              {activeLesson.examCode && (
                <button
                  type="button"
                  onClick={() => handleLaunchExam(activeLesson.examCode)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 15px',
                    borderRadius: '10px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                    color: '#FFFFFF',
                    fontSize: '12.5px',
                    fontWeight: '900',
                    cursor: 'pointer',
                    boxShadow: '0 3px 12px rgba(5, 150, 105, 0.3)',
                  }}
                >
                  <ClipboardCheck size={15} />
                  <span>
                    {activeLesson.examBestPercentage !== null && activeLesson.examBestPercentage !== undefined
                      ? isAr
                        ? `امتحان الحصة (${activeLesson.examQuestionsCount || 30} سؤال) — درجتك ${Math.round(activeLesson.examBestPercentage)}%`
                        : `Lesson Exam (${activeLesson.examQuestionsCount || 30} Qs) — Best ${Math.round(activeLesson.examBestPercentage)}%`
                      : isAr
                        ? `ابدأ امتحان الحصة (${activeLesson.examQuestionsCount || 30} سؤال)`
                        : `Take Lesson Exam (${activeLesson.examQuestionsCount || 30} Qs)`}
                  </span>
                </button>
              )}
            </div>

            {/* Tab 1: Embedded YouTube Video + Compact Explanation Preview */}
            {lessonTab === 'video' && (
              <div>
                {activeLesson.embedUrl ? (
                  <div style={{ position: 'relative', paddingTop: '56.25%', backgroundColor: '#0B1120' }}>
                    <iframe
                      key={activeLesson.embedUrl}
                      src={activeLesson.embedUrl}
                      title={activeLesson.titleAr || 'YouTube Lesson'}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
                    />
                  </div>
                ) : (
                  <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13px' }}>
                    {isAr ? 'لا يوجد فيديو مضمّن لهذه الحصة — تصفح الشرح المكتوب وخريطة المفاهيم.' : 'No video attached — check the full explanation & concept map.'}
                  </div>
                )}

                {(activeLesson.contentAr || activeLesson.notesAr || (activeLesson.attachments || []).length > 0) && (
                  <div style={{ padding: '16px 18px', backgroundColor: 'var(--bg-surface)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {(activeLesson.contentAr || activeLesson.notesAr) && (
                      <StructuredExplanation text={activeLesson.contentAr || activeLesson.notesAr} />
                    )}
                    {Array.isArray(activeLesson.attachments) && activeLesson.attachments.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', paddingTop: '4px' }}>
                        {activeLesson.attachments.map((att, idx) => (
                          <a
                            key={att.id || idx}
                            href={att.url || '#'}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              padding: '6px 12px',
                              borderRadius: '9px',
                              backgroundColor: 'var(--primary-surface)',
                              color: 'var(--primary)',
                              fontSize: '12px',
                              fontWeight: '800',
                              textDecoration: 'none',
                            }}
                          >
                            <Paperclip size={13} />
                            <span>{att.titleAr}</span>
                            {att.url && <ExternalLink size={11} />}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Dedicated Study Sheet Explanation */}
            {lessonTab === 'explanation' && (
              <div style={{ padding: '18px 20px', maxHeight: '520px', overflowY: 'auto', backgroundColor: 'var(--bg-surface)' }}>
                <StructuredExplanation text={activeLesson.contentAr || activeLesson.notesAr} />
              </div>
            )}

            {/* Tab 3: Interactive Concept Map (NotebookMindMapCanvas with PNG download!) */}
            {lessonTab === 'mindmap' && activeLesson.mindmap && (
              <div style={{ height: '520px', position: 'relative', backgroundColor: '#0B1120' }}>
                <NotebookMindMapCanvas
                  treeData={activeLesson.mindmap}
                  lessonTitle={activeLesson.titleAr}
                  unitTitle={activeLesson._unitTitleAr}
                  lang={lang}
                  isRtl={isRtl}
                />
              </div>
            )}
          </div>
        )}

        {/* Overall Progress Bar */}
        <div
          style={{
            padding: '12px 14px',
            borderRadius: '14px',
            backgroundColor: 'var(--bg-subtle)',
            border: '1px solid var(--border-subtle)',
            marginBottom: '16px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '12px',
              fontWeight: '800',
              color: 'var(--text-secondary)',
              marginBottom: '6px',
            }}
          >
            <span>
              {isAr
                ? `تقدمك في وحدات المنهج (${item.completedUnitsCount || 0} من ${units.length})`
                : `Curriculum Progress (${item.completedUnitsCount || 0} of ${units.length})`}
            </span>
            <span style={{ color: progress >= 100 ? '#059669' : 'var(--primary)' }}>{progress}%</span>
          </div>
          <div style={{ height: '7px', borderRadius: '99px', backgroundColor: 'var(--bg-surface)', overflow: 'hidden' }}>
            <div
              style={{
                width: `${progress}%`,
                height: '100%',
                backgroundColor: progress >= 100 ? '#059669' : 'var(--primary)',
                borderRadius: '99px',
                transition: 'width 0.3s ease',
              }}
            />
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>
            {isAr
              ? 'اضغط على أي حصة لمشاهدة فيديو الشرح، قراءة الملخص الكامل، استعراض خريطة المفاهيم، أو بدء امتحان الحصة (30 سؤال).'
              : 'Click any lesson to watch its video, read full notes, explore its interactive concept map, or take its 30-question exam.'}
          </div>
        </div>

        {/* Interactive Official Units + Lessons & Resources */}
        {units.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '18px' }}>
            {units.map((unit) => {
              const busy = togglingUnitKey === `${item.code}:${unit.index}`;
              const unitLessons =
                Array.isArray(unit.lessons) && unit.lessons.length > 0
                  ? unit.lessons
                  : Array.isArray(unit.videos)
                    ? unit.videos
                    : [];
              const unitResources = Array.isArray(unit.resources) ? unit.resources : [];

              return (
                <div
                  key={unit.index}
                  style={{
                    padding: '13px 14px',
                    borderRadius: '14px',
                    backgroundColor: unit.isCompleted ? 'rgba(5, 150, 105, 0.07)' : 'var(--bg-subtle)',
                    border: unit.isCompleted
                      ? '1.5px solid rgba(5, 150, 105, 0.4)'
                      : '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onToggleUnit?.(item.code, unit.index)}
                    style={{
                      width: '100%',
                      textAlign: 'inherit',
                      fontFamily: 'inherit',
                      padding: 0,
                      border: 'none',
                      backgroundColor: 'transparent',
                      cursor: busy ? 'wait' : 'pointer',
                      opacity: busy ? 0.7 : 1,
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '12px',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: '22px',
                        height: '22px',
                        borderRadius: '6px',
                        marginTop: '1px',
                        backgroundColor: unit.isCompleted ? '#059669' : 'var(--bg-surface)',
                        border: unit.isCompleted ? 'none' : '1.5px solid var(--border-medium)',
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {unit.isCompleted && <Check size={13} />}
                    </span>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: '14px',
                          fontWeight: '800',
                          color: 'var(--text-primary)',
                          textDecoration: unit.isCompleted ? 'line-through' : 'none',
                          opacity: unit.isCompleted ? 0.85 : 1,
                        }}
                      >
                        {isAr ? unit.titleAr : unit.titleEn || unit.titleAr}
                      </div>
                      {Array.isArray(unit.topics) && unit.topics.length > 0 && (
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: 1.5 }}>
                          {unit.topics.join(' • ')}
                        </div>
                      )}
                    </div>
                  </button>

                  {unit.summaryAr && (
                    <div
                      style={{
                        padding: '9px 12px',
                        borderRadius: '10px',
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                        fontSize: '12.5px',
                        color: 'var(--text-primary)',
                        lineHeight: 1.65,
                        whiteSpace: 'pre-line',
                      }}
                    >
                      {unit.summaryAr}
                    </div>
                  )}

                  {unitLessons.length > 0 && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '10px' }}>
                      {unitLessons.map((les, lIdx) => {
                        const lesKey = les.id || `${unit.index}-${lIdx}`;
                        const isSelected = activeLessonId === lesKey;
                        const hasVideo = Boolean(les.embedUrl || les.youtubeId);

                        return (
                          <div
                            key={lesKey}
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '8px',
                              padding: '10px',
                              borderRadius: '12px',
                              border: isSelected ? '1.5px solid var(--primary)' : '1px solid var(--border-subtle)',
                              backgroundColor: isSelected ? 'rgba(21, 136, 199, 0.06)' : 'var(--bg-surface)',
                              transition: 'border-color 0.15s ease',
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                if (onOpenLessonInStudyView) {
                                  onClose?.();
                                  onOpenLessonInStudyView(item, les.id);
                                } else {
                                  openLesson(lesKey, 'video');
                                }
                              }}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '10px',
                                padding: 0,
                                border: 'none',
                                backgroundColor: 'transparent',
                                cursor: 'pointer',
                                textAlign: 'inherit',
                                width: '100%',
                              }}
                            >
                              <div
                                style={{
                                  position: 'relative',
                                  width: '68px',
                                  height: '44px',
                                  borderRadius: '8px',
                                  overflow: 'hidden',
                                  flexShrink: 0,
                                  backgroundColor: hasVideo ? '#111' : 'var(--primary-surface)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                {hasVideo && les.thumbnailUrl ? (
                                  <>
                                    <img src={les.thumbnailUrl} alt={les.titleAr} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)', color: '#FFF' }}>
                                      <Play size={14} fill="#FFF" />
                                    </span>
                                  </>
                                ) : (
                                  <FileText size={16} color="var(--primary)" />
                                )}
                              </div>

                              <div style={{ minWidth: 0, flex: 1 }}>
                                {les.branchAr && (
                                  <div style={{ fontSize: '10px', fontWeight: '800', color: 'var(--primary)', marginBottom: '2px' }}>
                                    {les.branchAr}
                                  </div>
                                )}
                                <div
                                  style={{
                                    fontSize: '12.5px',
                                    fontWeight: '800',
                                    color: 'var(--text-primary)',
                                    lineHeight: 1.35,
                                    overflow: 'hidden',
                                    display: '-webkit-box',
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: 'vertical',
                                  }}
                                >
                                  {les.titleAr}
                                </div>
                                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px', marginTop: '3px', flexWrap: 'wrap' }}>
                                  {les.durationMinutes ? (
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                      <Clock size={10} />
                                      {les.durationMinutes} {isAr ? 'د' : 'm'}
                                    </span>
                                  ) : null}
                                  {les.teacherNameAr && (
                                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '120px' }}>
                                      {les.teacherNameAr}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </button>

                            {/* Quick action micro-chips for Mind Map + 30-Q Exam */}
                            {(les.mindmap || les.examCode) && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', paddingTop: '4px', borderTop: '1px dashed var(--border-subtle)' }}>
                                {les.mindmap && (
                                  <button
                                    type="button"
                                    onClick={() => openLesson(lesKey, 'mindmap')}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      padding: '4px 8px',
                                      borderRadius: '7px',
                                      border: '1px solid rgba(124, 58, 237, 0.25)',
                                      backgroundColor: 'rgba(124, 58, 237, 0.08)',
                                      color: '#7C3AED',
                                      fontSize: '11px',
                                      fontWeight: '800',
                                      cursor: 'pointer',
                                    }}
                                  >
                                    <Network size={11} />
                                    <span>{isAr ? 'خريطة مفاهيم' : 'Mind Map'}</span>
                                  </button>
                                )}

                                {les.examCode && (
                                  <button
                                    type="button"
                                    onClick={() => handleLaunchExam(les.examCode)}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      padding: '4px 8px',
                                      borderRadius: '7px',
                                      border: '1px solid rgba(5, 150, 105, 0.3)',
                                      backgroundColor: les.examPassed ? '#059669' : 'rgba(5, 150, 105, 0.1)',
                                      color: les.examPassed ? '#FFFFFF' : '#059669',
                                      fontSize: '11px',
                                      fontWeight: '800',
                                      cursor: 'pointer',
                                      marginInlineStart: 'auto',
                                    }}
                                  >
                                    {les.examBestPercentage !== null && les.examBestPercentage !== undefined ? (
                                      <>
                                        <Award size={11} />
                                        <span>{Math.round(les.examBestPercentage)}%</span>
                                      </>
                                    ) : (
                                      <>
                                        <ClipboardCheck size={11} />
                                        <span>{isAr ? `امتحان (${les.examQuestionsCount || 30} س)` : `Exam (${les.examQuestionsCount || 30}Q)`}</span>
                                      </>
                                    )}
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {unitResources.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {unitResources.map((res, rIdx) => (
                        <div
                          key={res.id || rIdx}
                          style={{
                            padding: '8px 11px',
                            borderRadius: '10px',
                            backgroundColor: 'var(--bg-surface)',
                            border: '1px solid var(--border-subtle)',
                            fontSize: '12px',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontWeight: '700', color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                              <FileText size={13} />
                              {res.titleAr}
                            </span>
                            {res.url && (
                              <a
                                href={res.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#059669', fontWeight: '700', textDecoration: 'none' }}
                              >
                                <span>{isAr ? 'فتح' : 'Open'}</span>
                                <ExternalLink size={12} />
                              </a>
                            )}
                          </div>
                          {res.contentAr && (
                            <p style={{ margin: '5px 0 0', color: 'var(--text-secondary)', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
                              {res.contentAr}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Footer Actions + Official MOE & External Companion Books */}
        {Array.isArray(item.externalBooks) && item.externalBooks.length > 0 && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '14px',
              backgroundColor: 'rgba(217, 119, 6, 0.06)',
              border: '1px solid rgba(217, 119, 6, 0.2)',
              marginBottom: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: '900', color: '#B45309' }}>
              <BookMarked size={14} />
              <span>{isAr ? 'الكتب الخارجية والمذكرات المرفقة للمادة' : 'External Companion Books & Booklets'}</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
              {item.externalBooks.map((book) => (
                <a
                  key={book.id}
                  href={book.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '6px 11px',
                    borderRadius: '9px',
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid rgba(217, 119, 6, 0.28)',
                    color: 'var(--text-primary)',
                    fontSize: '12px',
                    fontWeight: '800',
                    textDecoration: 'none',
                  }}
                >
                  <BookMarked size={12} color="#B45309" />
                  <span>{isAr ? book.titleAr : book.titleEn || book.titleAr}</span>
                  <ExternalLink size={11} color="#B45309" />
                </a>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          {item.textbookUrl && (
            <a
              href={item.textbookUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 14px',
                borderRadius: '10px',
                backgroundColor: 'rgba(5, 150, 105, 0.08)',
                border: '1px solid rgba(5, 150, 105, 0.25)',
                color: '#047857',
                fontWeight: '800',
                fontSize: '12.5px',
                textDecoration: 'none',
              }}
            >
              <BookOpen size={14} />
              <span>{isAr ? 'مكتبة كتب الوزارة الرسمية' : 'MOE Official Textbooks'}</span>
              <ExternalLink size={12} />
            </a>
          )}

          <div style={{ display: 'flex', gap: '8px', marginInlineStart: 'auto' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '9px 14px',
                borderRadius: '10px',
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
                fontWeight: '700',
                fontSize: '12.5px',
                cursor: 'pointer',
              }}
            >
              {isAr ? 'إغلاق' : 'Close'}
            </button>

            {onOpenLessonInStudyView && allLessons.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  onOpenLessonInStudyView(item, allLessons[0]?.id);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '9px 16px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--primary)',
                  color: '#FFFFFF',
                  border: 'none',
                  fontWeight: '800',
                  fontSize: '13px',
                  cursor: 'pointer',
                  boxShadow: '0 2px 10px rgba(21, 136, 199, 0.25)',
                }}
              >
                <Play size={14} fill="currentColor" />
                <span>{isAr ? 'فتح المنهج في حصصي' : 'Open in My Lessons'}</span>
              </button>
            )}

            {item.examCode && (
              <button
                type="button"
                onClick={() => handleLaunchExam(item.examCode)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '9px 18px',
                  borderRadius: '10px',
                  backgroundColor: '#059669',
                  color: '#FFFFFF',
                  border: 'none',
                  fontWeight: '800',
                  fontSize: '13px',
                  cursor: 'pointer',
                  boxShadow: '0 2px 10px rgba(5, 150, 105, 0.28)',
                }}
              >
                <ClipboardCheck size={15} />
                <span>{isAr ? 'ابدأ الاختبار الشامل للمادة' : 'Take Comprehensive MOE Exam'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
