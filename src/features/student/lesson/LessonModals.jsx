import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  RotateCcw,
  Trash2,
  Sparkles,
  Award,
  X,
  Play,
  Circle,
  Landmark,
  BookOpen,
} from 'lucide-react';

export const LessonModals = ({
  confirmDialog,
  setConfirmDialog,
  handleConfirmAction,
  showCelebrationModal,
  setShowCelebrationModal,
  lastEarnedXp = 0,
  nextLesson = null,
  onGoToNextLesson,
  courseInfo,
  availableSources = [],
  switchToSource = null,
  activeLessonId = '',
  mobilePlaylistOpen,
  setMobilePlaylistOpen,
  courseCompletionPct,
  completedCount,
  playlist,
  handlePlaylistLessonClick,
  lang,
}) => {
  const navigate = useNavigate();
  const isAr = lang === 'ar';
  const activeSourceKey = courseInfo?.isMinistry
    ? `ministry:${courseInfo.ministryCode}`
    : courseInfo?.id
      ? `course:${courseInfo.id}`
      : '';

  useEffect(() => {
    if (!confirmDialog.open && !showCelebrationModal && !mobilePlaylistOpen) {
      return undefined;
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setConfirmDialog((p) => ({ ...p, open: false }));
        setShowCelebrationModal(false);
        setMobilePlaylistOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [
    confirmDialog.open,
    showCelebrationModal,
    mobilePlaylistOpen,
    setConfirmDialog,
    setShowCelebrationModal,
    setMobilePlaylistOpen,
  ]);

  return (
    <>
      {/* ══════════ MOBILE PLAYLIST DRAWER ══════════ */}
      {mobilePlaylistOpen && (
        <div
          className="lv-mobile-drawer-overlay mobile-only"
          onClick={() => setMobilePlaylistOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? 'فهرس حصص المقرر' : 'Course lessons'}
        >
          <div className="lv-mobile-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="lv-mobile-drawer__handle" aria-hidden="true" />
            <div className="lv-mobile-drawer__head">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 900, color: 'var(--text-primary)' }}>
                    {courseInfo?.isMinistry
                      ? (isAr ? 'حصص المنهج الوزاري' : 'Ministry Lessons')
                      : (isAr ? 'محتوى الدورة' : 'Course Content')}
                  </h3>
                  <span className="lv-sidebar__pct-badge">{courseCompletionPct}%</span>
                </div>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  {completedCount}{' '}
                  {isAr ? `من أصل ${playlist.length} حصة مكتملة` : `of ${playlist.length} completed`}
                </span>
              </div>
              <button
                type="button"
                className="lv-km__action"
                onClick={() => setMobilePlaylistOpen(false)}
                aria-label={isAr ? 'إغلاق' : 'Close'}
                style={{ minWidth: '38px', minHeight: '38px' }}
              >
                <X size={17} />
              </button>
            </div>

            {availableSources.length > 1 && switchToSource && (
              <div className="lv-mobile-drawer__switcher">
                <label className="lv-mobile-drawer__switcher-label">
                  {courseInfo?.isMinistry ? (
                    <Landmark size={13} color="var(--success)" />
                  ) : (
                    <BookOpen size={13} color="var(--primary)" />
                  )}
                  <span>{isAr ? 'تبديل المادة / المقرر:' : 'Switch Subject / Course:'}</span>
                </label>
                <select
                  value={activeSourceKey}
                  onChange={(e) => switchToSource(e.target.value)}
                  className="lv-mobile-drawer__select"
                >
                  {availableSources.map((src) => (
                    <option key={src.key} value={src.key}>
                      {src.type === 'ministry'
                        ? `${isAr ? 'الوزارة — ' : 'MOE — '}${src.titleAr} (${src.lessonsCount})`
                        : `${src.titleAr} (${src.lessonsCount})`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="lv-playlist lv-mobile-drawer__list">
              {playlist.map((item, i) => {
                const isActive = item.id === activeLessonId || Boolean(item.active);
                const prevUnit = i > 0 ? playlist[i - 1]?.unitTitleAr : null;
                const showUnitHeader = Boolean(item.unitTitleAr && item.unitTitleAr !== prevUnit);
                return (
                  <React.Fragment key={item.id}>
                    {showUnitHeader && (
                      <div className="lv-mobile-drawer__unit">{item.unitTitleAr}</div>
                    )}
                    <button
                      type="button"
                      className={`lv-playlist__item ${isActive ? 'active' : ''} ${item.completed ? 'done' : ''}`}
                      onClick={() => handlePlaylistLessonClick(item)}
                    >
                      <div className="lv-playlist__icon">
                        {item.completed ? (
                          <CheckCircle2 size={16} />
                        ) : isActive ? (
                          <Play size={13} fill="currentColor" />
                        ) : (
                          <Circle size={14} />
                        )}
                      </div>
                      <div className="lv-playlist__body">
                        <div className="lv-playlist__top-line">
                          <span className="lv-playlist__num">{i + 1}.</span>
                          <span className="lv-playlist__title">{item.titleAr}</span>
                        </div>
                        <span className="lv-playlist__time">
                          {item.time}
                          {item.branchAr ? ` • ${item.branchAr}` : ''}
                        </span>
                      </div>
                      {isActive && (
                        <span className="lv-pl-item__status-tag active">
                          {isAr ? 'الآن' : 'Now'}
                        </span>
                      )}
                    </button>
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ══════════ UNIVERSAL CONFIRMATION MODAL ══════════ */}
      {confirmDialog.open && (
        <div
          role="dialog"
          aria-modal="true"
          className="lv-modal-bg"
          onClick={() => setConfirmDialog((p) => ({ ...p, open: false }))}
        >
          <div
            className="lv-modal lv-modal--confirm animate-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`lv-modal__icon lv-modal__icon--${confirmDialog.confirmColor}`}>
              {confirmDialog.confirmColor === 'emerald' ? (
                <CheckCircle2 size={34} />
              ) : confirmDialog.confirmColor === 'amber' ? (
                <RotateCcw size={34} />
              ) : confirmDialog.confirmColor === 'rose' || confirmDialog.confirmColor === 'red' ? (
                <Trash2 size={34} />
              ) : (
                <Sparkles size={34} />
              )}
            </div>

            <h3 className="lv-modal__title">{confirmDialog.title}</h3>
            <p className="lv-modal__desc">{confirmDialog.message}</p>

            <div className="lv-modal__buttons lv-modal__buttons--row" style={{ display: 'flex', gap: '10px', width: '100%' }}>
              <button
                type="button"
                className={`lv-modal__action-btn lv-modal__action-btn--${confirmDialog.confirmColor}`}
                onClick={handleConfirmAction}
                style={{ flex: 1, whiteSpace: 'nowrap' }}
              >
                {confirmDialog.confirmText}
              </button>
              <button
                type="button"
                className="lv-modal__secondary"
                onClick={() => setConfirmDialog((p) => ({ ...p, open: false }))}
                style={{ flex: 1, whiteSpace: 'nowrap' }}
              >
                {confirmDialog.cancelText}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════ LESSON COMPLETION CELEBRATION MODAL ══════════ */}
      {showCelebrationModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="lv-modal-bg"
          onClick={() => setShowCelebrationModal(false)}
        >
          <div className="lv-modal animate-pop" onClick={(e) => e.stopPropagation()}>
            <div className="lv-modal__icon lv-modal__icon--emerald">
              <Award size={38} />
            </div>
            <div className="lv-modal__xp">
              {lastEarnedXp > 0
                ? isAr
                  ? `+${lastEarnedXp} نقاط إنجازات (إنجازاتي)`
                  : `+${lastEarnedXp} Achievement Points`
                : isAr
                  ? 'تم تحديث تقدمك بنجاح'
                  : 'Progress Updated'}
            </div>
            <h3 className="lv-modal__title">
              {isAr ? 'أحسنت يا بطل! أتممت الحصة' : 'Outstanding Achievement!'}
            </h3>
            <p className="lv-modal__desc">
              {isAr
                ? `تم تحديث نسبة إنجازك في ${courseInfo.subjectAr || 'المقرر'}. يمكنك الانتقال للحصة التالية أو تثبيت معلوماتك بحل كويز فوري.`
                : 'Your course progress has been updated! Continue to the next lesson or take a quick quiz.'}
            </p>
            <div className="lv-modal__buttons">
              {nextLesson && onGoToNextLesson ? (
                <button
                  type="button"
                  className="lv-modal__primary"
                  onClick={() => {
                    setShowCelebrationModal(false);
                    onGoToNextLesson(nextLesson.id);
                  }}
                >
                  {isAr ? `الحصة التالية: ${nextLesson.titleAr}` : 'Continue to Next Lesson'}
                </button>
              ) : (
                <button
                  type="button"
                  className="lv-modal__primary"
                  onClick={() => {
                    setShowCelebrationModal(false);
                    navigate('/student/quiz');
                  }}
                >
                  {isAr ? 'حل كويز تثبيت الفهم' : 'Take Practice Quiz'}
                </button>
              )}
              <button
                type="button"
                className="lv-modal__secondary"
                onClick={() => setShowCelebrationModal(false)}
              >
                {isAr ? 'متابعة المذاكرة هنا' : 'Stay Here'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
