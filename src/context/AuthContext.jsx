import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService, tokenStorage } from '../services/api';
import { normalizeStudentPlanTier } from '../constants/studentPlanFeatures';
import { normalizeTeacherPlanTier, getTeacherPlanQuotas } from '../constants/teacherPlanFeatures';
import { normalizeCenterPlanTier, getCenterPlanQuotas } from '../constants/centerPlanFeatures';

export const ROLES = {
  teacher: {
    id: 'teacher',
    name: '',
    nameAr: '',
    roleLabel: 'Teacher',
    roleLabelAr: 'معلم',
    email: '',
    phone: '',
    avatar: null,
    plan_tier: 'free',
    center: '',
    grade: '',
    defaultRoute: '/teacher/dashboard'
  },
  student: {
    id: 'student',
    name: '',
    nameAr: '',
    roleLabel: 'Student',
    roleLabelAr: 'طالب',
    email: '',
    phone: '',
    student_code: null,
    studentCode: '',
    avatar: null,
    plan_tier: 'free',
    center: '',
    grade: 'الصف الثالث الثانوي',
    defaultRoute: '/student/dashboard'
  },
  parent: {
    id: 'parent',
    name: '',
    nameAr: '',
    roleLabel: 'Parent Account',
    roleLabelAr: 'حساب ولي أمر',
    email: '',
    phone: '',
    avatar: null,
    center: '',
    defaultRoute: '/parent/dashboard'
  },
  center: {
    id: 'center',
    name: '',
    nameAr: '',
    roleLabel: 'Center Director',
    roleLabelAr: 'إدارة السنتر',
    email: '',
    phone: '',
    avatar: null,
    center: '',
    defaultRoute: '/center/dashboard'
  },
  admin: {
    id: 'admin',
    name: '',
    nameAr: '',
    roleLabel: 'Platform Director',
    roleLabelAr: 'مدير منصة متفوّق',
    email: '',
    phone: '',
    avatar: null,
    center: '',
    defaultRoute: '/admin/dashboard'
  }
};

export const DEMO_PASSWORD = '';

/**
 * Merges a backend UserResource payload with frontend role defaults & local profile extras.
 */
