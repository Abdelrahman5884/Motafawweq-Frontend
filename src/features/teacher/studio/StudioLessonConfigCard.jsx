import React from 'react';
import { BookOpen, Users, Type, AlignRight, GraduationCap, Plus } from 'lucide-react';

export const StudioLessonConfigCard = ({
  title,
  setTitle,
  description,
  setDescription,
  classGroup,
  setClassGroup,
  groups = [],
  courses = [],
  selectedCourseId = '',
  setSelectedCourseId,
  subject = '',
  grade = '',
  lang,
  onCreateCourse,
}) => {
  const isAr = lang === 'ar';

  return (
    <section className="rs-rail-section" aria-label={isAr ? 'بيانات الحصة والمقرر' : 'Lesson & Course Details'}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          marginBottom: '14px',
          flexWrap: 'wrap',
        }}
      >
        <h2 className="rs-rail-title">
          <BookOpen size={15} style={{ color: 'var(--primary)' }} />
          <span>{isAr ? 'بيانات الحصة والمقرر' : 'Lesson & Course Details'}</span>
        </h2>

        {(subject || grade) && (
          <span className="rs-quota-pill" style={{ backgroundColor: 'var(--bg-surface)' }}>
            <GraduationCap size={12} style={{ color: 'var(--primary)' }} />
            <span>{[subject, grade].filter(Boolean).join(' · ')}</span>
          </span>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* Lesson Title */}
        <div>
          <label htmlFor="rs-lesson-title" className="rs-label">
            <Type size={13} style={{ color: 'var(--primary)' }} />
            <span>{isAr ? 'عنوان الحصة أو المحاضرة' : 'Lesson Title'}</span>
            <span style={{ color: 'var(--danger)' }}>*</span>
          </label>
          <input
            id="rs-lesson-title"
            type="text"
            className="rs-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              isAr
                ? 'مثال: شرح الفصل الأول — الدعامة في الكائنات الحية'
                : 'e.g., Chapter 1: Support in Living Organisms'
            }
          />
        </div>

        {/* Target Course */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
            <label htmlFor="rs-lesson-course" className="rs-label">
              <BookOpen size={13} style={{ color: 'var(--primary)' }} />
              <span>{isAr ? 'المقرر الدراسي (الكورس)' : 'Target Course'}</span>
              <span style={{ color: 'var(--danger)' }}>*</span>
            </label>
            {courses.length === 0 && onCreateCourse && (
              <button
                type="button"
                className="rs-btn rs-btn-sm rs-btn-tinted"
                style={{ height: '24px', padding: '0 8px', fontSize: '11px', marginBottom: '6px' }}
                onClick={onCreateCourse}
              >
                <Plus size={11} />
                <span>{isAr ? 'إنشاء مقرر' : 'New Course'}</span>
              </button>
            )}
          </div>
          <select
            id="rs-lesson-course"
            required
            className={`rs-select${!selectedCourseId ? ' is-required-empty' : ''}`}
            value={selectedCourseId || ''}
            onChange={(e) => setSelectedCourseId && setSelectedCourseId(e.target.value)}
          >
            <option value="">
              {courses.length === 0
                ? isAr
                  ? 'لا توجد مقررات — أنشئ مقرراً أولاً'
                  : 'No courses yet — create one first'
                : isAr
                  ? 'اختر المقرر الدراسي (مطلوب)'
                  : 'Select target course (required)'}
            </option>
            {courses.map((c) => {
              const cid = c.uuid || c.id;
              return (
                <option key={cid} value={cid}>
                  {isAr ? c.titleAr || c.title_ar || c.title : c.titleEn || c.title || c.titleAr}
                </option>
              );
            })}
          </select>
        </div>

        {/* Target Group / Hall */}
        <div>
          <label htmlFor="rs-lesson-group" className="rs-label">
            <Users size={13} style={{ color: 'var(--primary)' }} />
            <span>{isAr ? 'المجموعة والقاعة (اختياري)' : 'Study Group / Hall (Optional)'}</span>
          </label>
          <select
            id="rs-lesson-group"
            className="rs-select"
            value={classGroup}
            onChange={(e) => setClassGroup(e.target.value)}
          >
            <option value="">{isAr ? 'جميع المجموعات' : 'All study groups'}</option>
            {groups.map((grp) => {
              const val = grp.code || grp.uuid || grp.id;
              const name = isAr
                ? grp.nameAr || grp.name_ar || grp.name || grp.title || grp.code
                : grp.nameEn || grp.name || grp.name_en || grp.title || grp.code;
              const hall = grp.hallName || grp.hall || grp.centerName || grp.center || '';
              return (
                <option key={grp.uuid || grp.id || grp.code} value={val}>
                  {hall ? `${name} — ${hall}` : name}
                </option>
              );
            })}
          </select>
        </div>

        {/* Description */}
        <div>
          <label htmlFor="rs-lesson-desc" className="rs-label">
            <AlignRight size={13} style={{ color: 'var(--primary)' }} />
            <span>{isAr ? 'وصف الحصة وملاحظات للطلاب' : 'Overview & Student Notes'}</span>
          </label>
          <textarea
            id="rs-lesson-desc"
            rows={3}
            className="rs-textarea"
            value={description || ''}
            onChange={(e) => setDescription && setDescription(e.target.value)}
            placeholder={
              isAr
                ? 'نبذة مختصرة عن أهم النقاط المشروحة في هذه الحصة...'
                : 'Short summary of concepts covered in this lesson...'
            }
          />
        </div>
      </div>
    </section>
  );
};
