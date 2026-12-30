import React, { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { StudentActivityProvider } from './context/StudentActivityContext';
import { StudentNotificationsProvider } from './context/StudentNotificationsContext';
import { TeacherNotificationsProvider } from './context/TeacherNotificationsContext';
import { CenterNotificationsProvider } from './context/CenterNotificationsContext';
import { AdminNotificationsProvider } from './context/AdminNotificationsContext';
import { ParentNotificationsProvider } from './context/ParentNotificationsContext';
import { BreadcrumbProvider } from './context/BreadcrumbContext';
import { DialogProvider } from './context/DialogContext';

// Layout Components (lightweight shell)
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { SearchModal } from './components/search/SearchModal';
import { LiveNotificationToasts } from './components/common/LiveNotificationToasts';
import { AdminSubscriptionAlarmBar } from './components/admin/AdminSubscriptionAlarmBar';
import { StudentOnboardingTour } from './components/student/StudentOnboardingTour';
import { EmailVerificationBanner } from './features/auth/common';
import { VoiceAssistantWidget } from './components/assistant/VoiceAssistantWidget';

// Public Landing Page (eager for instant FCP/LCP on `/`)
import { LandingPage } from './views/public/LandingPage';

import { GroupsProvider } from './context/GroupsContext';
import { CenterProvider } from './context/CenterContext';
import { TeacherSubscriptionGate } from './components/teacher/TeacherSubscriptionGate';
import { StudentSubscriptionGate } from './components/student/StudentSubscriptionGate';
import { AdminRouteGuard } from './components/admin/AdminRouteGuard';
import { ProtectedRoute, GuestOnlyRoute } from './components/auth/ProtectedRoute';

const lazyNamed = (loader, name) => lazy(() => loader().then((m) => ({ default: m[name] })));

// Auth Views (lazy)
const LoginPage = lazyNamed(() => import('./views/auth/LoginPage'), 'LoginPage');
const RegisterPage = lazyNamed(() => import('./views/auth/RegisterPage'), 'RegisterPage');
const ForgotPasswordPage = lazyNamed(() => import('./views/auth/ForgotPasswordPage'), 'ForgotPasswordPage');

// Secondary Public Views (lazy)
const FeaturesPage = lazyNamed(() => import('./views/public/FeaturesPage'), 'FeaturesPage');
const PricingPage = lazyNamed(() => import('./views/public/PricingPage'), 'PricingPage');
const MarketplacePage = lazyNamed(() => import('./views/public/MarketplacePage'), 'MarketplacePage');
const CertificateVerifyView = lazyNamed(() => import('./views/public/CertificateVerifyView'), 'CertificateVerifyView');
const NotFoundPage = lazyNamed(() => import('./views/public/NotFoundPage'), 'NotFoundPage');

// Teacher Views (lazy)
const TeacherDashboard = lazyNamed(() => import('./views/teacher/TeacherDashboard'), 'TeacherDashboard');
const TeacherCoursesView = lazyNamed(() => import('./views/teacher/TeacherCoursesView'), 'TeacherCoursesView');
const TeacherExamsView = lazyNamed(() => import('./views/teacher/TeacherExamsView'), 'TeacherExamsView');
const TeacherHomeworkView = lazyNamed(() => import('./views/teacher/TeacherHomeworkView'), 'TeacherHomeworkView');
const TeacherLeagueView = lazyNamed(() => import('./views/teacher/TeacherLeagueView'), 'TeacherLeagueView');
const TeacherCertificatesView = lazyNamed(() => import('./views/teacher/TeacherCertificatesView'), 'TeacherCertificatesView');
const TeacherSettingsView = lazyNamed(() => import('./views/teacher/TeacherSettingsView'), 'TeacherSettingsView');
const TeacherNotificationsView = lazyNamed(() => import('./views/teacher/TeacherNotificationsView'), 'TeacherNotificationsView');
const TeacherBillingView = lazyNamed(() => import('./views/teacher/TeacherBillingView'), 'TeacherBillingView');
const RecordingStudio = lazyNamed(() => import('./views/teacher/RecordingStudio'), 'RecordingStudio');
const LessonWorkspace = lazyNamed(() => import('./views/teacher/LessonWorkspace'), 'LessonWorkspace');
const ClassManager = lazyNamed(() => import('./views/teacher/ClassManager'), 'ClassManager');
const StudentRoster = lazyNamed(() => import('./views/teacher/StudentRoster'), 'StudentRoster');
const TeacherFinancials = lazyNamed(() => import('./views/teacher/TeacherFinancials'), 'TeacherFinancials');
const AIProcessingScreen = lazyNamed(() => import('./views/teacher/AIProcessingScreen'), 'AIProcessingScreen');

// Student Views (lazy)
const StudentDashboard = lazyNamed(() => import('./views/student/StudentDashboard'), 'StudentDashboard');
const StudentCoursesView = lazyNamed(() => import('./views/student/StudentCoursesView'), 'StudentCoursesView');
const StudentLessonView = lazyNamed(() => import('./views/student/StudentLessonView'), 'StudentLessonView');
const StudentQuizView = lazyNamed(() => import('./views/student/StudentQuizView'), 'StudentQuizView');
const StudentHomeworkView = lazyNamed(() => import('./views/student/StudentHomeworkView'), 'StudentHomeworkView');
const ExamTakingView = lazyNamed(() => import('./views/student/ExamTakingView'), 'ExamTakingView');
const StudentSmartLectureView = lazyNamed(() => import('./views/student/StudentSmartLectureView'), 'StudentSmartLectureView');
const StudentConvertedLecturesView = lazyNamed(() => import('./views/student/StudentConvertedLecturesView'), 'StudentConvertedLecturesView');
const StudentRevisionView = lazyNamed(() => import('./views/student/StudentRevisionView'), 'StudentRevisionView');
const StudentLeagueView = lazyNamed(() => import('./views/student/StudentLeagueView'), 'StudentLeagueView');
const StudentGamificationView = lazyNamed(() => import('./views/student/StudentGamificationView'), 'StudentGamificationView');
const StudentCertificatesView = lazyNamed(() => import('./views/student/StudentCertificatesView'), 'StudentCertificatesView');
const StudentBillingView = lazyNamed(() => import('./views/student/StudentBillingView'), 'StudentBillingView');
const WeakAreasHub = lazyNamed(() => import('./views/student/WeakAreasHub'), 'WeakAreasHub');
const StudentSettingsView = lazyNamed(() => import('./views/student/StudentSettingsView'), 'StudentSettingsView');
const StudentNotificationsView = lazyNamed(() => import('./views/student/StudentNotificationsView'), 'StudentNotificationsView');
const StudentGroupsView = lazyNamed(() => import('./views/student/StudentGroupsView'), 'StudentGroupsView');

// Parent Views (lazy)
const ParentDashboard = lazyNamed(() => import('./views/parent/ParentDashboard'), 'ParentDashboard');
const ParentNotificationsView = lazyNamed(() => import('./views/parent/ParentNotificationsView'), 'ParentNotificationsView');

// Center Views (lazy)
const CenterDashboard = lazyNamed(() => import('./views/center/CenterDashboard'), 'CenterDashboard');
const CenterHallsView = lazyNamed(() => import('./views/center/CenterHallsView'), 'CenterHallsView');
const CenterOperationsView = lazyNamed(() => import('./views/center/CenterOperationsView'), 'CenterOperationsView');
const CenterBillingView = lazyNamed(() => import('./views/center/CenterBillingView'), 'CenterBillingView');
const CenterSettingsView = lazyNamed(() => import('./views/center/CenterSettingsView'), 'CenterSettingsView');
const CenterNotificationsView = lazyNamed(() => import('./views/center/CenterNotificationsView'), 'CenterNotificationsView');
const CenterGroupsView = lazyNamed(() => import('./views/center/CenterGroupsView'), 'CenterGroupsView');
const CenterExamsView = lazyNamed(() => import('./views/center/CenterExamsView'), 'CenterExamsView');
const CenterHomeworkView = lazyNamed(() => import('./views/center/CenterHomeworkView'), 'CenterHomeworkView');

// Admin Views (lazy)
const AdminDashboard = lazyNamed(() => import('./views/admin/AdminDashboard'), 'AdminDashboard');
const AdminNotificationsView = lazyNamed(() => import('./views/admin/AdminNotificationsView'), 'AdminNotificationsView');

function RouteLoadingFallback() {
  return (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontWeight: 700 }}>
      <div style={{ width: '28px', height: '28px', borderRadius: '50%', border: '3px solid var(--border-subtle)', borderTopColor: 'var(--primary)' }} className="spin" />
    </div>
  );
}

