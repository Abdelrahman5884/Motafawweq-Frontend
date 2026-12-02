import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

/**
 * SuperAdmin Route Guard.
 * - Requires a live server-verified Bearer token with role === 'admin'.
 * - Redirects guests to /login and non-admin signed-in users to their own portal.
 */
export const AdminRouteGuard = ({ children }) => {
  const location = useLocation();
  const { isVerifiedAdmin, isAuthenticated, currentUser, authLoading } = useAuth();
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

  if (isVerifiedAdmin) {
    return children;
  }

  if (isAuthenticated && currentUser && currentUser.role !== 'admin') {
    return <Navigate to={currentUser.defaultRoute || '/'} replace />;
  }

  const target = `${location.pathname}${location.search || ''}`;
  const qs = new URLSearchParams();
  if (target && target !== '/' && !target.startsWith('/login')) {
    qs.set('redirect', target);
  }
  const suffix = qs.toString();
  return <Navigate to={suffix ? `/login?${suffix}` : '/login'} replace />;
};

export default AdminRouteGuard;
