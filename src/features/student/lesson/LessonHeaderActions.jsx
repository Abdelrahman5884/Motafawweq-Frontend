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

            {courseInfo?.subjectAr && (
              <>
                <span className="lv-info__dot">•</span>
                <span className="lv-info__badge">{courseInfo.subjectAr}</span>
              </>
            )}

            {isCompleted && (
              <span className="lv-info__status-pill completed">
                <CheckCircle2 size={12} />
                <span>{isAr ? 'مكتملة' : 'Completed'}</span>
              </span>
            )}
          </div>

          {lesson?.descAr && (
            <p
              className="lv-info__desc"
              style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}
            >
              {lesson.descAr}
            </p>
          )}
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
                    ? `امتحان الحصة (${Math.round(lesson.examBestPercentage)}%)`
                    : `Lesson Exam (${Math.round(lesson.examBestPercentage)}%)`
                  : isAr
                    ? `امتحان الحصة (${lesson.examQuestionsCount || 30} سؤال)`
                    : `Lesson Exam (${lesson.examQuestionsCount || 30} Qs)`}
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
                  : 'Revert Completion'
                : isAr
                  ? 'تحديد كمكتمل'
                  : 'Mark Complete'
            }
          >
            <CheckCircle2 size={16} />
            <span>
              {isTogglingComplete
                ? isAr
                  ? 'جاري الحفظ...'
                  : 'Saving...'
                : isCompleted
                  ? isAr
                    ? 'مكتمل بنجاح'
                    : 'Completed'
                  : isAr
                    ? 'تحديد كمكتمل'
                    : 'Mark Complete'}
            </span>
          </button>

          {hasSummaryPdf && (
            <button
              type="button"
              className="lv-info__summary-btn"
              onClick={handleSummaryClick}
              title={isAr ? 'تحميل ملخص الحصة' : 'Download Summary PDF'}
            >
              <Download size={15} />
              <span>{isAr ? 'تحميل الملخص (PDF)' : 'Summary PDF'}</span>
            </button>
          )}

          <button
            type="button"
            disabled={isTogglingBookmark}
            className={`lv-info__bm-btn ${isBookmarked ? 'active' : ''}`}
            onClick={handleBookmarkClick}
            title={isAr ? 'حفظ للمراجعة اللاحقة' : 'Bookmark Lesson'}
            aria-label={isAr ? 'حفظ للمراجعة اللاحقة' : 'Bookmark Lesson'}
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
              onClick={() => onSelectLesson(prevLesson)}
            >
              {isAr ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
              <span className="lv-info__step-label">
                {isAr ? `السابق: ${prevLesson.titleAr}` : `Prev: ${prevLesson.titleEn || prevLesson.titleAr}`}
              </span>
            </button>
          ) : (
            <span className="lv-info__step-spacer" />
          )}

          {nextLesson && (
            <button
              type="button"
              className="lv-info__step-btn is-next"
              onClick={() => onSelectLesson(nextLesson)}
            >
              <span className="lv-info__step-label">
                {isAr ? `التالي: ${nextLesson.titleAr}` : `Next: ${nextLesson.titleEn || nextLesson.titleAr}`}
              </span>
              {isAr ? <ChevronLeft size={15} /> : <ChevronRight size={15} />}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
