/**
 * Motafawweq — API Service Layer
 * Enterprise HTTP client with Bearer authentication, automatic refresh-token rotation,
 * and structured error parsing matching the Laravel V1 backend envelope.
 */

import { API_BASE_URL, STORAGE_KEYS } from '../constants';

/**
 * Bypasses the ngrok free-tier browser interstitial so API calls tunnelled through ngrok
 * return JSON instead of the HTML warning page. Harmless for localhost / other backends.
 */
export const TUNNEL_HEADERS = Object.freeze({ 'ngrok-skip-browser-warning': 'true' });

// ─── Structured API Error ──────────────────────────────────────────────────────

export class ApiError extends Error {
  constructor({ message, status = 0, errorCode = null, errors = null, meta = null, data = null }) {
    super(message || 'حدث خطأ أثناء الاتصال بالخادم.');
    this.name = 'ApiError';
    this.status = status;
    this.errorCode = errorCode;
    this.errors = errors;
    this.meta = meta;
    this.data = data;
  }

  /**
   * Returns a flat map of first validation message per field: { email: '...', password: '...' }
   */
  getFieldErrors() {
    if (!this.errors || typeof this.errors !== 'object') return {};
    return Object.entries(this.errors).reduce((acc, [field, msgs]) => {
      acc[field] = Array.isArray(msgs) ? msgs[0] : String(msgs);
      return acc;
    }, {});
  }
}

// ─── Token & Locale Helpers ────────────────────────────────────────────────────

const getActiveLang = () => {
  try {
    const stored =
      localStorage.getItem('motafawweq_lang') ||
      localStorage.getItem(STORAGE_KEYS.LANGUAGE) ||
      (typeof document !== 'undefined' ? document.documentElement.getAttribute('lang') : null);
    return stored === 'en' ? 'en' : 'ar';
  } catch {
    return 'ar';
  }
};

const getActiveStore = () => {
  try {
    const mode = localStorage.getItem(STORAGE_KEYS.TOKEN_STORAGE);
    return mode === 'session' ? sessionStorage : localStorage;
  } catch {
    return localStorage;
  }
};

export const tokenStorage = {
  getAccessToken() {
    try {
      return (
        sessionStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN) ||
        localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN) ||
        null
      );
    } catch {
      return null;
    }
  },

  getRefreshToken() {
    try {
      return (
        sessionStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN) ||
        localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN) ||
        null
      );
    } catch {
      return null;
    }
  },

  setTokens({ access_token, refresh_token }, rememberMe = true) {
    try {
      const mode = rememberMe ? 'local' : 'session';
      localStorage.setItem(STORAGE_KEYS.TOKEN_STORAGE, mode);
      const primary = rememberMe ? localStorage : sessionStorage;
      const secondary = rememberMe ? sessionStorage : localStorage;

      secondary.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
      secondary.removeItem(STORAGE_KEYS.REFRESH_TOKEN);

      if (access_token) primary.setItem(STORAGE_KEYS.ACCESS_TOKEN, access_token);
      if (refresh_token) primary.setItem(STORAGE_KEYS.REFRESH_TOKEN, refresh_token);
    } catch {
      // Storage unavailable
    }
  },

  updateRotatedTokens({ access_token, refresh_token }) {
    try {
      const store = getActiveStore();
      if (access_token) store.setItem(STORAGE_KEYS.ACCESS_TOKEN, access_token);
      if (refresh_token) store.setItem(STORAGE_KEYS.REFRESH_TOKEN, refresh_token);
    } catch {
      // Storage unavailable
    }
  },

  clearTokens() {
    try {
      localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.TOKEN_STORAGE);
      sessionStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
      sessionStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    } catch {
      // ignore
    }
  },
};

const DEFAULT_REQUEST_TIMEOUT_MS = 12000;

function fetchWithTimeout(url, options = {}, timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS) {
  if (!timeoutMs || timeoutMs <= 0 || typeof AbortController === 'undefined') {
    return fetch(url, options);
  }
  const externalSignal = options.signal;
  const controller = new AbortController();
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...options, signal: controller.signal }).finally(() => {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  });
}

