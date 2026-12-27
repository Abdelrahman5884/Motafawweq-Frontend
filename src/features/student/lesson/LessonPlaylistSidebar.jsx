import React from 'react';
import {
  Play, CheckCircle2,
  Headphones, Video, ChevronLeft, ChevronRight,
} from 'lucide-react';

export const LessonPlaylistSidebar = ({
  courseInfo,
  availableSources = [],
  switchToSource = null,
  playlist,
  completedCount,
  courseCompletionPct,
  activeLessonId,
  handlePlaylistLessonClick,
  lang,
  isRtl
}) => {
  const activeSourceKey = courseInfo?.isMinistry
    ? `ministry:${courseInfo.ministryCode}`
    : courseInfo?.id
      ? `course:${courseInfo.id}`
      : '';
  return (
    <div className="lv-playlist-card">
      {availableSources.length > 1 && switchToSource && (
        <div
          style={{
            padding: '10px 14px',
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-subtle)',
          }}
        >
          <select
            aria-label={lang === 'ar' ? 'اختر المادة' : 'Select Subject'}
            value={activeSourceKey}
            onChange={(e) => switchToSource(e.target.value)}
            style={{
              width: '100%',
              padding: '7px 10px',
              borderRadius: '9px',
              border: '1px solid var(--border-medium)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              fontSize: '12px',
              fontWeight: '800',
              fontFamily: 'inherit',
              cursor: 'pointer',
            }}
          >
            {availableSources.map((src) => (
              <option key={src.key} value={src.key}>
                {src.type === 'ministry'
                  ? `${lang === 'ar' ? 'الوزارة: ' : 'MOE: '}${src.titleAr} (${src.lessonsCount})`
                  : `${src.titleAr} (${src.lessonsCount})`}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="lv-playlist-card__head">
        <div>
          {courseInfo?.gradeAr && (
            <span className="lv-playlist-card__sub">
              {courseInfo.gradeAr}
            </span>
          )}
          <h3 className="lv-playlist-card__title">
            {lang === 'ar' ? 'الحصص' : 'Lessons'}
          </h3>
        </div>
        <div className="lv-playlist-card__progress-pill">
          <span className="lv-playlist-card__pct">{courseCompletionPct}%</span>
          <span className="lv-playlist-card__count">
            {`${completedCount}/${playlist.length}`}
          </span>
        </div>
      </div>

        {/* Global Course Progress Bar */}
        <div className="lv-course-pbar">
          <div className="lv-course-pbar__fill" style={{ width: `${courseCompletionPct}%` }} />
        </div>

        {/* Lessons List in Playlist */}
        <div className="lv-playlist-list">
          {playlist.length === 0 && (
            <div style={{ padding: '20px 14px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '12.5px', fontWeight: '600' }}>
              {lang === 'ar' ? 'لا توجد حصص.' : 'No lessons.'}
            </div>
          )}
          {playlist.map((l, i) => {
            const isActive = l.id === activeLessonId;
            const prevUnit = i > 0 ? playlist[i - 1]?.unitTitleAr : null;
            const showUnitHeader = Boolean(l.unitTitleAr && l.unitTitleAr !== prevUnit);
            return (
              <React.Fragment key={l.id}>
                {showUnitHeader && (
                  <div
                    style={{
                      padding: '8px 12px 5px',
                      fontSize: '11px',
                      fontWeight: '900',
                      color: 'var(--primary)',
                      backgroundColor: 'var(--primary-surface)',
                      borderTop: i > 0 ? '1px solid var(--border-subtle)' : 'none',
                      borderBottom: '1px solid var(--border-subtle)',
                      lineHeight: 1.4,
                    }}
                  >
                    {l.unitTitleAr}
                  </div>
                )}
                <div
                  className={`lv-pl-item ${isActive ? 'lv-pl-item--active' : ''} ${l.completed ? 'lv-pl-item--completed' : ''}`}
                  onClick={() => handlePlaylistLessonClick(l)}
                >
                  <div className="lv-pl-item__idx">
                    {l.completed ? (
                      <CheckCircle2 size={16} className="lv-pl-item__completed-icon" />
                    ) : isActive ? (
                      <Play size={14} fill="currentColor" />
                    ) : (
                      <span>{i + 1}</span>
                    )}
                  </div>

                  <div className="lv-pl-item__info">
                    <span className="lv-pl-item__title">{l.titleAr}</span>
                    <span className="lv-pl-item__time">
                      {l.time}
                      {l.branchAr ? ` • ${l.branchAr}` : ''}
                    </span>
                  </div>

                  <div className="lv-pl-item__meta">
                    {isActive ? (
                      <span className="lv-pl-item__status-tag active">{lang === 'ar' ? 'الحالية' : 'Now'}</span>
                    ) : l.completed ? (
                      <span className="lv-pl-item__status-tag completed">{lang === 'ar' ? 'مكتمل' : 'Done'}</span>
                    ) : l.examBestPercentage !== null && l.examBestPercentage !== undefined ? (
                      <span className="lv-pl-item__status-tag completed">{Math.round(l.examBestPercentage)}%</span>
                    ) : l.hasMedia ? (
                      <span className="lv-pl-item__media-pill" title={l.mediaMode === 'audio' ? 'صوتي' : 'فيديو'}>
                        {l.mediaMode === 'audio' ? <Headphones size={12} /> : <Video size={12} />}
                      </span>
                    ) : null}
                    {isRtl ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
                  </div>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>
  );
};
