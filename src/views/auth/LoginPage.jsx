import React, { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { 
  BookOpen, 
  GraduationCap, 
  Users, 
  Building2, 
  ArrowRight, 
  ArrowLeft 
} from 'lucide-react';
import { RoleSelectorTabs, LoginForm } from '../../features/auth/login';

const VALID_LOGIN_ROLES = new Set(['student', 'teacher', 'parent', 'center', 'admin']);

export const LoginPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();
  const { lang, t, isRtl } = useLanguage();

  const rawRoleParam = searchParams.get('role');
  const initialRole = VALID_LOGIN_ROLES.has(rawRoleParam) ? rawRoleParam : 'student';
  const [selectedRole, setSelectedRole] = useState(initialRole);
  const [emailOrPhone, setEmailOrPhone] = useState(() => searchParams.get('email') || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleRoleTabChange = (roleKey) => {
    setSelectedRole(roleKey);
    setErrorMsg('');
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoading(true);

    try {
      const targetRoute = await login({
        email: emailOrPhone,
        password,
        role: selectedRole,
        rememberMe
      });
      const rawRedirect = searchParams.get('redirect') || '';
      const isSafeRedirect =
        rawRedirect.startsWith('/') &&
        !rawRedirect.startsWith('//') &&
        !rawRedirect.startsWith('/login') &&
        !rawRedirect.startsWith('/register');
      const resolvedPrefix = targetRoute.split('/').slice(0, 2).join('/');
      navigate(isSafeRedirect && rawRedirect.startsWith(resolvedPrefix) ? rawRedirect : targetRoute, { replace: true });
    } catch (err) {
      setErrorMsg(
        err?.message ||
          (lang === 'ar' ? 'فشل تسجيل الدخول، تحقق من البريد وكلمة المرور.' : 'Login failed. Please check your credentials.')
      );
    } finally {
      setIsLoading(false);
    }
  };


  const roleOptions = [
    { id: 'student', label: lang === 'ar' ? 'طالب' : 'Student', icon: BookOpen },
    { id: 'teacher', label: lang === 'ar' ? 'معلم' : 'Teacher', icon: GraduationCap },
    { id: 'parent', label: lang === 'ar' ? 'ولي أمر' : 'Parent', icon: Users },
    { id: 'center', label: lang === 'ar' ? 'سنتر' : 'Center', icon: Building2 }
  ];

  return (
    <div className="auth-page-container">
      <div className="auth-split-card">
        {/* Form Panel */}
        <div className="auth-split-form">
          <div style={{ textAlign: 'center', marginBottom: '20px' }}>
            <h1 style={{ fontSize: '22px', fontWeight: '900', color: 'var(--text-primary)', marginBottom: '4px' }}>
              {t('loginTitle')}
            </h1>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              {t('loginSubtitle')}
            </p>
          </div>

          <RoleSelectorTabs
            roleOptions={roleOptions}
            selectedRole={selectedRole}
            onRoleChange={handleRoleTabChange}
          />

          <LoginForm
            selectedRole={selectedRole}
            emailOrPhone={emailOrPhone}
            setEmailOrPhone={setEmailOrPhone}
            password={password}
            setPassword={setPassword}
            rememberMe={rememberMe}
            setRememberMe={setRememberMe}
            isLoading={isLoading}
            errorMsg={errorMsg}
            onSubmit={handleLoginSubmit}
          />

          <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '13px', color: 'var(--text-secondary)' }}>
            {t('dontHaveAccount')}{' '}
            <Link to="/register" style={{ color: 'var(--primary)', fontWeight: '700', textDecoration: 'none' }}>
              {t('signUpBtn')}
            </Link>
          </div>

          <div style={{ textAlign: 'center', marginTop: '14px' }}>
            <Link to="/" style={{ color: 'var(--text-muted)', fontSize: '12px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              {isRtl ? <ArrowRight size={13} /> : <ArrowLeft size={13} />}
              {lang === 'ar' ? 'العودة للصفحة الرئيسية' : 'Back to Home'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
