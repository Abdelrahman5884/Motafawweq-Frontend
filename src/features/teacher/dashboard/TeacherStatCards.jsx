import React from 'react';
import { DollarSign, Users, BookOpen, Award, ArrowUpRight } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useTheme } from '../../../context/ThemeContext';

const BADGE_STYLES = {
  positive: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    color: 'var(--success)',
    border: '1px solid rgba(16, 185, 129, 0.25)',
  },
  warning: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    color: '#D97706',
    border: '1px solid rgba(245, 158, 11, 0.28)',
  },
  neutral: {
    backgroundColor: 'var(--bg-subtle)',
    color: 'var(--text-secondary)',
    border: '1px solid var(--border-subtle)',
  },
};

export const TeacherStatCards = ({ lang, stats }) => {
  const { navigate } = useAuth();
  const { isDark } = useTheme();
  const isAr = lang === 'ar';

  const revenueEgp = Number(stats?.revenueEgp || 0);
  const confirmedPaymentsCount = Number(stats?.confirmedPaymentsCount || 0);
  const pendingPaymentsCount = Number(stats?.pendingPaymentsCount || 0);

  const totalStudents = Number(stats?.totalStudents || 0);
  const maxStudents = stats?.maxStudents ?? null;
  const activeGroupsCount = Number(stats?.activeGroupsCount || 0);

  const activeCoursesCount = Number(stats?.activeCoursesCount || 0);
  const maxCourses = stats?.maxCourses ?? null;
  const totalLessonsCount = Number(stats?.totalLessonsCount || 0);

  const pendingGradingCount = Number(stats?.pendingGradingCount || 0);
  const pendingHomeworkCount = Number(stats?.pendingHomeworkCount || 0);
  const pendingExamCount = Number(stats?.pendingExamCount || 0);

  const revenueBadge = pendingPaymentsCount > 0
    ? { label: isAr ? `${pendingPaymentsCount} مراجعة` : `${pendingPaymentsCount} pending`, type: 'warning' }
    : confirmedPaymentsCount > 0
      ? { label: isAr ? `${confirmedPaymentsCount} دفعة` : `${confirmedPaymentsCount} paid`, type: 'positive' }
      : null;

  const studentsBadge = maxStudents
    ? `${totalStudents}/${maxStudents}`
    : isAr ? `${activeGroupsCount} مجموعة` : `${activeGroupsCount} groups`;

  const coursesBadge = maxCourses
    ? `${activeCoursesCount}/${maxCourses}`
    : isAr ? `${activeCoursesCount} مقرر` : `${activeCoursesCount} courses`;

  const gradingRoute = pendingHomeworkCount === 0 && pendingExamCount > 0
    ? '/teacher/exams'
    : '/teacher/homework';

  const indicators = [
    {
      id: 'revenue',
      title: isAr ? 'الأرباح' : 'Revenue',
      value: `${revenueEgp.toLocaleString()} ${isAr ? 'ج.م' : 'EGP'}`,
      badge: revenueBadge?.label || null,
      badgeType: revenueBadge?.type || 'neutral',
      note: isAr ? 'تفاصيل المالية' : 'Financials',
      icon: DollarSign,
      route: '/teacher/financials',
    },
    {
      id: 'students',
      title: isAr ? 'الطلاب' : 'Students',
      value: totalStudents.toLocaleString(),
      badge: studentsBadge,
      badgeType: totalStudents > 0 ? 'positive' : 'neutral',
      note: isAr ? `${activeGroupsCount} مجموعة` : `${activeGroupsCount} groups`,
      icon: Users,
      route: '/teacher/students',
    },
    {
      id: 'courses',
      title: isAr ? 'الحصص' : 'Lessons',
      value: totalLessonsCount.toLocaleString(),
      badge: coursesBadge,
      badgeType: 'neutral',
      note: isAr
        ? `حضور ${Number(stats?.attendanceRate || 0)}%`
        : `${Number(stats?.attendanceRate || 0)}% attendance`,
      icon: BookOpen,
      route: '/teacher/courses',
    },
    {
      id: 'pending-grading',
      title: isAr ? 'للتصحيح' : 'To Grade',
      value: pendingGradingCount.toLocaleString(),
      badge: pendingGradingCount > 0
        ? (isAr ? 'معلق' : 'Pending')
        : (isAr ? 'مكتمل' : 'Done'),
      badgeType: pendingGradingCount > 0 ? 'warning' : 'positive',
      note: isAr
        ? `${pendingHomeworkCount} واجب · ${pendingExamCount} امتحان`
        : `${pendingHomeworkCount} HW · ${pendingExamCount} exams`,
      icon: Award,
      route: gradingRoute,
    },
  ];

  const cardBorder = isDark ? 'var(--border-subtle)' : '#C2DCF0';

  return (
    <div className="mobile-kpi-grid" style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
      gap: '12px',
    }}>
      {indicators.map((ind) => {
        const Icon = ind.icon;
        const badgeStyle = BADGE_STYLES[ind.badgeType] || BADGE_STYLES.neutral;
        return (
          <button
            key={ind.id}
            type="button"
            className="mobile-kpi-card dash-kpi-card"
            onClick={() => navigate(ind.route)}
            style={{
              backgroundColor: isDark ? 'var(--bg-surface-elevated)' : '#FFFFFF',
              border: `1px solid ${cardBorder}`,
              borderRadius: '14px',
              padding: '14px 16px',
              cursor: 'pointer',
              transition: 'border-color 0.16s ease, transform 0.16s ease',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '10px',
              textAlign: 'inherit',
              fontFamily: 'inherit',
              width: '100%',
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
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', width: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                <div style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '8px',
                  backgroundColor: isDark ? 'var(--bg-subtle)' : '#EAF4FC',
                  border: `1px solid ${cardBorder}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: isDark ? 'var(--primary)' : '#0E6BA8',
                  flexShrink: 0,
                }}>
                  <Icon size={15} />
                </div>
                <span style={{ fontSize: '13px', fontWeight: '800', color: isDark ? 'var(--text-primary)' : '#06254E' }}>
                  {ind.title}
                </span>
              </div>

              {ind.badge && (
                <span className="dash-kpi-badge" style={{
                  fontSize: '10.5px',
                  fontWeight: '700',
                  padding: '2px 7px',
                  borderRadius: '6px',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  ...badgeStyle,
                }}>
                  {ind.badge}
                </span>
              )}
            </div>

            <div className="dash-kpi-val" style={{
              fontSize: '24px',
              fontWeight: '900',
              color: isDark ? 'var(--text-primary)' : '#06254E',
              fontFamily: 'var(--font-heading), var(--font-arabic)',
              letterSpacing: '-0.02em',
              lineHeight: 1.1,
            }}>
              {ind.value}
            </div>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              width: '100%',
              fontSize: '11.5px',
              paddingTop: '8px',
              borderTop: `1px solid ${isDark ? 'var(--border-subtle)' : '#E3F0FA'}`,
              color: 'var(--text-muted)',
            }}>
              <span className="dash-kpi-note" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {ind.note}
              </span>
              <ArrowUpRight size={14} color={isDark ? 'var(--primary)' : '#0E6BA8'} style={{ flexShrink: 0 }} />
            </div>
          </button>
        );
      })}
    </div>
  );
};
