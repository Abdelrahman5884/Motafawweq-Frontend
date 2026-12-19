import React from 'react';
import {
  Play, CheckCircle2,
  Headphones, Video, ChevronLeft, ChevronRight, Landmark, BookOpen,
} from 'lucide-react';
import { LessonTodayCard } from './LessonTodayCard';

export const LessonPlaylistSidebar = ({
  courseInfo,
  availableSources = [],
  switchToSource = null,
  playlist,
  completedCount,
  courseCompletionPct,
  activeLessonId,
  isCompleted,
  progress,
  currentTime,
  durationSec,
  durationFmt,
  fmt,
  lessonChecklist,
  toggleChecklistItem,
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
    <>
      {/* ── CARD 1: "درس اليوم" Checklist & Circular Progress ── */}
      <LessonTodayCard
        lessonChecklist={lessonChecklist}
        toggleChecklistItem={toggleChecklistItem}
        progress={progress}
        isCompleted={isCompleted}
        currentTime={currentTime}
        durationSec={durationSec}
        durationFmt={durationFmt}
        fmt={fmt}
        lang={lang}
      />

      {/* ── CARD 2: "محتوى الدورة" Playlist with Explicit Progress ── */}
      <div className="lv-playlist-card">
        {availableSources.length > 1 && switchToSource && (
          <div
            style={{
              padding: '10px 14px',
              borderBottom: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-subtle)',
            }}
          >
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '11px',
                fontWeight: '800',
                color: 'var(--text-secondary)',
                marginBottom: '6px',
              }}
            >
              {courseInfo?.isMinistry ? <Landmark size={12} color="#059669" /> : <BookOpen size={12} color="var(--primary)" />}
              <span>{lang === 'ar' ? 'تبديل المقرر / المادة:' : 'Switch Course / Subject:'}</span>
            </label>
            <select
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
                    ? `${lang === 'ar' ? '🏛️ الوزارة: ' : 'MOE: '}${src.titleAr} (${src.lessonsCount})`
                    : `📚 ${src.titleAr} (${src.lessonsCount})`}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="lv-playlist-card__head">
          <div>
            <span className="lv-playlist-card__sub">
              {courseInfo?.isMinistry
                ? `${lang === 'ar' ? 'منهج الوزارة • ' : 'MOE • '}${courseInfo.gradeAr || ''}`
                : courseInfo.gradeAr}
            </span>
            <h3 className="lv-playlist-card__title">
              {courseInfo?.isMinistry
                ? (lang === 'ar' ? 'حصص المنهج الوزاري' : 'Ministry Lessons')
                : (lang === 'ar' ? 'محتوى الدورة' : 'Course Content')}
            </h3>
          </div>
          <div className="lv-playlist-card__progress-pill">
            <span className="lv-playlist-card__pct">{courseCompletionPct}%</span>
            <span className="lv-playlist-card__count">
              {lang === 'ar' ? `${completedCount} من ${playlist.length} حصص` : `${completedCount} of ${playlist.length} lessons`}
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
              {lang === 'ar' ? 'لا توجد دروس متاحة في هذه الدورة حالياً.' : 'No lessons available in this course.'}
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
                      color: '#059669',
                      backgroundColor: 'rgba(5, 150, 105, 0.07)',
                      borderTop: i > 0 ? '1px solid var(--border-subtle)' : 'none',
                      borderBottom: '1px solid rgba(5, 150, 105, 0.16)',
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
                      <span className="lv-pl-item__status-tag active">{lang === 'ar' ? 'تدرسه الآن' : 'Now'}</span>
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
    </>
  );
};
