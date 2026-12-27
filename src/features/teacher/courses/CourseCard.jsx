import React from 'react';
import {
  Layers,
  PlayCircle,
  Edit3,
  Trash2,
  ChevronDown,
  ChevronUp,
  Users,
  Clock,
} from 'lucide-react';
import { COURSE_STATUS_META } from './courseConstants';

export const CourseCard = ({
  course,
  isAr,
  isDark,
  isExpanded,
  onToggleDescription,
  onEdit,
  onDelete,
  onOpenWorkspace,
  onOpenStudio,
  onOpenRequests,
}) => {
  const statusMeta = COURSE_STATUS_META[course.status] || COURSE_STATUS_META.published;
  const title = isAr ? course.titleAr : (course.titleEn || course.titleAr);
  const subject = isAr ? course.subjectAr : (course.subjectEn || course.subjectAr);
  const description = isAr ? course.descriptionAr : (course.descriptionEn || course.descriptionAr);
  const isLongDescription = Boolean(description && description.trim().length > 110);
  const isFree = Number(course.priceEgp) === 0;

  const cardBorder = isDark ? 'var(--border-subtle)' : '#C2DCF0';
  const headingColor = isDark ? 'var(--text-primary)' : '#06254E';

  return (
    <div
      style={{
        backgroundColor: isDark ? 'var(--bg-surface-elevated)' : '#FFFFFF',
        border: `1px solid ${cardBorder}`,
        borderRadius: '14px',
        padding: '18px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transition: 'border-color 0.16s ease, transform 0.16s ease',
        position: 'relative',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = isDark ? 'var(--primary)' : '#0E6BA8';
        e.currentTarget.style.transform = 'translateY(-1px)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = cardBorder;
        e.currentTarget.style.transform = 'none';
      }}
    >
      <div>
        {/* Header Tags + Price + Edit/Delete */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px',
          marginBottom: '14px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {subject && (
              <span style={{
                fontSize: '11px',
                fontWeight: '800',
                padding: '3px 8px',
                borderRadius: '6px',
                backgroundColor: 'rgba(0, 102, 204, 0.1)',
                color: 'var(--primary)',
                border: '1px solid rgba(0, 102, 204, 0.2)',
              }}>
                {subject}
              </span>
            )}

            <span style={{
              fontSize: '11px',
              fontWeight: '700',
              padding: '3px 8px',
              borderRadius: '6px',
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-subtle)',
            }}>
              {course.gradeAr}
            </span>

            <span style={{
              fontSize: '10.5px',
              fontWeight: '800',
              padding: '3px 7px',
              borderRadius: '6px',
              backgroundColor: statusMeta.bg,
              color: statusMeta.color,
              border: `1px solid ${statusMeta.border}`,
            }}>
              {isAr ? statusMeta.labelAr : statusMeta.labelEn}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span style={{
              fontSize: '11.5px',
              fontWeight: '800',
              padding: '3px 9px',
              borderRadius: '6px',
              backgroundColor: isFree
                ? (isDark ? 'rgba(16, 185, 129, 0.22)' : '#D1FAE5')
                : (isDark ? 'rgba(16, 185, 129, 0.12)' : '#ECFDF5'),
              color: isFree ? (isDark ? '#34D399' : '#047857') : 'var(--success)',
              border: `1px solid ${isFree
                ? (isDark ? 'rgba(16, 185, 129, 0.5)' : '#6EE7B7')
                : (isDark ? 'rgba(16, 185, 129, 0.25)' : '#A7F3D0')}`,
            }}>
              {isFree
                ? (isAr ? 'مجاني' : 'Free')
                : `${Number(course.priceEgp).toLocaleString()} ${isAr ? 'ج.م / شهر' : 'EGP/mo'}`}
            </span>

            <button
              type="button"
              onClick={() => onEdit(course)}
              title={isAr ? 'تعديل بيانات الكورس' : 'Edit Course'}
              aria-label={isAr ? 'تعديل بيانات الكورس' : 'Edit Course'}
              style={{
                padding: '5px 6px',
                borderRadius: '6px',
                backgroundColor: 'transparent',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = 'var(--primary)';
                e.currentTarget.style.borderColor = 'var(--primary)';
                e.currentTarget.style.backgroundColor = isDark ? 'rgba(0, 102, 204, 0.15)' : 'rgba(0, 102, 204, 0.08)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = 'var(--text-muted)';
                e.currentTarget.style.borderColor = 'var(--border-subtle)';
                e.currentTarget.style.backgroundColor = 'transparent';
              }}
            >
              <Edit3 size={13} />
            </button>

            <button
              type="button"
              onClick={() => onDelete(course)}
              title={isAr ? 'حذف الكورس' : 'Delete Course'}
              aria-label={isAr ? 'حذف الكورس' : 'Delete Course'}
              style={{
                padding: '5px 6px',
                borderRadius: '6px',
                backgroundColor: 'transparent',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#EF4444';
                e.currentTarget.style.borderColor = '#FCA5A5';
                e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.08)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = 'var(--text-muted)';
                e.currentTarget.style.borderColor = 'var(--border-subtle)';
                e.currentTarget.style.backgroundColor = 'transparent';
              }}
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>

        {/* Title */}
        <h2 style={{
          fontSize: '15.5px',
          fontWeight: '900',
          color: headingColor,
          margin: '0 0 8px',
          lineHeight: 1.4,
          fontFamily: 'var(--font-heading), var(--font-arabic)',
        }}>
          {title}
        </h2>

        {/* Description (only when present) */}
        {description && (
          <div
            onClick={isLongDescription ? () => onToggleDescription(course.id) : undefined}
            style={{
              margin: '0 0 14px',
              padding: isExpanded ? '8px 10px' : '2px 0',
              borderRadius: '8px',
              backgroundColor: isExpanded ? (isDark ? 'var(--bg-subtle)' : '#F5FAFE') : 'transparent',
              border: isExpanded ? `1px dashed ${cardBorder}` : '1px solid transparent',
              cursor: isLongDescription ? 'pointer' : 'default',
            }}
          >
            <p style={{
              fontSize: '12px',
              color: isExpanded ? headingColor : 'var(--text-secondary)',
              margin: 0,
              lineHeight: 1.55,
              ...(!isExpanded && isLongDescription ? {
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              } : {}),
              wordBreak: 'break-word',
            }}>
              {description}
            </p>

            {isLongDescription && (
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '11px',
                fontWeight: '800',
                color: isDark ? 'var(--primary)' : '#0E6BA8',
                marginTop: '4px',
              }}>
                {isExpanded ? (
                  <>
                    <ChevronUp size={12} />
                    <span>{isAr ? 'أقل' : 'Less'}</span>
                  </>
                ) : (
                  <>
                    <ChevronDown size={12} />
                    <span>{isAr ? 'المزيد' : 'More'}</span>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* Linked Groups & Pending Enrollment Requests Chips */}
        {((course.linkedGroups && course.linkedGroups.length > 0) || course.pendingRequestsCount > 0) && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '14px' }}>
            {(course.linkedGroups || []).map((grp) => (
              <span
                key={grp.id}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '11px',
                  fontWeight: '700',
                  padding: '3px 8px',
                  borderRadius: '7px',
                  backgroundColor: isDark ? 'rgba(21, 136, 199, 0.16)' : 'rgba(21, 136, 199, 0.08)',
                  color: 'var(--primary)',
                  border: '1px solid rgba(21, 136, 199, 0.22)',
                }}
              >
                <Users size={11} />
                <span>{isAr ? grp.nameAr : grp.nameEn || grp.nameAr}</span>
              </span>
            ))}

            {course.pendingRequestsCount > 0 && (
              <button
                type="button"
                onClick={() => onOpenRequests?.(course)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '11px',
                  fontWeight: '800',
                  padding: '3px 9px',
                  borderRadius: '7px',
                  backgroundColor: 'rgba(245, 158, 11, 0.14)',
                  color: '#B45309',
                  border: '1px solid rgba(245, 158, 11, 0.35)',
                  cursor: 'pointer',
                }}
              >
                <Clock size={11} />
                <span>
                  {isAr
                    ? `${course.pendingRequestsCount} طلب تسجيل`
                    : `${course.pendingRequestsCount} pending`}
                </span>
              </button>
            )}
          </div>
        )}
      </div>

      <div>
        {/* Real Stats Bar */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '8px',
          padding: '9px 8px',
          borderRadius: '10px',
          backgroundColor: isDark ? 'var(--bg-subtle)' : '#F1F7FC',
          border: `1px solid ${cardBorder}`,
          marginBottom: '12px',
          textAlign: 'center',
        }}>
          <div>
            <div style={{
              fontSize: '14px',
              fontWeight: '900',
              color: headingColor,
              fontFamily: 'var(--font-heading)',
            }}>
              {course.studentsCount.toLocaleString()}
            </div>
            <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginTop: '1px' }}>
              {isAr ? 'طالب' : 'Students'}
            </div>
          </div>

          <div>
            <div style={{
              fontSize: '14px',
              fontWeight: '900',
              color: headingColor,
              fontFamily: 'var(--font-heading)',
            }}>
              {course.lessonsCount.toLocaleString()}
            </div>
            <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginTop: '1px' }}>
              {isAr ? 'حصة' : 'Lessons'}
            </div>
          </div>

          <div>
            <div style={{
              fontSize: '14px',
              fontWeight: '900',
              color: headingColor,
              fontFamily: 'var(--font-heading)',
            }}>
              {(() => {
                const raw = String(course.hoursTotal || '').trim();
                if (isAr || !raw) return raw || (isAr ? '0 س' : '0h');
                const minMatch = raw.match(/^([\d.]+)\s*(?:دقيقة|دقائق)/);
                if (minMatch) return `${minMatch[1]}m`;
                const hrMatch = raw.match(/^([\d.]+)\s*(?:ساعة|ساعات)/);
                if (hrMatch) return `${hrMatch[1]}h`;
                return raw;
              })()}
            </div>
            <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginTop: '1px' }}>
              {isAr ? 'المدة' : 'Duration'}
            </div>
          </div>
        </div>

        {/* Connected Action Buttons */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <button
            type="button"
            onClick={() => onOpenWorkspace(course.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '8px 10px',
              borderRadius: '8px',
              backgroundColor: isDark ? 'rgba(21, 136, 199, 0.14)' : '#EAF4FC',
              border: `1px solid ${isDark ? 'rgba(21, 136, 199, 0.3)' : '#8CC5E8'}`,
              color: isDark ? 'var(--primary)' : '#0E6BA8',
              fontSize: '12px',
              fontWeight: '800',
              cursor: 'pointer',
            }}
          >
            <Layers size={13} />
            <span>{isAr ? 'الحصص' : 'Lessons'}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenStudio(course.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '8px 10px',
              borderRadius: '8px',
              backgroundColor: isDark ? 'var(--bg-subtle)' : '#0E6BA8',
              border: `1px solid ${isDark ? 'var(--border-subtle)' : '#0E6BA8'}`,
              color: isDark ? 'var(--text-primary)' : '#FFFFFF',
              fontSize: '12px',
              fontWeight: '700',
              cursor: 'pointer',
            }}
          >
            <PlayCircle size={13} />
            <span>{isAr ? 'حصة جديدة' : 'Add Lesson'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
