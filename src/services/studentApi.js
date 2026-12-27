/**
 * Motafawweq — Student Portal API Service Layer
 * Connects Student views and contexts to the secured /api/v1/student/* endpoints.
 */

import { apiGet, apiPost, apiPut, apiPatch, apiDelete, apiRequest } from './api';

const makeIdempotencyKey = (prefix = 'std') =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const buildQueryString = (params = {}) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    const trimmed = typeof value === 'string' ? value.trim() : '';
    if (trimmed) {
      qs.set(key, trimmed);
    }
  });
  const encoded = qs.toString();
  return encoded ? `?${encoded}` : '';
};

export const studentApi = {
  // Phase 2: Profile, Study Goals, Preferences & Privacy
  profile: {
    get: () => apiGet('/student/profile'),
    update: (data) => apiPut('/student/profile', data),
    uploadAvatar: (file) => {
      const formData = new FormData();
      formData.append('avatar', file);
      return apiRequest('/student/profile/avatar', {
        method: 'POST',
        body: formData,
      });
    },
    deleteAvatar: () => apiDelete('/student/profile/avatar'),
  },

  // Phase 3: Study Groups, Schedule, Personal Study Sessions & Attendance
  groups: {
    list: () => apiGet('/student/groups'),
    members: (groupUuid) => apiGet(`/student/groups/${groupUuid}/members`),
    join: (joinCode, extra = {}) =>
      apiRequest('/student/groups/join', {
        method: 'POST',
        headers: { 'Idempotency-Key': makeIdempotencyKey('join') },
        body: { join_code: joinCode, ...extra },
      }),
    acceptInvitation: (enrollmentUuid) =>
      apiRequest(`/student/groups/invitations/${enrollmentUuid}/accept`, {
        method: 'POST',
        headers: { 'Idempotency-Key': makeIdempotencyKey('inv-acc') },
      }),
    declineInvitation: (enrollmentUuid) =>
      apiRequest(`/student/groups/invitations/${enrollmentUuid}/decline`, {
        method: 'POST',
        headers: { 'Idempotency-Key': makeIdempotencyKey('inv-dec') },
      }),
    leave: (groupUuid) => apiDelete(`/student/groups/${groupUuid}/leave`),
  },

  schedule: {
    getWeekly: () => apiGet('/student/schedule'),
    createStudySession: (data) => apiPost('/student/study-sessions', data),
    updateStudySession: (uuid, data) => apiPut(`/student/study-sessions/${uuid}`, data),
    toggleStudySession: (uuid) => apiPatch(`/student/study-sessions/${uuid}/toggle`),
    deleteStudySession: (uuid) => apiDelete(`/student/study-sessions/${uuid}`),
    createNote: (data) => apiPost('/student/schedule/notes', data),
    updateNote: (uuid, data) => apiPut(`/student/schedule/notes/${uuid}`, data),
    toggleNote: (uuid) => apiPatch(`/student/schedule/notes/${uuid}/toggle`),
    deleteNote: (uuid) => apiDelete(`/student/schedule/notes/${uuid}`),
  },

  attendance: {
    getOverview: () => apiGet('/student/attendance'),
  },

  // Phase 4: Courses, Lessons, Anti-Skip Progress Heartbeat, Bookmarks & Notes
  courses: {
    list: (search = '') => apiGet(`/student/courses${buildQueryString({ search })}`),
    get: (courseUuid) => apiGet(`/student/courses/${courseUuid}`),
  },

  lessons: {
    get: (lessonUuid) => apiGet(`/student/lessons/${lessonUuid}`),
    recordProgress: (lessonUuid, data) =>
      apiPost(`/student/lessons/${lessonUuid}/progress`, data),
    toggleComplete: (lessonUuid, isCompleted = null) =>
      apiPost(
        `/student/lessons/${lessonUuid}/toggle-complete`,
        isCompleted === null ? {} : { is_completed: Boolean(isCompleted) }
      ),
    toggleBookmark: (lessonUuid) =>
      apiPost(`/student/lessons/${lessonUuid}/bookmark`),
    createNote: (lessonUuid, data) =>
      apiPost(`/student/lessons/${lessonUuid}/notes`, data),
    updateNote: (noteUuid, data) =>
      apiPut(`/student/lessons/notes/${noteUuid}`, data),
    deleteNote: (noteUuid) => apiDelete(`/student/lessons/notes/${noteUuid}`),
    uploadAttachment: (lessonUuid, { file, title = '', caption = '' }) => {
      const formData = new FormData();
      formData.append('file', file);
      if (title.trim()) formData.append('title', title.trim());
      if (caption.trim()) formData.append('caption', caption.trim());
      return apiRequest(`/student/lessons/${lessonUuid}/attachments`, {
        method: 'POST',
        body: formData,
      });
    },
    deleteAttachment: (lessonUuid, attachmentUuid) =>
      apiDelete(`/student/lessons/${lessonUuid}/attachments/${attachmentUuid}`),
  },

  // Phase 5: Exams, Timed Attempts & Mistake Bank
  exams: {
    list: (search = '') => apiGet(`/student/exams${buildQueryString({ search })}`),
    getResult: (examUuid) => apiGet(`/student/exams/${examUuid}/result`),
    start: (examUuid) =>
      apiRequest(`/student/exams/${examUuid}/start`, {
        method: 'POST',
        headers: { 'Idempotency-Key': makeIdempotencyKey('exam-start') },
      }),
    submit: (examUuid, data) =>
      apiRequest(`/student/exams/${examUuid}/submit`, {
        method: 'POST',
        headers: { 'Idempotency-Key': makeIdempotencyKey('exam-sub') },
        body: data,
      }),
    reportTabSwitch: (examUuid, data = {}) =>
      apiRequest(`/student/exams/${examUuid}/tab-switch`, {
        method: 'POST',
        body: data,
      }),
    mistakeBank: () => apiGet('/student/mistake-bank'),
  },

  // Official Egyptian Ministry of Education Curricula & Guided Practice Exams
  ministry: {
    listCurricula: (gradeOrOpts = '') => {
      const params =
        typeof gradeOrOpts === 'string'
          ? { grade: gradeOrOpts }
          : { grade: gradeOrOpts?.grade || '', search: gradeOrOpts?.search || '' };
      return apiGet(`/student/ministry/curricula${buildQueryString(params)}`);
    },
    toggleUnit: (code, unitIndex) =>
      apiPost(`/student/ministry/curricula/${encodeURIComponent(code)}/units/${unitIndex}/toggle`, {}),
    listExams: (gradeOrOpts = '') => {
      const params =
        typeof gradeOrOpts === 'string'
          ? { grade: gradeOrOpts }
          : { grade: gradeOrOpts?.grade || '', search: gradeOrOpts?.search || '' };
      return apiGet(`/student/ministry/exams${buildQueryString(params)}`);
    },
    startExam: (code, { retake = false } = {}) =>
      apiRequest(`/student/ministry/exams/${encodeURIComponent(code)}/start`, {
        method: 'POST',
        headers: { 'Idempotency-Key': makeIdempotencyKey('moe-exam-start') },
        body: { retake: Boolean(retake) },
      }),
    submitExam: (code, data) =>
      apiRequest(`/student/ministry/exams/${encodeURIComponent(code)}/submit`, {
        method: 'POST',
        headers: { 'Idempotency-Key': makeIdempotencyKey('moe-exam-sub') },
        body: data,
      }),
    getExamResult: (code) =>
      apiGet(`/student/ministry/exams/${encodeURIComponent(code)}/result`),
  },

  // Phase 6: Homeworks
  homeworks: {
    list: () => apiGet('/student/homeworks'),
    submit: (homeworkUuid, formDataOrPayload) =>
      apiRequest(`/student/homeworks/${homeworkUuid}/submit`, {
        method: 'POST',
        headers: { 'Idempotency-Key': makeIdempotencyKey('hw-sub') },
        body: formDataOrPayload,
      }),
  },

  // Phase 7 & 8: Gamification, Leagues, Leaderboard & Certificates
  gamification: {
    recordQuizCompletion: (data) =>
      apiRequest('/student/gamification/quiz-completed', {
        method: 'POST',
        body: data,
      }),
    workspace: (timezone) =>
      apiGet(
        timezone
          ? `/student/gamification/workspace?timezone=${encodeURIComponent(timezone)}`
          : '/student/gamification/workspace'
      ),
    summary: (timezone) =>
      apiGet(
        timezone
          ? `/student/gamification?timezone=${encodeURIComponent(timezone)}`
          : '/student/gamification'
      ),
    heatmap: (timezone) =>
      apiGet(
        timezone
          ? `/student/gamification/heatmap?timezone=${encodeURIComponent(timezone)}`
          : '/student/gamification/heatmap'
      ),
    challenges: (timezone) =>
      apiGet(
        timezone
          ? `/student/gamification/challenges?timezone=${encodeURIComponent(timezone)}`
          : '/student/gamification/challenges'
      ),
    leagues: () => apiGet('/student/leagues'),
    pastLeagues: () => apiGet('/student/leagues/history'),
    leaderboard: (leagueUuid) =>
      leagueUuid === 'general'
        ? apiGet('/student/leagues/general/leaderboard')
        : apiGet(`/student/leagues/${leagueUuid}/leaderboard`),
    certificates: () => apiGet('/student/certificates'),
    certificateEligibility: () => apiGet('/student/certificates/eligibility'),
    certificatesWorkspace: () => apiGet('/student/certificates/workspace'),
    claimCertificate: (targetId, track = 'teacher') =>
      apiRequest('/student/certificates/claim', {
        method: 'POST',
        headers: { 'Idempotency-Key': makeIdempotencyKey('cert-claim') },
        body: { track, target_id: targetId },
      }),
    verifyCertificate: (serialNumber) =>
      apiGet(`/verify-certificate/${encodeURIComponent(String(serialNumber || '').trim())}`),
  },

  // Phase 12: Personal AI Courses & Converted Lectures Archive
  aiCourses: {
    list: () => apiGet('/student/ai-courses'),
    create: (payload) => apiPost('/student/ai-courses', payload),
    update: (uuid, payload) => apiPut(`/student/ai-courses/${uuid}`, payload),
    delete: (uuid) => apiDelete(`/student/ai-courses/${uuid}`),
  },

  convertedLectures: {
    list: (params = {}) => {
      const qs = new URLSearchParams();
      if (params?.aiCourseUuid) qs.set('ai_course_uuid', params.aiCourseUuid);
      const query = qs.toString();
      return apiGet(`/student/converted-lectures${query ? `?${query}` : ''}`);
    },
    get: (uuid) => apiGet(`/student/converted-lectures/${uuid}`),
    status: (uuid) => apiGet(`/student/converted-lectures/${uuid}/status`),
    assignCourse: (uuid, aiCourseUuid) =>
      apiPatch(`/student/converted-lectures/${uuid}/course`, {
        ai_course_uuid: aiCourseUuid || null,
      }),
    retry: (uuid) => apiPost(`/student/converted-lectures/${uuid}/retry`, {}),
    generateQuiz: (uuid, { quizCount = 5, languageMode = null } = {}) =>
      apiPost(`/student/converted-lectures/${uuid}/quiz`, {
        quiz_count: quizCount,
        ...(languageMode ? { language_mode: languageMode } : {}),
      }),
    generateExplanation: (uuid, { polishTranscript = true, languageMode = null } = {}) =>
      apiPost(`/student/converted-lectures/${uuid}/explain`, {
        polish_transcript: Boolean(polishTranscript),
        ...(languageMode ? { language_mode: languageMode } : {}),
      }),
    create: (formDataOrPayload) =>
      apiRequest('/student/converted-lectures', {
        method: 'POST',
        headers: { 'Idempotency-Key': makeIdempotencyKey('conv') },
        body: formDataOrPayload,
      }),
    addAttachments: (uuid, formData) =>
      apiRequest(`/student/converted-lectures/${uuid}/attachments`, {
        method: 'POST',
        body: formData,
      }),
    deleteAttachment: (uuid, attachmentId) =>
      apiDelete(`/student/converted-lectures/${uuid}/attachments/${attachmentId}`),
    delete: (uuid) => apiDelete(`/student/converted-lectures/${uuid}`),
  },

  // Student AI Suite: Accessible Lessons, Direct Lesson AI Quiz, Weak-Area AI Coach & Job Status
  ai: {
    listLessons: () => apiGet('/student/ai/lessons'),
    generateLessonQuiz: (lessonUuid, { quizCount = 5 } = {}) =>
      apiPost(`/student/ai/lessons/${lessonUuid}/quiz`, { quiz_count: quizCount }),
    getLatestWeakAreasDiagnosis: () => apiGet('/student/ai/weak-areas/latest'),
    diagnoseWeakAreas: ({ mistakeIds = [], includeQuiz = true, quizCount = 5 } = {}) =>
      apiPost('/student/ai/weak-areas/diagnose', {
        ...(Array.isArray(mistakeIds) && mistakeIds.length > 0 ? { mistake_ids: mistakeIds } : {}),
        include_quiz: Boolean(includeQuiz),
        quiz_count: quizCount,
      }),
    getJobStatus: (jobUuid) => apiGet(`/student/ai/jobs/${jobUuid}`),
  },

  // Phase 9: Billing, Student Subscriptions, Coupons & Direct Payments
  billing: {
    overview: () => apiGet('/student/billing'),
    subscribe: (data) =>
      apiRequest('/student/billing/subscribe', {
        method: 'POST',
        headers: { 'Idempotency-Key': makeIdempotencyKey('std-sub') },
        body: data,
      }),
    cancel: () => apiPost('/student/billing/cancel', {}),
    credits: () => apiGet('/student/billing/credits'),
    getCredits: () => apiGet('/student/billing/credits'),
    purchaseCredits: (data) =>
      apiRequest('/student/billing/credits/purchase', {
        method: 'POST',
        headers: { 'Idempotency-Key': makeIdempotencyKey('std-cr') },
        body: data,
      }),
    cancelCreditPurchase: () => apiPost('/student/billing/credits/cancel', {}),
    validateCoupon: (code, amountEgp = 0) =>
      apiPost('/student/billing/coupons/validate', { code, amount_egp: amountEgp }),
    createPayment: (data) =>
      apiRequest('/student/billing/payments', {
        method: 'POST',
        headers: { 'Idempotency-Key': makeIdempotencyKey('pay') },
        body: data,
      }),
  },

  // Phase 10: Dashboard, Daily Platform Activity Heartbeat, Analytics & Revision Hub
  dashboard: {
    get: (timezone) =>
      apiGet(
        timezone
          ? `/student/dashboard?timezone=${encodeURIComponent(timezone)}`
          : '/student/dashboard'
      ),
    analytics: () => apiGet('/student/analytics'),
    revision: () => apiGet('/student/revision'),
  },

  activity: {
    heartbeat: (data, opts = {}) =>
      apiPost('/student/activity/heartbeat', data, opts),
  },

  // Student Notifications Engine (20 selected event types, cached badge, preferences)
  notifications: {
    list: ({ category = 'all', unreadOnly = false, page = 1, perPage = 20 } = {}) => {
      const qs = new URLSearchParams();
      if (category && category !== 'all') qs.set('category', String(category));
      if (unreadOnly) qs.set('unread_only', '1');
      if (page > 1) qs.set('page', String(page));
      if (perPage) qs.set('per_page', String(perPage));
      const suffix = qs.toString() ? `?${qs.toString()}` : '';
      return apiGet(`/student/notifications${suffix}`);
    },
    unreadCount: () => apiGet('/student/notifications/unread-count'),
    live: ({ afterId = 0, rev = 0 } = {}) => {
      const qs = new URLSearchParams();
      if (afterId > 0) qs.set('after_id', String(afterId));
      if (rev > 0) qs.set('rev', String(rev));
      const suffix = qs.toString() ? `?${qs.toString()}` : '';
      return apiGet(`/student/notifications/live${suffix}`);
    },
    markRead: (uuid) => apiPatch(`/student/notifications/${encodeURIComponent(uuid)}/read`),
    markAllRead: (category = null) =>
      apiPost(
        '/student/notifications/read-all',
        category && category !== 'all' ? { category } : {}
      ),
    delete: (uuid) => apiDelete(`/student/notifications/${encodeURIComponent(uuid)}`),
    clearRead: () => apiDelete('/student/notifications/clear-read'),
    getPreferences: () => apiGet('/student/notifications/preferences'),
    updatePreferences: (preferences) => apiPut('/student/notifications/preferences', preferences),
  },
};
