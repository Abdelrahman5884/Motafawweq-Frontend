import React from 'react';
import {
  QrCode,
  Calendar,
  MapPin,
  Coins,
  Check,
  Copy,
  ArrowRight,
  BookOpen,
  Edit2,
  Trash2,
  Users,
  Building2,
  FileText,
  ClipboardList,
} from 'lucide-react';
import { useTheme } from '../../../context/ThemeContext';

export const ClassCard = ({
  cls,
  lang,
  isRtl,
  copiedCode,
  enrolledCount = 0,
  pendingCount = 0,
  onOpenQr,
  onCopyCode,
  onViewRoster,
  onCreateHomework,
  onCreateExam,
  onEdit,
  onDelete
}) => {
  const { isDark } = useTheme();
  const isCenterGroup = Boolean(cls?.isCenterGroup || cls?.readOnly);
  const cardBorder = isDark ? 'var(--border-subtle)' : '#C2DCF0';
  const headingColor = isDark ? 'var(--text-primary)' : '#06254E';
  const brandBlue = isDark ? 'var(--primary)' : '#0E6BA8';
  const softTint = isDark ? 'var(--primary-surface)' : '#EAF4FC';

  return (
    <div
      style={{
        backgroundColor: isDark ? 'var(--bg-surface)' : '#FFFFFF',
        border: `1px solid ${cardBorder}`,
        borderRadius: '14px',
        padding: '18px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '14px',
        transition: 'border-color 0.16s ease, transform 0.16s ease'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-1px)';
        e.currentTarget.style.borderColor = brandBlue;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'none';
        e.currentTarget.style.borderColor = cardBorder;
      }}
    >
      <div>
        {/* Top Badges & Actions */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <span style={{
              fontSize: '11.5px',
              fontWeight: '800',
              padding: '3px 10px',
              borderRadius: '8px',
              backgroundColor: 'var(--primary-surface)',
              color: 'var(--primary)',
              border: '1px solid rgba(21, 136, 199, 0.2)'
            }}>
              {lang === 'ar' ? (cls.gradeAr || 'الصف الثالث الثانوي') : (cls.gradeEn || cls.grade || 'Grade 12')}
            </span>

            {/* Enrolled / Capacity Badge */}
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '11px',
              fontWeight: '700',
              padding: '3px 8px',
              borderRadius: '8px',
              backgroundColor: Number(cls.maxStudents || 0) > 0 && enrolledCount >= Number(cls.maxStudents)
                ? 'rgba(239, 68, 68, 0.12)'
                : 'var(--bg-subtle)',
              color: Number(cls.maxStudents || 0) > 0 && enrolledCount >= Number(cls.maxStudents)
                ? '#EF4444'
                : 'var(--text-secondary)'
            }}>
              <Users size={12} color="var(--primary)" />
              <span>
                {enrolledCount} / {cls.maxStudents || 50} {lang === 'ar' ? 'طالب' : 'Students'}
              </span>
            </span>

            {/* Center-owned group badge */}
            {isCenterGroup && (
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '11px',
                fontWeight: '800',
                padding: '3px 9px',
                borderRadius: '8px',
                backgroundColor: 'rgba(124, 58, 237, 0.12)',
                color: '#7C3AED',
                border: '1px solid rgba(124, 58, 237, 0.25)',
              }}>
                <Building2 size={11} />
                <span>{lang === 'ar' ? `سنتر: ${cls.centerName}` : `Center: ${cls.centerName}`}</span>
              </span>
            )}

            {/* Pending Requests Badge if any */}
            {pendingCount > 0 && (
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '11px',
                fontWeight: '800',
                padding: '3px 8px',
                borderRadius: '8px',
                backgroundColor: 'rgba(21, 136, 199, 0.12)',
                color: 'var(--primary)',
                border: '1px solid rgba(21, 136, 199, 0.3)'
              }}>
                <span>{pendingCount} {lang === 'ar' ? 'طلب جديد' : 'Pending'}</span>
              </span>
            )}
          </div>

          {/* Quick Edit & Delete Controls (hidden for Center-managed cohorts) */}
          {!isCenterGroup && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <button
              onClick={onEdit}
              title={lang === 'ar' ? 'تعديل بيانات المجموعة' : 'Edit Cohort'}
              style={{
                border: 'none',
                background: 'var(--bg-subtle)',
                borderRadius: '8px',
                padding: '6px',
                cursor: 'pointer',
                color: 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'background-color 0.15s ease'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--primary-surface)'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-subtle)'}
            >
              <Edit2 size={14} />
            </button>

            <button
              onClick={onDelete}
              title={lang === 'ar' ? 'حذف المجموعة' : 'Delete Cohort'}
              style={{
                border: 'none',
                background: 'var(--bg-subtle)',
                borderRadius: '8px',
                padding: '6px',
                cursor: 'pointer',
                color: 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'background-color 0.15s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
                e.currentTarget.style.color = '#EF4444';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--bg-subtle)';
                e.currentTarget.style.color = 'var(--text-secondary)';
              }}
            >
              <Trash2 size={14} />
            </button>
          </div>
          )}
        </div>

        {/* Group Name & Subject Name */}
        <h3 style={{
          fontSize: '16px',
          fontWeight: '900',
          color: headingColor,
          margin: '0 0 8px 0',
          lineHeight: 1.35
        }}>
          {lang === 'ar' ? cls.nameAr : cls.nameEn || cls.name}
        </h3>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '12px' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '3px 9px',
            borderRadius: '7px',
            backgroundColor: softTint,
            border: `1px solid ${cardBorder}`,
            color: brandBlue,
            fontSize: '11.5px',
            fontWeight: '800',
          }}>
            <BookOpen size={12} />
            <span>{lang === 'ar' ? (cls.subjectAr || 'الأحياء') : (cls.subjectEn || cls.subject || 'Biology')}</span>
          </div>

          {cls.courseTitleAr && (
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '3px 9px',
              borderRadius: '7px',
              backgroundColor: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.25)',
              color: '#059669',
              fontSize: '11.5px',
              fontWeight: '800',
            }}>
              <span>{lang === 'ar' ? cls.courseTitleAr : (cls.courseTitleEn || cls.courseTitleAr)}</span>
            </div>
          )}
        </div>

        {/* Details: Schedule, Center Location, Price */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <Calendar size={14} color="var(--primary)" />
            <span style={{ fontWeight: '600' }}>{lang === 'ar' ? cls.scheduleAr : cls.scheduleEn || cls.schedule}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <MapPin size={14} color="var(--primary)" />
            <span style={{ fontWeight: '600' }}>
              {cls.centerName}
              {cls.hallName ? ` • ${cls.hallName}` : ''}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <Coins size={14} color="var(--primary)" />
            <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>
              {Number(cls.priceEgp || 0) > 0
                ? `${Number(cls.priceEgp)} ${lang === 'ar' ? 'ج.م / شهرياً' : 'EGP / mo'}`
                : (lang === 'ar' ? 'مجانية' : 'Free')}
            </span>
          </div>
        </div>
      </div>

      {/* Quick Homework & Exam Creation Strip (unified across personal & center groups) */}
      {(onCreateHomework || onCreateExam) && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: onCreateHomework && onCreateExam ? '1fr 1fr' : '1fr',
          gap: '8px',
          paddingTop: '10px',
          borderTop: `1px dashed ${cardBorder}`,
        }}>
          {onCreateHomework && (
            <button
              type="button"
              onClick={onCreateHomework}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                padding: '7px 10px',
                borderRadius: '9px',
                backgroundColor: softTint,
                border: `1px solid ${cardBorder}`,
                color: brandBlue,
                fontSize: '12px',
                fontWeight: '800',
                cursor: 'pointer',
              }}
            >
              <FileText size={13} />
              <span>
                {lang === 'ar' ? 'واجب' : 'Homework'}
                {Number(cls.homeworksCount || 0) > 0 ? ` (${cls.homeworksCount})` : ''}
              </span>
            </button>
          )}
          {onCreateExam && (
            <button
              type="button"
              onClick={onCreateExam}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                padding: '7px 10px',
                borderRadius: '9px',
                backgroundColor: isDark ? 'rgba(124, 58, 237, 0.12)' : '#F5F3FF',
                border: '1px solid rgba(124, 58, 237, 0.25)',
                color: '#7C3AED',
                fontSize: '12px',
                fontWeight: '800',
                cursor: 'pointer',
              }}
            >
              <ClipboardList size={13} />
              <span>
                {lang === 'ar' ? 'امتحان' : 'Exam'}
                {Number(cls.examsCount || 0) > 0 ? ` (${cls.examsCount})` : ''}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Join Code, QR & Roster Actions */}
      <div style={{
        paddingTop: '12px',
        borderTop: `1px solid ${cardBorder}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px',
        flexWrap: 'wrap'
      }}>
        {/* Join Code Button */}
        <button
          onClick={onCopyCode}
          title={lang === 'ar' ? 'نسخ الكود' : 'Copy Code'}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '6px 10px',
            borderRadius: '9px',
            backgroundColor: isDark ? 'var(--bg-subtle)' : '#F1F7FC',
            border: `1px solid ${cardBorder}`,
            fontSize: '12px',
            fontWeight: '800',
            fontFamily: 'monospace',
            color: headingColor,
            cursor: 'pointer',
          }}
        >
          {copiedCode === cls.joinCode ? <Check size={13} color={brandBlue} /> : <Copy size={13} />}
          <span>{cls.joinCode}</span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
          {/* QR Button */}
          <button
            onClick={onOpenQr}
            title={lang === 'ar' ? 'الباركود' : 'QR Code'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '6px 10px',
              borderRadius: '9px',
              backgroundColor: softTint,
              border: `1px solid ${cardBorder}`,
              color: brandBlue,
              fontSize: '12px',
              fontWeight: '800',
              cursor: 'pointer',
            }}
          >
            <QrCode size={14} />
            <span>QR</span>
          </button>

          {/* Roster Button */}
          <button
            onClick={onViewRoster}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '7px 13px',
              borderRadius: '9px',
              backgroundColor: brandBlue,
              color: '#FFFFFF',
              border: 'none',
              fontSize: '12px',
              fontWeight: '800',
              cursor: 'pointer',
            }}
          >
            <span>{lang === 'ar' ? 'الطلاب' : 'Roster'}</span>
            <ArrowRight size={13} style={{ transform: isRtl ? 'rotate(180deg)' : 'none' }} />
          </button>
        </div>
      </div>
    </div>
  );
};
