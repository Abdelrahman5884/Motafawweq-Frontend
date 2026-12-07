import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  Search,
  Compass,
  BookOpen,
  FileCheck,
  Calendar,
  Trophy,
  Settings,
  CreditCard,
  Users,
  Building2,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  X,
} from 'lucide-react';

const PUBLIC_ITEMS = [
  { path: '/', titleAr: 'الصفحة الرئيسية', titleEn: 'Home Page', catAr: 'عام', catEn: 'Public', icon: Compass },
  { path: '/marketplace', titleAr: 'سوق المعلمين والمقررات', titleEn: 'Teachers & Courses Marketplace', catAr: 'عام', catEn: 'Public', icon: BookOpen },
  { path: '/features', titleAr: 'مميزات المنصة', titleEn: 'Platform Features', catAr: 'عام', catEn: 'Public', icon: Compass },
  { path: '/pricing', titleAr: 'الباقات والأسعار', titleEn: 'Plans & Pricing', catAr: 'عام', catEn: 'Public', icon: CreditCard },
  { path: '/verify', titleAr: 'التحقق من الشهادات', titleEn: 'Verify Certificate', catAr: 'عام', catEn: 'Public', icon: ShieldCheck },
];

const ROLE_ITEMS = {
  student: [
    { path: '/student/dashboard', titleAr: 'لوحة تحكم الطالب', titleEn: 'Student Dashboard', catAr: 'الطالب', catEn: 'Student', icon: Compass },
    { path: '/student/courses', titleAr: 'مقرراتي الدراسية', titleEn: 'My Courses', catAr: 'الطالب', catEn: 'Student', icon: BookOpen },
    { path: '/student/lesson', titleAr: 'حصصي ومذاكرتي', titleEn: 'My Lessons', catAr: 'الطالب', catEn: 'Student', icon: BookOpen },
    { path: '/student/exam', titleAr: 'الاختبارات والامتحانات', titleEn: 'Exams & Assessments', catAr: 'الطالب', catEn: 'Student', icon: FileCheck },
    { path: '/student/homework', titleAr: 'الواجبات المنزلية', titleEn: 'Homework', catAr: 'الطالب', catEn: 'Student', icon: FileCheck },
    { path: '/student/groups', titleAr: 'مجموعاتي الدراسية', titleEn: 'Study Groups', catAr: 'الطالب', catEn: 'Student', icon: Users },
    { path: '/student/schedule', titleAr: 'جدول المواعيد', titleEn: 'Weekly Schedule', catAr: 'الطالب', catEn: 'Student', icon: Calendar },
    { path: '/student/league', titleAr: 'دوري المتفوّقين', titleEn: 'Honors League', catAr: 'الطالب', catEn: 'Student', icon: Trophy },
    { path: '/student/billing', titleAr: 'الاشتراك والباقات', titleEn: 'Subscription & Billing', catAr: 'الطالب', catEn: 'Student', icon: CreditCard },
    { path: '/student/settings', titleAr: 'الإعدادات والملف الشخصي', titleEn: 'Profile & Settings', catAr: 'الطالب', catEn: 'Student', icon: Settings },
  ],
  teacher: [
    { path: '/teacher/dashboard', titleAr: 'لوحة تحكم المعلم', titleEn: 'Teacher Dashboard', catAr: 'المعلم', catEn: 'Teacher', icon: Compass },
    { path: '/teacher/courses', titleAr: 'إدارة المقررات', titleEn: 'Manage Courses', catAr: 'المعلم', catEn: 'Teacher', icon: BookOpen },
    { path: '/teacher/studio', titleAr: 'استوديو التسجيل والذكاء الاصطناعي', titleEn: 'Recording & AI Studio', catAr: 'المعلم', catEn: 'Teacher', icon: Compass },
    { path: '/teacher/classes', titleAr: 'المجموعات والحضور', titleEn: 'Study Groups & Attendance', catAr: 'المعلم', catEn: 'Teacher', icon: Users },
    { path: '/teacher/exams', titleAr: 'بنك الأسئلة والامتحانات', titleEn: 'Exams & Question Bank', catAr: 'المعلم', catEn: 'Teacher', icon: FileCheck },
    { path: '/teacher/homework', titleAr: 'الواجبات والتصحيح', titleEn: 'Homework & Grading', catAr: 'المعلم', catEn: 'Teacher', icon: FileCheck },
    { path: '/teacher/financials', titleAr: 'الأرباح والتحصيلات', titleEn: 'Financials & Payouts', catAr: 'المعلم', catEn: 'Teacher', icon: CreditCard },
    { path: '/teacher/settings', titleAr: 'إعدادات المعلم', titleEn: 'Teacher Settings', catAr: 'المعلم', catEn: 'Teacher', icon: Settings },
  ],
  center: [
    { path: '/center/dashboard', titleAr: 'لوحة تحكم السنتر', titleEn: 'Center Dashboard', catAr: 'السنتر', catEn: 'Center', icon: Building2 },
    { path: '/center/groups', titleAr: 'المجموعات والطلاب', titleEn: 'Groups & Students', catAr: 'السنتر', catEn: 'Center', icon: Users },
    { path: '/center/exams', titleAr: 'الامتحانات ونتائج الطلاب', titleEn: 'Center Exams & Results', catAr: 'السنتر', catEn: 'Center', icon: FileCheck },
    { path: '/center/halls', titleAr: 'القاعات والجداول', titleEn: 'Halls & Schedules', catAr: 'السنتر', catEn: 'Center', icon: Calendar },
    { path: '/center/operations', titleAr: 'العمليات والمالية', titleEn: 'Operations & Financials', catAr: 'السنتر', catEn: 'Center', icon: CreditCard },
    { path: '/center/settings', titleAr: 'إعدادات السنتر', titleEn: 'Center Settings', catAr: 'السنتر', catEn: 'Center', icon: Settings },
  ],
  parent: [
    { path: '/parent/dashboard', titleAr: 'بوابة متابعة ولي الأمر', titleEn: 'Parent Dashboard', catAr: 'ولي الأمر', catEn: 'Parent', icon: Users },
    { path: '/parent/notifications', titleAr: 'إشعارات ولي الأمر', titleEn: 'Parent Notifications', catAr: 'ولي الأمر', catEn: 'Parent', icon: Compass },
  ],
  admin: [
    { path: '/admin/dashboard?tab=overview', titleAr: 'لوحة القيادة التنفيذية', titleEn: 'Admin Overview', catAr: 'الإدارة', catEn: 'Admin', icon: ShieldCheck },
    { path: '/admin/dashboard?tab=users', titleAr: 'إدارة المستخدمين وتوثيق المعلمين', titleEn: 'Users & KYC', catAr: 'الإدارة', catEn: 'Admin', icon: Users },
    { path: '/admin/dashboard?tab=courses', titleAr: 'إشراف المقررات', titleEn: 'Courses Moderation', catAr: 'الإدارة', catEn: 'Admin', icon: BookOpen },
    { path: '/admin/dashboard?tab=financials', titleAr: 'المالية والباقات والتسويات', titleEn: 'Financials & Plans', catAr: 'الإدارة', catEn: 'Admin', icon: CreditCard },
    { path: '/admin/dashboard?tab=system', titleAr: 'الإعدادات والسيرفر', titleEn: 'System & Server', catAr: 'الإدارة', catEn: 'Admin', icon: Settings },
  ],
};

