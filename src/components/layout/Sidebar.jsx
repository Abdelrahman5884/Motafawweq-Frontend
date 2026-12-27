import React from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuth, ROLES } from '../../context/AuthContext';
import { useStudentActivity } from '../../context/StudentActivityContext';
import { useStudentNotifications } from '../../hooks/useStudentNotifications';
import { useTeacherNotifications } from '../../hooks/useTeacherNotifications';
import { useCenterNotifications } from '../../hooks/useCenterNotifications';
import { useAdminNotifications } from '../../hooks/useAdminNotifications';
import { useParentNotifications } from '../../hooks/useParentNotifications';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { Avatar } from '../common/Avatar';
import { triggerStudentPageGuide } from '../../utils/studentTour';
import {
  LayoutDashboard,
  Calendar,
  Mic,
  Users,
  BookOpen,
  DollarSign,
  Building2,
  Compass,
  ChevronRight,
  ChevronLeft,
  Award,
  X,
  Layers,
  Trophy,
  FileText,
  CreditCard,
  BookMarked,
  ClipboardList,
  Medal,
  Sparkles,
  PlayCircle,
  FolderCheck,
  Flame,
  Settings,
  Megaphone,
  Bell,
  Lock,
  LogOut
} from 'lucide-react';
import {
  hasStudentFeatureAccess,
  getStudentFeatureGate,
  STUDENT_PLANS
} from '../../constants/studentPlanFeatures';
import {
  hasTeacherFeatureAccess,
  getTeacherFeatureGate,
  TEACHER_PLANS
} from '../../constants/teacherPlanFeatures';
import { CENTER_PLANS, normalizeCenterPlanTier } from '../../constants/centerPlanFeatures';

