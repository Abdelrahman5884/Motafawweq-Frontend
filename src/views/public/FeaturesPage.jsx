import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import {
  BookOpen,
  ClipboardCheck,
  Calendar,
  Award,
  Mic,
  Users,
  Wallet,
  Bell,
  BarChart3,
  UserCheck,
  Building2,
  QrCode,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';

export const FeaturesPage = () => {
  const { lang, isRtl } = useLanguage();
  const isAr = lang === 'ar';
  const [activeRole, setActiveRole] = useState('student');

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('motafawweq:page-role', { detail: { role: activeRole } }));
    return () => {
      window.dispatchEvent(new CustomEvent('motafawweq:page-role', { detail: { role: null } }));
    };
  }, [activeRole]);

  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const roleTabs = [
    { id: 'student', labelAr: 'للطالب', labelEn: 'Students', icon: BookOpen },
    { id: 'teacher', labelAr: 'للمعلم', labelEn: 'Teachers', icon: Mic },
    { id: 'parent', labelAr: 'لولي الأمر', labelEn: 'Parents', icon: UserCheck },
    { id: 'center', labelAr: 'للسنتر', labelEn: 'Centers', icon: Building2 },
  ];

  const featuresByRole = {
    student: [
      {
        icon: BookOpen,
        titleAr: 'حصص وملخصات منظمة',
        titleEn: 'Organized Lessons & Notes',
        descAr: 'كل حصة في مكانها مع الشرح والملخص والمرفقات عشان تراجع بسهولة بدون تشتيت.',
        descEn: 'Every lesson, summary, and attachment neatly organized by course for focused study.',
      },
      {
        icon: ClipboardCheck,
        titleAr: 'امتحانات وواجبات بتصحيح فوري',
        titleEn: 'Exams & Instant Grading',
        descAr: 'حل اختبارات بنظام البابل شيت والواجبات، واعرف درجتك وأخطائك في نفس اللحظة.',
        descEn: 'Take bubble-sheet quizzes and submit homework with immediate scores and explanations.',
      },
      {
        icon: Calendar,
        titleAr: 'جدول المواعيد ومتابعة التقدم',
        titleEn: 'Schedule & Progress',
        descAr: 'اعرف مواعيد حصصك ومجموعاتك، وتابع نسبة إنجازك في كل مادة أول بأول.',
        descEn: 'Keep track of upcoming sessions, deadlines, and completion progress per subject.',
      },
      {
        icon: Award,
        titleAr: 'دوري المتفوّقين والشهادات',
        titleEn: 'Leagues & Certificates',
        descAr: 'تحدى نفسك مع زمايلك في الدوري الأسبوعي واحصل على شهادات تفوق موثّقة.',
        descEn: 'Compete on weekly leaderboards and earn verifiable completion certificates.',
      },
    ],
    teacher: [
      {
        icon: Mic,
        titleAr: 'رفع وتسجيل الحصص بسهولة',
        titleEn: 'Easy Lesson Publishing',
        descAr: 'سجّل أو ارفع الحصة مع المذكرات والملفات، ورتّبها في كورسات جاهزة لطلابك.',
        descEn: 'Record or upload lectures with PDFs and notes organized into structured courses.',
      },
      {
        icon: ClipboardCheck,
        titleAr: 'امتحانات وواجبات وتصحيح تلقائي',
        titleEn: 'Exams & Auto-Grading',
        descAr: 'اعمل امتحانات إلكترونية وواجبات بمواعيد محددة وتصحيح فوري للأسئلة الموضوعية.',
        descEn: 'Create timed online exams and homework with automatic grading and answer keys.',
      },
      {
        icon: Users,
        titleAr: 'إدارة المجموعات والطلاب',
        titleEn: 'Groups & Student Roster',
        descAr: 'نظّم مجموعات السنتر والأونلاين، سجل الحضور، وتابع مستوى كل طالب من شاشة واحدة.',
        descEn: 'Manage center and online cohorts, attendance, and individual student performance.',
      },
      {
        icon: Wallet,
        titleAr: 'متابعة الاشتراكات والمدفوعات',
        titleEn: 'Payments & Financials',
        descAr: 'راجع مدفوعات الطلاب واشتراكات الكورسات والتقارير الشهرية بشكل واضح ومنظم.',
        descEn: 'Track student payments, course subscriptions, and monthly earnings in one ledger.',
      },
    ],
    parent: [
      {
        icon: Bell,
        titleAr: 'متابعة الحضور والغياب',
        titleEn: 'Attendance Tracking',
        descAr: 'اعرف مواعيد حضور ابنك في الحصص والسنتر مع تنبيهات فورية في حالة الغياب.',
        descEn: 'Stay informed about class attendance with timely notifications if a session is missed.',
      },
      {
        icon: BarChart3,
        titleAr: 'درجات الامتحانات والواجبات',
        titleEn: 'Grades & Homework',
        descAr: 'كشف واضح بدرجات الامتحانات والواجبات عشان تتابع مستوى التحسن أول بأول.',
        descEn: 'Clear visibility into every exam score, homework submission, and grade trend.',
      },
      {
        icon: Users,
        titleAr: 'متابعة كل أبنائك من حساب واحد',
        titleEn: 'All Children in One Account',
        descAr: 'اربط أكثر من طالب بنفس حساب ولي الأمر باستخدام كود الطالب وتابعهم بسهولة.',
        descEn: 'Link multiple children using their student codes and switch between profiles anytime.',
      },
      {
        icon: UserCheck,
        titleAr: 'تواصل مباشر مع المعلم والسنتر',
        titleEn: 'Direct Communication',
        descAr: 'ابعت استفساراتك وتابع التنبيهات المهمة من المعلمين وإدارة السنتر بدون تعقيد.',
        descEn: 'Send inquiries and receive important updates directly from teachers and centers.',
      },
    ],
    center: [
      {
        icon: Building2,
        titleAr: 'إدارة القاعات والمواعيد',
        titleEn: 'Halls & Scheduling',
        descAr: 'نظّم جدول القاعات والفروع وتابع السعة المتاحة بدون أي تضارب في المواعيد.',
        descEn: 'Organize rooms and branches with clear schedules and automatic conflict prevention.',
      },
      {
        icon: QrCode,
        titleAr: 'حضور سريع بالباركود',
        titleEn: 'Fast QR Check-In',
        descAr: 'سجّل حضور الطلاب عند البوابة بمسح الكود في ثوانٍ مع إشعار فوري لولي الأمر.',
        descEn: 'Scan student QR passes at the entrance in seconds with instant parent alerts.',
      },
      {
        icon: Users,
        titleAr: 'إدارة المدرسين والمجموعات',
        titleEn: 'Teachers & Cohorts',
        descAr: 'دليل موحد للمدرسين، المساعدين، المجموعات، وصلاحيات فريق الاستقبال.',
        descEn: 'Coordinate teachers, assistants, study groups, and reception staff permissions.',
      },
      {
        icon: Wallet,
        titleAr: 'تقارير مالية وحساب النسب',
        titleEn: 'Financial Reports & Splits',
        descAr: 'احسب إيرادات الحصص والمصروفات ونسب المدرسين بدقة واطبع التقارير بسهولة.',
        descEn: 'Track session revenue, expenses, and teacher commission splits accurately.',
      },
    ],
  };

  const currentList = featuresByRole[activeRole] || featuresByRole.student;

  return (
    <div
      style={{
        maxWidth: '1040px',
        margin: '0 auto',
        padding: 'clamp(36px, 5vw, 60px) 20px 80px',
        direction: isRtl ? 'rtl' : 'ltr',
      }}
    >
      {/* Clean Header */}
      <div style={{ textAlign: 'center', maxWidth: '620px', margin: '0 auto 32px' }}>
        <h1
          style={{
            fontSize: 'clamp(26px, 3.6vw, 36px)',
            fontWeight: '900',
            color: 'var(--text-primary)',
            margin: '0 0 10px',
            lineHeight: 1.25,
          }}
        >
          {isAr ? 'مميزات منصة متفوّق' : 'Motafawweq Features'}
        </h1>
        <p style={{ fontSize: '15px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.65 }}>
          {isAr
            ? 'اختر دورك وشوف الأدوات اللي هتسهل عليك الدراسة أو التدريس.'
            : 'Choose your role to see the tools built for your day-to-day workflow.'}
        </p>
      </div>

      {/* Clean 4-Role Switcher */}
      <div
        role="tablist"
        aria-label={isAr ? 'اختر الدور' : 'Select role'}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gap: '6px',
          maxWidth: '560px',
          margin: '0 auto 32px',
          padding: '5px',
          borderRadius: '14px',
          backgroundColor: 'var(--bg-subtle)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        {roleTabs.map((tab) => {
          const IconComp = tab.icon;
          const isActive = activeRole === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveRole(tab.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                minHeight: '42px',
                padding: '8px 10px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: isActive ? 'var(--bg-surface)' : 'transparent',
                color: isActive ? 'var(--primary)' : 'var(--text-secondary)',
                fontWeight: isActive ? '800' : '600',
                fontSize: '13px',
                fontFamily: 'inherit',
                cursor: 'pointer',
                boxShadow: isActive ? 'var(--shadow-xs)' : 'none',
                transition: 'background-color 0.16s ease, color 0.16s ease',
              }}
            >
              <IconComp size={15} />
              <span>{isAr ? tab.labelAr : tab.labelEn}</span>
            </button>
          );
        })}
      </div>

      {/* 4 Clean Feature Cards (2x2 on Desktop, 1 Column on Mobile) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
          gap: '18px',
          marginBottom: '48px',
        }}
      >
        {currentList.map((feat) => {
          const IconComp = feat.icon;
          return (
            <div
              key={feat.titleEn}
              style={{
                padding: '24px 22px',
                borderRadius: '16px',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--primary-surface)',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <IconComp size={20} />
              </div>
              <h2 style={{ fontSize: '17px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                {isAr ? feat.titleAr : feat.titleEn}
              </h2>
              <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.65, margin: 0 }}>
                {isAr ? feat.descAr : feat.descEn}
              </p>
            </div>
          );
        })}
      </div>

      {/* Simple Bottom CTA */}
      <div
        style={{
          padding: '28px 24px',
          borderRadius: '16px',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          textAlign: 'center',
        }}
      >
        <h2 style={{ fontSize: '20px', fontWeight: '900', color: 'var(--text-primary)', margin: '0 0 8px' }}>
          {isAr ? 'جاهز تجرب بنفسك؟' : 'Ready to get started?'}
        </h2>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: '0 0 20px' }}>
          {isAr ? 'اعمل حسابك المجاني في خطوات بسيطة.' : 'Create your free account in under a minute.'}
        </p>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <Link
            to="/register"
            className="btn btn-primary"
            style={{
              padding: '11px 24px',
              fontSize: '14px',
              fontWeight: '800',
              borderRadius: 'var(--radius-md)',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <span>{isAr ? 'إنشاء حساب مجاني' : 'Create Free Account'}</span>
            <ArrowIcon size={15} />
          </Link>
          <Link
            to="/pricing"
            style={{
              padding: '11px 20px',
              fontSize: '14px',
              fontWeight: '700',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-medium)',
              textDecoration: 'none',
            }}
          >
            {isAr ? 'عرض الباقات والأسعار' : 'View Pricing'}
          </Link>
        </div>
      </div>
    </div>
  );
};

export default FeaturesPage;
