import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { useAuth } from './AuthContext';
import { centerApi } from '../services/centerApi';
import {
  DEFAULT_CENTER_NOTIFICATION_PREFERENCES,
  CENTER_SOUND_STORAGE_KEY,
} from '../constants/centerNotificationsMeta';
import { CenterNotificationsContext } from '../hooks/useCenterNotifications';
import {
  primeNotificationAudio,
  playNotificationChime,
  getSavedNotificationSoundEnabled,
  setSavedNotificationSoundEnabled,
} from '../utils/notificationSound';
import {
  createNotificationLiveChannel,
  broadcastNotificationEvent,
} from '../utils/realtimeNotifications';

const MAX_VISIBLE_TOASTS = 3;

function prependUniqueItems(existing, incoming, maxItems = 25) {
  if (!Array.isArray(incoming) || incoming.length === 0) return existing;
  const incomingOrdered = [...incoming].reverse();
  const seen = new Set(incomingOrdered.map((item) => item.id));
  const merged = [...incomingOrdered, ...existing.filter((item) => !seen.has(item.id))];
  return merged.slice(0, maxItems);
}

export const CenterNotificationsProvider = ({ children }) => {
  const { isAuthenticated, currentRole, currentUser } = useAuth();
  const isCenter = Boolean(
    isAuthenticated &&
    currentRole === 'center' &&
    currentUser?.email_verified !== false &&
    currentUser?.status !== 'pending'
  );
  const centerSessionKey = isCenter ? String(currentUser?.id || currentUser?.email || 'center') : '';

  const [soundEnabled, setSoundEnabled] = useState(() =>
    getSavedNotificationSoundEnabled(CENTER_SOUND_STORAGE_KEY)
  );
  const [state, setState] = useState({
    sessionKey: '',
    isLiveConnected: false,
    liveRevision: 0,
    unreadCount: 0,
    unreadByCategory: {},
    recentItems: [],
    liveToasts: [],
    loadingRecent: false,
    recentError: null,
    preferences: DEFAULT_CENTER_NOTIFICATION_PREFERENCES,
    preferencesLoaded: false,
  });

  const mountedRef = useRef(true);
  const sessionKeyRef = useRef(centerSessionKey);
  const soundEnabledRef = useRef(soundEnabled);
  const channelRef = useRef(null);
  const toastTimersRef = useRef(new Map());

  useEffect(() => {
    sessionKeyRef.current = centerSessionKey;
  }, [centerSessionKey]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    mountedRef.current = true;
    const timers = toastTimersRef.current;
    return () => {
      mountedRef.current = false;
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };
  }, []);

  const dismissToast = useCallback((uuid) => {
    if (!uuid) return;
    const timer = toastTimersRef.current.get(uuid);
    if (timer) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(uuid);
    }
    setState((prev) => ({
      ...prev,
      liveToasts: prev.liveToasts.filter((t) => t.id !== uuid),
    }));
  }, []);

  const enqueueToasts = useCallback(
    (incomingItems, activeKey) => {
      if (!Array.isArray(incomingItems) || incomingItems.length === 0) return;

      const latestSlice = incomingItems.slice(-MAX_VISIBLE_TOASTS);
      setState((prev) => {
        const existingIds = new Set(prev.liveToasts.map((t) => t.id));
        const additions = latestSlice.filter((item) => item?.id && !existingIds.has(item.id));
        if (additions.length === 0) return prev;
        return {
          ...prev,
          sessionKey: activeKey,
          liveToasts: [...additions.reverse(), ...prev.liveToasts].slice(0, MAX_VISIBLE_TOASTS),
        };
      });

      latestSlice.forEach((item) => {
        if (!item?.id || toastTimersRef.current.has(item.id)) return;
        const ttl = item.priority === 'urgent' ? 9000 : 6500;
        const timerId = window.setTimeout(() => {
          toastTimersRef.current.delete(item.id);
          if (mountedRef.current) {
            setState((prev) => ({
              ...prev,
              liveToasts: prev.liveToasts.filter((t) => t.id !== item.id),
            }));
          }
        }, ttl);
        toastTimersRef.current.set(item.id, timerId);
      });
    },
    []
  );

  const toggleSound = useCallback((forcedValue = null) => {
    setSoundEnabled((prev) => {
      const next = typeof forcedValue === 'boolean' ? forcedValue : !prev;
      setSavedNotificationSoundEnabled(next, CENTER_SOUND_STORAGE_KEY);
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
    if (channelRef.current) {
      channelRef.current.triggerNow();
      return;
    }
    const activeKey = sessionKeyRef.current;
    if (!activeKey) return;
    try {
      const res = await centerApi.notifications.unreadCount();
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) return;
      const count = Math.max(0, Number(res?.data?.unreadCount ?? 0) || 0);
      setState((prev) => ({ ...prev, sessionKey: activeKey, unreadCount: count }));
    } catch {
      // Fail-silent on background polling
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
      const res = await centerApi.notifications.list({
        category: 'all',
        unreadOnly,
        page: 1,
        perPage,
      });
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) return null;

      const payload = res?.data || {};
      const items = Array.isArray(payload.items) ? payload.items : [];
      const nextUnread = Number(payload.unreadCount ?? 0);
      const maxSeq = items.reduce((m, it) => Math.max(m, Number(it?.seqId || 0)), 0);
      if (maxSeq > 0) channelRef.current?.bumpCursor(maxSeq, null);

      setState((prev) => ({
        ...prev,
        sessionKey: activeKey,
        recentItems: items,
        unreadCount: Number.isFinite(nextUnread) ? Math.max(0, nextUnread) : prev.unreadCount,
        unreadByCategory: payload.unreadByCategory || {},
        preferences: payload.preferences
          ? { ...DEFAULT_CENTER_NOTIFICATION_PREFERENCES, ...payload.preferences, system: true }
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

    dismissToast(uuid);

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
      const res = await centerApi.notifications.markRead(uuid);
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) return true;
      const nextCount = typeof res?.data?.unreadCount === 'number' ? res.data.unreadCount : null;
      if (nextCount !== null) {
        setState((prev) => ({ ...prev, unreadCount: nextCount }));
      }
      broadcastNotificationEvent('center', activeKey, { kind: 'mark_read', uuid, unreadCount: nextCount });
      return true;
    } catch {
      if (mountedRef.current && sessionKeyRef.current === activeKey && snapshot) {
        setState(snapshot);
      }
      return false;
    }
  }, [dismissToast]);

  const markAllRead = useCallback(async (category = null) => {
    const activeKey = sessionKeyRef.current;
    if (!activeKey) return false;

    const targetCat = category && category !== 'all' ? category : null;
    let snapshot = null;
    setState((prev) => {
      snapshot = prev;
      const nextByCat = targetCat ? { ...prev.unreadByCategory, [targetCat]: 0 } : {};
      const nextUnread = targetCat
        ? Object.values(nextByCat).reduce((sum, v) => sum + Number(v || 0), 0)
        : 0;

      return {
        ...prev,
        unreadCount: nextUnread,
        unreadByCategory: nextByCat,
        liveToasts: targetCat ? prev.liveToasts.filter((t) => t.category !== targetCat) : [],
        recentItems: prev.recentItems.map((item) =>
          !targetCat || item.category === targetCat
            ? { ...item, isRead: true, readAt: item.readAt || new Date().toISOString() }
            : item
        ),
      };
    });

    try {
      const res = await centerApi.notifications.markAllRead(targetCat);
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) return true;
      const nextCount = typeof res?.data?.unreadCount === 'number' ? res.data.unreadCount : 0;
      setState((prev) => ({ ...prev, unreadCount: nextCount }));
      broadcastNotificationEvent('center', activeKey, { kind: 'mark_all_read', category: targetCat, unreadCount: nextCount });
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

    dismissToast(uuid);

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
      const res = await centerApi.notifications.delete(uuid);
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) return true;
      const nextCount = typeof res?.data?.unreadCount === 'number' ? res.data.unreadCount : null;
      if (nextCount !== null) {
        setState((prev) => ({ ...prev, unreadCount: nextCount }));
      }
      broadcastNotificationEvent('center', activeKey, { kind: 'delete', uuid, unreadCount: nextCount });
      return true;
    } catch {
      if (mountedRef.current && sessionKeyRef.current === activeKey && snapshot) {
        setState(snapshot);
      }
      return false;
    }
  }, [dismissToast]);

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
      await centerApi.notifications.clearRead();
      broadcastNotificationEvent('center', activeKey, { kind: 'clear_read' });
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
    if (!activeKey) return DEFAULT_CENTER_NOTIFICATION_PREFERENCES;

    try {
      const res = await centerApi.notifications.getPreferences();
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) {
        return DEFAULT_CENTER_NOTIFICATION_PREFERENCES;
      }
      const nextPrefs = {
        ...DEFAULT_CENTER_NOTIFICATION_PREFERENCES,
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
      return DEFAULT_CENTER_NOTIFICATION_PREFERENCES;
    }
  }, []);

  const updatePreferences = useCallback(async (patch) => {
    const activeKey = sessionKeyRef.current;
    if (!activeKey || !patch || typeof patch !== 'object') {
      return DEFAULT_CENTER_NOTIFICATION_PREFERENCES;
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
      const res = await centerApi.notifications.updatePreferences(patch);
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) {
        return DEFAULT_CENTER_NOTIFICATION_PREFERENCES;
      }
      const persisted = {
        ...DEFAULT_CENTER_NOTIFICATION_PREFERENCES,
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
    setState((prev) => ({
      ...prev,
      sessionKey: activeKey,
      unreadCount: typeof nextUnreadCount === 'number' ? Math.max(0, nextUnreadCount) : prev.unreadCount,
      unreadByCategory:
        nextUnreadByCategory && typeof nextUnreadByCategory === 'object'
          ? nextUnreadByCategory
          : prev.unreadByCategory,
    }));
  }, []);

  // Realtime Live Delta Engine + Cross-Tab BroadcastChannel Sync
  useEffect(() => {
    if (!centerSessionKey) {
      channelRef.current = null;
      return undefined;
    }

    primeNotificationAudio();

    const channel = createNotificationLiveChannel({
      role: 'center',
      sessionKey: centerSessionKey,
      fetchLive: ({ afterId, rev }) => centerApi.notifications.live({ afterId, rev }),
      onDelta: (delta) => {
        if (!mountedRef.current || sessionKeyRef.current !== centerSessionKey) return;

        const hasNewItems = !delta.isInitial && Array.isArray(delta.items) && delta.items.length > 0;
        if (hasNewItems) {
          if (soundEnabledRef.current) {
            const anyUrgent = delta.items.some((item) => item?.priority === 'urgent') || delta.hasUrgentUnread;
            playNotificationChime(anyUrgent ? 'urgent' : 'normal');
          }
          enqueueToasts(delta.items, centerSessionKey);
        }

        setState((prev) => {
          const nextByCat = { ...prev.unreadByCategory };
          if (hasNewItems) {
            delta.items.forEach((item) => {
              if (item?.category && !item.isRead) {
                nextByCat[item.category] = Number(nextByCat[item.category] || 0) + 1;
              }
            });
          }
          return {
            ...prev,
            sessionKey: centerSessionKey,
            isLiveConnected: true,
            liveRevision: hasNewItems || delta.changed ? prev.liveRevision + 1 : prev.liveRevision,
            unreadCount: delta.unreadCount,
            unreadByCategory: hasNewItems ? nextByCat : prev.unreadByCategory,
            recentItems: hasNewItems ? prependUniqueItems(prev.recentItems, delta.items) : prev.recentItems,
          };
        });
      },
      onCrossTabEvent: (msg) => {
        if (!mountedRef.current || sessionKeyRef.current !== centerSessionKey) return;
        if (msg.kind === 'live_delta') {
          const incoming = Array.isArray(msg.items) ? msg.items : [];
          setState((prev) => ({
            ...prev,
            sessionKey: centerSessionKey,
            isLiveConnected: true,
            liveRevision: prev.liveRevision + 1,
            unreadCount: typeof msg.unreadCount === 'number' ? msg.unreadCount : prev.unreadCount,
            recentItems: incoming.length > 0 ? prependUniqueItems(prev.recentItems, incoming) : prev.recentItems,
          }));
        } else if (msg.kind === 'mark_read') {
          setState((prev) => ({
            ...prev,
            unreadCount: typeof msg.unreadCount === 'number' ? msg.unreadCount : prev.unreadCount,
            recentItems: prev.recentItems.map((item) =>
              item.id === msg.uuid ? { ...item, isRead: true } : item
            ),
            liveToasts: prev.liveToasts.filter((t) => t.id !== msg.uuid),
          }));
        } else if (msg.kind === 'mark_all_read') {
          setState((prev) => ({
            ...prev,
            unreadCount: typeof msg.unreadCount === 'number' ? msg.unreadCount : 0,
            liveToasts: msg.category ? prev.liveToasts.filter((t) => t.category !== msg.category) : [],
            recentItems: prev.recentItems.map((item) =>
              !msg.category || item.category === msg.category ? { ...item, isRead: true } : item
            ),
          }));
        } else if (msg.kind === 'delete') {
          setState((prev) => ({
            ...prev,
            unreadCount: typeof msg.unreadCount === 'number' ? msg.unreadCount : prev.unreadCount,
            recentItems: prev.recentItems.filter((item) => item.id !== msg.uuid),
            liveToasts: prev.liveToasts.filter((t) => t.id !== msg.uuid),
          }));
        } else if (msg.kind === 'clear_read') {
          setState((prev) => ({
            ...prev,
            recentItems: prev.recentItems.filter((item) => !item.isRead),
          }));
        }
      },
    });

    channelRef.current = channel;
    return () => {
      channel.stop();
      if (channelRef.current === channel) {
        channelRef.current = null;
      }
    };
  }, [centerSessionKey, enqueueToasts]);

  const isSessionAligned = Boolean(centerSessionKey) && state.sessionKey === centerSessionKey;

  const value = useMemo(
    () => ({
      isEnabled: isCenter,
      isLiveConnected: isSessionAligned ? state.isLiveConnected : false,
      liveRevision: isSessionAligned ? state.liveRevision : 0,
      unreadCount: isSessionAligned ? state.unreadCount : 0,
      unreadByCategory: isSessionAligned ? state.unreadByCategory : {},
      recentItems: isSessionAligned ? state.recentItems : [],
      liveToasts: isSessionAligned ? state.liveToasts : [],
      loadingRecent: isSessionAligned ? state.loadingRecent : false,
      recentError: isSessionAligned ? state.recentError : null,
      preferences: isSessionAligned ? state.preferences : DEFAULT_CENTER_NOTIFICATION_PREFERENCES,
      preferencesLoaded: isSessionAligned ? state.preferencesLoaded : false,
      soundEnabled,
      toggleSound,
      playTestSound,
      dismissToast,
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
      isCenter,
      isSessionAligned,
      state,
      soundEnabled,
      toggleSound,
      playTestSound,
      dismissToast,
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
    <CenterNotificationsContext.Provider value={value}>
      {children}
    </CenterNotificationsContext.Provider>
  );
};