const SIDEBAR_EXPANDED = 260;
const SIDEBAR_COLLAPSED = 76;

function JoinGroupRedirect() {
  const { code } = useParams();
  const clean = encodeURIComponent((code || '').trim().toUpperCase());
  return <Navigate to={clean ? `/student/groups?joinCode=${clean}` : '/student/groups'} replace />;
}

// Shell layout component — proper fixed-sidebar architecture
function AppShell({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { setRouterNavigator, isAuthenticated } = useAuth();
  const { isRtl, lang } = useLanguage();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [copiedOtpModal, setCopiedOtpModal] = useState(null);
  const [isExamFocusMode, setIsExamFocusMode] = useState(false);

  useEffect(() => {
    const onExamFocus = (e) => {
      setIsExamFocusMode(Boolean(e?.detail?.active));
    };
    window.addEventListener('motafawweq:exam-focus', onExamFocus);
    return () => window.removeEventListener('motafawweq:exam-focus', onExamFocus);
  }, []);

  useEffect(() => {
    if (!location.pathname.startsWith('/student/exam')) {
      setIsExamFocusMode(false);
    }
  }, [location.pathname]);

  useEffect(() => {
    if (setRouterNavigator) {
      setRouterNavigator(() => navigate);
    }
  }, [navigate, setRouterNavigator]);

  // Handle clicking the Copy Icon in any email (?otp=XXXXXX)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const rawOtp = params.get('otp');
    const urlOtp = String(rawOtp || '').replace(/\D/g, '').slice(0, 6);
    if (urlOtp.length !== 6) return;

    const urlEmail = params.get('email') || '';

    const copyToClipboard = async (text) => {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          return true;
        }
      } catch {
        // fallback below
      }
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
      } catch {
        return false;
      }
    };

    // Broadcast to any already-open Motafawweq tab (EmailVerificationBanner & ForgotPasswordPage)
    try {
      localStorage.setItem(
        'motafawweq_otp_sync',
        JSON.stringify({ email: urlEmail, code: urlOtp, ts: Date.now() })
      );
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel('motafawweq_otp');
        ch.postMessage({ email: urlEmail, code: urlOtp });
        ch.close();
      }
    } catch {
      // ignore storage errors
    }

    setCopiedOtpModal(urlOtp);

    copyToClipboard(urlOtp).then((copied) => {
      if (copied) {
        setTimeout(() => {
          try {
            window.close();
          } catch {
            // ignore
          }
        }, 450);
      }
    });

    // Clean URL query param
    navigate(location.pathname, { replace: true });
  }, [location.search, location.pathname, navigate]);

  // Close mobile sidebar on route change
  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [location.pathname]);

  // Lock background scroll & support Escape key when mobile sidebar drawer is open
  useEffect(() => {
    if (!mobileSidebarOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileSidebarOpen]);

  const authRoutes = ['/login', '/register', '/forgot-password'];
  const isAuthRoute = authRoutes.includes(location.pathname);
  const isPortalRoute = /^\/(student|teacher|center|parent|admin)(\/|$)/.test(location.pathname);
  const isFullPage = !isPortalRoute || location.pathname === '/teacher/processing';
  const hasSidebar = isAuthenticated && !isFullPage && !isAuthRoute && !isExamFocusMode;

  // Sidebar pixel width (used for margin offset)
  const sidebarWidth = hasSidebar ? (sidebarCollapsed ? SIDEBAR_COLLAPSED : SIDEBAR_EXPANDED) : 0;

  return (
    <div
      className="app-root"
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--bg-app)',
        color: 'var(--text-primary)',
        width: '100%',
        maxWidth: '100vw',
        overflowX: 'clip'
      }}
    >
      {/* Fixed Sidebar — only in dashboard layouts */}
      {hasSidebar && (
        <Sidebar
          mobileSidebarOpen={mobileSidebarOpen}
          onClose={() => setMobileSidebarOpen(false)}
          isCollapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(c => !c)}
        />
      )}

      {/* Main content area — dynamically offset by sidebar width on desktop for both RTL and LTR */}
      <div
        className="app-content-wrapper"
        style={{
          marginRight: isRtl ? `${sidebarWidth}px` : 0,
          marginLeft: !isRtl ? `${sidebarWidth}px` : 0,
          transition: hasSidebar
            ? 'margin-right 0.25s cubic-bezier(0.4, 0, 0.2, 1), margin-left 0.25s cubic-bezier(0.4, 0, 0.2, 1)'
            : 'none',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Navbar (hidden during active exam focus mode to prevent accidental navigation) */}
        {!isAuthRoute && !isExamFocusMode && (
          <Navbar
            mobileSidebarOpen={mobileSidebarOpen}
            setMobileSidebarOpen={setMobileSidebarOpen}
            isFullPage={isFullPage}
            hasSidebar={hasSidebar}
          />
        )}

        {/* Pending Account Approval Banner on public pages only */}
        {!isAuthRoute && isFullPage && <EmailVerificationBanner />}

        {copiedOtpModal && (
          <div
            onClick={() => {
              navigator.clipboard?.writeText(copiedOtpModal).catch(() => {});
              setCopiedOtpModal(null);
              try { window.close(); } catch { /* ignore */ }
            }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9999,
              backgroundColor: 'rgba(11, 44, 88, 0.72)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px'
            }}
          >
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '16px',
                padding: '32px 36px',
                maxWidth: '400px',
                width: '100%',
                textAlign: 'center',
                boxShadow: '0 20px 50px rgba(11, 44, 88, 0.35)',
                border: '1px solid #dbe4f0'
              }}
            >
              <div style={{ fontSize: '15px', fontWeight: '800', color: '#0b2c58', marginBottom: '12px' }}>
                {lang === 'ar' ? 'تم نسخ رمز التحقق وملؤه تلقائياً!' : 'Verification code copied & filled!'}
              </div>
              <div
                dir="ltr"
                style={{
                  backgroundColor: '#0b2c58',
                  color: '#ffffff',
                  fontFamily: 'monospace',
                  fontSize: '28px',
                  fontWeight: '800',
                  letterSpacing: '6px',
                  padding: '14px 24px',
                  borderRadius: '8px',
                  marginBottom: '16px',
                  userSelect: 'all'
                }}
              >
                {copiedOtpModal}
              </div>
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%', padding: '11px', fontWeight: '700', fontSize: '14px' }}
              >
                {lang === 'ar' ? 'تأكيد النسخ والمتابعة' : 'Confirm Copy & Continue'}
              </button>
            </div>
          </div>
        )}

        {/* Page content */}
        {isFullPage ? (
          <main style={{ flex: 1 }}>
            {children}
          </main>
        ) : (
          <main
            className={`app-main-content ${hasSidebar ? 'has-mobile-bottom-nav' : ''}`}
            style={{ flex: 1, minWidth: 0, overflowY: 'auto' }}
          >
            {/* Mobile sidebar backdrop */}
            {mobileSidebarOpen && (
              <div
                onClick={() => setMobileSidebarOpen(false)}
                style={{
                  position: 'fixed',
                  inset: 0,
                  backgroundColor: 'rgba(0,0,0,0.48)',
                  zIndex: 1001,
                  backdropFilter: 'blur(3px)'
                }}
              />
            )}

            {children}
          </main>
        )}
      </div>

      {/* Global Universal Search (Ctrl+K) */}
      <SearchModal />

      {/* Thumb-Zone Mobile Bottom Navigation Bar (<= 991px on authenticated dashboards) */}
      {hasSidebar && (
        <MobileBottomNav
          onOpenMenu={() => setMobileSidebarOpen((v) => !v)}
          mobileSidebarOpen={mobileSidebarOpen}
        />
      )}

      {/* Global Realtime Floating Notification Toasts (Student, Teacher, Center & Super Admin) */}
      <LiveNotificationToasts />

      {/* First-Time Student Interactive Onboarding Guided Tour */}
      <StudentOnboardingTour />

      {/* Super Admin Continuous Subscription Request Alarm Bar */}
      <AdminSubscriptionAlarmBar />

      {/* Platform-Wide Voice & Action AI Assistant (hidden during active student exams) */}
      <VoiceAssistantWidget isExamFocusMode={isExamFocusMode} />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <StudentActivityProvider>
            <StudentNotificationsProvider>
            <TeacherNotificationsProvider>
            <CenterNotificationsProvider>
            <AdminNotificationsProvider>
            <ParentNotificationsProvider>
            <GroupsProvider>
            <CenterProvider>
              <BrowserRouter>
                <DialogProvider>
                  <BreadcrumbProvider>
                  <AppShell>
                    <Suspense fallback={<RouteLoadingFallback />}>
                    <Routes>
                    {/* Public & Website Routes */}
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/features" element={<FeaturesPage />} />
                    <Route path="/pricing" element={<PricingPage />} />
                    <Route path="/marketplace" element={<MarketplacePage />} />
                    <Route path="/verify" element={<CertificateVerifyView />} />
                    <Route path="/verify/:serialNumber" element={<CertificateVerifyView />} />

                    {/* Authentication Routes */}
                    <Route path="/login" element={<GuestOnlyRoute><LoginPage /></GuestOnlyRoute>} />
                    <Route path="/register" element={<GuestOnlyRoute><RegisterPage /></GuestOnlyRoute>} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />

                    {/* Teacher Routes */}
                    <Route path="/teacher" element={<ProtectedRoute allowedRoles={['teacher']}><Navigate to="/teacher/dashboard" replace /></ProtectedRoute>} />
                    <Route path="/teacher/dashboard" element={<ProtectedRoute allowedRoles={['teacher']}><TeacherDashboard /></ProtectedRoute>} />
                    <Route path="/teacher/courses" element={<ProtectedRoute allowedRoles={['teacher']}><TeacherCoursesView /></ProtectedRoute>} />
                    <Route path="/teacher/exams" element={<ProtectedRoute allowedRoles={['teacher']}><TeacherSubscriptionGate feature="exams"><TeacherExamsView /></TeacherSubscriptionGate></ProtectedRoute>} />
                    <Route path="/teacher/homework" element={<ProtectedRoute allowedRoles={['teacher']}><TeacherSubscriptionGate feature="homework"><TeacherHomeworkView /></TeacherSubscriptionGate></ProtectedRoute>} />
                    <Route path="/teacher/league" element={<ProtectedRoute allowedRoles={['teacher']}><TeacherSubscriptionGate feature="leagues"><TeacherLeagueView /></TeacherSubscriptionGate></ProtectedRoute>} />
                    <Route path="/teacher/analytics" element={<ProtectedRoute allowedRoles={['teacher']}><Navigate to="/teacher/dashboard" replace /></ProtectedRoute>} />
                    <Route path="/teacher/certificates" element={<ProtectedRoute allowedRoles={['teacher']}><TeacherSubscriptionGate feature="certificates"><TeacherCertificatesView /></TeacherSubscriptionGate></ProtectedRoute>} />
                    <Route path="/teacher/notifications" element={<ProtectedRoute allowedRoles={['teacher']}><TeacherNotificationsView /></ProtectedRoute>} />
                    <Route path="/teacher/settings" element={<ProtectedRoute allowedRoles={['teacher']}><TeacherSettingsView /></ProtectedRoute>} />
                    <Route path="/teacher/studio" element={<ProtectedRoute allowedRoles={['teacher']}><RecordingStudio /></ProtectedRoute>} />
                    <Route path="/teacher/workspace" element={<ProtectedRoute allowedRoles={['teacher']}><LessonWorkspace /></ProtectedRoute>} />
                    <Route path="/teacher/classes" element={<ProtectedRoute allowedRoles={['teacher']}><ClassManager /></ProtectedRoute>} />
                    <Route path="/teacher/schedule" element={<ProtectedRoute allowedRoles={['teacher']}><TeacherSubscriptionGate feature="schedule"><ClassManager defaultTab="schedule" /></TeacherSubscriptionGate></ProtectedRoute>} />
                    <Route path="/teacher/students" element={<ProtectedRoute allowedRoles={['teacher']}><StudentRoster /></ProtectedRoute>} />
                    <Route path="/teacher/financials" element={<ProtectedRoute allowedRoles={['teacher']}><TeacherSubscriptionGate feature="financials"><TeacherFinancials /></TeacherSubscriptionGate></ProtectedRoute>} />
                    <Route path="/teacher/billing" element={<ProtectedRoute allowedRoles={['teacher']}><TeacherBillingView /></ProtectedRoute>} />
                    <Route path="/teacher/processing" element={<ProtectedRoute allowedRoles={['teacher']}><TeacherSubscriptionGate feature="ai_processing"><AIProcessingScreen /></TeacherSubscriptionGate></ProtectedRoute>} />

                    {/* Student Routes */}
                    <Route path="/join-group/:code" element={<ProtectedRoute allowedRoles={['student']}><JoinGroupRedirect /></ProtectedRoute>} />
                    <Route path="/student" element={<ProtectedRoute allowedRoles={['student']}><Navigate to="/student/dashboard" replace /></ProtectedRoute>} />
                    <Route path="/student/dashboard" element={<ProtectedRoute allowedRoles={['student']}><StudentDashboard /></ProtectedRoute>} />
                    <Route path="/student/groups" element={<ProtectedRoute allowedRoles={['student']}><StudentGroupsView /></ProtectedRoute>} />
                    <Route path="/student/classes" element={<ProtectedRoute allowedRoles={['student']}><StudentGroupsView /></ProtectedRoute>} />
                    <Route path="/student/schedule" element={<ProtectedRoute allowedRoles={['student']}><StudentGroupsView defaultTab="schedule" /></ProtectedRoute>} />
                    <Route path="/student/courses" element={<ProtectedRoute allowedRoles={['student']}><StudentCoursesView /></ProtectedRoute>} />
                    <Route path="/student/lesson" element={<ProtectedRoute allowedRoles={['student']}><StudentLessonView /></ProtectedRoute>} />
                    <Route path="/student/quiz" element={<ProtectedRoute allowedRoles={['student']}><StudentSubscriptionGate feature="quiz"><StudentQuizView /></StudentSubscriptionGate></ProtectedRoute>} />
                    <Route path="/student/homework" element={<ProtectedRoute allowedRoles={['student']}><StudentHomeworkView /></ProtectedRoute>} />
                    <Route path="/student/exam" element={<ProtectedRoute allowedRoles={['student']}><ExamTakingView /></ProtectedRoute>} />
                    <Route path="/student/smart-lecture" element={<ProtectedRoute allowedRoles={['student']}><StudentSubscriptionGate feature="smart-lecture"><StudentSmartLectureView /></StudentSubscriptionGate></ProtectedRoute>} />
                    <Route path="/student/converted-lectures" element={<ProtectedRoute allowedRoles={['student']}><StudentSubscriptionGate feature="converted-lectures"><StudentConvertedLecturesView /></StudentSubscriptionGate></ProtectedRoute>} />
                    <Route path="/student/revision" element={<ProtectedRoute allowedRoles={['student']}><StudentSubscriptionGate feature="revision"><StudentRevisionView /></StudentSubscriptionGate></ProtectedRoute>} />
                    <Route path="/student/league" element={<ProtectedRoute allowedRoles={['student']}><StudentSubscriptionGate feature="league"><StudentLeagueView /></StudentSubscriptionGate></ProtectedRoute>} />
                    <Route path="/student/analytics" element={<ProtectedRoute allowedRoles={['student']}><Navigate to="/student/league" replace /></ProtectedRoute>} />
                    <Route path="/student/gamification" element={<ProtectedRoute allowedRoles={['student']}><StudentSubscriptionGate feature="gamification"><StudentGamificationView /></StudentSubscriptionGate></ProtectedRoute>} />
                    <Route path="/student/achievements" element={<ProtectedRoute allowedRoles={['student']}><Navigate to="/student/gamification" replace /></ProtectedRoute>} />
                    <Route path="/student/certificates" element={<ProtectedRoute allowedRoles={['student']}><StudentSubscriptionGate feature="certificates"><StudentCertificatesView /></StudentSubscriptionGate></ProtectedRoute>} />
                    <Route path="/student/billing" element={<ProtectedRoute allowedRoles={['student']}><StudentBillingView /></ProtectedRoute>} />
                    <Route path="/student/weak-areas" element={<ProtectedRoute allowedRoles={['student']}><StudentSubscriptionGate feature="weak-areas"><WeakAreasHub /></StudentSubscriptionGate></ProtectedRoute>} />
                    <Route path="/student/notifications" element={<ProtectedRoute allowedRoles={['student']}><StudentNotificationsView /></ProtectedRoute>} />
                    <Route path="/student/settings" element={<ProtectedRoute allowedRoles={['student']}><StudentSettingsView /></ProtectedRoute>} />

                    {/* Parent Portal Route */}
                    <Route path="/parent" element={<ProtectedRoute allowedRoles={['parent']}><Navigate to="/parent/dashboard" replace /></ProtectedRoute>} />
                    <Route path="/parent/dashboard" element={<ProtectedRoute allowedRoles={['parent']}><ParentDashboard /></ProtectedRoute>} />
                    <Route path="/parent/notifications" element={<ProtectedRoute allowedRoles={['parent']}><ParentNotificationsView /></ProtectedRoute>} />

                    {/* Center Portal Routes */}
                    <Route path="/center" element={<ProtectedRoute allowedRoles={['center']}><Navigate to="/center/dashboard" replace /></ProtectedRoute>} />
                    <Route path="/center/dashboard" element={<ProtectedRoute allowedRoles={['center']}><CenterDashboard /></ProtectedRoute>} />
                    <Route path="/center/groups" element={<ProtectedRoute allowedRoles={['center']}><CenterGroupsView /></ProtectedRoute>} />
                    <Route path="/center/groups/:groupId" element={<ProtectedRoute allowedRoles={['center']}><CenterGroupsView /></ProtectedRoute>} />
                    <Route path="/center/exams" element={<ProtectedRoute allowedRoles={['center']}><CenterExamsView /></ProtectedRoute>} />
                    <Route path="/center/homework" element={<ProtectedRoute allowedRoles={['center']}><CenterHomeworkView /></ProtectedRoute>} />
                    <Route path="/center/halls" element={<ProtectedRoute allowedRoles={['center']}><CenterHallsView /></ProtectedRoute>} />
                    <Route path="/center/attendance" element={<ProtectedRoute allowedRoles={['center']}><Navigate to="/center/groups" replace /></ProtectedRoute>} />
                    <Route path="/center/financials" element={<ProtectedRoute allowedRoles={['center']}><Navigate to="/center/operations" replace /></ProtectedRoute>} />
                    <Route path="/center/operations" element={<ProtectedRoute allowedRoles={['center']}><CenterOperationsView /></ProtectedRoute>} />
                    <Route path="/center/billing" element={<ProtectedRoute allowedRoles={['center']}><CenterBillingView /></ProtectedRoute>} />
                    <Route path="/center/notifications" element={<ProtectedRoute allowedRoles={['center']}><CenterNotificationsView /></ProtectedRoute>} />
                    <Route path="/center/settings" element={<ProtectedRoute allowedRoles={['center']}><CenterSettingsView /></ProtectedRoute>} />

                    {/* Admin Portal Route (Strictly guarded by verified server admin session) */}
                    <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
                    <Route
                      path="/admin/dashboard"
                      element={
                        <AdminRouteGuard>
                          <AdminDashboard />
                        </AdminRouteGuard>
                      }
                    />
                    <Route
                      path="/admin/notifications"
                      element={
                        <AdminRouteGuard>
                          <AdminNotificationsView />
                        </AdminRouteGuard>
                      }
                    />

                    {/* Branded 404 Not Found Route */}
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                    </Suspense>
                </AppShell>
              </BreadcrumbProvider>
              </DialogProvider>
            </BrowserRouter>
          </CenterProvider>
            </GroupsProvider>
            </ParentNotificationsProvider>
            </AdminNotificationsProvider>
            </CenterNotificationsProvider>
            </TeacherNotificationsProvider>
            </StudentNotificationsProvider>
          </StudentActivityProvider>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
