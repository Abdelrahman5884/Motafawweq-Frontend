import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { EmailVerificationBanner } from '../../features/auth/common';

/**
 * Guards authenticated portal routes (/student/*, /teacher/*, /parent/*, /center/*).
 * - Waits cleanly with a bounded loading state while initial session hydration finishes.
 * - Redirects unauthenticated visitors immediately to /login?redirect=<currentPath>
 *   so raw "Unauthenticated" errors or mock user fallbacks never appear.
 * - Redirects cross-role navigation to the authenticated user's own dashboard.
 */
export const ProtectedRoute = ({ allowedRoles = null, children }) => {
  const location = useLocation();
  const { authLoading, isAuthenticated, hasActiveToken, currentRole, currentUser } = useAuth();
  const { lang } = useLanguage();
  const isAr = lang === 'ar';

  if (authLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        style={{
          minHeight: 'calc(100vh - 140px)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '14px',
          padding: '32px 20px',
          color: 'var(--text-secondary)',
          fontFamily: 'var(--font-arabic, sans-serif)',
        }}
      >
        <div
          style={{
            width: '38px',
            height: '38px',
            borderRadius: '50%',
            border: '3px solid var(--border-subtle)',
            borderTopColor: 'var(--primary)',
            animation: 'spin 0.75s linear infinite',
          }}
        />
        <span style={{ fontSize: '13.5px', fontWeight: '700' }}>
          {isAr ? 'جاري التحقق من الجلسة...' : 'Verifying session...'}
        </span>
      </div>
    );
  }

  if (!isAuthenticated || !hasActiveToken || !currentUser) {
    const target = `${location.pathname}${location.search || ''}`;
    const roleHint = location.pathname.startsWith('/teacher')
      ? 'teacher'
      : location.pathname.startsWith('/parent')
        ? 'parent'
        : location.pathname.startsWith('/center')
          ? 'center'
          : 'student';
    const qs = new URLSearchParams();
    if (roleHint !== 'student') qs.set('role', roleHint);
    if (target && target !== '/' && !target.startsWith('/login')) {
      qs.set('redirect', target);
    }
    const suffix = qs.toString();
    return <Navigate to={suffix ? `/login?${suffix}` : '/login'} replace />;
  }

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0 && !allowedRoles.includes(currentRole)) {
    const fallbackRoute = currentUser?.defaultRoute || `/${currentRole || 'student'}/dashboard`;
    return <Navigate to={fallbackRoute} replace />;
  }

  if (currentUser?.email_verified === false || currentUser?.status === 'pending') {
    return <EmailVerificationBanner variant="gate" />;
  }

  return children;
};

/**
 * Prevents already signed-in users from staying on /login or /register.
 */
export const GuestOnlyRoute = ({ children }) => {
  const location = useLocation();
  const { authLoading, isAuthenticated, hasActiveToken, currentUser, currentRole } = useAuth();

  if (!authLoading && isAuthenticated && hasActiveToken && currentUser) {
    const params = new URLSearchParams(location.search);
    const rawRedirect = params.get('redirect') || '';
    const isSafeInternal =
      rawRedirect.startsWith('/') &&
      !rawRedirect.startsWith('//') &&
      !rawRedirect.startsWith('/login') &&
      !rawRedirect.startsWith('/register');

    const rolePrefix = `/${currentRole || 'student'}`;
    if (isSafeInternal && (rawRedirect.startsWith(rolePrefix) || currentRole === 'admin')) {
      return <Navigate to={rawRedirect} replace />;
    }

    const defaultTarget = currentUser?.defaultRoute || `${rolePrefix}/dashboard`;
    return <Navigate to={defaultTarget} replace />;
  }

  return children;
};
