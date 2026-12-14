import React, { useState } from 'react';
import {
  Video,
  Mic,
  FileText,
  Image as ImageIcon,
  ExternalLink,
  Trash2,
  Clock,
  Layers,
  Loader2,
} from 'lucide-react';

export const RecentStudioLessonsCard = ({
  lessons = [],
  isLoading = false,
  lang = 'ar',
  onOpenWorkspace,
  onDeleteLesson,
}) => {
  const isAr = lang === 'ar';
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const handleConfirmDelete = async (lessonId) => {
    setDeletingId(lessonId);
    try {
      await onDeleteLesson(lessonId);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  const getRowIcon = (lesson) => {
    const hasVideo =
      (lesson.mediaType === 'video' || lesson.mode === 'video' || lesson.mode === 'embed') &&
      Boolean(lesson.mediaUrl || lesson.embedUrl);
    if (hasVideo) return <Video size={16} />;
    if (lesson.mediaUrl) return <Mic size={16} />;
    if (Array.isArray(lesson.lessonImages) && lesson.lessonImages.length > 0) return <ImageIcon size={16} />;
    if (Array.isArray(lesson.lessonPdfs) && lesson.lessonPdfs.length > 0) return <FileText size={16} />;
    return <Mic size={16} />;
  };

  return (
    <section className="rs-recent" aria-label={isAr ? 'أحدث الحصص المرفوعة' : 'Recent Uploaded Lessons'}>
      <div className="rs-recent-head">
        <h2 className="rs-section-title">
          <Layers size={16} style={{ color: 'var(--primary)' }} />
          <span>{isAr ? 'أحدث الحصص المرفوعة' : 'Recent Uploaded Lessons'}</span>
          {!isLoading && (
            <span className="rs-subtab-badge rs-tabular">{lessons.length}</span>
          )}
        </h2>

        <button type="button" className="rs-btn rs-btn-sm rs-btn-tinted" onClick={() => onOpenWorkspace('')}>
          <ExternalLink size={13} />
          <span>{isAr ? 'فتح مكتبة الحصص الكاملة' : 'Open Full Library'}</span>
        </button>
      </div>

      {isLoading ? (
        <div style={{ padding: '14px 22px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {[1, 2, 3].map((i) => (
            <div key={i} className="rs-skeleton" style={{ height: '48px' }} />
          ))}
        </div>
      ) : lessons.length === 0 ? (
        <div
          style={{
            padding: '28px 20px',
            textAlign: 'center',
            color: 'var(--text-muted)',
            fontSize: '13px',
          }}
        >
          {isAr
            ? 'لا توجد حصص مرفوعة بعد. سجّل أو ارفع أول حصة من الاستوديو أعلاه.'
            : 'No uploaded lessons yet. Record or upload your first lesson above.'}
        </div>
      ) : (
        <div className="rs-recent-list">
          {lessons.slice(0, 6).map((lesson) => {
            const lid = lesson.id || lesson.uuid;
            const pdfCount = Array.isArray(lesson.lessonPdfs) ? lesson.lessonPdfs.length : 0;
            const imgCount = Array.isArray(lesson.lessonImages) ? lesson.lessonImages.length : 0;
            const isConfirming = confirmDeleteId === lid;
            const isDeletingThis = deletingId === lid;

            return (
              <div key={lid} className="rs-recent-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: 1 }}>
                  <div className="rs-file-icon">{getRowIcon(lesson)}</div>

                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: '13.5px',
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {lesson.titleAr || lesson.title}
                    </div>
                    <div
                      className="rs-tabular"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        flexWrap: 'wrap',
                        fontSize: '11.5px',
                        color: 'var(--text-muted)',
                        marginTop: '2px',
                      }}
                    >
                      {lesson.courseTitleAr && <span>{lesson.courseTitleAr}</span>}
                      {lesson.durationLabel && lesson.durationLabel !== '00:00' && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                          <Clock size={11} />
                          <span>{lesson.durationLabel}</span>
                        </span>
                      )}
                      {pdfCount > 0 && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                          <FileText size={11} />
                          <span>{pdfCount} PDF</span>
                        </span>
                      )}
                      {imgCount > 0 && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                          <ImageIcon size={11} />
                          <span>{imgCount}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {isConfirming ? (
                    <>
                      <button
                        type="button"
                        className="rs-btn rs-btn-sm rs-btn-danger"
                        disabled={isDeletingThis}
                        onClick={() => handleConfirmDelete(lid)}
                      >
                        {isDeletingThis && <Loader2 size={12} className="rs-spin" />}
                        <span>{isAr ? 'تأكيد الحذف' : 'Confirm'}</span>
                      </button>
                      <button
                        type="button"
                        className="rs-btn rs-btn-sm"
                        disabled={isDeletingThis}
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                    </>
                  ) : (
                    <>
                      <button type="button" className="rs-btn rs-btn-sm" onClick={() => onOpenWorkspace(lid)}>
                        {isAr ? 'فتح في المكتبة' : 'Open'}
                      </button>
                      <button
                        type="button"
                        className="rs-btn rs-btn-icon-sm rs-btn-danger-ghost"
                        onClick={() => setConfirmDeleteId(lid)}
                        title={isAr ? 'حذف الحصة' : 'Delete lesson'}
                        aria-label={isAr ? 'حذف الحصة' : 'Delete lesson'}
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
