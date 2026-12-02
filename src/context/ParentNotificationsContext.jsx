import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { useAuth } from './AuthContext';
import { parentApi } from '../services/parentApi';
import {
  DEFAULT_PARENT_NOTIFICATION_PREFERENCES,
  PARENT_SOUND_STORAGE_KEY,
} from '../constants/parentNotificationsMeta';
import { ParentNotificationsContext } from '../hooks/useParentNotifications';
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

export const ParentNotificationsProvider = ({ children }) => {
  const { isAuthenticated, currentRole, currentUser } = useAuth();
  const isParent = Boolean(
    isAuthenticated &&
    currentRole === 'parent' &&
    currentUser?.email_verified !== false &&
    currentUser?.status !== 'pending'
  );
  const parentSessionKey = isParent ? String(currentUser?.id || currentUser?.email || 'parent') : '';

  const [soundEnabled, setSoundEnabled] = useState(() =>
    getSavedNotificationSoundEnabled(PARENT_SOUND_STORAGE_KEY)
  );
  const [state, setState] = useState({
    sessionKey: '',
    isLiveConnected: false,
    liveRevision: 0,
    unreadCount: 0,
    unreadByCategory: {},
    linkedChildren: [],
    recentItems: [],
    liveToasts: [],
    loadingRecent: false,
    recentError: null,
    preferences: DEFAULT_PARENT_NOTIFICATION_PREFERENCES,
    preferencesLoaded: false,
  });

  const mountedRef = useRef(true);
  const sessionKeyRef = useRef(parentSessionKey);
  const soundEnabledRef = useRef(soundEnabled);
  const channelRef = useRef(null);
  const toastTimersRef = useRef(new Map());

  useEffect(() => {
    sessionKeyRef.current = parentSessionKey;
  }, [parentSessionKey]);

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

  const enqueueToasts = useCallback((incomingItems, activeKey) => {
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
      const ttl = item.priority === 'urgent' ? 9500 : 6500;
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
  }, []);

  const toggleSound = useCallback((forcedValue = null) => {
    setSoundEnabled((prev) => {
      const next = typeof forcedValue === 'boolean' ? forcedValue : !prev;
      setSavedNotificationSoundEnabled(next, PARENT_SOUND_STORAGE_KEY);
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
      const res = await parentApi.notifications.unreadCount();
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
      const res = await parentApi.notifications.list({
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
        linkedChildren: Array.isArray(payload.linkedChildren)
          ? payload.linkedChildren
          : prev.linkedChildren,
        preferences: payload.preferences
          ? { ...DEFAULT_PARENT_NOTIFICATION_PREFERENCES, ...payload.preferences, system: true }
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

  const markRead = useCallback(
    async (uuid) => {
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
        const res = await parentApi.notifications.markRead(uuid);
        if (!mountedRef.current || sessionKeyRef.current !== activeKey) return true;
        const nextCount = typeof res?.data?.unreadCount === 'number' ? res.data.unreadCount : null;
        if (nextCount !== null) {
          setState((prev) => ({ ...prev, unreadCount: nextCount }));
        }
        broadcastNotificationEvent('parent', activeKey, {
          kind: 'mark_read',
          uuid,
          unreadCount: nextCount,
        });
        return true;
      } catch {
        if (mountedRef.current && sessionKeyRef.current === activeKey && snapshot) {
          setState(snapshot);
        }
        return false;
      }
    },
    [dismissToast]
  );

  const markAllRead = useCallback(async (category = null, studentId = null) => {
    const activeKey = sessionKeyRef.current;
    if (!activeKey) return false;

    const targetCat = category && category !== 'all' ? category : null;
    const targetStudent = studentId ? Number(studentId) : null;

    let snapshot = null;
    setState((prev) => {
      snapshot = prev;
      const nextByCat =
        targetCat && !targetStudent
          ? { ...prev.unreadByCategory, [targetCat]: 0 }
          : !targetCat && !targetStudent
          ? {}
          : prev.unreadByCategory;
      const nextUnread =
        !targetCat && !targetStudent
          ? 0
          : targetCat && !targetStudent
          ? Object.values(nextByCat).reduce((sum, v) => sum + Number(v || 0), 0)
          : prev.unreadCount;

      return {
        ...prev,
        unreadCount: nextUnread,
        unreadByCategory: nextByCat,
        liveToasts:
          !targetCat && !targetStudent
            ? []
            : prev.liveToasts.filter(
                (t) =>
                  (targetCat && t.category !== targetCat) ||
                  (targetStudent && Number(t.studentId) !== targetStudent)
              ),
        recentItems: prev.recentItems.map((item) => {
          const catMatch = !targetCat || item.category === targetCat;
          const childMatch = !targetStudent || Number(item.studentId) === targetStudent;
          return catMatch && childMatch
            ? { ...item, isRead: true, readAt: item.readAt || new Date().toISOString() }
            : item;
        }),
      };
    });

    try {
      const res = await parentApi.notifications.markAllRead({
        category: targetCat,
        studentId: targetStudent,
      });
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) return true;
      const nextCount = typeof res?.data?.unreadCount === 'number' ? res.data.unreadCount : 0;
      setState((prev) => ({ ...prev, unreadCount: nextCount }));
      broadcastNotificationEvent('parent', activeKey, {
        kind: 'mark_all_read',
        category: targetCat,
        studentId: targetStudent,
        unreadCount: nextCount,
      });
      return true;
    } catch {
      if (mountedRef.current && sessionKeyRef.current === activeKey && snapshot) {
        setState(snapshot);
      }
      return false;
    }
  }, []);

  const deleteNotification = useCallback(
    async (uuid) => {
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
        const res = await parentApi.notifications.delete(uuid);
        if (!mountedRef.current || sessionKeyRef.current !== activeKey) return true;
        const nextCount = typeof res?.data?.unreadCount === 'number' ? res.data.unreadCount : null;
        if (nextCount !== null) {
          setState((prev) => ({ ...prev, unreadCount: nextCount }));
        }
        broadcastNotificationEvent('parent', activeKey, {
          kind: 'delete',
          uuid,
          unreadCount: nextCount,
        });
        return true;
      } catch {
        if (mountedRef.current && sessionKeyRef.current === activeKey && snapshot) {
          setState(snapshot);
        }
        return false;
      }
    },
    [dismissToast]
  );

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
      await parentApi.notifications.clearRead();
      broadcastNotificationEvent('parent', activeKey, { kind: 'clear_read' });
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
    if (!activeKey) return DEFAULT_PARENT_NOTIFICATION_PREFERENCES;

    try {
      const res = await parentApi.notifications.getPreferences();
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) {
        return DEFAULT_PARENT_NOTIFICATION_PREFERENCES;
      }
      const nextPrefs = {
        ...DEFAULT_PARENT_NOTIFICATION_PREFERENCES,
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
      return DEFAULT_PARENT_NOTIFICATION_PREFERENCES;
    }
  }, []);

  const updatePreferences = useCallback(async (patch) => {
    const activeKey = sessionKeyRef.current;
    if (!activeKey || !patch || typeof patch !== 'object') {
      return DEFAULT_PARENT_NOTIFICATION_PREFERENCES;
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
      const res = await parentApi.notifications.updatePreferences(patch);
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) {
        return DEFAULT_PARENT_NOTIFICATION_PREFERENCES;
      }
      const persisted = {
        ...DEFAULT_PARENT_NOTIFICATION_PREFERENCES,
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

  const syncUnreadMeta = useCallback(
    (nextUnreadCount, nextUnreadByCategory = null, nextLinkedChildren = null) => {
      const activeKey = sessionKeyRef.current;
      if (!activeKey) return;
      setState((prev) => ({
        ...prev,
        sessionKey: activeKey,
        unreadCount:
          typeof nextUnreadCount === 'number' ? Math.max(0, nextUnreadCount) : prev.unreadCount,
        unreadByCategory:
          nextUnreadByCategory && typeof nextUnreadByCategory === 'object'
            ? nextUnreadByCategory
            : prev.unreadByCategory,
        linkedChildren: Array.isArray(nextLinkedChildren)
          ? nextLinkedChildren
          : prev.linkedChildren,
      }));
    },
    []
  );

  // Realtime Live Delta Engine + Cross-Tab BroadcastChannel Sync
  useEffect(() => {
    if (!parentSessionKey) {
      channelRef.current = null;
      return undefined;
    }

    primeNotificationAudio();

    const channel = createNotificationLiveChannel({
      role: 'parent',
      sessionKey: parentSessionKey,
      fetchLive: ({ afterId, rev }) => parentApi.notifications.live({ afterId, rev }),
      onDelta: (delta) => {
        if (!mountedRef.current || sessionKeyRef.current !== parentSessionKey) return;

        const hasNewItems = !delta.isInitial && Array.isArray(delta.items) && delta.items.length > 0;
        if (hasNewItems) {
          if (soundEnabledRef.current) {
            const anyUrgent =
              delta.items.some((item) => item?.priority === 'urgent') || delta.hasUrgentUnread;
            playNotificationChime(anyUrgent ? 'urgent' : 'normal');
          }
          enqueueToasts(delta.items, parentSessionKey);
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
            sessionKey: parentSessionKey,
            isLiveConnected: true,
            liveRevision: hasNewItems || delta.changed ? prev.liveRevision + 1 : prev.liveRevision,
            unreadCount: delta.unreadCount,
            unreadByCategory: hasNewItems ? nextByCat : prev.unreadByCategory,
            recentItems: hasNewItems
              ? prependUniqueItems(prev.recentItems, delta.items)
              : prev.recentItems,
          };
        });
      },
      onCrossTabEvent: (msg) => {
        if (!mountedRef.current || sessionKeyRef.current !== parentSessionKey) return;
        if (msg.kind === 'live_delta') {
          const incoming = Array.isArray(msg.items) ? msg.items : [];
          setState((prev) => ({
            ...prev,
            sessionKey: parentSessionKey,
            isLiveConnected: true,
            liveRevision: prev.liveRevision + 1,
            unreadCount: typeof msg.unreadCount === 'number' ? msg.unreadCount : prev.unreadCount,
            recentItems:
              incoming.length > 0 ? prependUniqueItems(prev.recentItems, incoming) : prev.recentItems,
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
            liveToasts: msg.category
              ? prev.liveToasts.filter((t) => t.category !== msg.category)
              : [],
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
  }, [parentSessionKey, enqueueToasts]);

  const isSessionAligned = Boolean(parentSessionKey) && state.sessionKey === parentSessionKey;

  const value = useMemo(
    () => ({
      isEnabled: isParent,
      isLiveConnected: isSessionAligned ? state.isLiveConnected : false,
      liveRevision: isSessionAligned ? state.liveRevision : 0,
      unreadCount: isSessionAligned ? state.unreadCount : 0,
      unreadByCategory: isSessionAligned ? state.unreadByCategory : {},
      linkedChildren: isSessionAligned ? state.linkedChildren : [],
      recentItems: isSessionAligned ? state.recentItems : [],
      liveToasts: isSessionAligned ? state.liveToasts : [],
      loadingRecent: isSessionAligned ? state.loadingRecent : false,
      recentError: isSessionAligned ? state.recentError : null,
      preferences: isSessionAligned ? state.preferences : DEFAULT_PARENT_NOTIFICATION_PREFERENCES,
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
      isParent,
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
    <ParentNotificationsContext.Provider value={value}>
      {children}
    </ParentNotificationsContext.Provider>
  );
};
