import React from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Radio } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useStudentNotifications } from '../../hooks/useStudentNotifications';
import { useTeacherNotifications } from '../../hooks/useTeacherNotifications';
import { useCenterNotifications } from '../../hooks/useCenterNotifications';
import { useAdminNotifications } from '../../hooks/useAdminNotifications';
import { useParentNotifications } from '../../hooks/useParentNotifications';
import { getNotificationVisual, cleanNotificationText } from '../../constants/studentNotificationsMeta';
import { getTeacherNotificationVisual } from '../../constants/teacherNotificationsMeta';
import { getCenterNotificationVisual } from '../../constants/centerNotificationsMeta';
import { getAdminNotificationVisual } from '../../constants/adminNotificationsMeta';
import { getParentNotificationVisual } from '../../constants/parentNotificationsMeta';

/**
 * Global Realtime Floating Toast Notification Stack.
 * Automatically renders instant push notifications for the active Student, Teacher, Center, Parent, or Super Admin session.
 */
export const LiveNotificationToasts = () => {
  const navigate = useNavigate();
  const { isAuthenticated, isVerifiedAdmin, currentRole } = useAuth();
  const { lang, isRtl } = useLanguage();
  const isAr = lang === 'ar';

  const student = useStudentNotifications();
  const teacher = useTeacherNotifications();
  const center = useCenterNotifications();
  const admin = useAdminNotifications();
  const parent = useParentNotifications();

  if (!isAuthenticated) return null;

  let active = null;
  let resolveVisual = getNotificationVisual;
  let fallbackUrl = '/student/notifications';

  if (currentRole === 'student' && student.isEnabled) {
    active = student;
    resolveVisual = getNotificationVisual;
    fallbackUrl = '/student/notifications';
  } else if (currentRole === 'teacher' && teacher.isEnabled) {
    active = teacher;
    resolveVisual = getTeacherNotificationVisual;
    fallbackUrl = '/teacher/notifications';
  } else if (currentRole === 'center' && center.isEnabled) {
    active = center;
    resolveVisual = getCenterNotificationVisual;
    fallbackUrl = '/center/notifications';
  } else if (currentRole === 'parent' && parent.isEnabled) {
    active = parent;
    resolveVisual = getParentNotificationVisual;
    fallbackUrl = '/parent/notifications';
  } else if (currentRole === 'admin' && isVerifiedAdmin && admin.isEnabled) {
    active = admin;
    resolveVisual = getAdminNotificationVisual;
    fallbackUrl = '/admin/notifications';
  }

  const toasts = active?.liveToasts || [];
  if (!active || toasts.length === 0) return null;

  const handleOpen = (item) => {
    if (!item.isRead) {
      active.markRead(item.id);
    }
    active.dismissToast(item.id);
    if (item.actionUrl && item.actionUrl.startsWith('/')) {
      navigate(item.actionUrl);
    } else {
      navigate(fallbackUrl);
    }
  };

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      style={{
        position: 'fixed',
        top: '74px',
        [isRtl ? 'left' : 'right']: '18px',
        zIndex: 1450,
        width: '368px',
        maxWidth: 'calc(100vw - 28px)',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        pointerEvents: 'none',
        direction: isRtl ? 'rtl' : 'ltr',
        fontFamily: isRtl
          ? 'var(--font-arabic), "Cairo", system-ui, sans-serif'
          : 'var(--font-heading), "Outfit", sans-serif',
      }}
    >
      {toasts.map((item) => {
        const visual = resolveVisual(item);
        const Icon = visual.icon || visual.Icon;
        const isUrgent = item.priority === 'urgent';
        const displayTitle = cleanNotificationText(isAr ? item.titleAr : item.titleEn || item.titleAr);
        const displayBody = cleanNotificationText(isAr ? item.bodyAr : item.bodyEn || item.bodyAr);

        return (
          <div
            key={item.id}
            role="status"
            onClick={() => handleOpen(item)}
            style={{
              pointerEvents: 'auto',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '11px',
              padding: '13px 14px',
              borderRadius: '14px',
              backgroundColor: 'var(--bg-surface)',
              border: isUrgent
                ? '1.5px solid rgba(220, 38, 38, 0.55)'
                : '1.5px solid rgba(21, 136, 199, 0.42)',
              boxShadow: '0 14px 36px rgba(15, 23, 42, 0.22)',
              cursor: 'pointer',
              backdropFilter: 'blur(12px)',
              transition: 'transform 0.16s ease, opacity 0.16s ease',
            }}
          >
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '11px',
                backgroundColor: visual.softBg,
                color: visual.color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                marginTop: '1px',
              }}
            >
              <Icon size={18} />
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  marginBottom: '3px',
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '10.5px',
                    fontWeight: '800',
                    padding: '1px 7px',
                    borderRadius: '999px',
                    backgroundColor: isUrgent
                      ? 'rgba(220, 38, 38, 0.14)'
                      : 'rgba(16, 185, 129, 0.14)',
                    color: isUrgent ? '#DC2626' : '#059669',
                  }}
                >
                  <Radio size={10} />
                  {isUrgent ? (isAr ? 'تنبيه عاجل' : 'Urgent') : isAr ? 'مباشر الآن' : 'Live Now'}
                </span>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    active.dismissToast(item.id);
                  }}
                  aria-label={isAr ? 'إغلاق التنبيه' : 'Dismiss alert'}
                  style={{
                    width: '22px',
                    height: '22px',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: 'transparent',
                    color: 'var(--text-muted)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <X size={14} />
                </button>
              </div>

              <div
                style={{
                  fontSize: '13.5px',
                  fontWeight: '800',
                  color: 'var(--text-primary)',
                  marginBottom: '2px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {displayTitle}
              </div>

              <p
                style={{
                  margin: 0,
                  fontSize: '12px',
                  lineHeight: 1.5,
                  color: 'var(--text-secondary)',
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
              >
                {displayBody}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default LiveNotificationToasts;
