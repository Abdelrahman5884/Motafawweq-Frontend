import React from 'react';
import { BookOpen, Users, Type, AlignRight, GraduationCap, Plus, AlertCircle } from 'lucide-react';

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
  errorField = null,
  errorMessage = '',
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
          <span>{isAr ? 'بيانات الحصة' : 'Lesson Info'}</span>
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
            <span>{isAr ? 'العنوان' : 'Title'}</span>
            <span style={{ color: 'var(--danger)' }}>*</span>
          </label>
          <input
            id="rs-lesson-title"
            type="text"
            className={`rs-input${errorField === 'title' ? ' is-field-error' : ''}`}
            aria-invalid={errorField === 'title'}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              isAr
                ? 'مثال: الفصل الأول — الدعامة'
                : 'e.g., Chapter 1'
            }
          />
          {errorField === 'title' && errorMessage && (
            <div className="rs-field-error-text" role="alert">
              <AlertCircle size={12} />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Target Course */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
            <label htmlFor="rs-lesson-course" className="rs-label">
              <BookOpen size={13} style={{ color: 'var(--primary)' }} />
              <span>{isAr ? 'المقرر' : 'Course'}</span>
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
                <span>{isAr ? 'مقرر جديد' : 'New Course'}</span>
              </button>
            )}
          </div>
          <select
            id="rs-lesson-course"
            required
            aria-invalid={errorField === 'course'}
            className={`rs-select${!selectedCourseId ? ' is-required-empty' : ''}${errorField === 'course' ? ' is-field-error' : ''}`}
            value={selectedCourseId || ''}
            onChange={(e) => setSelectedCourseId && setSelectedCourseId(e.target.value)}
          >
            <option value="">
              {courses.length === 0
                ? isAr
                  ? 'لا توجد مقررات بعد'
                  : 'No courses yet'
                : isAr
                  ? 'اختر المقرر'
                  : 'Select course'}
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
          {errorField === 'course' && errorMessage && (
            <div className="rs-field-error-text" role="alert">
              <AlertCircle size={12} />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Target Group / Hall */}
        <div>
          <label htmlFor="rs-lesson-group" className="rs-label">
            <Users size={13} style={{ color: 'var(--primary)' }} />
            <span>{isAr ? 'المجموعة (اختياري)' : 'Group (Optional)'}</span>
          </label>
          <select
            id="rs-lesson-group"
            className="rs-select"
            value={classGroup}
            onChange={(e) => setClassGroup(e.target.value)}
          >
            <option value="">{isAr ? 'كل المجموعات' : 'All groups'}</option>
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
            <span>{isAr ? 'ملاحظات (اختياري)' : 'Notes (Optional)'}</span>
          </label>
          <textarea
            id="rs-lesson-desc"
            rows={2}
            className="rs-textarea"
            value={description || ''}
            onChange={(e) => setDescription && setDescription(e.target.value)}
            placeholder={
              isAr
                ? 'نبذة مختصرة للحصة...'
                : 'Short lesson summary...'
            }
          />
        </div>
      </div>
    </section>
  );
};
