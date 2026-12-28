/**
 * Motafawweq — Shared Realtime Notification Sync Channel
 *
 * Delivers low-latency live notifications across Student, Teacher, Center, Parent & Admin portals using:
 * - Zero-blocking delta sync (`GET /notifications/live?after_id=...&rev=...`, 0 SQL when unchanged)
 * - Cross-tab Leader Election (`localStorage` lease + `BroadcastChannel`) so N open tabs emit 1 poll instead of N
 * - Visibility-aware adaptive polling (12s active with jitter / paused when hidden / instant focus & online resume)
 * - Exponential backoff on transient network hiccups with automatic recovery
 * - Cross-tab synchronization via native `BroadcastChannel` (prevents duplicate chimes & syncs badges)
 */

const BROADCAST_CHANNEL_NAME = 'motafawweq_notif_sync_v1';
const LEADER_STORAGE_PREFIX = 'motafawweq_notif_leader_v1:';
const ACTIVE_INTERVAL_MS = 25000;
const JITTER_MS = 4000;
const LEADER_LEASE_MS = 45000;
const FOLLOWER_CHECK_MS = 28000;
const MIN_WAKE_GAP_MS = 10000;
const MAX_BACKOFF_MS = 90000;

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

function getLeaderKey(role, sessionKey) {
  return `${LEADER_STORAGE_PREFIX}${role}:${sessionKey}`;
}

function readLease(key) {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.tabId !== 'string' || typeof parsed.expiresAt !== 'number') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function tryAcquireOrRenewLease(key) {
  if (typeof window === 'undefined' || !window.localStorage) return true;
  try {
    const now = Date.now();
    const current = readLease(key);
    if (!current || current.tabId === TAB_ID || current.expiresAt <= now) {
      const next = { tabId: TAB_ID, expiresAt: now + LEADER_LEASE_MS };
      window.localStorage.setItem(key, JSON.stringify(next));
      // Re-read to reduce race when two tabs start at the exact same millisecond
      const verify = readLease(key);
      return !verify || verify.tabId === TAB_ID;
    }
    return false;
  } catch {
    // Storage disabled / private mode fallback: allow this tab to poll
    return true;
  }
}

function releaseLeaseIfOwner(key) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const current = readLease(key);
    if (current && current.tabId === TAB_ID) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors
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
  let lastPollAt = 0;
  let hasInitialHandshake = false;

  const leaderKey = getLeaderKey(role, sessionKey);

  let cursor = {
    afterId: 0,
    rev: 0,
  };

  const isVisible = () =>
    typeof document === 'undefined' || document.visibilityState === 'visible';

  const clearTimer = () => {
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
  };

  const computeDelay = (isLeader) => {
    const jitter = Math.floor(Math.random() * JITTER_MS);
    if (!isLeader) {
      return FOLLOWER_CHECK_MS + jitter;
    }
    if (failureStreak <= 0) return ACTIVE_INTERVAL_MS + jitter;
    return Math.min(MAX_BACKOFF_MS, ACTIVE_INTERVAL_MS * Math.pow(2, Math.min(failureStreak, 3))) + jitter;
  };

  const scheduleNext = (isLeader = true) => {
    if (stopped) return;
    clearTimer();
    // Pause background polling completely when tab is hidden; resume immediately on visibilitychange
    if (!isVisible()) {
      releaseLeaseIfOwner(leaderKey);
      return;
    }
    timerId = window.setTimeout(() => {
      pollOnce({ force: false });
    }, computeDelay(isLeader));
  };

  const pollOnce = async ({ force = false } = {}) => {
    if (stopped || inFlight) return;

    if (!force && !isVisible()) {
      releaseLeaseIfOwner(leaderKey);
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      scheduleNext(true);
      return;
    }

    // Leader election: only the leader tab polls on routine ticks.
    // Every tab still does its own initial handshake once (if it hasn't synced from leader yet) or forced mutations.
    const isLeader = tryAcquireOrRenewLease(leaderKey);
    if (!isLeader && !force && hasInitialHandshake) {
      scheduleNext(false);
      return;
    }

    inFlight = true;
    clearTimer();
    lastPollAt = Date.now();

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

      const isInitialHandshake = !hasInitialHandshake && cursor.afterId === 0 && cursor.rev === 0;
      hasInitialHandshake = true;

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
        scheduleNext(isLeader);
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

      hasInitialHandshake = true;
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
    if (!isVisible()) {
      clearTimer();
      releaseLeaseIfOwner(leaderKey);
      return;
    }
    if (Date.now() - lastPollAt >= MIN_WAKE_GAP_MS) {
      // Respect leader election on routine tab focus/visibility wakes so sibling tabs don't pile up duplicate polls
      pollOnce({ force: false });
    } else {
      scheduleNext(tryAcquireOrRenewLease(leaderKey));
    }
  };

  const handleUnload = () => {
    releaseLeaseIfOwner(leaderKey);
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('focus', handleWake);
    window.addEventListener('online', handleWake);
    window.addEventListener('beforeunload', handleUnload);
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleWake);
  }

  // Start initial handshake immediately if tab is visible
  if (isVisible()) {
    pollOnce({ force: true });
  }

  return {
    triggerNow: () => {
      if (!stopped) pollOnce({ force: true });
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
      releaseLeaseIfOwner(leaderKey);
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', handleWake);
        window.removeEventListener('online', handleWake);
        window.removeEventListener('beforeunload', handleUnload);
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