function localizeCommonApiMessage(rawMsg, status, lang) {
  const msg = String(rawMsg || '').trim();
  if (lang !== 'ar') return msg;
  const lower = msg.toLowerCase();
  if (lower === 'unauthenticated.' || lower === 'unauthenticated') {
    return 'انتهت الجلسة، يرجى تسجيل الدخول أولاً.';
  }
  if (lower === 'this action is unauthorized.' || lower === 'forbidden' || lower === 'forbidden.') {
    return 'ليس لديك الصلاحيات الكافية لتنفيذ هذا الإجراء.';
  }
  if (lower === 'too many attempts.' || lower === 'too many requests.') {
    return 'تم تجاوز الحد المسموح به من المحاولات. يرجى الانتظار قليلاً ثم المحاولة مجدداً.';
  }
  if (lower === 'the given data was invalid.') {
    return 'بيانات الإدخال غير صالحة، يرجى مراجعة الحقول.';
  }
  if (lower === 'not found' || lower === 'not found.') {
    return 'المورد المطلوب غير موجود.';
  }
  if (!msg && status === 401) {
    return 'انتهت الجلسة، يرجى تسجيل الدخول أولاً.';
  }
  return msg;
}

// ─── Silent Token Rotation (Single-Flight) ─────────────────────────────────────

let refreshInFlight = null;

async function refreshTokenPair() {
  if (refreshInFlight) return refreshInFlight;

  const lang = getActiveLang();
  const refreshToken = tokenStorage.getRefreshToken();
  if (!refreshToken) {
    throw new ApiError({
      message: lang === 'en' ? 'Session expired. Please sign in again.' : 'انتهت الجلسة، يرجى تسجيل الدخول مجدداً.',
      status: 401,
    });
  }

  refreshInFlight = (async () => {
    let res;
    try {
      res = await fetchWithTimeout(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Accept-Language': lang,
          'X-Locale': lang,
          ...TUNNEL_HEADERS,
          'Authorization': `Bearer ${refreshToken}`,
        },
      }, 10000);
    } catch {
      throw new ApiError({
        message:
          lang === 'en'
            ? 'Temporary connection issue while verifying session.'
            : 'تعذر التحقق من الجلسة مؤقتاً بسبب بطء الاتصال.',
        status: 0,
        errorCode: 'NETWORK_ERROR',
      });
    }

    const payload = await res.json().catch(() => ({}));

    if (!res.ok || !payload?.data?.access_token) {
      // Only clear stored tokens on explicit auth rejection (401/403) AND only if this refresh token is still the active session's token
      if ((res.status === 401 || res.status === 403) && tokenStorage.getRefreshToken() === refreshToken) {
        tokenStorage.clearTokens();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('motafawweq:auth-expired'));
        }
      }
      throw new ApiError({
        message:
          localizeCommonApiMessage(payload?.message, res.status, lang) ||
          (lang === 'en' ? 'Session expired. Please sign in again.' : 'انتهت الجلسة، يرجى تسجيل الدخول مجدداً.'),
        status: res.status,
        errorCode: payload?.error_code || (res.status >= 500 ? 'SERVER_ERROR' : 'INVALID_REFRESH_TOKEN'),
      });
    }

    tokenStorage.updateRotatedTokens(payload.data);
    return payload.data;
  })().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
}

// ─── Core Request Executor ─────────────────────────────────────────────────────

const NON_REFRESHABLE_PATHS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/password/forgot', '/auth/password/verify-otp', '/auth/password/reset'];