export const SearchModal = () => {
  const navigate = useNavigate();
  const { searchModalOpen, setSearchModalOpen, isAuthenticated, currentRole } = useAuth();
  const { lang, isRtl } = useLanguage();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setSearchModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setSearchModalOpen]);

  const items = useMemo(() => {
    const base = isAuthenticated && ROLE_ITEMS[currentRole]
      ? [...ROLE_ITEMS[currentRole], ...PUBLIC_ITEMS]
      : PUBLIC_ITEMS;
    const q = query.trim().toLowerCase();
    if (!q) return base.slice(0, 8);
    return base
      .filter((item) =>
        item.titleAr.toLowerCase().includes(q) ||
        item.titleEn.toLowerCase().includes(q) ||
        item.path.toLowerCase().includes(q) ||
        item.catAr.toLowerCase().includes(q) ||
        item.catEn.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [isAuthenticated, currentRole, query]);

  if (!searchModalOpen) return null;

  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'ar' ? 'بحث سريع في المنصة' : 'Quick platform search'}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(14, 12, 27, 0.7)',
        backdropFilter: 'blur(10px)',
        zIndex: 10000,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: '10vh',
        paddingLeft: '16px',
        paddingRight: '16px',
      }}
      onClick={() => setSearchModalOpen(false)}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '600px',
          backgroundColor: 'var(--bg-surface-elevated)',
          border: '1px solid var(--border-medium)',
          borderRadius: 'var(--radius-xl)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
        className="animate-scale-in"
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '16px 20px',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <Search size={20} color="var(--primary)" />
          <input
            type="text"
            aria-label={lang === 'ar' ? 'ابحث للانتقال السريع' : 'Quick navigation search'}
            placeholder={lang === 'ar' ? 'ابحث للانتقال السريع بين صفحات المنصة...' : 'Jump to any page on Motafawweq...'}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            style={{
              flex: 1,
              background: 'none',
              border: 'none',
              outline: 'none',
              fontSize: '15px',
              color: 'var(--text-primary)',
              fontFamily: 'inherit',
            }}
          />
          <button
            type="button"
            aria-label={lang === 'ar' ? 'إغلاق البحث' : 'Close search'}
            onClick={() => setSearchModalOpen(false)}
            style={{
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '8px',
              color: 'var(--text-secondary)',
              width: '30px',
              height: '30px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={15} />
          </button>
        </div>

        <div style={{ maxHeight: '380px', overflowY: 'auto', padding: '10px' }}>
          {items.length === 0 ? (
            <div style={{ padding: '28px 16px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13.5px' }}>
              {lang === 'ar' ? 'لا توجد صفحات مطابقة لبحثك.' : 'No matching pages found.'}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => {
                      setSearchModalOpen(false);
                      setQuery('');
                      navigate(item.path);
                    }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      padding: '11px 14px',
                      borderRadius: '12px',
                      border: 'none',
                      backgroundColor: 'transparent',
                      color: 'var(--text-primary)',
                      cursor: 'pointer',
                      textAlign: isRtl ? 'right' : 'left',
                      transition: 'background-color 0.15s ease',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--bg-subtle)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                      <div
                        style={{
                          width: '34px',
                          height: '34px',
                          borderRadius: '10px',
                          backgroundColor: 'var(--primary-surface)',
                          color: 'var(--primary)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <Icon size={17} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)' }}>
                          {lang === 'ar' ? item.titleAr : item.titleEn}
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                          {lang === 'ar' ? item.catAr : item.catEn}
                        </div>
                      </div>
                    </div>
                    <ArrowIcon size={15} color="var(--text-muted)" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
