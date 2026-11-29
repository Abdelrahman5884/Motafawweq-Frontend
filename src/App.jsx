import React, { useEffect, useState } from 'react';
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

// Layout Components
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { SearchModal } from './components/search/SearchModal';
import { LiveNotificationToasts } from './components/common/LiveNotificationToasts';
import { AdminSubscriptionAlarmBar } from './components/admin/AdminSubscriptionAlarmBar';

// Auth Views
import { LoginPage } from './views/auth/LoginPage';
import { RegisterPage } from './views/auth/RegisterPage';
import { ForgotPasswordPage } from './views/auth/ForgotPasswordPage';
import { EmailVerificationBanner } from './features/auth/common';

// Public Views
import { LandingPage } from './views/public/LandingPage';
import { FeaturesPage } from './views/public/FeaturesPage';
import { PricingPage } from './views/public/PricingPage';
import { MarketplacePage } from './views/public/MarketplacePage';
import { CertificateVerifyView } from './views/public/CertificateVerifyView';

// Teacher Views
import { TeacherDashboard } from './views/teacher/TeacherDashboard';
import { TeacherCoursesView } from './views/teacher/TeacherCoursesView';
import { TeacherExamsView } from './views/teacher/TeacherExamsView';
import { TeacherHomeworkView } from './views/teacher/TeacherHomeworkView';
import { TeacherLeagueView } from './views/teacher/TeacherLeagueView';
import { TeacherCertificatesView } from './views/teacher/TeacherCertificatesView';
import { TeacherSettingsView } from './views/teacher/TeacherSettingsView';
import { TeacherNotificationsView } from './views/teacher/TeacherNotificationsView';
import { TeacherBillingView } from './views/teacher/TeacherBillingView';
import { RecordingStudio } from './views/teacher/RecordingStudio';
import { LessonWorkspace } from './views/teacher/LessonWorkspace';
import { ClassManager } from './views/teacher/ClassManager';
import { StudentRoster } from './views/teacher/StudentRoster';
import { TeacherFinancials } from './views/teacher/TeacherFinancials';
import { AIProcessingScreen } from './views/teacher/AIProcessingScreen';
import { TeacherSubscriptionGate } from './components/teacher/TeacherSubscriptionGate';

import { GroupsProvider } from './context/GroupsContext';

// Student Views
import { StudentDashboard } from './views/student/StudentDashboard';
import { StudentCoursesView } from './views/student/StudentCoursesView';
import { StudentLessonView } from './views/student/StudentLessonView';
import { StudentQuizView } from './views/student/StudentQuizView';
import { StudentHomeworkView } from './views/student/StudentHomeworkView';
import { ExamTakingView } from './views/student/ExamTakingView';
import { StudentSmartLectureView } from './views/student/StudentSmartLectureView';
import { StudentConvertedLecturesView } from './views/student/StudentConvertedLecturesView';
import { StudentRevisionView } from './views/student/StudentRevisionView';
import { StudentLeagueView } from './views/student/StudentLeagueView';
import { StudentAnalyticsView } from './views/student/StudentAnalyticsView';
import { StudentGamificationView } from './views/student/StudentGamificationView';
import { StudentCertificatesView } from './views/student/StudentCertificatesView';
import { StudentBillingView } from './views/student/StudentBillingView';
import { WeakAreasHub } from './views/student/WeakAreasHub';
import { StudentSettingsView } from './views/student/StudentSettingsView';
import { StudentNotificationsView } from './views/student/StudentNotificationsView';
import { StudentGroupsView } from './views/student/StudentGroupsView';
import { StudentSubscriptionGate } from './components/student/StudentSubscriptionGate';

// Parent Views
import { ParentDashboard } from './views/parent/ParentDashboard';
import { ParentNotificationsView } from './views/parent/ParentNotificationsView';

import { CenterDashboard } from './views/center/CenterDashboard';
import { CenterHallsView } from './views/center/CenterHallsView';
import { CenterAttendanceView } from './views/center/CenterAttendanceView';
import { CenterFinancialsView } from './views/center/CenterFinancialsView';
import { CenterOperationsView } from './views/center/CenterOperationsView';
import { CenterBillingView } from './views/center/CenterBillingView';
import { CenterSettingsView } from './views/center/CenterSettingsView';
import { CenterNotificationsView } from './views/center/CenterNotificationsView';
import { CenterGroupsView } from './views/center/CenterGroupsView';
import { CenterProvider } from './context/CenterContext';