export async function apiRequest(path, { method = 'GET', body, headers: extraHeaders = {}, tokenOverride, skipAuthRefresh = false, keepalive = false, timeoutMs, signal } = {}) {
  const token = tokenOverride ?? tokenStorage.getAccessToken();
  const lang = getActiveLang();
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  const effectiveTimeoutMs = timeoutMs !== undefined ? timeoutMs : (isFormData ? 60000 : DEFAULT_REQUEST_TIMEOUT_MS);

  const buildHeaders = (bearer) => {
    const headers = {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      'Accept': 'application/json',
      'Accept-Language': lang,
      'X-Locale': lang,
      ...TUNNEL_HEADERS,
      ...extraHeaders,
    };
    if (bearer) {
      headers['Authorization'] = `Bearer ${bearer}`;
    }
    return headers;
  };

  const serializedBody = body === undefined ? undefined : (isFormData ? body : JSON.stringify(body));

  let res;
  try {
    res = await fetchWithTimeout(`${API_BASE_URL}${path}`, {
      method,
      headers: buildHeaders(token),
      body: serializedBody,
      keepalive,
      ...(signal ? { signal } : {}),
    }, effectiveTimeoutMs);
  } catch (err) {
    if (signal?.aborted) {
      throw err;
    }
    const isTimeout = err?.name === 'AbortError';
    throw new ApiError({
      message: isTimeout
        ? (lang === 'en'
          ? 'The server took too long to respond. Please try again.'
          : 'استغرق الخادم وقتاً أطول من المعتاد للاستجابة، يرجى المحاولة مرة أخرى.')
        : (lang === 'en'
          ? 'Unable to connect to the server. Please check your internet connection.'
          : 'تعذر الاتصال بالخادم. تأكد من اتصالك بالإنترنت وحاول مجدداً.'),
      status: 0,
      errorCode: isTimeout ? 'REQUEST_TIMEOUT' : 'NETWORK_ERROR',
    });
  }

  // Single jittered 429 rate-limit backoff retry for safe GET requests (avoids 3x congestion amplification)
  if (res.status === 429 && method.toUpperCase() === 'GET' && !signal?.aborted) {
    const retryAfterSec = Number(res.headers.get('Retry-After'));
    const baseDelayMs =
      Number.isFinite(retryAfterSec) && retryAfterSec > 0
        ? Math.min(4000, Math.max(800, retryAfterSec * 1000))
        : 1000;
    const jitterMs = Math.floor(Math.random() * 600);
    await new Promise((resolve) => setTimeout(resolve, baseDelayMs + jitterMs));
    if (!signal?.aborted) {
      try {
        res = await fetchWithTimeout(`${API_BASE_URL}${path}`, {
          method,
          headers: buildHeaders(tokenStorage.getAccessToken() || token),
          body: serializedBody,
          keepalive,
          ...(signal ? { signal } : {}),
        }, effectiveTimeoutMs);
      } catch {
        // Keep original 429 response
      }
    }
  }

  // Transparent 401 retry via rotating refresh token (only if this request belongs to the currently active session)
  const isStaleSessionRequest = Boolean(token) && token !== tokenStorage.getAccessToken();
  const canTryRefresh =
    res.status === 401 &&
    !isStaleSessionRequest &&
    !skipAuthRefresh &&
    !NON_REFRESHABLE_PATHS.includes(path) &&
    Boolean(tokenStorage.getRefreshToken());

  if (canTryRefresh) {
    const freshTokens = await refreshTokenPair();
    res = await fetchWithTimeout(`${API_BASE_URL}${path}`, {
      method,
      headers: buildHeaders(freshTokens.access_token),
      body: serializedBody,
    }, effectiveTimeoutMs);
  }

  const payload = await res.json().catch(() => ({}));

  if (!res.ok || payload?.success === false) {
    const currentAccessToken = tokenStorage.getAccessToken();
    const shouldExpireCurrentSession =
      res.status === 401 &&
      !NON_REFRESHABLE_PATHS.includes(path) &&
      Boolean(token) &&
      token === currentAccessToken;

    if (shouldExpireCurrentSession) {
      tokenStorage.clearTokens();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('motafawweq:auth-expired'));
      }
    }

    if (
      res.status === 402 &&
      payload?.error_code === 'INSUFFICIENT_AI_CREDITS' &&
      payload?.ai_credits &&
      typeof window !== 'undefined'
    ) {
      window.dispatchEvent(
        new CustomEvent('motafawweq:ai-credits-updated', {
          detail: { aiCredits: payload.ai_credits },
        })
      );
    }

    if (
      res.status === 403 &&
      (payload?.error_code === 'SUBSCRIPTION_REQUIRED' || payload?.error_code === 'PLAN_QUOTA_EXCEEDED') &&
      typeof window !== 'undefined'
    ) {
      window.dispatchEvent(
        new CustomEvent('motafawweq:plan-updated', {
          detail: { planTier: payload?.current_plan || 'free' },
        })
      );
    }

    // Extract first validation error if available for easy display
    let firstFieldError = null;
    if (payload?.errors && typeof payload.errors === 'object') {
      const firstKey = Object.keys(payload.errors)[0];
      const msgs = payload.errors[firstKey];
      firstFieldError = Array.isArray(msgs) ? msgs[0] : msgs;
    }

    // Security defense-in-depth: never render raw SQL, DB connection strings, or 5xx stack details in UI
    const rawMsg = localizeCommonApiMessage(firstFieldError || payload?.message || '', res.status, lang);
    const looksInternal =
      res.status >= 500 ||
      /SQLSTATE|Connection:\s*\w+|Stack trace|Syntax error|Unknown column|PDOException/i.test(String(rawMsg));

    const safeMessage = looksInternal
      ? (lang === 'en'
        ? 'A temporary server issue occurred. Please try again later.'
        : 'حدثت مشكلة مؤقتة في الخادم، يرجى المحاولة مرة أخرى لاحقاً.')
      : (rawMsg || (lang === 'en' ? `Request failed (${res.status})` : `تعذر تنفيذ الطلب (${res.status})`));

    throw new ApiError({
      message: safeMessage,
      status: res.status,
      errorCode: payload?.error_code || (res.status >= 500 ? 'SERVER_ERROR' : null),
      errors: res.status >= 500 ? null : (payload?.errors || null),
      meta: payload?.meta || null,
      data: res.status >= 500 ? null : (payload || null),
    });
  }

  const liveAiCredits = payload?.data?.aiCredits || payload?.data?.ai_credits || null;
  if (liveAiCredits && typeof liveAiCredits === 'object' && typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('motafawweq:ai-credits-updated', {
        detail: { aiCredits: liveAiCredits },
      })
    );
  }

  return payload;
}

