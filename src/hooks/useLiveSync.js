import { useEffect, useRef } from 'react';

/**
 * Shared, high-scale Live Sync hook for portal pages.
 * Replaces manual "تحديث / Refresh" buttons with automatic silent live updates:
 *  - Triggers immediately when an external realtime `revision` increments (from notification live channels)
 *  - Triggers silently when returning to the tab (`visibilitychange` / `focus`), throttled by `minGapMs`
 *  - Runs a jittered periodic interval ONLY while the tab is visible & online (prevents thundering herd)
 *  - Never overlaps in-flight requests
 */
export function useLiveSync(
  callback,
  {
    enabled = true,
    intervalMs = 30000,
    minGapMs = 8000,
    revision = null,
    syncOnFocus = true,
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

    const trigger = (force = false) => {
      if (disposed || inFlightRef.current) return;
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

      const now = Date.now();
      if (!force && now - lastRunRef.current < minGapMs) return;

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
      const delay = Math.max(5000, Math.round(intervalMs * jitterFactor));
      timerId = window.setTimeout(() => {
        trigger(false);
        scheduleNext();
      }, delay);
    };

    const onVisibility = () => {
      if (syncOnFocus && document.visibilityState === 'visible') {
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

    scheduleNext();
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibility);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', onFocus);
      window.addEventListener('online', onOnline);
    }

    return () => {
      disposed = true;
      if (timerId) window.clearTimeout(timerId);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibility);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', onFocus);
        window.removeEventListener('online', onOnline);
      }
    };
  }, [enabled, intervalMs, minGapMs, syncOnFocus]);
}

export default useLiveSync;
