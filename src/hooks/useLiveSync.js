import { useEffect, useRef } from 'react';

const LIVE_SYNC_TAB_ID = `ls_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
const LIVE_SYNC_LEASE_PREFIX = 'motafawweq_livesync_leader_v1:';

function tryAcquireSyncLease(key, leaseMs) {
  if (typeof window === 'undefined' || !window.localStorage) return true;
  try {
    const now = Date.now();
    const raw = window.localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.tabId !== LIVE_SYNC_TAB_ID && typeof parsed.expiresAt === 'number' && parsed.expiresAt > now) {
        return false;
      }
    }
    window.localStorage.setItem(key, JSON.stringify({ tabId: LIVE_SYNC_TAB_ID, expiresAt: now + leaseMs }));
    return true;
  } catch {
    return true;
  }
}

function releaseSyncLease(key) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.tabId === LIVE_SYNC_TAB_ID) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // ignore
  }
}

/**
 * Shared, high-scale Live Sync hook for portal pages.
 * Replaces manual "تحديث / Refresh" buttons with automatic silent live updates:
 *  - Triggers immediately when an external realtime `revision` increments (from notification live channels)
 *  - Triggers silently when returning to the tab (`visibilitychange` / `focus`), throttled by `minGapMs`
 *  - Uses cross-tab leader election (`localStorage` lease) so multiple open tabs on the same route share 1 poller
 *  - Runs a jittered periodic interval ONLY while the tab is visible & online (prevents thundering herd)
 *  - Never overlaps in-flight requests
 */
export function useLiveSync(
  callback,
  {
    enabled = true,
    intervalMs = 45000,
    minGapMs = 15000,
    revision = null,
    syncOnFocus = true,
    channelKey = null,
  } = {}
) {
  const cbRef = useRef(callback);
  const lastRunRef = useRef(0);
  const inFlightRef = useRef(false);
  const prevRevisionRef = useRef(revision);

  useEffect(() => {
    cbRef.current = callback;
  }, [callback]);

  // Trigger immediately when realtime liveRevision increments
  useEffect(() => {
    if (!enabled || revision === null || revision === undefined) {
      prevRevisionRef.current = revision;
      return;
    }
    if (prevRevisionRef.current !== null && prevRevisionRef.current !== revision) {
      prevRevisionRef.current = revision;
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      lastRunRef.current = Date.now();
      Promise.resolve(cbRef.current?.())
        .catch(() => {})
        .finally(() => {
          inFlightRef.current = false;
        });
    } else {
      prevRevisionRef.current = revision;
    }
  }, [enabled, revision]);

  // Periodic jittered live sync (only when tab visible & online) + tab focus re-sync
  useEffect(() => {
    if (!enabled) return undefined;

    let timerId = null;
    let disposed = false;
    const routeKey = channelKey || (typeof window !== 'undefined' ? window.location.pathname : 'default');
    const leaseKey = `${LIVE_SYNC_LEASE_PREFIX}${routeKey}`;
    const leaseMs = Math.max(20000, Math.round((intervalMs || 45000) * 1.35));

    const trigger = (force = false) => {
      if (disposed || inFlightRef.current) return;
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        releaseSyncLease(leaseKey);
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

      const now = Date.now();
      if (!force && now - lastRunRef.current < minGapMs) return;
      if (!force && !tryAcquireSyncLease(leaseKey, leaseMs)) return;

      inFlightRef.current = true;
      lastRunRef.current = now;
      Promise.resolve(cbRef.current?.())
        .catch(() => {})
        .finally(() => {
          inFlightRef.current = false;
        });
    };

    const scheduleNext = () => {
      if (disposed || !intervalMs || intervalMs <= 0) return;
      // ±15% jitter avoids thundering-herd spikes across thousands of concurrent users
      const jitterFactor = 0.85 + Math.random() * 0.3;
      const delay = Math.max(8000, Math.round(intervalMs * jitterFactor));
      timerId = window.setTimeout(() => {
        trigger(false);
        scheduleNext();
      }, delay);
    };

    const onVisibility = () => {
      if (document.visibilityState !== 'visible') {
        releaseSyncLease(leaseKey);
        return;
      }
      if (syncOnFocus) {
        trigger(false);
      }
    };

    const onFocus = () => {
      if (syncOnFocus) {
        trigger(false);
      }
    };

    const onOnline = () => {
      trigger(true);
    };

    const onUnload = () => {
      releaseSyncLease(leaseKey);
    };

    scheduleNext();
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibility);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', onFocus);
      window.addEventListener('online', onOnline);
      window.addEventListener('beforeunload', onUnload);
    }

    return () => {
      disposed = true;
      releaseSyncLease(leaseKey);
      if (timerId) window.clearTimeout(timerId);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibility);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', onFocus);
        window.removeEventListener('online', onOnline);
        window.removeEventListener('beforeunload', onUnload);
      }
    };
  }, [enabled, intervalMs, minGapMs, syncOnFocus, channelKey]);
}

export default useLiveSync;