export const apiGet    = (path, opts)       => apiRequest(path, { ...opts, method: 'GET' });
export const apiPost   = (path, body, opts) => apiRequest(path, { ...opts, method: 'POST', body });
export const apiPut    = (path, body, opts) => apiRequest(path, { ...opts, method: 'PUT', body });
export const apiPatch  = (path, body, opts) => apiRequest(path, { ...opts, method: 'PATCH', body });
export const apiDelete = (path, opts)       => apiRequest(path, { ...opts, method: 'DELETE' });

/**
 * Authenticated binary/CSV download helper with transparent 401 rotating refresh retry.
 */
export async function apiDownload(
  path,
  { accept = 'text/csv, application/json', fallbackErrorMessage = 'فشل تحميل الملف', timeoutMs = 60000 } = {}
) {
  const lang = getActiveLang();
  const buildHeaders = (bearer) => ({
    Accept: accept,
    'Accept-Language': lang,
    'X-Locale': lang,
    ...TUNNEL_HEADERS,
    ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
  });

  const token = tokenStorage.getAccessToken();
  let res = await fetchWithTimeout(`${API_BASE_URL}${path}`, {
    method: 'GET',
    headers: buildHeaders(token),
  }, timeoutMs);

  const isStaleSessionRequest = Boolean(token) && token !== tokenStorage.getAccessToken();
  if (res.status === 401 && !isStaleSessionRequest && tokenStorage.getRefreshToken()) {
    try {
      const refreshed = await refreshTokenPair();
      const nextToken = refreshed?.access_token || tokenStorage.getAccessToken();
      if (nextToken) {
        res = await fetchWithTimeout(`${API_BASE_URL}${path}`, {
          method: 'GET',
          headers: buildHeaders(nextToken),
        }, timeoutMs);
      }
    } catch {
      // Fall through to error handling below
    }
  }

  if (!res.ok) {
    const errPayload = await res.json().catch(() => ({}));
    throw new ApiError({
      message: localizeCommonApiMessage(errPayload?.message, res.status, lang) || `${fallbackErrorMessage} (${res.status})`,
      status: res.status,
      errorCode: errPayload?.error_code || null,
    });
  }

  return res;
}

