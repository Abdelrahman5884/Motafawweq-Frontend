import React, { useState, useEffect } from 'react';
import { FolderPlus, X, Loader2, Check } from 'lucide-react';

const COURSE_COLORS = [
  '#0284C7',
  '#7C3AED',
  '#059669',
  '#D97706',
  '#DC2626',
  '#DB2777',
  '#0D9488',
  '#4F46E5',
];

export const StudentAiCourseModal = ({
  isOpen,
  initialCourse = null,
  lang = 'ar',
  onClose,
  onSave,
}) => {
  const isAr = lang === 'ar';
  const isEdit = Boolean(initialCourse?.id);

  const [titleAr, setTitleAr] = useState('');
  const [subjectAr, setSubjectAr] = useState('');
  const [descriptionAr, setDescriptionAr] = useState('');
  const [color, setColor] = useState('#0284C7');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setTitleAr(initialCourse?.titleAr || '');
    setSubjectAr(initialCourse?.subjectAr || '');
    setDescriptionAr(initialCourse?.descriptionAr || '');
    setColor(initialCourse?.color || '#0284C7');
    setError('');
    setSaving(false);
  }, [isOpen, initialCourse]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanTitle = titleAr.trim();
    if (!cleanTitle) {
      setError(isAr ? 'يرجى إدخال اسم المقرر أو المادة.' : 'Please enter a course or subject name.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave({
        id: initialCourse?.id || null,
        title_ar: cleanTitle,
        subject_ar: subjectAr.trim() || null,
        description_ar: descriptionAr.trim() || null,
        color,
      });
      onClose?.();
    } catch (err) {
      setError(
        err?.message ||
          (isAr ? 'تعذر حفظ المقرر حالياً، يرجى المحاولة مجدداً.' : 'Unable to save course right now.')
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        backgroundColor: 'rgba(15, 23, 42, 0.58)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        direction: isAr ? 'rtl' : 'ltr',
      }}
    >
      <div
        className="responsive-modal-box"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '460px',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-medium)',
          borderRadius: '20px',
          padding: '22px',
          boxShadow: 'var(--shadow-lg)',
          fontFamily: isAr ? 'var(--font-arabic, sans-serif)' : 'inherit',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            marginBottom: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '11px',
                backgroundColor: `${color}1A`,
                color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <FolderPlus size={19} />
            </div>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: '900', color: 'var(--text-primary)', margin: 0 }}>
                {isEdit
                  ? isAr ? 'تعديل بيانات المقرر' : 'Edit Course'
                  : isAr ? 'إنشاء مقرر / مادة جديدة' : 'Create New Course / Subject'}
              </h3>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '2px 0 0 0' }}>
                {isAr
                  ? 'قسّم محاضراتك الذكية داخل مقررات ومواد منظمة لسهولة المراجعة.'
                  : 'Organize your AI-converted lectures into dedicated subjects.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '9px',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-secondary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <X size={16} />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            style={{
              marginBottom: '12px',
              padding: '9px 12px',
              borderRadius: '10px',
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.25)',
              color: '#DC2626',
              fontSize: '12.5px',
              fontWeight: '700',
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label
              style={{
                display: 'block',
                fontSize: '12.5px',
                fontWeight: '800',
                color: 'var(--text-primary)',
                marginBottom: '6px',
              }}
            >
              {isAr ? 'اسم المقرر / المادة *' : 'Course / Subject Name *'}
            </label>
            <input
              type="text"
              required
              maxLength={160}
              autoFocus
              value={titleAr}
              onChange={(e) => setTitleAr(e.target.value)}
              placeholder={
                isAr ? 'مثال: الفيزياء، الكيمياء العضوية، الأحياء - الفصل الأول...' : 'e.g. Physics, Organic Chemistry...'
              }
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: '11px',
                border: '1.5px solid var(--border-medium)',
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-primary)',
                fontSize: '13.5px',
                fontWeight: '600',
                fontFamily: 'inherit',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: '700',
                color: 'var(--text-secondary)',
                marginBottom: '5px',
              }}
            >
              {isAr ? 'تصنيف المادة / المدرس (اختياري)' : 'Subject Tag / Instructor (Optional)'}
            </label>
            <input
              type="text"
              maxLength={120}
              value={subjectAr}
              onChange={(e) => setSubjectAr(e.target.value)}
              placeholder={isAr ? 'مثال: الصف الثالث الثانوي • أ. محمد' : 'e.g. Grade 12 • Mr. Mohamed'}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-primary)',
                fontSize: '13px',
                fontFamily: 'inherit',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: '700',
                color: 'var(--text-secondary)',
                marginBottom: '5px',
              }}
            >
              {isAr ? 'وصف مختصر (اختياري)' : 'Short Description (Optional)'}
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={descriptionAr}
              onChange={(e) => setDescriptionAr(e.target.value)}
              placeholder={isAr ? 'ملاحظات أو محتوى المقرر...' : 'Notes or topics covered...'}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-primary)',
                fontSize: '13px',
                fontFamily: 'inherit',
                outline: 'none',
                resize: 'vertical',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Color Swatches */}
          <div>
            <label
              style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: '700',
                color: 'var(--text-secondary)',
                marginBottom: '7px',
              }}
            >
              {isAr ? 'لون المقرر للتمييز' : 'Course Color'}
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              {COURSE_COLORS.map((hex) => {
                const active = color.toUpperCase() === hex.toUpperCase();
                return (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setColor(hex)}
                    aria-label={hex}
                    style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: '999px',
                      backgroundColor: hex,
                      border: active ? '2.5px solid var(--text-primary)' : '2px solid transparent',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#FFFFFF',
                      transition: 'transform 0.15s ease',
                      transform: active ? 'scale(1.1)' : 'scale(1)',
                    }}
                  >
                    {active && <Check size={14} strokeWidth={3} />}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: '8px',
              marginTop: '6px',
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              style={{
                padding: '9px 16px',
                borderRadius: '10px',
                border: '1px solid var(--border-medium)',
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-primary)',
                fontSize: '13px',
                fontWeight: '700',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 18px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: color,
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: '800',
                cursor: saving ? 'wait' : 'pointer',
                fontFamily: 'inherit',
                opacity: saving ? 0.8 : 1,
              }}
            >
              {saving && <Loader2 size={14} className="spin" />}
              <span>
                {isEdit
                  ? isAr ? 'حفظ التعديلات' : 'Save Changes'
                  : isAr ? 'إنشاء المقرر' : 'Create Course'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StudentAiCourseModal;
