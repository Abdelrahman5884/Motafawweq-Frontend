import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { useAuth } from './AuthContext';
import { adminApi } from '../services/adminApi';
import {
  DEFAULT_ADMIN_NOTIFICATION_PREFERENCES,
  ADMIN_SOUND_STORAGE_KEY,
  ADMIN_ALARM_STORAGE_KEY,
} from '../constants/adminNotificationsMeta';
import { AdminNotificationsContext } from '../hooks/useAdminNotifications';
import {
  primeNotificationAudio,
  playNotificationChime,
  playSubscriptionAlarmPulse,
  startNotificationAlarm,
  stopNotificationAlarm,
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

export const AdminNotificationsProvider = ({ children }) => {
  const { isAuthenticated, isVerifiedAdmin, currentRole, currentUser } = useAuth();
  const isAdmin = Boolean(isAuthenticated && isVerifiedAdmin && currentRole === 'admin');
  const adminSessionKey = isAdmin ? String(currentUser?.id || currentUser?.email || 'admin') : '';

  const [soundEnabled, setSoundEnabled] = useState(() =>
    getSavedNotificationSoundEnabled(ADMIN_SOUND_STORAGE_KEY)
  );
  const [subscriptionAlarmEnabled, setSubscriptionAlarmEnabled] = useState(() =>
    getSavedNotificationSoundEnabled(ADMIN_ALARM_STORAGE_KEY)
  );
  const [state, setState] = useState({
    sessionKey: '',
    isLiveConnected: false,
    liveRevision: 0,
    unreadCount: 0,
    unreadByCategory: {},
    recentItems: [],
    liveToasts: [],
    hasActiveAlarm: false,
    activeAlarmCount: 0,
    activeAlarmItem: null,
    isAlarmRinging: false,
    loadingRecent: false,
    recentError: null,
    preferences: DEFAULT_ADMIN_NOTIFICATION_PREFERENCES,
    preferencesLoaded: false,
  });

  const mountedRef = useRef(true);
  const sessionKeyRef = useRef(adminSessionKey);
  const soundEnabledRef = useRef(soundEnabled);
  const alarmEnabledRef = useRef(subscriptionAlarmEnabled);
  const channelRef = useRef(null);
  const toastTimersRef = useRef(new Map());

  useEffect(() => {
    sessionKeyRef.current = adminSessionKey;
  }, [adminSessionKey]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    alarmEnabledRef.current = subscriptionAlarmEnabled;
  }, [subscriptionAlarmEnabled]);

  useEffect(() => {
    mountedRef.current = true;
    const timers = toastTimersRef.current;
    return () => {
      mountedRef.current = false;
      stopNotificationAlarm();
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

    // Non-alarm items appear as floating live toasts (alarm items appear in the persistent top Alarm Bar)
    const toastable = incomingItems.filter((item) => !item?.isAlarm && item?.priority !== 'alarm');
    if (toastable.length === 0) return;

    const latestSlice = toastable.slice(-MAX_VISIBLE_TOASTS);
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
      setSavedNotificationSoundEnabled(next, ADMIN_SOUND_STORAGE_KEY);
      if (!next) {
        stopNotificationAlarm();
        setState((s) => (s.isAlarmRinging ? { ...s, isAlarmRinging: false } : s));
      } else {
        playNotificationChime('normal', { bypassCooldown: true });
      }
      return next;
    });
  }, []);

  const toggleSubscriptionAlarm = useCallback(async (forcedValue = null) => {
    const activeKey = sessionKeyRef.current;
    const next = typeof forcedValue === 'boolean' ? forcedValue : !alarmEnabledRef.current;

    setSubscriptionAlarmEnabled(next);
    setSavedNotificationSoundEnabled(next, ADMIN_ALARM_STORAGE_KEY);

    if (!next) {
      stopNotificationAlarm();
      setState((prev) => (prev.isAlarmRinging ? { ...prev, isAlarmRinging: false } : prev));
    } else if (soundEnabledRef.current) {
      playSubscriptionAlarmPulse();
    }

    if (activeKey) {
      try {
        await adminApi.notifications.updatePreferences({ subscriptionAlarmEnabled: next });
      } catch {
        // Local toggle already saved; ignore transient API hiccup
      }
    }
    return next;
  }, []);

  const playTestSound = useCallback((variant = 'normal') => {
    return playNotificationChime(variant, { bypassCooldown: true });
  }, []);

  const playTestAlarm = useCallback(() => {
    return playSubscriptionAlarmPulse();
  }, []);

  const stopAlarm = useCallback(async ({ acknowledgeOnServer = true } = {}) => {
    const activeKey = sessionKeyRef.current;
    stopNotificationAlarm();

    setState((prev) => ({
      ...prev,
      isAlarmRinging: false,
      hasActiveAlarm: acknowledgeOnServer ? false : prev.hasActiveAlarm,
      activeAlarmCount: acknowledgeOnServer ? 0 : prev.activeAlarmCount,
      activeAlarmItem: acknowledgeOnServer ? null : prev.activeAlarmItem,
      recentItems: acknowledgeOnServer
        ? prev.recentItems.map((item) =>
            item.isAlarm || item.priority === 'alarm'
              ? { ...item, isRead: true, readAt: item.readAt || new Date().toISOString() }
              : item
          )
        : prev.recentItems,
    }));

    if (activeKey) {
      broadcastNotificationEvent('admin', activeKey, {
        kind: 'stop_alarm',
        acknowledged: acknowledgeOnServer,
      });
    }

    if (acknowledgeOnServer && activeKey) {
      try {
        const res = await adminApi.notifications.acknowledgeAlarms();
        if (mountedRef.current && sessionKeyRef.current === activeKey) {
          const nextUnread = typeof res?.data?.unreadCount === 'number' ? res.data.unreadCount : null;
          setState((prev) => ({
            ...prev,
            unreadCount: nextUnread !== null ? nextUnread : prev.unreadCount,
            hasActiveAlarm: false,
            activeAlarmCount: 0,
            activeAlarmItem: null,
            isAlarmRinging: false,
            liveRevision: prev.liveRevision + 1,
          }));
        }
      } catch {
        // Sound already silenced immediately
      }
    }

    return true;
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    if (channelRef.current) {
      channelRef.current.triggerNow();
      return;
    }
    const activeKey = sessionKeyRef.current;
    if (!activeKey) return;
    try {
      const res = await adminApi.notifications.unreadCount();
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) return;
      const d = res?.data || {};
      setState((prev) => ({
        ...prev,
        sessionKey: activeKey,
        unreadCount: Math.max(0, Number(d.unreadCount ?? 0) || 0),
        hasActiveAlarm: Boolean(d.hasActiveAlarm),
        activeAlarmCount: Math.max(0, Number(d.activeAlarmCount ?? 0) || 0),
        activeAlarmItem: d.activeAlarmItem || null,
      }));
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
      const res = await adminApi.notifications.list({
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

      if (typeof payload.subscriptionAlarmEnabled === 'boolean') {
        setSubscriptionAlarmEnabled(payload.subscriptionAlarmEnabled);
        setSavedNotificationSoundEnabled(payload.subscriptionAlarmEnabled, ADMIN_ALARM_STORAGE_KEY);
      }

      setState((prev) => ({
        ...prev,
        sessionKey: activeKey,
        recentItems: items,
        unreadCount: Number.isFinite(nextUnread) ? Math.max(0, nextUnread) : prev.unreadCount,
        unreadByCategory: payload.unreadByCategory || {},
        hasActiveAlarm: Boolean(payload.hasActiveAlarm),
        activeAlarmCount: Math.max(0, Number(payload.activeAlarmCount ?? 0) || 0),
        activeAlarmItem: payload.activeAlarmItem || null,
        preferences: payload.preferences
          ? { ...DEFAULT_ADMIN_NOTIFICATION_PREFERENCES, ...payload.preferences, security: true }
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
      const res = await adminApi.notifications.markRead(uuid);
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) return true;
      const d = res?.data || {};
      const stillAlarm = Boolean(d.hasActiveAlarm);
      if (!stillAlarm) {
        stopNotificationAlarm();
      }
      setState((prev) => ({
        ...prev,
        unreadCount: typeof d.unreadCount === 'number' ? d.unreadCount : prev.unreadCount,
        hasActiveAlarm: stillAlarm,
        activeAlarmCount: typeof d.activeAlarmCount === 'number' ? d.activeAlarmCount : prev.activeAlarmCount,
        activeAlarmItem: stillAlarm ? (d.activeAlarmItem || prev.activeAlarmItem) : null,
        isAlarmRinging: stillAlarm ? prev.isAlarmRinging : false,
      }));
      broadcastNotificationEvent('admin', activeKey, {
        kind: 'mark_read',
        uuid,
        unreadCount: typeof d.unreadCount === 'number' ? d.unreadCount : null,
        hasActiveAlarm: stillAlarm,
      });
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
    if (!targetCat || targetCat === 'subscriptions') {
      stopNotificationAlarm();
    }

    let snapshot = null;
    setState((prev) => {
      snapshot = prev;
      const nextByCat = targetCat ? { ...prev.unreadByCategory, [targetCat]: 0 } : {};
      const nextUnread = targetCat
        ? Object.values(nextByCat).reduce((sum, v) => sum + Number(v || 0), 0)
        : 0;
      const clearsAlarms = !targetCat || targetCat === 'subscriptions';

      return {
        ...prev,
        unreadCount: nextUnread,
        unreadByCategory: nextByCat,
        hasActiveAlarm: clearsAlarms ? false : prev.hasActiveAlarm,
        activeAlarmCount: clearsAlarms ? 0 : prev.activeAlarmCount,
        activeAlarmItem: clearsAlarms ? null : prev.activeAlarmItem,
        isAlarmRinging: clearsAlarms ? false : prev.isAlarmRinging,
        liveToasts: targetCat ? prev.liveToasts.filter((t) => t.category !== targetCat) : [],
        recentItems: prev.recentItems.map((item) =>
          !targetCat || item.category === targetCat
            ? { ...item, isRead: true, readAt: item.readAt || new Date().toISOString() }
            : item
        ),
      };
    });

    try {
      const res = await adminApi.notifications.markAllRead(targetCat);
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) return true;
      const d = res?.data || {};
      const stillAlarm = Boolean(d.hasActiveAlarm);
      if (!stillAlarm) stopNotificationAlarm();
      setState((prev) => ({
        ...prev,
        unreadCount: typeof d.unreadCount === 'number' ? d.unreadCount : 0,
        hasActiveAlarm: stillAlarm,
        activeAlarmCount: Number(d.activeAlarmCount ?? 0),
        activeAlarmItem: stillAlarm ? (d.activeAlarmItem || null) : null,
        isAlarmRinging: stillAlarm ? prev.isAlarmRinging : false,
      }));
      broadcastNotificationEvent('admin', activeKey, {
        kind: 'mark_all_read',
        category: targetCat,
        unreadCount: typeof d.unreadCount === 'number' ? d.unreadCount : 0,
        hasActiveAlarm: stillAlarm,
      });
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
      const res = await adminApi.notifications.delete(uuid);
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) return true;
      const d = res?.data || {};
      const stillAlarm = Boolean(d.hasActiveAlarm);
      if (!stillAlarm) stopNotificationAlarm();
      setState((prev) => ({
        ...prev,
        unreadCount: typeof d.unreadCount === 'number' ? d.unreadCount : prev.unreadCount,
        hasActiveAlarm: stillAlarm,
        activeAlarmCount: Number(d.activeAlarmCount ?? 0),
        activeAlarmItem: stillAlarm ? (d.activeAlarmItem || null) : null,
        isAlarmRinging: stillAlarm ? prev.isAlarmRinging : false,
      }));
      broadcastNotificationEvent('admin', activeKey, {
        kind: 'delete',
        uuid,
        unreadCount: typeof d.unreadCount === 'number' ? d.unreadCount : null,
        hasActiveAlarm: stillAlarm,
      });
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
      await adminApi.notifications.clearRead();
      broadcastNotificationEvent('admin', activeKey, { kind: 'clear_read' });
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
    if (!activeKey) return DEFAULT_ADMIN_NOTIFICATION_PREFERENCES;

    try {
      const res = await adminApi.notifications.getPreferences();
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) {
        return DEFAULT_ADMIN_NOTIFICATION_PREFERENCES;
      }
      const nextPrefs = {
        ...DEFAULT_ADMIN_NOTIFICATION_PREFERENCES,
        ...(res?.data?.preferences || {}),
        security: true,
      };
      if (typeof res?.data?.subscriptionAlarmEnabled === 'boolean') {
        setSubscriptionAlarmEnabled(res.data.subscriptionAlarmEnabled);
        setSavedNotificationSoundEnabled(res.data.subscriptionAlarmEnabled, ADMIN_ALARM_STORAGE_KEY);
      }
      setState((prev) => ({
        ...prev,
        sessionKey: activeKey,
        preferences: nextPrefs,
        preferencesLoaded: true,
      }));
      return nextPrefs;
    } catch {
      return DEFAULT_ADMIN_NOTIFICATION_PREFERENCES;
    }
  }, []);

  const updatePreferences = useCallback(async (patch) => {
    const activeKey = sessionKeyRef.current;
    if (!activeKey || !patch || typeof patch !== 'object') {
      return DEFAULT_ADMIN_NOTIFICATION_PREFERENCES;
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
          security: true,
        },
        preferencesLoaded: true,
      };
    });

    try {
      const res = await adminApi.notifications.updatePreferences(patch);
      if (!mountedRef.current || sessionKeyRef.current !== activeKey) {
        return DEFAULT_ADMIN_NOTIFICATION_PREFERENCES;
      }
      const persisted = {
        ...DEFAULT_ADMIN_NOTIFICATION_PREFERENCES,
        ...(res?.data?.preferences || {}),
        security: true,
      };
      if (typeof res?.data?.subscriptionAlarmEnabled === 'boolean') {
        setSubscriptionAlarmEnabled(res.data.subscriptionAlarmEnabled);
        setSavedNotificationSoundEnabled(res.data.subscriptionAlarmEnabled, ADMIN_ALARM_STORAGE_KEY);
      }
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

  const syncUnreadMeta = useCallback((nextUnreadCount, nextUnreadByCategory = null, alarmMeta = null) => {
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
      ...(alarmMeta && typeof alarmMeta === 'object'
        ? {
            hasActiveAlarm: Boolean(alarmMeta.hasActiveAlarm),
            activeAlarmCount: Math.max(0, Number(alarmMeta.activeAlarmCount ?? 0) || 0),
            activeAlarmItem: alarmMeta.activeAlarmItem || null,
          }
        : {}),
    }));
  }, []);

  // Realtime Live Delta Engine + Continuous Subscription Alarm + Cross-Tab BroadcastChannel Sync
  useEffect(() => {
    if (!adminSessionKey) {
      channelRef.current = null;
      stopNotificationAlarm();
      return undefined;
    }

    primeNotificationAudio();

    const channel = createNotificationLiveChannel({
      role: 'admin',
      sessionKey: adminSessionKey,
      fetchLive: ({ afterId, rev }) => adminApi.notifications.live({ afterId, rev }),
      onDelta: (delta) => {
        if (!mountedRef.current || sessionKeyRef.current !== adminSessionKey) return;

        const hasNewItems = !delta.isInitial && Array.isArray(delta.items) && delta.items.length > 0;
        const incomingHasAlarm =
          hasNewItems && delta.items.some((item) => item?.isAlarm || item?.priority === 'alarm');
        const serverHasActiveAlarm = Boolean(delta.hasActiveAlarm);
        const canRingAlarm = soundEnabledRef.current && alarmEnabledRef.current;

        let nextRinging = null;
        if (serverHasActiveAlarm && (incomingHasAlarm || delta.isInitial)) {
          if (canRingAlarm) {
            startNotificationAlarm();
            nextRinging = true;
          } else {
            nextRinging = false;
          }
        } else if (!serverHasActiveAlarm) {
          stopNotificationAlarm();
          nextRinging = false;
        }

        // Play normal/urgent chime for non-alarm incoming notifications when alarm isn't taking over
        if (hasNewItems && !incomingHasAlarm && soundEnabledRef.current) {
          const anyUrgent =
            delta.items.some((item) => item?.priority === 'urgent') || delta.hasUrgentUnread;
          playNotificationChime(anyUrgent ? 'urgent' : 'normal');
        }

        if (hasNewItems) {
          enqueueToasts(delta.items, adminSessionKey);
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

          // Also trigger continuous alarm if server active alarm just flipped false -> true
          let resolvedRinging = nextRinging !== null ? nextRinging : prev.isAlarmRinging;
          if (!prev.hasActiveAlarm && serverHasActiveAlarm && canRingAlarm) {
            startNotificationAlarm();
            resolvedRinging = true;
          }

          return {
            ...prev,
            sessionKey: adminSessionKey,
            isLiveConnected: true,
            liveRevision: hasNewItems || delta.changed ? prev.liveRevision + 1 : prev.liveRevision,
            unreadCount: delta.unreadCount,
            unreadByCategory: hasNewItems ? nextByCat : prev.unreadByCategory,
            hasActiveAlarm: serverHasActiveAlarm,
            activeAlarmCount: delta.activeAlarmCount ?? 0,
            activeAlarmItem: delta.activeAlarmItem || null,
            isAlarmRinging: resolvedRinging,
            recentItems: hasNewItems
              ? prependUniqueItems(prev.recentItems, delta.items)
              : prev.recentItems,
          };
        });
      },
      onCrossTabEvent: (msg) => {
        if (!mountedRef.current || sessionKeyRef.current !== adminSessionKey) return;
        if (msg.kind === 'stop_alarm') {
          stopNotificationAlarm();
          setState((prev) => ({
            ...prev,
            isAlarmRinging: false,
            hasActiveAlarm: msg.acknowledged ? false : prev.hasActiveAlarm,
            activeAlarmCount: msg.acknowledged ? 0 : prev.activeAlarmCount,
            activeAlarmItem: msg.acknowledged ? null : prev.activeAlarmItem,
            liveRevision: prev.liveRevision + 1,
          }));
        } else if (msg.kind === 'live_delta') {
          const incoming = Array.isArray(msg.items) ? msg.items : [];
          const stillAlarm = Boolean(msg.hasActiveAlarm);
          if (!stillAlarm) {
            stopNotificationAlarm();
          }
          setState((prev) => ({
            ...prev,
            sessionKey: adminSessionKey,
            isLiveConnected: true,
            liveRevision: prev.liveRevision + 1,
            unreadCount: typeof msg.unreadCount === 'number' ? msg.unreadCount : prev.unreadCount,
            hasActiveAlarm: stillAlarm,
            activeAlarmCount: typeof msg.activeAlarmCount === 'number' ? msg.activeAlarmCount : prev.activeAlarmCount,
            activeAlarmItem: stillAlarm ? (msg.activeAlarmItem || prev.activeAlarmItem) : null,
            isAlarmRinging: stillAlarm ? prev.isAlarmRinging : false,
            recentItems:
              incoming.length > 0 ? prependUniqueItems(prev.recentItems, incoming) : prev.recentItems,
          }));
        } else if (msg.kind === 'mark_read') {
          if (msg.hasActiveAlarm === false) stopNotificationAlarm();
          setState((prev) => ({
            ...prev,
            unreadCount: typeof msg.unreadCount === 'number' ? msg.unreadCount : prev.unreadCount,
            hasActiveAlarm: msg.hasActiveAlarm === false ? false : prev.hasActiveAlarm,
            isAlarmRinging: msg.hasActiveAlarm === false ? false : prev.isAlarmRinging,
            recentItems: prev.recentItems.map((item) =>
              item.id === msg.uuid ? { ...item, isRead: true } : item
            ),
            liveToasts: prev.liveToasts.filter((t) => t.id !== msg.uuid),
          }));
        } else if (msg.kind === 'mark_all_read') {
          if (msg.hasActiveAlarm === false || !msg.category || msg.category === 'subscriptions') {
            stopNotificationAlarm();
          }
          setState((prev) => ({
            ...prev,
            unreadCount: typeof msg.unreadCount === 'number' ? msg.unreadCount : 0,
            hasActiveAlarm: msg.hasActiveAlarm === false ? false : prev.hasActiveAlarm,
            activeAlarmCount: msg.hasActiveAlarm === false ? 0 : prev.activeAlarmCount,
            activeAlarmItem: msg.hasActiveAlarm === false ? null : prev.activeAlarmItem,
            isAlarmRinging: msg.hasActiveAlarm === false ? false : prev.isAlarmRinging,
            liveToasts: msg.category
              ? prev.liveToasts.filter((t) => t.category !== msg.category)
              : [],
            recentItems: prev.recentItems.map((item) =>
              !msg.category || item.category === msg.category ? { ...item, isRead: true } : item
            ),
          }));
        } else if (msg.kind === 'delete') {
          if (msg.hasActiveAlarm === false) stopNotificationAlarm();
          setState((prev) => ({
            ...prev,
            unreadCount: typeof msg.unreadCount === 'number' ? msg.unreadCount : prev.unreadCount,
            hasActiveAlarm: msg.hasActiveAlarm === false ? false : prev.hasActiveAlarm,
            isAlarmRinging: msg.hasActiveAlarm === false ? false : prev.isAlarmRinging,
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
      stopNotificationAlarm();
      if (channelRef.current === channel) {
        channelRef.current = null;
      }
    };
  }, [adminSessionKey, enqueueToasts]);

  const isSessionAligned = Boolean(adminSessionKey) && state.sessionKey === adminSessionKey;

  const value = useMemo(
    () => ({
      isEnabled: isAdmin,
      isLiveConnected: isSessionAligned ? state.isLiveConnected : false,
      liveRevision: isSessionAligned ? state.liveRevision : 0,
      unreadCount: isSessionAligned ? state.unreadCount : 0,
      unreadByCategory: isSessionAligned ? state.unreadByCategory : {},
      recentItems: isSessionAligned ? state.recentItems : [],
      liveToasts: isSessionAligned ? state.liveToasts : [],
      hasActiveAlarm: isSessionAligned ? state.hasActiveAlarm : false,
      activeAlarmCount: isSessionAligned ? state.activeAlarmCount : 0,
      activeAlarmItem: isSessionAligned ? state.activeAlarmItem : null,
      isAlarmRinging: isSessionAligned ? state.isAlarmRinging : false,
      loadingRecent: isSessionAligned ? state.loadingRecent : false,
      recentError: isSessionAligned ? state.recentError : null,
      preferences: isSessionAligned ? state.preferences : DEFAULT_ADMIN_NOTIFICATION_PREFERENCES,
      preferencesLoaded: isSessionAligned ? state.preferencesLoaded : false,
      soundEnabled,
      subscriptionAlarmEnabled,
      toggleSound,
      toggleSubscriptionAlarm,
      playTestSound,
      playTestAlarm,
      stopAlarm,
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
      isAdmin,
      isSessionAligned,
      state,
      soundEnabled,
      subscriptionAlarmEnabled,
      toggleSound,
      toggleSubscriptionAlarm,
      playTestSound,
      playTestAlarm,
      stopAlarm,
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
    <AdminNotificationsContext.Provider value={value}>
      {children}
    </AdminNotificationsContext.Provider>
  );
};