// ─── Domain Service Modules ────────────────────────────────────────────────────

export const studentService = {
  getProfile:   () => apiGet('/student/profile'),
  getCourses:   () => apiGet('/student/courses'),
  getHomework:  () => apiGet('/student/homework'),
  getExams:     () => apiGet('/student/exams'),
  getAnalytics: () => apiGet('/student/analytics'),
  getLeague:    () => apiGet('/student/league'),
};

export const quizService = {
  getQuestions:  (lessonId)        => apiGet(`/quiz/${lessonId}/questions`),
  submitAnswers: (quizId, answers) => apiPost(`/quiz/${quizId}/submit`, { answers }),
};

export const teacherService = {
  getProfile:    ()        => apiGet('/teacher/profile'),
  getClasses:    ()        => apiGet('/teacher/classes'),
  getStudents:   (classId) => apiGet(`/teacher/classes/${classId}/students`),
  getFinancials: ()        => apiGet('/teacher/financials'),
};

// ─── Full V1 Auth Service ──────────────────────────────────────────────────────

export const authService = {
  register: (data) =>
    apiPost('/auth/register', data, { skipAuthRefresh: true }),

  login: (credentials) =>
    apiPost('/auth/login', credentials, { skipAuthRefresh: true }),

  refresh: () =>
    refreshTokenPair(),

  me: () =>
    apiGet('/auth/me'),

  updateProfile: (data) =>
    apiPut('/auth/profile', data),

  changePassword: ({ current_password, new_password, new_password_confirmation }) =>
    apiPost('/auth/change-password', {
      current_password,
      new_password,
      new_password_confirmation,
    }),

  logout: () =>
    apiPost('/auth/logout', {}),

  logoutAll: () =>
    apiPost('/auth/logout-all', {}),

  deleteAccount: (password) =>
    apiRequest('/auth/account', {
      method: 'DELETE',
      body: { password },
    }),

  verifyEmail: (code) =>
    apiPost('/auth/email/verify', { code: String(code).trim() }),

  resendEmailOtp: () =>
    apiPost('/auth/email/resend', {}),

  forgotPassword: (email) =>
    apiPost('/auth/password/forgot', { email: String(email).trim() }, { skipAuthRefresh: true }),

  verifyPasswordResetOtp: ({ email, code }) =>
    apiPost(
      '/auth/password/verify-otp',
      {
        email: String(email).trim(),
        code: String(code).trim(),
      },
      { skipAuthRefresh: true }
    ),

  resetPassword: ({ email, code, password, password_confirmation }) =>
    apiPost(
      '/auth/password/reset',
      {
        email: String(email).trim(),
        code: String(code).trim(),
        password,
        password_confirmation,
      },
      { skipAuthRefresh: true }
    ),

  getSessions: () =>
    apiGet('/auth/sessions'),

  revokeSession: (sessionId) =>
    apiDelete(`/auth/sessions/${encodeURIComponent(sessionId)}`),

  revokeOtherSessions: () =>
    apiDelete('/auth/sessions'),

  getLoginHistory: (perPage = 20) =>
    apiGet(`/auth/login-history?per_page=${perPage}`),
};

export { teacherApi } from './teacherApi';
export { adminApi, publicPlatformApi } from './adminApi';
