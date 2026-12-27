import React from 'react';
import {
  Search,
  X,
  Video,
  Mic,
  Trash2,
  Clock,
  Image as ImageIcon,
  FileText,
} from 'lucide-react';
import { lessonHasMedia } from './workspaceUtils';

export const WorkspaceSidebar = ({
  lessons,
  courses,
  selectedLessonId,
  searchQuery,
  onSearchChange,
  courseFilter,
  onCourseFilterChange,
  lang,
  isMobileOpen = false,
  onCloseMobile,
  onSelectLesson,
  onRequestDelete,
}) => {
  const isAr = lang === 'ar';

  const getLessonIcon = (lesson) => {
    if (lessonHasMedia(lesson)) {
      return lesson.mediaType === 'video' ? <Video size={14} /> : <Mic size={14} />;
    }
    if (lesson.lessonImages?.length > 0) return <ImageIcon size={14} />;
    if (lesson.lessonPdfs?.length > 0) return <FileText size={14} />;
    return <Mic size={14} />;
  };

  return (
    <>
      {isMobileOpen && (
        <div
          className="lw-mobile-drawer-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`lw-rail${isMobileOpen ? ' is-mobile-open' : ''}`}
        aria-label={isAr ? 'قائمة الحصص' : 'Lessons'}
      >
        {/* Rail Header */}
        <div className="lw-rail-header">
          {isMobileOpen && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2px' }}>
              <span style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)' }}>
                {isAr ? 'الحصص' : 'Lessons'}
              </span>
              <button
                type="button"
                className="lw-btn lw-btn-icon-sm lw-btn-ghost"
                onClick={onCloseMobile}
                aria-label={isAr ? 'إغلاق' : 'Close'}
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* Search */}
          <div className="lw-rail-search">
            <span className="lw-rail-search-icon" aria-hidden="true">
              <Search size={14} />
            </span>
            <input
              type="text"
              className="lw-input"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={isAr ? 'ابحث عن حصة...' : 'Search lessons...'}
              aria-label={isAr ? 'البحث في الحصص' : 'Search lessons'}
            />
            {searchQuery && (
              <button
                type="button"
                className="lw-rail-search-clear"
                onClick={() => onSearchChange('')}
                aria-label={isAr ? 'مسح' : 'Clear'}
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Course Filter (only when teacher has > 1 course) */}
          {courses.length > 1 && (
            <select
              className="lw-select"
              style={{ height: '32px', fontSize: '12px' }}
              value={courseFilter}
              onChange={(e) => onCourseFilterChange(e.target.value)}
              aria-label={isAr ? 'المقرر' : 'Course'}
            >
              <option value="all">{isAr ? 'كل المقررات' : 'All Courses'}</option>
              {courses.map((c) => (
                <option key={c.uuid || c.id} value={c.uuid || c.id}>
                  {c.titleAr || c.title}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Lessons List */}
        <div className="lw-rail-list" role="listbox" aria-label={isAr ? 'الحصص' : 'Lessons'}>
          {lessons.length === 0 ? (
            <div style={{ padding: '28px 12px', textAlign: 'center', fontSize: '12.5px', color: 'var(--text-muted)' }}>
              {isAr ? 'لا توجد حصص' : 'No lessons'}
            </div>
          ) : (
            lessons.map((lesson) => {
              const isSelected = selectedLessonId === lesson.id;

              return (
                <div
                  key={lesson.id}
                  role="option"
                  tabIndex={0}
                  aria-selected={isSelected}
                  onClick={() => {
                    onSelectLesson(lesson.id);
                    if (isMobileOpen && onCloseMobile) onCloseMobile();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectLesson(lesson.id);
                      if (isMobileOpen && onCloseMobile) onCloseMobile();
                    }
                  }}
                  className={`lw-lesson-row${isSelected ? ' is-selected' : ''}`}
                >
                  <div className="lw-lesson-row-top">
                    <div className="lw-lesson-type-icon" aria-hidden="true">
                      {getLessonIcon(lesson)}
                    </div>
                    <div className="lw-lesson-row-title" dir="auto">
                      {isAr ? lesson.titleAr : lesson.title}
                    </div>
                    <button
                      type="button"
                      className="lw-btn lw-btn-icon-sm lw-btn-danger-ghost lw-lesson-row-delete"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRequestDelete(lesson);
                      }}
                      title={isAr ? 'حذف' : 'Delete'}
                      aria-label={isAr ? 'حذف الحصة' : 'Delete lesson'}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>

                  {(lesson.courseTitleAr || lesson.durationSeconds > 0) && (
                    <div className="lw-lesson-row-foot">
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {lesson.courseTitleAr || lesson.subjectAr || ''}
                      </span>
                      {lesson.durationSeconds > 0 && (
                        <span className="lw-tabular" style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', flexShrink: 0 }}>
                          <Clock size={10} />
                          {lesson.durationFormatted}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </aside>
    </>
  );
};