export const Sidebar = ({ mobileSidebarOpen, onClose, isCollapsed, onToggleCollapse }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentRole, currentUser, isAuthenticated, logout, studentPlanTier, teacherPlanTier, centerPlanTier } = useAuth();
  const effectiveCollapsed = Boolean(isCollapsed && !mobileSidebarOpen);
  const activeCenterPlan = CENTER_PLANS[normalizeCenterPlanTier(centerPlanTier)] || CENTER_PLANS.free;
  const { streakDays: liveStreakDays, hydrated: activityHydrated } = useStudentActivity();
  const { unreadCount: unreadNotificationsCount } = useStudentNotifications();
  const { unreadCount: unreadTeacherNotificationsCount } = useTeacherNotifications();
  const { unreadCount: unreadCenterNotificationsCount } = useCenterNotifications();
  const { unreadCount: unreadAdminNotificationsCount } = useAdminNotifications();
  const { unreadCount: unreadParentNotificationsCount } = useParentNotifications();
  const { lang, isRtl } = useLanguage();
  const { isDark } = useTheme();
  const sidebarStreakDays = activityHydrated
    ? Math.max(0, Number(liveStreakDays ?? 0))
    : Math.max(0, Number(currentUser?.streakDays || 0));

  // Effective role derived from path or current user role
  const effectiveRole = location.pathname.startsWith('/center')
    ? 'center'
    : location.pathname.startsWith('/teacher')
    ? 'teacher'
    : location.pathname.startsWith('/student')
    ? 'student'
    : location.pathname.startsWith('/parent')
    ? 'parent'
    : location.pathname.startsWith('/admin')
    ? 'admin'
    : currentRole;

  const profileSettingsPath =
    effectiveRole === 'student'
      ? '/student/settings'
      : effectiveRole === 'teacher'
      ? '/teacher/settings'
      : effectiveRole === 'center'
      ? '/center/settings'
      : '#';

  const sidebarProfileName =
    effectiveRole === 'center'
      ? lang === 'ar'
        ? currentUser?.centerNameAr || currentUser?.center || 'السنتر التعليمي'
        : currentUser?.centerNameEn || currentUser?.center || 'Educational Center'
      : lang === 'ar'
      ? currentUser?.nameAr || currentUser?.name || ''
      : currentUser?.nameEn || currentUser?.name || '';

  const roleFallbackEn = ROLES[effectiveRole]?.roleLabel || 'Student';
  const roleFallbackAr = ROLES[effectiveRole]?.roleLabelAr || 'طالب';
  const safeRoleEn =
    currentUser?.roleLabel && !/[\u0600-\u06FF]/.test(currentUser.roleLabel)
      ? currentUser.roleLabel
      : roleFallbackEn;

  const sidebarProfileSubtitle =
    effectiveRole === 'center' && currentUser?.name && currentUser.name !== sidebarProfileName
      ? lang === 'ar'
        ? `إدارة: ${currentUser.name}`
        : `Manager: ${currentUser.name}`
      : lang === 'ar'
      ? currentUser?.roleLabelAr || roleFallbackAr
      : safeRoleEn;

  // Role accent color strictly adhering to platform palette (#1588C7)
  const roleAccent = {
    teacher: '#1588C7',
    student: '#1588C7',
    parent: '#1588C7',
    center: '#1588C7',
    admin: '#1588C7',
  };
  const accent = roleAccent[effectiveRole] || '#1588C7';

  const getMenuItems = () => {
    switch (effectiveRole) {
      case 'teacher':
        return [
          {
            group: lang === 'ar' ? 'التدريس والمقررات' : 'Teaching & Curriculum',
            items: [
              { id: 'dashboard', path: '/teacher/dashboard', label: lang === 'ar' ? 'لوحة التحكم' : 'Dashboard', icon: LayoutDashboard },
              { id: 'teacher-courses', path: '/teacher/courses', label: lang === 'ar' ? 'المقررات والمناهج' : 'Courses & Curriculum', icon: BookOpen },
              { id: 'recording-studio', path: '/teacher/studio', label: lang === 'ar' ? 'استوديو التسجيل' : 'Recording Studio', icon: Mic, badge: teacherPlanTier !== 'free' ? 'AI' : null },
              { id: 'lesson-workspace', path: '/teacher/workspace', label: lang === 'ar' ? 'خريطة الحصة' : 'Lesson Workspace', icon: BookMarked },
              { id: 'teacher-exams', path: '/teacher/exams', label: lang === 'ar' ? 'بنك الأسئلة والامتحانات' : 'Question Bank & Exams', icon: ClipboardList, featureKey: 'exams' },
              { id: 'teacher-homework', path: '/teacher/homework', label: lang === 'ar' ? 'تصحيح الواجبات' : 'Homework & Grading', icon: FileText, featureKey: 'homework' },
            ]
          },
          {
            group: lang === 'ar' ? 'الطلاب والمجموعات والتقييم' : 'Students, Groups & Awards',
            items: [
              { id: 'classes', path: '/teacher/classes', label: lang === 'ar' ? 'المجموعات الدراسية' : 'Study Groups', icon: Building2 },
              { id: 'students', path: '/teacher/students', label: lang === 'ar' ? 'سجل الطلاب' : 'Student Roster', icon: Users },
              { id: 'teacher-schedule', path: '/teacher/schedule', label: lang === 'ar' ? 'جدول المواعيد والقاعات' : 'Weekly Schedule', icon: Calendar, featureKey: 'schedule' },
              { id: 'teacher-league', path: '/teacher/league', label: lang === 'ar' ? 'دوري الكورس والتحدي' : 'Course League', icon: Trophy, featureKey: 'leagues' },
              { id: 'teacher-certificates', path: '/teacher/certificates', label: lang === 'ar' ? 'الشهادات المعتمدة' : 'Certificates', icon: Award, featureKey: 'certificates' },
            ]
          },
          {
            group: lang === 'ar' ? 'المالية والحساب' : 'Finance & Account',
            items: [
              { id: 'financials', path: '/teacher/financials', label: lang === 'ar' ? 'الأرباح والمحفظة' : 'Earnings & Payouts', icon: DollarSign, featureKey: 'financials' },
              { id: 'teacher-billing', path: '/teacher/billing', label: lang === 'ar' ? 'الاشتراكات وباقات المعلم' : 'Plans & Billing', icon: CreditCard },
              {
                id: 'teacher-notifications',
                path: '/teacher/notifications',
                label: lang === 'ar' ? 'الإشعارات' : 'Notifications',
                icon: Bell,
                badge: unreadTeacherNotificationsCount > 0
                  ? (unreadTeacherNotificationsCount > 99 ? '99+' : String(unreadTeacherNotificationsCount))
                  : null
              },
              { id: 'teacher-settings', path: '/teacher/settings', label: lang === 'ar' ? 'إعدادات المعلم' : 'Teacher Settings', icon: Settings },
            ]
          }
        ];
      case 'student':
        return [
          {
            group: lang === 'ar' ? 'الدراسة' : 'Study',
            items: [
              { id: 'student-dashboard', path: '/student/dashboard', label: lang === 'ar' ? 'الرئيسية' : 'Home', icon: LayoutDashboard },
              { id: 'courses', path: '/student/courses', label: lang === 'ar' ? 'المقررات' : 'Courses', icon: BookOpen },
              { id: 'my-lessons', path: '/student/lesson', label: lang === 'ar' ? 'حصصي' : 'My Lessons', icon: PlayCircle },
              { id: 'take-exam', path: '/student/exam', label: lang === 'ar' ? 'الاختبارات' : 'Exams', icon: ClipboardList },
              { id: 'homework', path: '/student/homework', label: lang === 'ar' ? 'الواجبات' : 'Homework', icon: FileText },
              { id: 'student-groups', path: '/student/groups', label: lang === 'ar' ? 'المجموعات' : 'Groups', icon: Building2 },
              { id: 'student-schedule', path: '/student/schedule', label: lang === 'ar' ? 'الجدول' : 'Schedule', icon: Calendar },
              { id: 'league', path: '/student/league', label: lang === 'ar' ? 'الدوري' : 'League', icon: Trophy, featureKey: 'league' },
            ]
          },
          {
            group: lang === 'ar' ? 'الأدوات والحساب' : 'Tools & Account',
            items: [
              { id: 'smart-lecture', path: '/student/smart-lecture', label: lang === 'ar' ? 'تحويل محاضرة' : 'AI Lecture', icon: Mic, badge: 'AI', featureKey: 'smart-lecture' },
              { id: 'converted-lectures', path: '/student/converted-lectures', label: lang === 'ar' ? 'محاضراتي' : 'My Lectures', icon: FolderCheck, featureKey: 'converted-lectures' },
              { id: 'gamification', path: '/student/gamification', label: lang === 'ar' ? 'الإنجازات' : 'Achievements', icon: Medal, featureKey: 'gamification' },
              { id: 'certificates', path: '/student/certificates', label: lang === 'ar' ? 'الشهادات' : 'Certificates', icon: Award, featureKey: 'certificates' },
              { id: 'billing', path: '/student/billing', label: lang === 'ar' ? 'الاشتراك' : 'Plan', icon: CreditCard },
              {
                id: 'student-notifications',
                path: '/student/notifications',
                label: lang === 'ar' ? 'الإشعارات' : 'Notifications',
                icon: Bell,
                badge: unreadNotificationsCount > 0 ? (unreadNotificationsCount > 99 ? '99+' : String(unreadNotificationsCount)) : null
              },
              { id: 'student-settings', path: '/student/settings', label: lang === 'ar' ? 'الإعدادات' : 'Settings', icon: Settings },
            ]
          }
        ];
      case 'parent':
        return [
          { id: 'parent-portal', path: '/parent/dashboard?tab=overview', label: lang === 'ar' ? 'متابعة الأبناء' : 'Children Overview', icon: Users },
          { id: 'parent-courses', path: '/parent/dashboard?tab=courses', label: lang === 'ar' ? 'المقررات والدروس' : 'Enrolled Courses', icon: BookOpen },
          { id: 'parent-attendance', path: '/parent/dashboard?tab=attendance', label: lang === 'ar' ? 'سجل حضور السنتر' : 'Center Attendance', icon: Calendar },
          { id: 'parent-exams', path: '/parent/dashboard?tab=exams', label: lang === 'ar' ? 'الدرجات والامتحانات' : 'Exam Scorecards', icon: Award },
          { id: 'parent-homework', path: '/parent/dashboard?tab=homework', label: lang === 'ar' ? 'الواجبات والتسليمات' : 'Homework Tracker', icon: FileText },
          { id: 'parent-financials', path: '/parent/dashboard?tab=financials', label: lang === 'ar' ? 'المصروفات والاشتراكات' : 'Tuition & Fees', icon: CreditCard },
          {
            id: 'parent-notifications',
            path: '/parent/notifications',
            label: lang === 'ar' ? 'الإشعارات والتنبيهات' : 'Notifications',
            icon: Bell,
            badge: unreadParentNotificationsCount > 0
              ? (unreadParentNotificationsCount > 99 ? '99+' : String(unreadParentNotificationsCount))
              : null
          },
          { id: 'parent-settings', path: '/parent/dashboard?tab=settings', label: lang === 'ar' ? 'الإعدادات والملف الشخصي' : 'Settings', icon: Settings },
        ];
      case 'center':
        return [
          {
            group: lang === 'ar' ? 'التشغيل اليومي' : 'Operations',
            items: [
              { id: 'center-portal', path: '/center/dashboard', label: lang === 'ar' ? 'لوحة التحكم' : 'Dashboard', icon: Building2 },
              { id: 'center-groups', path: '/center/groups', label: lang === 'ar' ? 'المجموعات' : 'Cohorts', icon: Users },
              { id: 'center-exams', path: '/center/exams', label: lang === 'ar' ? 'الامتحانات والنتائج' : 'Exams & Results', icon: ClipboardList },
              { id: 'center-homework', path: '/center/homework', label: lang === 'ar' ? 'الواجبات والتصحيح' : 'Homework & Grading', icon: FileText },
              { id: 'center-halls', path: '/center/halls', label: lang === 'ar' ? 'القاعات والجدول' : 'Halls & Schedule', icon: Calendar },
            ]
          },
          {
            group: lang === 'ar' ? 'الإدارة' : 'Management',
            items: [
              { id: 'center-operations', path: '/center/operations', label: lang === 'ar' ? 'الفروع والمعلمون' : 'Branches & Faculty', icon: Layers },
              { id: 'center-billing', path: '/center/billing', label: lang === 'ar' ? 'الباقات والاشتراك' : 'Plans & Billing', icon: CreditCard, badge: lang === 'ar' ? activeCenterPlan.shortAr : activeCenterPlan.shortEn },
              {
                id: 'center-notifications',
                path: '/center/notifications',
                label: lang === 'ar' ? 'الإشعارات' : 'Notifications',
                icon: Bell,
                badge: unreadCenterNotificationsCount > 0
                  ? (unreadCenterNotificationsCount > 99 ? '99+' : String(unreadCenterNotificationsCount))
                  : null
              },
              { id: 'center-settings', path: '/center/settings', label: lang === 'ar' ? 'الإعدادات' : 'Settings', icon: Settings },
            ]
          }
        ];
      case 'admin':
        return [
          { id: 'admin-overview', path: '/admin/dashboard?tab=overview', label: lang === 'ar' ? 'الرئيسية' : 'Overview', icon: LayoutDashboard },
          { id: 'admin-champions', path: '/admin/dashboard?tab=champions', label: lang === 'ar' ? 'الأبطال والدوري' : 'Champions', icon: Trophy, badge: lang === 'ar' ? 'مميز' : 'Cups' },
          { id: 'admin-users', path: '/admin/dashboard?tab=users', label: lang === 'ar' ? 'المستخدمون' : 'Users', icon: Users },
          { id: 'admin-courses', path: '/admin/dashboard?tab=courses', label: lang === 'ar' ? 'المقررات' : 'Courses', icon: BookOpen },
          { id: 'admin-financials', path: '/admin/dashboard?tab=financials', label: lang === 'ar' ? 'الماليات' : 'Financials', icon: DollarSign },
          { id: 'admin-announcements', path: '/admin/dashboard?tab=announcements', label: lang === 'ar' ? 'الإعلانات' : 'Announcements', icon: Megaphone },
          {
            id: 'admin-notifications',
            path: '/admin/notifications',
            label: lang === 'ar' ? 'الإشعارات والمنبه' : 'Notifications & Alarm',
            icon: Bell,
            badge: unreadAdminNotificationsCount > 0
              ? (unreadAdminNotificationsCount > 99 ? '99+' : String(unreadAdminNotificationsCount))
              : null
          },
          { id: 'admin-system', path: '/admin/dashboard?tab=system', label: lang === 'ar' ? 'الإعدادات' : 'Settings', icon: Settings },
        ];
      default:
        return [];
    }
  };

  const menuItems = getMenuItems();
  const isGrouped = Array.isArray(menuItems) && menuItems[0]?.group;

  const handleLinkClick = () => {
    if (onClose) onClose();
  };

  const currentWidth = effectiveCollapsed ? '76px' : '260px';

  const renderNavItem = (item) => {
    const ItemIcon = item.icon;
    const currentFullPath = location.pathname + (location.search || '');
    const isActive = item.path.includes('?')
      ? (currentFullPath === item.path || (location.pathname === item.path.split('?')[0] && !location.search && item.path.endsWith('?tab=overview')))
      : (location.pathname === item.path || (item.path === '/center/groups' && location.pathname.startsWith('/center/groups/')));

    const isStudentLocked =
      effectiveRole === 'student' &&
      Boolean(item.featureKey) &&
      !hasStudentFeatureAccess(studentPlanTier, item.featureKey);
    const isTeacherLocked =
      effectiveRole === 'teacher' &&
      Boolean(item.featureKey) &&
      !hasTeacherFeatureAccess(teacherPlanTier, item.featureKey);
    const isLocked = isStudentLocked || isTeacherLocked;
    const gate = isStudentLocked
      ? getStudentFeatureGate(item.featureKey)
      : isTeacherLocked
      ? getTeacherFeatureGate(item.featureKey)
      : null;
    const requiredPlan = gate
      ? (isTeacherLocked ? TEACHER_PLANS[gate.requiredTier] : STUDENT_PLANS[gate.requiredTier])
      : null;

    return (
      <div key={item.id} className="sidebar-item-wrapper">
        <Link
          to={item.path}
          onClick={handleLinkClick}
          className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
          title={
            isLocked && requiredPlan
              ? (lang === 'ar'
                ? `مقفول — يتطلب ${requiredPlan.nameAr}`
                : `Locked — Requires ${requiredPlan.nameEn}`)
              : undefined
          }
          style={{
            color: isActive ? accent : undefined,
            opacity: isLocked && !isActive ? 0.72 : 1,
          }}
        >
          <span style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}>
            <ItemIcon
              size={18}
              style={{ flexShrink: 0 }}
            />
            {effectiveCollapsed && isLocked && (
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: '-5px',
                  insetInlineEnd: '-6px',
                  width: '14px',
                  height: '14px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-medium)',
                  color: 'var(--warning, #D97706)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Lock size={8} />
              </span>
            )}
          </span>
          {!effectiveCollapsed && (
            <span style={{
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              flex: 1
            }}>
              {item.label}
            </span>
          )}
          {!effectiveCollapsed && isLocked && requiredPlan && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
                padding: '2px 6px',
                borderRadius: '999px',
                fontSize: '9.5px',
                fontWeight: '800',
                backgroundColor: requiredPlan.tier === 'pro'
                  ? 'rgba(21, 136, 199, 0.14)'
                  : 'rgba(245, 158, 11, 0.14)',
                color: requiredPlan.tier === 'pro'
                  ? 'var(--primary)'
                  : 'var(--warning, #D97706)',
                border: `1px solid ${
                  requiredPlan.tier === 'pro'
                    ? 'rgba(21, 136, 199, 0.28)'
                    : 'rgba(245, 158, 11, 0.3)'
                }`,
                flexShrink: 0,
              }}
            >
              <Lock size={10} />
              <span>{lang === 'ar' ? requiredPlan.shortAr : requiredPlan.shortEn}</span>
            </span>
          )}
          {!effectiveCollapsed && !isLocked && item.badge && (
            <span
              className="sidebar-badge-ai"
            >
              {item.badge}
            </span>
          )}
        </Link>

        {/* High-Performance Floating Tooltip in Collapsed Mode */}
        {effectiveCollapsed && (
          <div className="sidebar-tooltip">
            <span>{item.label}</span>
            {isLocked && requiredPlan ? (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  fontSize: '9px',
                  fontWeight: '800',
                  padding: '1px 6px',
                  borderRadius: '99px',
                  backgroundColor: 'rgba(245, 158, 11, 0.18)',
                  color: '#F59E0B',
                }}
              >
                <Lock size={9} />
                <span>{lang === 'ar' ? requiredPlan.shortAr : requiredPlan.shortEn}</span>
              </span>
            ) : (
              item.badge && (
                <span className="sidebar-badge-ai" style={{ fontSize: '8.5px', padding: '1px 5px' }}>
                  {item.badge}
                </span>
              )
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside
      className={`app-sidebar ${mobileSidebarOpen ? 'sidebar-mobile-open' : ''} ${effectiveCollapsed ? 'sidebar-collapsed' : ''}`}
      style={{
        position: 'fixed',
        top: 0,
        right: isRtl ? 0 : undefined,
        left: isRtl ? undefined : 0,
        bottom: 0,
        width: currentWidth,
        maxWidth: '86vw',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 1002,
        overflowX: 'hidden',
        overflowY: 'hidden',
      }}
    >
      {/* ── Brand Header ── */}
      <div className="sidebar-brand-wrapper">
        {!effectiveCollapsed ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
            <Link
              to="/"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                textDecoration: 'none',
                minWidth: 0
              }}
            >
              <div style={{
                width: '46px',
                height: '46px',
                borderRadius: '11px',
                backgroundColor: `${accent}14`,
                border: `1px solid ${accent}28`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <img
                  src={isDark ? '/logo-dark.png' : '/logo-light.png'}
                  alt="متفوّق"
                  style={{ width: '40px', height: '40px', objectFit: 'contain' }}
                />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  lineHeight: 1.2
                }}>
                  <span style={{
                    fontSize: '16px',
                    fontWeight: '800',
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-heading)'
                  }}>
                    {lang === 'ar' ? 'متفوّق' : 'Motafawweq'}
                  </span>
                  <span style={{
                    fontSize: '9px',
                    fontWeight: '800',
                    padding: '1px 5px',
                    borderRadius: '99px',
                    backgroundColor: 'var(--primary-surface)',
                    color: 'var(--primary)',
                    border: '1px solid var(--primary-light)'
                  }}>
                    {lang === 'ar' ? 'مصر' : 'EG'}
                  </span>
                </div>
                <div style={{
                  fontSize: '10px',
                  color: 'var(--text-secondary)',
                  fontWeight: '600',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  marginTop: '1px'
                }}>
                  {effectiveRole === 'student'
                    ? (lang === 'ar' ? 'منصة المتفوقين الذكية' : 'Smart Learning Hub')
                    : effectiveRole === 'center'
                    ? (lang === 'ar' ? 'بوابة إدارة السنتر' : 'Center Management')
                    : effectiveRole === 'parent'
                    ? (lang === 'ar' ? 'بوابة ولي الأمر' : 'Parent Portal')
                    : effectiveRole === 'admin'
                    ? (lang === 'ar' ? 'لوحة الإدارة العامة' : 'Admin Console')
                    : (lang === 'ar' ? 'بوابة المعلم' : 'Educator Workspace')}
                </div>
              </div>
            </Link>

            {/* Mobile Close Button */}
            <button
              onClick={onClose}
              className="mobile-only"
              aria-label="إغلاق القائمة"
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0
              }}
            >
              <X size={18} />
            </button>
          </div>
        ) : (
          <div className="sidebar-item-wrapper" style={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
            <Link to="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{
                width: '44px',
                height: '44px',
                borderRadius: '11px',
                backgroundColor: `${accent}14`,
                border: `1px solid ${accent}28`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <img
                  src={isDark ? '/logo-dark.png' : '/logo-light.png'}
                  alt="متفوّق"
                  style={{ width: '38px', height: '38px', objectFit: 'contain' }}
                />
              </div>
            </Link>
            <div className="sidebar-tooltip">
              <span>{lang === 'ar' ? 'منصة متفوّق' : 'Motafawweq'}</span>
            </div>
          </div>
        )}
      </div>

      {/* ── User Profile Mini-Card ── */}
      {currentUser && (
        !effectiveCollapsed ? (
          <Link
            to={profileSettingsPath}
            onClick={handleLinkClick}
            className="sidebar-user-card"
            style={{ textDecoration: 'none', cursor: profileSettingsPath !== '#' ? 'pointer' : 'default' }}
          >
            <div className="sidebar-avatar-wrapper">
              <Avatar
                src={currentUser?.avatar}
                name={sidebarProfileName}
                size={34}
              />
              <span className="sidebar-online-dot" />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '6px'
              }}>
                <div style={{
                  fontSize: '12.5px',
                  fontWeight: '700',
                  color: 'var(--text-primary)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}>
                  {sidebarProfileName}
                </div>
                {currentRole === 'student' && sidebarStreakDays > 0 && (
                  <div
                    title={lang === 'ar' ? 'سلسلة الاستريك المتتالية' : 'Daily Streak'}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3px',
                      padding: '1.5px 6px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(245, 158, 11, 0.12)',
                      color: '#D97706',
                      fontSize: '10.5px',
                      fontWeight: '800',
                      border: '1px solid rgba(245, 158, 11, 0.22)',
                      flexShrink: 0
                    }}
                  >
                    <Flame size={12} color="#F59E0B" />
                    <span>{sidebarStreakDays} {lang === 'ar' ? 'يوم' : 'd'}</span>
                  </div>
                )}
                {effectiveRole === 'teacher' && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '1.5px 7px',
                      borderRadius: '8px',
                      backgroundColor:
                        teacherPlanTier !== 'free' && currentUser?.ai_credits?.isExhausted
                          ? 'rgba(220, 38, 38, 0.12)'
                          : teacherPlanTier !== 'free' && currentUser?.ai_credits?.isWarning80
                            ? 'rgba(245, 158, 11, 0.14)'
                            : teacherPlanTier !== 'free'
                              ? 'rgba(21, 136, 199, 0.14)'
                              : 'var(--bg-subtle)',
                      color:
                        teacherPlanTier !== 'free' && currentUser?.ai_credits?.isExhausted
                          ? '#DC2626'
                          : teacherPlanTier !== 'free' && currentUser?.ai_credits?.isWarning80
                            ? '#B45309'
                            : teacherPlanTier === 'free'
                              ? 'var(--text-secondary)'
                              : 'var(--primary)',
                      fontSize: '10px',
                      fontWeight: '800',
                      border: '1px solid var(--border-subtle)',
                      flexShrink: 0,
                    }}
                  >
                    <span>
                      {lang === 'ar'
                        ? (TEACHER_PLANS[teacherPlanTier]?.shortAr || 'مجاني')
                        : (TEACHER_PLANS[teacherPlanTier]?.shortEn || 'Free')}
                    </span>
                    {teacherPlanTier !== 'free' && currentUser?.ai_credits && (
                      <span>
                        • {Number(currentUser.ai_credits.remainingCredits || 0).toFixed(
                          Number.isInteger(Number(currentUser.ai_credits.remainingCredits || 0)) ? 0 : 1
                        )}
                      </span>
                    )}
                  </span>
                )}
              </div>
              <div style={{
                fontSize: '10.5px',
                color: 'var(--text-secondary)',
                fontWeight: '500',
                marginTop: '2px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}>
                {sidebarProfileSubtitle}
              </div>
              {effectiveRole === 'student' && studentPlanTier !== 'free' && currentUser?.ai_credits && (
                <div
                  style={{
                    marginTop: '5px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '2px 7px',
                    borderRadius: '8px',
                    fontSize: '10px',
                    fontWeight: '800',
                    backgroundColor: currentUser.ai_credits.isExhausted
                      ? 'rgba(220, 38, 38, 0.12)'
                      : currentUser.ai_credits.isWarning80
                        ? 'rgba(245, 158, 11, 0.14)'
                        : 'rgba(21, 136, 199, 0.1)',
                    color: currentUser.ai_credits.isExhausted
                      ? '#DC2626'
                      : currentUser.ai_credits.isWarning80
                        ? '#B45309'
                        : 'var(--primary)',
                  }}
                >
                  <span>
                    {lang === 'ar'
                      ? (STUDENT_PLANS[studentPlanTier]?.shortAr || 'Plus')
                      : (STUDENT_PLANS[studentPlanTier]?.shortEn || 'Plus')}
                  </span>
                  <span>
                    •{' '}
                    {Number(currentUser.ai_credits.remainingCredits || 0).toFixed(
                      Number.isInteger(Number(currentUser.ai_credits.remainingCredits || 0)) ? 0 : 1
                    )}{' '}
                    {lang === 'ar' ? 'كريدت' : 'cr'}
                  </span>
                </div>
              )}
            </div>
          </Link>
        ) : (
          <Link
            to={profileSettingsPath}
            onClick={handleLinkClick}
            className="sidebar-item-wrapper"
            style={{ margin: '10px auto 4px auto', display: 'flex', justifyContent: 'center', textDecoration: 'none' }}
          >
            <div className="sidebar-avatar-wrapper">
              <Avatar
                src={currentUser?.avatar}
                name={sidebarProfileName}
                size={32}
              />
              <span className="sidebar-online-dot" />
            </div>
            <div className="sidebar-tooltip">
              <span>{sidebarProfileName}</span>
            </div>
          </Link>
        )
      )}

      {/* ── Main Navigation List ── */}
      <nav
        className="sidebar-nav-scroll"
        style={{
          flex: 1,
          padding: effectiveCollapsed ? '10px 8px' : '10px 10px',
          display: 'flex',
          flexDirection: 'column',
          gap: '2px',
          overflowY: 'auto',
          overflowX: 'hidden'
        }}
      >
        {isGrouped ? (
          menuItems.map((group, gi) => (
            <div key={gi} style={{ marginBottom: '8px' }}>
              {!effectiveCollapsed && (
                <div className="sidebar-group-title">
                  {group.group}
                </div>
              )}
              {effectiveCollapsed && gi > 0 && (
                <div style={{ height: '1px', backgroundColor: 'var(--border-subtle)', margin: '8px 4px' }} />
              )}
              {group.items.map(renderNavItem)}
            </div>
          ))
        ) : (
          menuItems.map(renderNavItem)
        )}
      </nav>

      {/* ── Bottom Section: Website Link & Collapse Toggle ── */}
      <div className="sidebar-footer-wrapper">
        {/* Explain Current Page Elements */}
        {currentRole === 'student' && (
          <div className="sidebar-item-wrapper">
            <button
              type="button"
              onClick={() => {
                if (onClose) onClose();
                triggerStudentPageGuide();
              }}
              className="sidebar-nav-item"
              style={{
                width: '100%',
                border: 'none',
                background: 'rgba(2, 132, 199, 0.1)',
                color: 'var(--primary, #0284C7)',
                padding: effectiveCollapsed ? '8px' : '8px 12px',
                fontSize: '12.5px',
                fontWeight: 800,
                justifyContent: effectiveCollapsed ? 'center' : 'flex-start',
                cursor: 'pointer'
              }}
            >
              <Sparkles size={17} style={{ flexShrink: 0 }} />
              {!effectiveCollapsed && (
                <span>{lang === 'ar' ? 'اشرح لي هذه الصفحة' : 'Explain This Page'}</span>
              )}
            </button>
            {effectiveCollapsed && (
              <div className="sidebar-tooltip">
                <span>{lang === 'ar' ? 'اشرح لي هذه الصفحة' : 'Explain This Page'}</span>
              </div>
            )}
          </div>
        )}

        {/* Back to website */}
        <div className="sidebar-item-wrapper">
          <Link
            to="/"
            onClick={handleLinkClick}
            className="sidebar-nav-item"
            style={{
              padding: effectiveCollapsed ? '8px' : '8px 12px',
              fontSize: '12.5px',
              justifyContent: effectiveCollapsed ? 'center' : 'flex-start'
            }}
          >
            <Compass size={17} style={{ flexShrink: 0 }} />
            {!effectiveCollapsed && <span>{lang === 'ar' ? 'الموقع الرئيسي' : 'Main Website'}</span>}
          </Link>
          {effectiveCollapsed && (
            <div className="sidebar-tooltip">
              <span>{lang === 'ar' ? 'الموقع الرئيسي' : 'Main Website'}</span>
            </div>
          )}
        </div>

        {/* Mobile Logout Action (Navbar hides desktop logout button on <= 991px) */}
        {isAuthenticated && (
          <div className="sidebar-item-wrapper mobile-only">
            <button
              type="button"
              onClick={() => {
                if (onClose) onClose();
                logout();
                navigate('/login');
              }}
              className="sidebar-nav-item"
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid rgba(239, 68, 68, 0.22)',
                backgroundColor: 'rgba(239, 68, 68, 0.06)',
                color: '#DC2626',
                fontSize: '12.5px',
                fontWeight: '700',
                cursor: 'pointer',
                justifyContent: 'flex-start',
                gap: '10px'
              }}
            >
              <LogOut size={16} style={{ flexShrink: 0 }} />
              <span>{lang === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}</span>
            </button>
          </div>
        )}

        {/* Desktop collapse toggle */}
        <div className="sidebar-item-wrapper desktop-only">
          <button
            onClick={onToggleCollapse}
            className="sidebar-nav-item"
            style={{
              width: '100%',
              padding: isCollapsed ? '8px' : '8px 12px',
              borderRadius: '10px',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-subtle)',
              fontSize: '12px',
              cursor: 'pointer',
              justifyContent: isCollapsed ? 'center' : 'space-between',
              color: 'var(--text-secondary)'
            }}
          >
            {!isCollapsed && <span>{lang === 'ar' ? 'طي القائمة' : 'Collapse'}</span>}
            {isRtl
              ? (isCollapsed ? <ChevronLeft size={16} /> : <ChevronRight size={16} />)
              : (isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />)
            }
          </button>
          {isCollapsed && (
            <div className="sidebar-tooltip">
              <span>{lang === 'ar' ? 'توسيع القائمة' : 'Expand Sidebar'}</span>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
