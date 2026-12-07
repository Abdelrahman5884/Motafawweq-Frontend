import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  ClipboardList,
  Building2,
  Users,
  Calendar,
  Menu,
  Bell,
  Award,
  DollarSign,
  Settings,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

const ROLE_BOTTOM_TABS = {
  student: [
    { id: 'home', path: '/student/dashboard', labelAr: 'الرئيسية', labelEn: 'Home', icon: LayoutDashboard },
    { id: 'courses', path: '/student/courses', labelAr: 'المقررات', labelEn: 'Courses', icon: BookOpen },
    { id: 'exams', path: '/student/exam', labelAr: 'الاختبارات', labelEn: 'Exams', icon: ClipboardList },
    { id: 'groups', path: '/student/groups', labelAr: 'مجموعاتي', labelEn: 'Groups', icon: Building2 },
  ],
  teacher: [
    { id: 'home', path: '/teacher/dashboard', labelAr: 'الرئيسية', labelEn: 'Home', icon: LayoutDashboard },
    { id: 'courses', path: '/teacher/courses', labelAr: 'المقررات', labelEn: 'Courses', icon: BookOpen },
    { id: 'classes', path: '/teacher/classes', labelAr: 'المجموعات', labelEn: 'Groups', icon: Users },
    { id: 'exams', path: '/teacher/exams', labelAr: 'الامتحانات', labelEn: 'Exams', icon: ClipboardList },
  ],
  center: [
    { id: 'home', path: '/center/dashboard', labelAr: 'الرئيسية', labelEn: 'Home', icon: Building2 },
    { id: 'groups', path: '/center/groups', labelAr: 'المجموعات', labelEn: 'Cohorts', icon: Users },
    { id: 'exams', path: '/center/exams', labelAr: 'الامتحانات', labelEn: 'Exams', icon: ClipboardList },
    { id: 'halls', path: '/center/halls', labelAr: 'القاعات', labelEn: 'Halls', icon: Calendar },
  ],
  parent: [
    { id: 'home', path: '/parent/dashboard?tab=overview', labelAr: 'الأبناء', labelEn: 'Overview', icon: Users },
    { id: 'attendance', path: '/parent/dashboard?tab=attendance', labelAr: 'الحضور', labelEn: 'Attendance', icon: Calendar },
    { id: 'exams', path: '/parent/dashboard?tab=exams', labelAr: 'الدرجات', labelEn: 'Exams', icon: Award },
    { id: 'notifs', path: '/parent/notifications', labelAr: 'الإشعارات', labelEn: 'Alerts', icon: Bell },
  ],
  admin: [
    { id: 'home', path: '/admin/dashboard?tab=overview', labelAr: 'الرئيسية', labelEn: 'Overview', icon: LayoutDashboard },
    { id: 'users', path: '/admin/dashboard?tab=users', labelAr: 'المستخدمون', labelEn: 'Users', icon: Users },
    { id: 'financials', path: '/admin/dashboard?tab=financials', labelAr: 'المالية', labelEn: 'Finance', icon: DollarSign },
    { id: 'system', path: '/admin/dashboard?tab=system', labelAr: 'النظام', labelEn: 'System', icon: Settings },
  ],
};

export const MobileBottomNav = ({ onOpenMenu, mobileSidebarOpen }) => {
  const location = useLocation();
  const { currentRole, isVerifiedAdmin } = useAuth();
  const { lang } = useLanguage();
  const isAr = lang === 'ar';

  const effectiveRole = currentRole === 'admin' && !isVerifiedAdmin ? 'student' : currentRole;
  const tabs = ROLE_BOTTOM_TABS[effectiveRole] || ROLE_BOTTOM_TABS.student;
  const currentFull = location.pathname + (location.search || '');

  const isTabActive = (tabPath) => {
    if (tabPath.includes('?')) {
      const [base, qs] = tabPath.split('?');
      if (currentFull === tabPath) return true;
      return location.pathname === base && !location.search && qs === 'tab=overview';
    }
    if (tabPath === '/center/groups' && location.pathname.startsWith('/center/groups/')) {
      return true;
    }
    return location.pathname === tabPath;
  };

  return (
    <nav
      className="mobile-bottom-nav no-print"
      aria-label={isAr ? 'التنقل السريع للموبايل' : 'Mobile quick navigation'}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const active = isTabActive(tab.path);
        return (
          <Link
            key={tab.id}
            to={tab.path}
            className={`mobile-bottom-nav-item ${active ? 'active' : ''}`}
            aria-current={active ? 'page' : undefined}
          >
            <span className="mobile-bottom-nav-icon">
              <Icon size={20} strokeWidth={active ? 2.4 : 2} />
            </span>
            <span className="mobile-bottom-nav-label">
              {isAr ? tab.labelAr : tab.labelEn}
            </span>
          </Link>
        );
      })}

      <button
        type="button"
        onClick={onOpenMenu}
        className={`mobile-bottom-nav-item ${mobileSidebarOpen ? 'active' : ''}`}
        aria-label={isAr ? 'فتح القائمة الكاملة' : 'Open full menu'}
      >
        <span className="mobile-bottom-nav-icon">
          <Menu size={20} strokeWidth={mobileSidebarOpen ? 2.4 : 2} />
        </span>
        <span className="mobile-bottom-nav-label">
          {isAr ? 'القائمة' : 'Menu'}
        </span>
      </button>
    </nav>
  );
};

export default MobileBottomNav;