// Admin Views
import { AdminDashboard } from './views/admin/AdminDashboard';
import { AdminNotificationsView } from './views/admin/AdminNotificationsView';
import { AdminRouteGuard } from './components/admin/AdminRouteGuard';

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
  const { setRouterNavigator, isVerifiedAdmin } = useAuth();
  const { isRtl, lang } = useLanguage();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [copiedOtpModal, setCopiedOtpModal] = useState(null);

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

  const fullPageRoutes = [
    '/',
    '/features',
    '/pricing',
    '/marketplace',
    '/login',
    '/register',
    '/forgot-password',
    '/teacher/processing'
  ];

  const authRoutes = ['/login', '/register', '/forgot-password'];
  const isAdminRoute = location.pathname.startsWith('/admin');
  const isLockedAdminVault = isAdminRoute && !isVerifiedAdmin;
  const isAuthRoute = authRoutes.includes(location.pathname) || isLockedAdminVault;
  const isVerifyRoute = location.pathname === '/verify' || location.pathname.startsWith('/verify/');
  const isFullPage = fullPageRoutes.includes(location.pathname) || isVerifyRoute || isLockedAdminVault;
  const hasSidebar = !isFullPage && !isAuthRoute;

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
        overflowX: 'hidden'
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
          transition: 'margin-right 0.25s cubic-bezier(0.4, 0, 0.2, 1), margin-left 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Navbar */}
        {!isAuthRoute && (
          <Navbar
            mobileSidebarOpen={mobileSidebarOpen}
            setMobileSidebarOpen={setMobileSidebarOpen}
            isFullPage={isFullPage}
            hasSidebar={hasSidebar}
          />
        )}

        {/* Email OTP Verification / Pending Approval Banner */}
        {!isAuthRoute && <EmailVerificationBanner />}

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
            className="app-main-content"
            style={{ flex: 1, minWidth: 0, overflowY: 'auto' }}
          >
            {/* Mobile menu button — only on dashboard pages (hidden on focused lesson view) */}
            {hasSidebar && !location.pathname.includes('/lesson/') && (
              <button
                className="mobile-sidebar-toggle"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="فتح القائمة"
                style={{
                  position: 'fixed',
                  bottom: '20px',
                  left: '20px',
                  zIndex: 997,
                  width: '52px',
                  height: '52px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--primary)',
                  color: '#fff',
                  border: 'none',
                  display: 'none',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 8px 24px rgba(21, 136, 199, 0.35)',
                  cursor: 'pointer'
                }}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <line x1="3" y1="6" x2="21" y2="6"/>
                  <line x1="3" y1="12" x2="21" y2="12"/>
                  <line x1="3" y1="18" x2="21" y2="18"/>
                </svg>
              </button>
            )}

            {/* Mobile sidebar backdrop */}
            {mobileSidebarOpen && (
              <div
                onClick={() => setMobileSidebarOpen(false)}
                style={{
                  position: 'fixed',
                  inset: 0,
                  backgroundColor: 'rgba(0,0,0,0.45)',
                  zIndex: 998,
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

      {/* Global Realtime Floating Notification Toasts (Student, Teacher, Center & Super Admin) */}
      <LiveNotificationToasts />

      {/* Super Admin Continuous Subscription Request Alarm Bar */}
      <AdminSubscriptionAlarmBar />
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
                    <Routes>
                    {/* Public & Website Routes */}
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/features" element={<FeaturesPage />} />
                    <Route path="/pricing" element={<PricingPage />} />
                    <Route path="/marketplace" element={<MarketplacePage />} />
                    <Route path="/verify" element={<CertificateVerifyView />} />
                    <Route path="/verify/:serialNumber" element={<CertificateVerifyView />} />

                    {/* Authentication Routes */}
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />

                    {/* Teacher Routes */}
                    <Route path="/teacher" element={<Navigate to="/teacher/dashboard" replace />} />
                    <Route path="/teacher/dashboard" element={<TeacherDashboard />} />
                    <Route path="/teacher/courses" element={<TeacherCoursesView />} />
                    <Route path="/teacher/exams" element={<TeacherSubscriptionGate feature="exams"><TeacherExamsView /></TeacherSubscriptionGate>} />
                    <Route path="/teacher/homework" element={<TeacherSubscriptionGate feature="homework"><TeacherHomeworkView /></TeacherSubscriptionGate>} />
                    <Route path="/teacher/league" element={<TeacherSubscriptionGate feature="leagues"><TeacherLeagueView /></TeacherSubscriptionGate>} />
                    <Route path="/teacher/analytics" element={<Navigate to="/teacher/dashboard" replace />} />
                    <Route path="/teacher/certificates" element={<TeacherSubscriptionGate feature="certificates"><TeacherCertificatesView /></TeacherSubscriptionGate>} />
                    <Route path="/teacher/notifications" element={<TeacherNotificationsView />} />
                    <Route path="/teacher/settings" element={<TeacherSettingsView />} />
                    <Route path="/teacher/studio" element={<RecordingStudio />} />
                    <Route path="/teacher/workspace" element={<LessonWorkspace />} />
                    <Route path="/teacher/classes" element={<ClassManager />} />
                    <Route path="/teacher/schedule" element={<TeacherSubscriptionGate feature="schedule"><ClassManager defaultTab="schedule" /></TeacherSubscriptionGate>} />
                    <Route path="/teacher/students" element={<StudentRoster />} />
                    <Route path="/teacher/financials" element={<TeacherSubscriptionGate feature="financials"><TeacherFinancials /></TeacherSubscriptionGate>} />
                    <Route path="/teacher/billing" element={<TeacherBillingView />} />
                    <Route path="/teacher/processing" element={<TeacherSubscriptionGate feature="ai_processing"><AIProcessingScreen /></TeacherSubscriptionGate>} />

                    {/* Student Routes */}
                    <Route path="/join-group/:code" element={<JoinGroupRedirect />} />
                    <Route path="/student" element={<Navigate to="/student/dashboard" replace />} />
                    <Route path="/student/dashboard" element={<StudentDashboard />} />
                    <Route path="/student/groups" element={<StudentGroupsView />} />
                    <Route path="/student/classes" element={<StudentGroupsView />} />
                    <Route path="/student/schedule" element={<StudentGroupsView defaultTab="schedule" />} />
                    <Route path="/student/courses" element={<StudentCoursesView />} />
                    <Route path="/student/lesson" element={<StudentLessonView />} />
                    <Route path="/student/quiz" element={<StudentSubscriptionGate feature="quiz"><StudentQuizView /></StudentSubscriptionGate>} />
                    <Route path="/student/homework" element={<StudentHomeworkView />} />
                    <Route path="/student/exam" element={<ExamTakingView />} />
                    <Route path="/student/smart-lecture" element={<StudentSubscriptionGate feature="smart-lecture"><StudentSmartLectureView /></StudentSubscriptionGate>} />
                    <Route path="/student/converted-lectures" element={<StudentSubscriptionGate feature="converted-lectures"><StudentConvertedLecturesView /></StudentSubscriptionGate>} />
                    <Route path="/student/revision" element={<StudentSubscriptionGate feature="revision"><StudentRevisionView /></StudentSubscriptionGate>} />
                    <Route path="/student/league" element={<StudentSubscriptionGate feature="league"><StudentLeagueView /></StudentSubscriptionGate>} />
                    <Route path="/student/analytics" element={<Navigate to="/student/league" replace />} />
                    <Route path="/student/gamification" element={<StudentSubscriptionGate feature="gamification"><StudentGamificationView /></StudentSubscriptionGate>} />
                    <Route path="/student/certificates" element={<StudentSubscriptionGate feature="certificates"><StudentCertificatesView /></StudentSubscriptionGate>} />
                    <Route path="/student/billing" element={<StudentBillingView />} />
                    <Route path="/student/weak-areas" element={<StudentSubscriptionGate feature="weak-areas"><WeakAreasHub /></StudentSubscriptionGate>} />
                    <Route path="/student/notifications" element={<StudentNotificationsView />} />
                    <Route path="/student/settings" element={<StudentSettingsView />} />

                    {/* Parent Portal Route */}
                    <Route path="/parent" element={<Navigate to="/parent/dashboard" replace />} />
                    <Route path="/parent/dashboard" element={<ParentDashboard />} />
                    <Route path="/parent/notifications" element={<ParentNotificationsView />} />

                    {/* Center Portal Routes */}
                    <Route path="/center" element={<Navigate to="/center/dashboard" replace />} />
                    <Route path="/center/dashboard" element={<CenterDashboard />} />
                    <Route path="/center/groups" element={<CenterGroupsView />} />
                    <Route path="/center/groups/:groupId" element={<CenterGroupsView />} />
                    <Route path="/center/halls" element={<CenterHallsView />} />
                    <Route path="/center/attendance" element={<Navigate to="/center/groups" replace />} />
                    <Route path="/center/financials" element={<Navigate to="/center/operations" replace />} />
                    <Route path="/center/operations" element={<CenterOperationsView />} />
                    <Route path="/center/billing" element={<CenterBillingView />} />
                    <Route path="/center/notifications" element={<CenterNotificationsView />} />
                    <Route path="/center/settings" element={<CenterSettingsView />} />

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

                    {/* Fallback Catch-all Route */}
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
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
