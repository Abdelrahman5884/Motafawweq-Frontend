import React, { useState } from 'react';
import {
  Clock,
  CheckCircle2,
  Download,
  Bookmark,
  BookmarkCheck,
  ChevronRight,
  ChevronLeft,
  ClipboardCheck,
} from 'lucide-react';
import { formatDurationDisplay } from './lessonUtils';

export const LessonHeaderActions = ({
  lesson,
  courseInfo,
  hasSummaryPdf = false,
  isCompleted,
  isTogglingComplete = false,
  isBookmarked,
  isTogglingBookmark = false,
  prevLesson = null,
  nextLesson = null,
  onSelectLesson,
  handleCompleteButtonClick,
  handleSummaryClick,
  handleBookmarkClick,
  onTakeMinistryExam = null,
  lang,
}) => {
  const isAr = lang === 'ar';
  const teacherName = courseInfo?.teacherAr || (isAr ? 'معلم المادة' : 'Instructor');
  const teacherInitial = teacherName.trim().charAt(0) || 'م';
  const durationText = formatDurationDisplay(lesson?.durationFmt, lesson?.durationSec, lang);

  const [failedTeacherImg, setFailedTeacherImg] = useState(false);

  return (
    <div className="lv-info">
      <div className="lv-info__header">
        {/* Title, Meta & Description */}
        <div className="lv-info__main" style={{ minWidth: 0 }}>
          <h1
            className="lv-info__title"
            style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}
          >
            {lesson?.titleAr}
          </h1>

          <div className="lv-info__meta">
            <div className="lv-info__teacher">
              {courseInfo?.teacherImg && !failedTeacherImg ? (
                <img
                  src={courseInfo.teacherImg}
                  alt={teacherName}
                  className="lv-info__avatar"
                  onError={() => setFailedTeacherImg(true)}
                />
              ) : (
                <span className="lv-info__avatar lv-info__avatar--fallback">
                  {teacherInitial}
                </span>
              )}
              <span>{teacherName}</span>
            </div>

            {durationText && (
              <>
                <span className="lv-info__dot">•</span>
                <div className="lv-info__duration">
                  <Clock size={13} />
                  <span>{durationText}</span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="lv-info__actions">
          {lesson?.examCode && onTakeMinistryExam && (
            <button
              type="button"
              className="lv-info__exam-btn"
              onClick={() => onTakeMinistryExam(lesson.examCode)}
            >
              <ClipboardCheck size={15} />
              <span>
                {lesson.examBestPercentage !== null && lesson.examBestPercentage !== undefined
                  ? isAr
                    ? `الامتحان (${Math.round(lesson.examBestPercentage)}%)`
                    : `Exam (${Math.round(lesson.examBestPercentage)}%)`
                  : isAr
                    ? 'الامتحان'
                    : 'Exam'}
              </span>
            </button>
          )}

          <button
            type="button"
            disabled={isTogglingComplete}
            className={`lv-info__complete-btn ${isCompleted ? 'completed' : ''}`}
            onClick={handleCompleteButtonClick}
            title={
              isCompleted
                ? isAr
                  ? 'إلغاء الإتمام'
                  : 'Undo Complete'
                : isAr
                  ? 'إتمام'
                  : 'Complete'
            }
          >
            <CheckCircle2 size={16} />
            <span>
              {isTogglingComplete
                ? '...'
                : isCompleted
                  ? isAr
                    ? 'مكتملة'
                    : 'Done'
                  : isAr
                    ? 'إتمام'
                    : 'Done'}
            </span>
          </button>

          {hasSummaryPdf && (
            <button
              type="button"
              className="lv-info__summary-btn"
              onClick={handleSummaryClick}
              title={isAr ? 'ملخص PDF' : 'Summary PDF'}
            >
              <Download size={15} />
              <span>{isAr ? 'PDF' : 'PDF'}</span>
            </button>
          )}

          <button
            type="button"
            disabled={isTogglingBookmark}
            className={`lv-info__bm-btn ${isBookmarked ? 'active' : ''}`}
            onClick={handleBookmarkClick}
            title={isAr ? 'حفظ' : 'Bookmark'}
            aria-label={isAr ? 'حفظ' : 'Bookmark'}
          >
            {isBookmarked ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
          </button>
        </div>
      </div>

      {/* Previous / Next Lesson Quick Stepper */}
      {(prevLesson || nextLesson) && onSelectLesson && (
        <div className="lv-info__stepper">
          {prevLesson ? (
            <button
              type="button"
              className="lv-info__step-btn"
              title={isAr ? prevLesson.titleAr : (prevLesson.titleEn || prevLesson.titleAr)}
              onClick={() => onSelectLesson(prevLesson)}
            >
              {isAr ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
              <span className="lv-info__step-label">
                {isAr ? 'السابق' : 'Previous'}
              </span>
            </button>
          ) : (
            <span className="lv-info__step-spacer" />
          )}

          {nextLesson && (
            <button
              type="button"
              className="lv-info__step-btn is-next"
              title={isAr ? nextLesson.titleAr : (nextLesson.titleEn || nextLesson.titleAr)}
              onClick={() => onSelectLesson(nextLesson)}
            >
              <span className="lv-info__step-label">
                {isAr ? 'التالي' : 'Next'}
              </span>
              {isAr ? <ChevronLeft size={15} /> : <ChevronRight size={15} />}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
