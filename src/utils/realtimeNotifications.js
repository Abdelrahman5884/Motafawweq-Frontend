/**
 * Motafawweq — Shared Realtime Notification Sync Channel
 *
 * Delivers sub-3-second live notifications across Student, Teacher & Center portals using:
 * - Zero-blocking delta sync (`GET /notifications/live?after_id=...&rev=...`, 0 SQL when unchanged)
 * - Visibility-aware adaptive polling (3s active / 15s background / instant focus & online resume)
 * - Exponential backoff on transient network hiccups with automatic recovery
 * - Cross-tab synchronization via native `BroadcastChannel` (prevents duplicate chimes & syncs badges)
 */

const BROADCAST_CHANNEL_NAME = 'motafawweq_notif_sync_v1';
const ACTIVE_INTERVAL_MS = 3000;
const HIDDEN_INTERVAL_MS = 15000;
const MAX_BACKOFF_MS = 24000;

const TAB_ID = `tab_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

function openBroadcastChannel() {
  if (typeof window === 'undefined' || typeof window.BroadcastChannel !== 'function') {
    return null;
  }
  try {
    return new window.BroadcastChannel(BROADCAST_CHANNEL_NAME);
  } catch {
    return null;
  }
}

/**
 * Broadcast a notification state mutation (read / readAll / delete / clearRead / delta)
 * to all sibling tabs logged in under the same role & session.
 */
export function broadcastNotificationEvent(role, sessionKey, payload) {
  if (!role || !sessionKey) return;
  const channel = openBroadcastChannel();
  if (!channel) return;
  try {
    channel.postMessage({
      senderTabId: TAB_ID,
      role,
      sessionKey,
      ...payload,
    });
  } catch {
    // Ignore channel errors in restricted browser contexts
  } finally {
    try {
      channel.close();
    } catch {
      // Ignore close errors
    }
  }
}

/**
 * Start a managed realtime notification channel for one authenticated portal session.
 * Returns a controller `{ stop, triggerNow, bumpCursor }`.
 */
export function createNotificationLiveChannel({
  role,
  sessionKey,
  fetchLive,
  onDelta,
  onCrossTabEvent,
}) {
  let stopped = false;
  let inFlight = false;
  let timerId = null;
  let failureStreak = 0;

  let cursor = {
    afterId: 0,
    rev: 0,
  };

  const clearTimer = () => {
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
  };

  const computeDelay = () => {
    const isHidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
    const base = isHidden ? HIDDEN_INTERVAL_MS : ACTIVE_INTERVAL_MS;
    if (failureStreak <= 0) return base;
    return Math.min(MAX_BACKOFF_MS, base * Math.pow(2, Math.min(failureStreak, 3)));
  };

  const scheduleNext = () => {
    if (stopped) return;
    clearTimer();
    timerId = window.setTimeout(() => {
      pollOnce();
    }, computeDelay());
  };

  const pollOnce = async () => {
    if (stopped || inFlight) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      scheduleNext();
      return;
    }

    inFlight = true;
    clearTimer();

    try {
      const res = await fetchLive({ afterId: cursor.afterId, rev: cursor.rev });
      if (stopped) return;

      const data = res?.data || {};
      const nextLatestId = Number(data.latestId ?? 0);
      const nextRev = Number(data.rev ?? 0);
      const unreadCount = Number(data.unreadCount ?? 0);
      const hasUrgentUnread = Boolean(data.hasUrgentUnread);
      const changed = Boolean(data.changed);
      const items = Array.isArray(data.items) ? data.items : [];

      const isInitialHandshake = cursor.afterId === 0 && cursor.rev === 0;

      if (Number.isFinite(nextLatestId) && nextLatestId > cursor.afterId) {
        cursor.afterId = nextLatestId;
      }
      if (Number.isFinite(nextRev) && nextRev > 0) {
        cursor.rev = nextRev;
      }

      failureStreak = 0;

      const deltaPayload = {
        isInitial: isInitialHandshake,
        changed,
        latestId: cursor.afterId,
        rev: cursor.rev,
        unreadCount: Number.isFinite(unreadCount) ? Math.max(0, unreadCount) : 0,
        hasUrgentUnread,
        hasActiveAlarm: Boolean(data.hasActiveAlarm),
        activeAlarmCount: Number.isFinite(Number(data.activeAlarmCount))
          ? Math.max(0, Number(data.activeAlarmCount))
          : 0,
        activeAlarmItem: data.activeAlarmItem || null,
        items,
      };

      onDelta?.(deltaPayload);

      // Sync new live items immediately with sibling tabs (without making sibling tabs double-chime)
      if (!isInitialHandshake && (changed || items.length > 0)) {
        broadcastNotificationEvent(role, sessionKey, {
          kind: 'live_delta',
          ...deltaPayload,
        });
      }
    } catch {
      failureStreak += 1;
    } finally {
      inFlight = false;
      if (!stopped) {
        scheduleNext();
      }
    }
  };

  // Listen for sibling tab broadcasts
  const rxChannel = openBroadcastChannel();
  if (rxChannel) {
    rxChannel.onmessage = (event) => {
      if (stopped) return;
      const msg = event?.data;
      if (!msg || msg.senderTabId === TAB_ID) return;
      if (msg.role !== role || msg.sessionKey !== sessionKey) return;

      if (typeof msg.latestId === 'number' && msg.latestId > cursor.afterId) {
        cursor.afterId = msg.latestId;
      }
      if (typeof msg.rev === 'number' && msg.rev > cursor.rev) {
        cursor.rev = msg.rev;
      }

      onCrossTabEvent?.(msg);
    };
  }

  const handleWake = () => {
    if (stopped) return;
    if (typeof document === 'undefined' || document.visibilityState === 'visible') {
      pollOnce();
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('focus', handleWake);
    window.addEventListener('online', handleWake);
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleWake);
  }

  // Start initial handshake immediately
  pollOnce();

  return {
    triggerNow: () => {
      if (!stopped) pollOnce();
    },
    bumpCursor: (latestId = null, rev = null) => {
      if (typeof latestId === 'number' && latestId > cursor.afterId) {
        cursor.afterId = latestId;
      }
      if (typeof rev === 'number' && rev > cursor.rev) {
        cursor.rev = rev;
      }
    },
    stop: () => {
      stopped = true;
      clearTimer();
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', handleWake);
        window.removeEventListener('online', handleWake);
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleWake);
      }
      if (rxChannel) {
        try {
          rxChannel.close();
        } catch {
          // Ignore close errors
        }
      }
    },
  };
}
