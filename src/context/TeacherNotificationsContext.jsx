import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { useAuth } from './AuthContext';
import { teacherApi } from '../services/teacherApi';
import {
  DEFAULT_TEACHER_NOTIFICATION_PREFERENCES,
  TEACHER_SOUND_STORAGE_KEY,
} from '../constants/teacherNotificationsMeta';
import { TeacherNotificationsContext } from '../hooks/useTeacherNotifications';
import {
  primeNotificationAudio,
  playNotificationChime,
  getSavedNotificationSoundEnabled,
  setSavedNotificationSoundEnabled,
} from '../utils/notificationSound';

const POLL_INTERVAL_MS = 45000;

export const TeacherNotificationsProvider = ({ children }) => {
  const { isAuthenticated, currentRole, currentUser } = useAuth();
  const isTeacher = Boolean(isAuthenticated && currentRole === 'teacher');
  const teacherSessionKey = isTeacher ? String(currentUser?.id || currentUser?.email || 'teacher') : '';

  const [soundEnabled, setSoundEnabled] = useState(() =>
    getSavedNotificationSoundEnabled(TEACHER_SOUND_STORAGE_KEY)
  );
  const [state, setState] = useState({
    sessionKey: '',
    unreadCount: 0,
    unreadByCategory: {},
    recentItems: [],
    loadingRecent: false,
    recentError: null,
    preferences: DEFAULT_TEACHER_NOTIFICATION_PREFERENCES,
    preferencesLoaded: false,
  });

  const mountedRef = useRef(true);
  const inFlightCountRef = useRef(false);
  const sessionKeyRef = useRef(teacherSessionKey);
  const soundEnabledRef = useRef(soundEnabled);
  const baselineUnreadRef = useRef({ sessionKey: '', count: null });

  useEffect(() => {
    sessionKeyRef.current = teacherSessionKey;
  }, [teacherSessionKey]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const toggleSound = useCallback((forcedValue = null) => {
    setSoundEnabled((prev) => {
      const next = typeof forcedValue === 'boolean' ? forcedValue : !prev;
      setSavedNotificationSoundEnabled(next, TEACHER_SOUND_STORAGE_KEY);
      if (next) {
        playNotificationChime('normal', { bypassCooldown: true });
      }
      return next;
    });
  }, []);

  const playTestSound = useCallback((variant = 'normal') => {
    return playNotificationChime(variant, { bypassCooldown: true });
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    const activeKey = sessionKeyRef.current;
    if (!activeKey || inFlightCountRef.current) return;

    inFlightCountRef.current = true;
    try {
      const res = await teacherApi.notifications.unreadCount();
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) return;
      const rawCount = Number(res?.data?.unreadCount ?? 0);
      const nextCount = Number.isFinite(rawCount) ? Math.max(0, rawCount) : 0;
      const hasUrgent = Boolean(res?.data?.hasUrgentUnread);

      const prevBaseline = baselineUnreadRef.current;
      const isSameSession = prevBaseline.sessionKey === activeKey && prevBaseline.count !== null;
      if (isSameSession && nextCount > prevBaseline.count && soundEnabledRef.current) {
        playNotificationChime(hasUrgent ? 'urgent' : 'normal');
      }
      baselineUnreadRef.current = { sessionKey: activeKey, count: nextCount };

      setState((prev) => ({
        ...prev,
        sessionKey: activeKey,
        unreadCount: nextCount,
      }));
    } catch {
      // Fail-silent on background polling so transient network drops never disturb the teacher
    } finally {
      inFlightCountRef.current = false;
    }
  }, []);

  const loadRecent = useCallback(async ({ unreadOnly = false, perPage = 12 } = {}) => {
    const activeKey = sessionKeyRef.current;
    if (!activeKey) return null;

    setState((prev) => ({
      ...prev,
      sessionKey: activeKey,
      loadingRecent: true,
      recentError: null,
    }));

    try {
      const res = await teacherApi.notifications.list({
        category: 'all',
        unreadOnly,
        page: 1,
        perPage,
      });
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) return null;

      const payload = res?.data || {};
      const nextUnread = Number(payload.unreadCount ?? 0);
      if (Number.isFinite(nextUnread)) {
        baselineUnreadRef.current = { sessionKey: activeKey, count: Math.max(0, nextUnread) };
      }
      setState((prev) => ({
        ...prev,
        sessionKey: activeKey,
        recentItems: Array.isArray(payload.items) ? payload.items : [],
        unreadCount: Number.isFinite(nextUnread) ? Math.max(0, nextUnread) : prev.unreadCount,
        unreadByCategory: payload.unreadByCategory || {},
        preferences: payload.preferences
          ? { ...DEFAULT_TEACHER_NOTIFICATION_PREFERENCES, ...payload.preferences, system: true }
          : prev.preferences,
        preferencesLoaded: Boolean(payload.preferences) || prev.preferencesLoaded,
        loadingRecent: false,
        recentError: null,
      }));
      return payload;
    } catch (err) {
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) return null;
      setState((prev) => ({
        ...prev,
        sessionKey: activeKey,
        loadingRecent: false,
        recentError: err?.message || 'FETCH_ERROR',
      }));
      return null;
    }
  }, []);

  const markRead = useCallback(async (uuid) => {
    const activeKey = sessionKeyRef.current;
    if (!activeKey || !uuid) return false;

    let snapshot = null;
    setState((prev) => {
      snapshot = prev;
      const target = prev.recentItems.find((item) => item.id === uuid);
      const wasUnread = target ? !target.isRead : true;
      const cat = target?.category;
      const nextByCat = { ...prev.unreadByCategory };
      if (wasUnread && cat && nextByCat[cat] > 0) {
        nextByCat[cat] = Math.max(0, nextByCat[cat] - 1);
      }

      return {
        ...prev,
        unreadCount: wasUnread ? Math.max(0, prev.unreadCount - 1) : prev.unreadCount,
        unreadByCategory: nextByCat,
        recentItems: prev.recentItems.map((item) =>
          item.id === uuid ? { ...item, isRead: true, readAt: new Date().toISOString() } : item
        ),
      };
    });

    try {
      const res = await teacherApi.notifications.markRead(uuid);
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) return true;
      if (typeof res?.data?.unreadCount === 'number') {
        baselineUnreadRef.current = { sessionKey: activeKey, count: Math.max(0, res.data.unreadCount) };
        setState((prev) => ({ ...prev, unreadCount: res.data.unreadCount }));
      }
      return true;
    } catch {
      if (mountedRef.current && sessionKeyRef.current === activeKey && snapshot) {
        setState(snapshot);
      }
      return false;
    }
  }, []);

  const markAllRead = useCallback(async (category = null) => {
    const activeKey = sessionKeyRef.current;
    if (!activeKey) return false;

    const targetCat = category && category !== 'all' ? category : null;
    let snapshot = null;
    setState((prev) => {
      snapshot = prev;
      const nextByCat = targetCat
        ? { ...prev.unreadByCategory, [targetCat]: 0 }
        : {};
      const nextUnread = targetCat
        ? Object.values(nextByCat).reduce((sum, v) => sum + Number(v || 0), 0)
        : 0;

      return {
        ...prev,
        unreadCount: nextUnread,
        unreadByCategory: nextByCat,
        recentItems: prev.recentItems.map((item) =>
          !targetCat || item.category === targetCat
            ? { ...item, isRead: true, readAt: item.readAt || new Date().toISOString() }
            : item
        ),
      };
    });

    try {
      const res = await teacherApi.notifications.markAllRead(targetCat);
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) return true;
      if (typeof res?.data?.unreadCount === 'number') {
        baselineUnreadRef.current = { sessionKey: activeKey, count: Math.max(0, res.data.unreadCount) };
        setState((prev) => ({ ...prev, unreadCount: res.data.unreadCount }));
      }
      return true;
    } catch {
      if (mountedRef.current && sessionKeyRef.current === activeKey && snapshot) {
        setState(snapshot);
      }
      return false;
    }
  }, []);

  const deleteNotification = useCallback(async (uuid) => {
    const activeKey = sessionKeyRef.current;
    if (!activeKey || !uuid) return false;

    let snapshot = null;
    setState((prev) => {
      snapshot = prev;
      const target = prev.recentItems.find((item) => item.id === uuid);
      const wasUnread = target ? !target.isRead : false;
      const nextByCat = { ...prev.unreadByCategory };
      if (wasUnread && target?.category && nextByCat[target.category] > 0) {
        nextByCat[target.category] = Math.max(0, nextByCat[target.category] - 1);
      }
      return {
        ...prev,
        unreadCount: wasUnread ? Math.max(0, prev.unreadCount - 1) : prev.unreadCount,
        unreadByCategory: nextByCat,
        recentItems: prev.recentItems.filter((item) => item.id !== uuid),
      };
    });

    try {
      const res = await teacherApi.notifications.delete(uuid);
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) return true;
      if (typeof res?.data?.unreadCount === 'number') {
        baselineUnreadRef.current = { sessionKey: activeKey, count: Math.max(0, res.data.unreadCount) };
        setState((prev) => ({ ...prev, unreadCount: res.data.unreadCount }));
      }
      return true;
    } catch {
      if (mountedRef.current && sessionKeyRef.current === activeKey && snapshot) {
        setState(snapshot);
      }
      return false;
    }
  }, []);

  const clearRead = useCallback(async () => {
    const activeKey = sessionKeyRef.current;
    if (!activeKey) return false;

    let snapshot = null;
    setState((prev) => {
      snapshot = prev;
      return {
        ...prev,
        recentItems: prev.recentItems.filter((item) => !item.isRead),
      };
    });

    try {
      await teacherApi.notifications.clearRead();
      return true;
    } catch {
      if (mountedRef.current && sessionKeyRef.current === activeKey && snapshot) {
        setState(snapshot);
      }
      return false;
    }
  }, []);

  const loadPreferences = useCallback(async () => {
    const activeKey = sessionKeyRef.current;
    if (!activeKey) return DEFAULT_TEACHER_NOTIFICATION_PREFERENCES;

    try {
      const res = await teacherApi.notifications.getPreferences();
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) {
        return DEFAULT_TEACHER_NOTIFICATION_PREFERENCES;
      }
      const nextPrefs = {
        ...DEFAULT_TEACHER_NOTIFICATION_PREFERENCES,
        ...(res?.data?.preferences || {}),
        system: true,
      };
      setState((prev) => ({
        ...prev,
        sessionKey: activeKey,
        preferences: nextPrefs,
        preferencesLoaded: true,
      }));
      return nextPrefs;
    } catch {
      return DEFAULT_TEACHER_NOTIFICATION_PREFERENCES;
    }
  }, []);

  const updatePreferences = useCallback(async (patch) => {
    const activeKey = sessionKeyRef.current;
    if (!activeKey || !patch || typeof patch !== 'object') {
      return DEFAULT_TEACHER_NOTIFICATION_PREFERENCES;
    }

    let snapshot = null;
    setState((prev) => {
      snapshot = prev;
      return {
        ...prev,
        sessionKey: activeKey,
        preferences: {
          ...prev.preferences,
          ...patch,
          system: true,
        },
        preferencesLoaded: true,
      };
    });

    try {
      const res = await teacherApi.notifications.updatePreferences(patch);
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) {
        return DEFAULT_TEACHER_NOTIFICATION_PREFERENCES;
      }
      const persisted = {
        ...DEFAULT_TEACHER_NOTIFICATION_PREFERENCES,
        ...(res?.data?.preferences || {}),
        system: true,
      };
      setState((prev) => ({
        ...prev,
        sessionKey: activeKey,
        preferences: persisted,
        preferencesLoaded: true,
      }));
      return persisted;
    } catch (err) {
      if (mountedRef.current && sessionKeyRef.current === activeKey && snapshot) {
        setState(snapshot);
      }
      throw err;
    }
  }, []);

  const syncUnreadMeta = useCallback((nextUnreadCount, nextUnreadByCategory = null) => {
    const activeKey = sessionKeyRef.current;
    if (!activeKey) return;
    if (typeof nextUnreadCount === 'number' && Number.isFinite(nextUnreadCount)) {
      baselineUnreadRef.current = { sessionKey: activeKey, count: Math.max(0, nextUnreadCount) };
    }
    setState((prev) => ({
      ...prev,
      sessionKey: activeKey,
      unreadCount: typeof nextUnreadCount === 'number' ? Math.max(0, nextUnreadCount) : prev.unreadCount,
      unreadByCategory: nextUnreadByCategory && typeof nextUnreadByCategory === 'object'
        ? nextUnreadByCategory
        : prev.unreadByCategory,
    }));
  }, []);

  // Visibility-aware background polling + Web Audio unlock priming
  useEffect(() => {
    if (!teacherSessionKey) return undefined;

    primeNotificationAudio();
    refreshUnreadCount();

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshUnreadCount();
      }
    }, POLL_INTERVAL_MS);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        refreshUnreadCount();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [teacherSessionKey, refreshUnreadCount]);

  const isSessionAligned = Boolean(teacherSessionKey) && state.sessionKey === teacherSessionKey;

  const value = useMemo(
    () => ({
      isEnabled: isTeacher,
      unreadCount: isSessionAligned ? state.unreadCount : 0,
      unreadByCategory: isSessionAligned ? state.unreadByCategory : {},
      recentItems: isSessionAligned ? state.recentItems : [],
      loadingRecent: isSessionAligned ? state.loadingRecent : false,
      recentError: isSessionAligned ? state.recentError : null,
      preferences: isSessionAligned ? state.preferences : DEFAULT_TEACHER_NOTIFICATION_PREFERENCES,
      preferencesLoaded: isSessionAligned ? state.preferencesLoaded : false,
      soundEnabled,
      toggleSound,
      playTestSound,
      refreshUnreadCount,
      loadRecent,
      markRead,
      markAllRead,
      deleteNotification,
      clearRead,
      loadPreferences,
      updatePreferences,
      syncUnreadMeta,
    }),
    [
      isTeacher,
      isSessionAligned,
      state,
      soundEnabled,
      toggleSound,
      playTestSound,
      refreshUnreadCount,
      loadRecent,
      markRead,
      markAllRead,
      deleteNotification,
      clearRead,
      loadPreferences,
      updatePreferences,
      syncUnreadMeta,
    ]
  );

  return (
    <TeacherNotificationsContext.Provider value={value}>
      {children}
    </TeacherNotificationsContext.Provider>
  );
};