function buildFrontendUser(apiUser, extras = {}) {
  const roleKey = ROLES[apiUser?.role] ? apiUser.role : (ROLES[extras?.role] ? extras.role : 'student');
  const baseRole = ROLES[roleKey] || ROLES.student;

  const grade = extras.grade || baseRole.grade || 'الصف الثالث الثانوي';
  const track = extras.track || 'علمي علوم';
  const displayName = apiUser?.name || extras.fullName || extras.name || baseRole.name;
  const hasApiAvatarField = Boolean(apiUser && Object.prototype.hasOwnProperty.call(apiUser, 'avatar'));
  const resolvedAvatar = hasApiAvatarField
    ? (apiUser.avatar || null)
    : (Object.prototype.hasOwnProperty.call(extras, 'avatar') ? (extras.avatar || null) : (baseRole.avatar || null));
  const hasApiPlanField = Boolean(apiUser && Object.prototype.hasOwnProperty.call(apiUser, 'plan_tier'));
  const rawPlanTier = hasApiPlanField ? apiUser.plan_tier : (extras.plan_tier ?? baseRole.plan_tier ?? 'free');
  const resolvedPlanTier = roleKey === 'center'
    ? normalizeCenterPlanTier(rawPlanTier)
    : roleKey === 'teacher'
    ? normalizeTeacherPlanTier(rawPlanTier)
    : normalizeStudentPlanTier(rawPlanTier);

  const hasArabic = (val) => typeof val === 'string' && /[\u0600-\u06FF]/.test(val);
  const resolvedRoleLabelEn =
    (extras.roleLabel && !hasArabic(extras.roleLabel) ? extras.roleLabel : null) ||
    (apiUser?.role_label_en && !hasArabic(apiUser.role_label_en) ? apiUser.role_label_en : null) ||
    (apiUser?.role_label && !hasArabic(apiUser.role_label) ? apiUser.role_label : null) ||
    baseRole.roleLabel;
  const resolvedRoleLabelAr =
    (extras.roleLabelAr && hasArabic(extras.roleLabelAr) ? extras.roleLabelAr : null) ||
    (apiUser?.role_label && hasArabic(apiUser.role_label) ? apiUser.role_label : null) ||
    baseRole.roleLabelAr;

  return {
    ...baseRole,
    ...extras,
    id: apiUser?.id ?? extras.id ?? baseRole.id,
    name: displayName,
    nameAr: apiUser?.name_ar || apiUser?.name || extras.nameAr || displayName || baseRole.nameAr,
    nameEn: apiUser?.name_en || extras.nameEn || apiUser?.name || displayName || '',
    centerNameAr: apiUser?.center_name_ar || extras.centerNameAr || extras.center || '',
    centerNameEn: apiUser?.center_name_en || apiUser?.center_name_ar || extras.centerNameEn || extras.center || '',
    center: apiUser?.center_name_ar || extras.center || baseRole.center || '',
    email: apiUser && Object.prototype.hasOwnProperty.call(apiUser, 'email')
      ? (apiUser.email || '')
      : (extras.email ?? baseRole.email),
    phone: apiUser && Object.prototype.hasOwnProperty.call(apiUser, 'phone')
      ? (apiUser.phone || '')
      : (extras.phone ?? baseRole.phone),
    avatar: resolvedAvatar,
    plan_tier: resolvedPlanTier,
    unlocked_features: apiUser?.unlocked_features || extras.unlocked_features || null,
    ai_credits: apiUser?.ai_credits || extras.ai_credits || null,
    plan_quotas: apiUser?.plan_quotas || extras.plan_quotas || (
      roleKey === 'teacher'
        ? getTeacherPlanQuotas(resolvedPlanTier)
        : roleKey === 'center'
        ? getCenterPlanQuotas(resolvedPlanTier)
        : null
    ),
    role: roleKey,
    roleLabel: resolvedRoleLabelEn,
    roleLabelAr: resolvedRoleLabelAr,
    status: apiUser?.status || 'active',
    statusLabel: apiUser?.status_label || 'نشط',
    student_code: apiUser?.student_code || extras.student_code || extras.studentCode || baseRole.student_code || null,
    studentCode: apiUser?.student_code || extras.studentCode || extras.student_code || baseRole.studentCode || '',
    linked_children: apiUser?.linked_children || extras.linked_children || [],
    email_verified: apiUser?.email_verified ?? true,
    email_verified_at: apiUser?.email_verified_at ?? null,
    last_login_at: apiUser?.last_login_at ?? null,
    created_at: apiUser?.created_at ?? null,
    grade,
    track,
    defaultRoute: baseRole.defaultRoute,
  };
}

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [currentRole, setCurrentRole] = useState(() => {
    const saved = localStorage.getItem('motafawweq_role');
    return saved && ROLES[saved] ? saved : 'student';
  });

  const [isAuthenticated, setIsAuthenticated] = useState(() =>
    Boolean(tokenStorage.getAccessToken() || tokenStorage.getRefreshToken())
  );

  const [authLoading, setAuthLoading] = useState(() =>
    Boolean(tokenStorage.getAccessToken() || tokenStorage.getRefreshToken())
  );
  // Only becomes true after a real server-side /auth/login or /auth/me response succeeds
  const [sessionVerified, setSessionVerified] = useState(false);

  const [currentUser, setCurrentUser] = useState(() => {
    const hasToken = Boolean(tokenStorage.getAccessToken() || tokenStorage.getRefreshToken());
    if (!hasToken) {
      return null;
    }
    const savedUser = localStorage.getItem('motafawweq_custom_user');
    if (savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        // Reject stale legacy demo user snapshots & ensure email confirmation never blocks portal contexts
        if (parsed && (parsed.email || parsed.phone || parsed.id) && parsed.student_code !== 'OMAR-2026' && parsed.email !== 'omar.tarek@motafawweq.me') {
          return { ...parsed, email_verified: true };
        }
      } catch {
        // ignore invalid json
      }
    }
    return null;
  });

  const [selectedLessonId, setSelectedLessonId] = useState('les-bio-301');
  const [searchModalOpen, setSearchModalOpen] = useState(false);

  // Password reset state
  const [otpTargetEmail, setOtpTargetEmail] = useState('');

  // View to URL Route mapping
  const viewToPath = {
    'landing': '/',
    'features': '/features',
    'pricing': '/pricing',
    'marketplace': '/marketplace',
    'login': '/login',
    'register': '/register',
    'forgot-password': '/forgot-password',
    'dashboard': '/teacher/dashboard',
    'teacher-courses': '/teacher/courses',
    'teacher-exams': '/teacher/exams',
    'teacher-homework': '/teacher/homework',
    'teacher-league': '/teacher/league',
    'teacher-analytics': '/teacher/dashboard',
    'teacher-certificates': '/teacher/certificates',
    'teacher-settings': '/teacher/settings',
    'recording-studio': '/teacher/studio',
    'lesson-workspace': '/teacher/workspace',
    'classes': '/teacher/classes',
    'teacher-schedule': '/teacher/schedule',
    'students': '/teacher/students',
    'financials': '/teacher/financials',
    'teacher-billing': '/teacher/billing',
    'ai-processing': '/teacher/processing',
    'student-dashboard': '/student/dashboard',
    'courses': '/student/courses',
    'lesson-study': '/student/lesson',
    'quiz': '/student/quiz',
    'homework': '/student/homework',
    'take-exam': '/student/exam',
    'smart-lecture': '/student/smart-lecture',
    'revision': '/student/revision',
    'league': '/student/league',
    'analytics': '/student/league',
    'gamification': '/student/gamification',
    'certificates': '/student/certificates',
    'billing': '/student/billing',
    'weak-areas': '/student/weak-areas',
    'parent-portal': '/parent/dashboard',
    'center-portal': '/center/dashboard',
    'admin-portal': '/admin/dashboard'
  };

  const [routerNavigator, setRouterNavigator] = useState(null);

  const navigate = useCallback((target, extra = null) => {
    if (extra?.lessonId) {
      setSelectedLessonId(extra.lessonId);
    }
    const resolvedPath = viewToPath[target] || target;
    if (routerNavigator) {
      routerNavigator(resolvedPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [routerNavigator]);

  const applyAuthenticatedSession = useCallback((apiUser, tokens = null, rememberMe = true, extras = {}) => {
    if (tokens?.access_token) {
      tokenStorage.setTokens(tokens, rememberMe);
    }
    const savedExtrasRaw = localStorage.getItem('motafawweq_custom_user');
    let savedExtras = {};
    if (savedExtrasRaw) {
      try {
        const parsed = JSON.parse(savedExtrasRaw);
        const matchesUser =
          (apiUser?.id && parsed?.id === apiUser.id) ||
          (apiUser?.email && parsed?.email === apiUser.email) ||
          (apiUser?.phone && parsed?.phone === apiUser.phone);
        if (matchesUser) {
          savedExtras = parsed;
        }
      } catch {
        // ignore
      }
    }

    const mergedUser = buildFrontendUser(apiUser, { ...savedExtras, ...extras });
    const roleKey = mergedUser.role;

    setCurrentRole(roleKey);
    setCurrentUser(mergedUser);
    setIsAuthenticated(true);
    setSessionVerified(Boolean(tokenStorage.getAccessToken()));
    localStorage.setItem('motafawweq_role', roleKey);
    localStorage.setItem('motafawweq_authenticated', 'true');
    localStorage.setItem('motafawweq_custom_user', JSON.stringify(mergedUser));

    return mergedUser;
  }, []);

  const clearLocalSession = useCallback(() => {
    tokenStorage.clearTokens();
    setIsAuthenticated(false);
    setSessionVerified(false);
    setCurrentUser(null);
    localStorage.removeItem('motafawweq_authenticated');
    localStorage.removeItem('motafawweq_custom_user');
    localStorage.removeItem('motafawweq_otp_sync');
    localStorage.removeItem('motafawweq_role');
    setCurrentRole('student');
  }, []);

  // Hydrate user from /api/v1/auth/me on mount when a token is stored
  const refreshUser = useCallback(async () => {
    let token = tokenStorage.getAccessToken();
    const refreshToken = tokenStorage.getRefreshToken();

    if (!token && !refreshToken) {
      clearLocalSession();
      setAuthLoading(false);
      return null;
    }

    try {
      if (!token && refreshToken) {
        const rotated = await authService.refresh();
        token = rotated?.access_token || tokenStorage.getAccessToken();
      }
      const response = await authService.me();
      if (response?.data) {
        const preserveRememberMe = localStorage.getItem('motafawweq_token_persistence') !== 'session';
        return applyAuthenticatedSession(response.data, null, preserveRememberMe);
      }
    } catch (err) {
      // Only wipe tokens on definitive auth rejection (401/403).
      // Preserve valid tokens & cached user across transient network/gateway blips (status 0 or 5xx).
      if (err?.status === 401 || err?.status === 403 || !tokenStorage.getAccessToken()) {
        clearLocalSession();
      } else {
        setCurrentUser((prev) => {
          if (prev) return prev;
          clearLocalSession();
          return null;
        });
      }
    } finally {
      setAuthLoading(false);
    }
    return null;
  }, [applyAuthenticatedSession, clearLocalSession]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  // Listen for forced sign-out when refresh token expires or is revoked
  useEffect(() => {
    const onExpired = () => {
      clearLocalSession();
    };
    const onPlanUpdated = (event) => {
      const rawTier = event?.detail?.planTier;
      setCurrentUser((prev) => {
        if (!prev) return prev;
        const nextTier = (prev.role === 'teacher' || prev.role === 'center')
          ? normalizeTeacherPlanTier(rawTier)
          : normalizeStudentPlanTier(rawTier);
        if (prev.plan_tier === nextTier) return prev;
        const next = {
          ...prev,
          plan_tier: nextTier,
          ...(prev.role === 'teacher' ? { plan_quotas: getTeacherPlanQuotas(nextTier) } : {}),
        };
        try {
          localStorage.setItem('motafawweq_custom_user', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    };
    const onAiCreditsUpdated = (event) => {
      const nextCredits = event?.detail?.aiCredits;
      if (!nextCredits || typeof nextCredits !== 'object') return;
      setCurrentUser((prev) => {
        if (!prev) return prev;
        const next = {
          ...prev,
          ai_credits: nextCredits,
        };
        try {
          localStorage.setItem('motafawweq_custom_user', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    };
    window.addEventListener('motafawweq:auth-expired', onExpired);
    window.addEventListener('motafawweq:plan-updated', onPlanUpdated);
    window.addEventListener('motafawweq:ai-credits-updated', onAiCreditsUpdated);
    return () => {
      window.removeEventListener('motafawweq:auth-expired', onExpired);
      window.removeEventListener('motafawweq:plan-updated', onPlanUpdated);
      window.removeEventListener('motafawweq:ai-credits-updated', onAiCreditsUpdated);
    };
  }, [clearLocalSession]);

  // Navigate to role portal if signed in as that role; otherwise send to /login?role=<newRole>
  // Never fabricates a mock session or fake student identity without real backend tokens.
  const switchRole = (newRole) => {
    if (newRole === 'admin') {
      const adminTarget = isAuthenticated && tokenStorage.getAccessToken() && currentRole === 'admin'
        ? '/admin/dashboard'
        : '/login?role=admin';
      if (routerNavigator) routerNavigator(adminTarget);
      return adminTarget;
    }
    if (ROLES[newRole]) {
      if (isAuthenticated && tokenStorage.getAccessToken() && currentRole === newRole && currentUser) {
        const targetPath = ROLES[newRole].defaultRoute;
        if (routerNavigator) routerNavigator(targetPath);
        return targetPath;
      }
      const loginPath = `/login?role=${encodeURIComponent(newRole)}`;
      if (routerNavigator) routerNavigator(loginPath);
      return loginPath;
    }
    return '/login';
  };

  // Redirect to real login flow for the selected role (no mock fallback)
  const quickDemoLogin = async (roleId) => {
    return switchRole(roleId || 'student');
  };

  // Real Backend Login -> POST /api/v1/auth/login
  const login = async ({ email, password, role = 'student', rememberMe = true }) => {
    const response = await authService.login({
      email: String(email).trim(),
      password,
    });

    const user = applyAuthenticatedSession(
      response.data.user,
      response.data.tokens,
      rememberMe,
      { role: response.data.user?.role || role }
    );

    return user.defaultRoute;
  };

  // Real Backend Register -> POST /api/v1/auth/register
  const register = async (userData) => {
    const role = userData.role || 'student';
    const grade = userData.grade || '3rd Secondary (Thanawya Amma)';
    const track = userData.track || 'علمي علوم';
    const cleanPhone = (val) =>
      String(val || '')
        .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
        .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
        .replace(/[\s\-().]+/g, '')
        .trim();

    const payload = {
      name: String(userData.fullName || '').trim(),
      password: userData.password,
      password_confirmation: userData.passwordConfirmation ?? userData.password,
      role,
    };

    const normalizedEmail = String(userData.email || '').trim().toLowerCase();
    if (normalizedEmail) {
      payload.email = normalizedEmail;
    }

    const normalizedPhone = cleanPhone(userData.phone);
    if (normalizedPhone) {
      payload.phone = normalizedPhone;
    }

    if (role === 'student') {
      if (grade) payload.grade = String(grade).trim();
      if (track) payload.track = String(track).trim();
      const cleanGov = String(userData.governorate || '').trim();
      if (cleanGov) payload.governorate = cleanGov;
      const normalizedParentPhone = cleanPhone(userData.parentPhone);
      if (normalizedParentPhone) payload.parent_phone = normalizedParentPhone;
    }

    if (role === 'teacher') {
      const cleanSubject = String(userData.subject || '').trim();
      const cleanCenterName = String(userData.centerName || '').trim();
      const cleanGov = String(userData.governorate || '').trim();
      if (cleanSubject) payload.subject = cleanSubject;
      if (cleanCenterName) payload.center_name = cleanCenterName;
      if (cleanGov) payload.governorate = cleanGov;
    }

    if (role === 'parent') {
      payload.student_code = String(userData.studentCode || '').trim().toUpperCase();
    }

    if (role === 'center') {
      const cleanCenterName = String(userData.centerName || '').trim();
      const cleanGovernorate = String(userData.governorate || '').trim();
      if (cleanCenterName) payload.center_name = cleanCenterName;
      if (cleanGovernorate) payload.governorate = cleanGovernorate;
    }

    const response = await authService.register(payload);

    const extraMetadata = {
      role,
      grade,
      track,
      governorate: userData.governorate || '',
      parentPhone: cleanPhone(userData.parentPhone),
      subject: userData.subject || '',
      center: userData.centerName || userData.center || '',
    };

    const user = applyAuthenticatedSession(response.data.user, response.data.tokens, true, extraMetadata);
    return user.defaultRoute;
  };

  // Real Backend Logout -> POST /api/v1/auth/logout
  const logout = async () => {
    try {
      if (tokenStorage.getAccessToken()) {
        await authService.logout();
      }
    } catch {
      // Ignore network/token errors during logout
    } finally {
      clearLocalSession();
    }
  };

  // Real Backend Logout All Devices -> POST /api/v1/auth/logout-all
  const logoutAllDevices = async () => {
    try {
      if (tokenStorage.getAccessToken()) {
        await authService.logoutAll();
      }
    } finally {
      clearLocalSession();
    }
  };

  // Permanently Delete Own Account -> DELETE /api/v1/auth/account
  const deleteAccount = async (password) => {
    const res = await authService.deleteAccount(password);
    try {
      localStorage.removeItem('motafawweq_student_playback_speed');
    } catch {
      // ignore storage errors
    }
    clearLocalSession();
    return res;
  };

  // Email OTP Verification -> POST /api/v1/auth/email/verify & /resend
  const verifyEmailOtp = async (code) => {
    const response = await authService.verifyEmail(code);
    const updated = applyAuthenticatedSession(response.data, null, true);
    return updated;
  };

  const resendEmailOtp = async () => {
    return authService.resendEmailOtp();
  };

  // Password Reset Flow -> POST /api/v1/auth/password/forgot, /verify-otp & /reset
  const requestPasswordReset = async (email) => {
    const cleanEmail = String(email).trim().toLowerCase();
    setOtpTargetEmail(cleanEmail);
    const response = await authService.forgotPassword(cleanEmail);
    return response?.data || { mail_delivered: true };
  };

  const verifyOtp = async (code, email) => {
    const cleanCode = String(code).trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      return false;
    }
    await authService.verifyPasswordResetOtp({
      email: String(email || otpTargetEmail).trim().toLowerCase(),
      code: cleanCode,
    });
    return true;
  };

  const completePasswordReset = async ({ email, code, newPassword, confirmPassword }) => {
    await authService.resetPassword({
      email: String(email || otpTargetEmail).trim().toLowerCase(),
      code: String(code || '').trim(),
      password: newPassword,
      password_confirmation: confirmPassword ?? newPassword,
    });
    return true;
  };

  // Synchronize already-saved profile fields into AuthContext & localStorage (no redundant API call)
  const syncUserProfile = useCallback((updatedFields) => {
    setCurrentUser((prevUser) => {
      const resolved = typeof updatedFields === 'function' ? updatedFields(prevUser) : updatedFields;
      const nextSnapshot = { ...prevUser, ...resolved };
      try {
        localStorage.setItem('motafawweq_custom_user', JSON.stringify(nextSnapshot));
      } catch {
        // ignore storage errors
      }
      return nextSnapshot;
    });
  }, []);

  // Update User Profile -> PUT /api/v1/auth/profile + local preferences
  const updateUserProfile = async (updatedFields) => {
    let nextSnapshot = null;

    setCurrentUser((prevUser) => {
      const resolved = typeof updatedFields === 'function' ? updatedFields(prevUser) : updatedFields;
      nextSnapshot = { ...prevUser, ...resolved };
      try {
        localStorage.setItem('motafawweq_custom_user', JSON.stringify(nextSnapshot));
      } catch {
        // ignore
      }
      return nextSnapshot;
    });

    if (tokenStorage.getAccessToken() && nextSnapshot) {
      const apiPayload = {};
      if (nextSnapshot.nameAr || nextSnapshot.name) {
        apiPayload.name = nextSnapshot.nameAr || nextSnapshot.name;
      }
      if (nextSnapshot.phone) {
        apiPayload.phone = nextSnapshot.phone;
      }
      if (nextSnapshot.avatar && String(nextSnapshot.avatar).length <= 2048) {
        apiPayload.avatar = nextSnapshot.avatar;
      }

      if (Object.keys(apiPayload).length > 0) {
        const response = await authService.updateProfile(apiPayload);
        if (response?.data) {
          applyAuthenticatedSession(response.data, null, true, nextSnapshot);
        }
      }
    }

    return nextSnapshot;
  };

  // Change Password -> POST /api/v1/auth/change-password
  const changePassword = async ({ currentPassword, newPassword, confirmPassword }) => {
    return authService.changePassword({
      current_password: currentPassword,
      new_password: newPassword,
      new_password_confirmation: confirmPassword ?? newPassword,
    });
  };

  // Active Sessions & Login History -> GET/DELETE /api/v1/auth/sessions, GET /api/v1/auth/login-history
  const fetchSessions = useCallback(async () => {
    const res = await authService.getSessions();
    return res?.data || [];
  }, []);

  const revokeSession = useCallback(async (sessionId) => {
    return authService.revokeSession(sessionId);
  }, []);

  const revokeOtherSessions = useCallback(async () => {
    return authService.revokeOtherSessions();
  }, []);

  const fetchLoginHistory = useCallback(async (perPage = 20) => {
    const res = await authService.getLoginHistory(perPage);
    return res?.data || [];
  }, []);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        authLoading,
        sessionVerified,
        hasActiveToken: Boolean(tokenStorage.getAccessToken()),
        isVerifiedAdmin: Boolean(isAuthenticated && sessionVerified && tokenStorage.getAccessToken() && currentRole === 'admin'),
        currentRole,
        currentUser,
        studentPlanTier: normalizeStudentPlanTier(currentUser?.plan_tier),
        teacherPlanTier: normalizeTeacherPlanTier(currentUser?.plan_tier),
        teacherPlanQuotas: currentUser?.plan_quotas || getTeacherPlanQuotas(currentUser?.plan_tier),
        centerPlanTier: normalizeCenterPlanTier(currentUser?.plan_tier),
        centerPlanQuotas: currentUser?.plan_quotas || getCenterPlanQuotas(currentUser?.plan_tier),
        aiCredits: currentUser?.ai_credits || null,
        selectedLessonId,
        setSelectedLessonId,
        searchModalOpen,
        setSearchModalOpen,
        switchRole,
        quickDemoLogin,
        login,
        register,
        logout,
        logoutAllDevices,
        deleteAccount,
        refreshUser,
        syncUserProfile,
        updateUserProfile,
        changePassword,
        verifyEmailOtp,
        resendEmailOtp,
        requestPasswordReset,
        verifyOtp,
        completePasswordReset,
        fetchSessions,
        revokeSession,
        revokeOtherSessions,
        fetchLoginHistory,
        otpTargetEmail,
        navigate,
        setRouterNavigator,
        allRoles: ROLES
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
