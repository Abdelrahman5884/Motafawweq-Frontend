import React from 'react';
import {
  Search,
  X,
  Video,
  Mic,
  Trash2,
  Clock,
  Layers,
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
  mediaFilter,
  onMediaFilterChange,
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
        aria-label={isAr ? 'قائمة الحصص' : 'Lessons library'}
      >
        {/* Rail Header */}
        <div className="lw-rail-header">
          {isMobileOpen && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2px' }}>
              <span style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)' }}>
                {isAr ? 'مكتبة الحصص' : 'Lessons Library'}
              </span>
              <button
                type="button"
                className="lw-btn lw-btn-icon-sm lw-btn-ghost"
                onClick={onCloseMobile}
                aria-label={isAr ? 'إغلاق القائمة' : 'Close library'}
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
              placeholder={isAr ? 'ابحث بعنوان الحصة أو المادة...' : 'Search lessons or subject...'}
              aria-label={isAr ? 'البحث في الحصص' : 'Search lessons'}
            />
            {searchQuery && (
              <button
                type="button"
                className="lw-rail-search-clear"
                onClick={() => onSearchChange('')}
                aria-label={isAr ? 'مسح البحث' : 'Clear search'}
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Course Filter */}
          {courses.length > 0 && (
            <select
              className="lw-select"
              style={{ height: '33px', fontSize: '12.5px' }}
              value={courseFilter}
              onChange={(e) => onCourseFilterChange(e.target.value)}
              aria-label={isAr ? 'تصفية حسب الكورس' : 'Filter by course'}
            >
              <option value="all">{isAr ? 'كل الكورسات والمقررات' : 'All Courses'}</option>
              {courses.map((c) => (
                <option key={c.uuid || c.id} value={c.uuid || c.id}>
                  {c.titleAr || c.title}
                </option>
              ))}
            </select>
          )}

          {/* Segmented Media Filter */}
          <div className="lw-segmented" role="group" aria-label={isAr ? 'تصفية النوع' : 'Filter type'}>
            {[
              { key: 'all', labelAr: 'الكل', labelEn: 'All' },
              { key: 'video', labelAr: 'فيديو', labelEn: 'Video' },
              { key: 'audio', labelAr: 'صوت', labelEn: 'Audio' },
              { key: 'files', labelAr: 'مرفقات', labelEn: 'Files' },
            ].map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => onMediaFilterChange(pill.key)}
                className={`lw-segmented-btn${mediaFilter === pill.key ? ' is-active' : ''}`}
              >
                {isAr ? pill.labelAr : pill.labelEn}
              </button>
            ))}
          </div>
        </div>

        {/* Count Sub-header */}
        <div className="lw-rail-count">
          <span>{isAr ? 'الحصص المتاحة' : 'Lessons'}</span>
          <span className="lw-tabular">{lessons.length}</span>
        </div>

        {/* Lessons List */}
        <div className="lw-rail-list" role="listbox" aria-label={isAr ? 'الحصص' : 'Lessons'}>
          {lessons.length === 0 ? (
            <div style={{ padding: '32px 12px', textAlign: 'center', fontSize: '12.5px', color: 'var(--text-muted)' }}>
              {isAr ? 'لا توجد حصص مطابقة للتصفية الحالية.' : 'No lessons match the current filter.'}
            </div>
          ) : (
            lessons.map((lesson) => {
              const isSelected = selectedLessonId === lesson.id;
              const attachmentsCount = (lesson.lessonPdfs?.length || 0) + (lesson.lessonImages?.length || 0);
              const hasExp = Boolean(lesson.aiExplanation?.sections?.length);
              const hasChap = (lesson.chapters?.length || 0) > 0;
              const hasMap = Boolean(lesson.notebookMindMap);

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
                      title={isAr ? 'حذف الحصة' : 'Delete lesson'}
                      aria-label={isAr ? 'حذف الحصة' : 'Delete lesson'}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>

                  {(lesson.subjectAr || lesson.courseTitleAr) && (
                    <div className="lw-lesson-row-sub">
                      {lesson.subjectAr && <span>{lesson.subjectAr}</span>}
                      {lesson.subjectAr && lesson.courseTitleAr && <span className="lw-dot-sep" />}
                      {lesson.courseTitleAr && (
                        <span style={{ color: 'var(--primary)', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {lesson.courseTitleAr}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="lw-lesson-row-foot">
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      {lesson.durationSeconds > 0 && (
                        <span className="lw-tabular" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Clock size={11} />
                          {lesson.durationFormatted}
                        </span>
                      )}
                      {attachmentsCount > 0 && (
                        <span className="lw-tabular" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--text-secondary)', fontWeight: 700 }}>
                          <Layers size={11} />
                          {attachmentsCount}
                        </span>
                      )}
                    </div>

                    <div
                      className="lw-ai-dots"
                      title={
                        isAr
                          ? `الذكاء الاصطناعي: ${hasExp ? 'شرح جاهز' : 'بدون شرح'} · ${hasChap ? 'فصول جاهزة' : 'بدون فصول'} · ${hasMap ? 'خريطة جاهزة' : 'بدون خريطة'}`
                          : `AI: Explanation ${hasExp ? 'ready' : 'pending'}, Chapters ${hasChap ? 'ready' : 'pending'}, Mind Map ${hasMap ? 'ready' : 'pending'}`
                      }
                    >
                      <span className={`lw-ai-dot${hasExp ? ' is-ready' : ''}`} />
                      <span className={`lw-ai-dot${hasChap ? ' is-ready' : ''}`} />
                      <span className={`lw-ai-dot${hasMap ? ' is-ready' : ''}`} />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </>
  );
};
