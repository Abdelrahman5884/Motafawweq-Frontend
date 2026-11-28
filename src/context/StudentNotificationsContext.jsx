import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { useAuth } from './AuthContext';
import { studentApi } from '../services/studentApi';
import { DEFAULT_NOTIFICATION_PREFERENCES } from '../constants/studentNotificationsMeta';
import { StudentNotificationsContext } from '../hooks/useStudentNotifications';
import {
  primeNotificationAudio,
  playNotificationChime,
  getSavedNotificationSoundEnabled,
  setSavedNotificationSoundEnabled,
} from '../utils/notificationSound';

const POLL_INTERVAL_MS = 45000;

export const StudentNotificationsProvider = ({ children }) => {
  const { isAuthenticated, currentRole, currentUser } = useAuth();
  const isStudent = Boolean(isAuthenticated && currentRole === 'student');
  const studentSessionKey = isStudent ? String(currentUser?.id || currentUser?.email || 'student') : '';

  const [soundEnabled, setSoundEnabled] = useState(() => getSavedNotificationSoundEnabled());
  const [state, setState] = useState({
    sessionKey: '',
    unreadCount: 0,
    unreadByCategory: {},
    recentItems: [],
    loadingRecent: false,
    recentError: null,
    preferences: DEFAULT_NOTIFICATION_PREFERENCES,
    preferencesLoaded: false,
  });

  const mountedRef = useRef(true);
  const inFlightCountRef = useRef(false);
  const sessionKeyRef = useRef(studentSessionKey);
  const soundEnabledRef = useRef(soundEnabled);
  const baselineUnreadRef = useRef({ sessionKey: '', count: null });

  useEffect(() => {
    sessionKeyRef.current = studentSessionKey;
  }, [studentSessionKey]);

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
      setSavedNotificationSoundEnabled(next);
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
      const res = await studentApi.notifications.unreadCount();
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
      // Fail-silent on background polling so transient network drops never disturb the student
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
      const res = await studentApi.notifications.list({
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
          ? { ...DEFAULT_NOTIFICATION_PREFERENCES, ...payload.preferences, system: true }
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
      const res = await studentApi.notifications.markRead(uuid);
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
      const res = await studentApi.notifications.markAllRead(targetCat);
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
      const res = await studentApi.notifications.delete(uuid);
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
      const res = await studentApi.notifications.clearRead();
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) return true;
      if (typeof res?.data?.unreadCount === 'number') {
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

  const loadPreferences = useCallback(async () => {
    const activeKey = sessionKeyRef.current;
    if (!activeKey) return DEFAULT_NOTIFICATION_PREFERENCES;

    try {
      const res = await studentApi.notifications.getPreferences();
      const prefs = {
        ...DEFAULT_NOTIFICATION_PREFERENCES,
        ...(res?.data?.preferences || {}),
        system: true,
      };
      if (mountedRef.current && sessionKeyRef.current === activeKey) {
        setState((prev) => ({
          ...prev,
          sessionKey: activeKey,
          preferences: prefs,
          preferencesLoaded: true,
        }));
      }
      return prefs;
    } catch {
      return DEFAULT_NOTIFICATION_PREFERENCES;
    }
  }, []);

  const updatePreferences = useCallback(async (partialPrefs) => {
    const activeKey = sessionKeyRef.current;
    if (!activeKey) return null;

    let previousPrefs = null;
    const sanitized = { ...partialPrefs, system: true };

    setState((prev) => {
      previousPrefs = prev.preferences;
      return {
        ...prev,
        preferences: { ...prev.preferences, ...sanitized, system: true },
      };
    });

    try {
      const res = await studentApi.notifications.updatePreferences(sanitized);
      const confirmed = {
        ...DEFAULT_NOTIFICATION_PREFERENCES,
        ...(res?.data?.preferences || sanitized),
        system: true,
      };
      if (mountedRef.current && sessionKeyRef.current === activeKey) {
        setState((prev) => ({
          ...prev,
          preferences: confirmed,
          preferencesLoaded: true,
        }));
      }
      return confirmed;
    } catch (err) {
      if (mountedRef.current && sessionKeyRef.current === activeKey && previousPrefs) {
        setState((prev) => ({ ...prev, preferences: previousPrefs }));
      }
      throw err;
    }
  }, []);

  const syncUnreadMeta = useCallback((unreadCount, unreadByCategory) => {
    const activeKey = sessionKeyRef.current;
    if (!activeKey) return;
    if (typeof unreadCount === 'number' && Number.isFinite(unreadCount)) {
      baselineUnreadRef.current = { sessionKey: activeKey, count: Math.max(0, unreadCount) };
    }
    setState((prev) => ({
      ...prev,
      sessionKey: activeKey,
      unreadCount: typeof unreadCount === 'number' ? Math.max(0, unreadCount) : prev.unreadCount,
      unreadByCategory: unreadByCategory || prev.unreadByCategory,
    }));
  }, []);

  // Visibility-aware polling lifecycle for authenticated students only
  useEffect(() => {
    if (!studentSessionKey) return undefined;

    primeNotificationAudio();

    const initialTimer = window.setTimeout(() => {
      if (document.visibilityState === 'visible') {
        refreshUnreadCount();
      }
    }, 350);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshUnreadCount();
      }
    }, POLL_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshUnreadCount();
      }
    };

    const handleFocus = () => {
      refreshUnreadCount();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
    };
  }, [studentSessionKey, refreshUnreadCount]);

  // Render-derived session isolation (guarantees zero stale cross-account badge flashes)
  const isCurrentSession = Boolean(studentSessionKey && state.sessionKey === studentSessionKey);

  const value = useMemo(
    () => ({
      isEnabled: Boolean(studentSessionKey),
      unreadCount: isCurrentSession ? state.unreadCount : 0,
      unreadByCategory: isCurrentSession ? state.unreadByCategory : {},
      recentItems: isCurrentSession ? state.recentItems : [],
      loadingRecent: isCurrentSession ? state.loadingRecent : false,
      recentError: isCurrentSession ? state.recentError : null,
      preferences: isCurrentSession ? state.preferences : DEFAULT_NOTIFICATION_PREFERENCES,
      preferencesLoaded: isCurrentSession ? state.preferencesLoaded : false,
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
      studentSessionKey,
      isCurrentSession,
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
    <StudentNotificationsContext.Provider value={value}>
      {children}
    </StudentNotificationsContext.Provider>
  );
};
