/**
 * Pure formatting, embed URL, and storage utilities for the Student Lesson workspace.
 */

export function formatSeconds(sec) {
  const safeSec = Number.isFinite(sec) && sec > 0 ? Math.floor(sec) : 0;
  const hrs = Math.floor(safeSec / 3600);
  const mins = Math.floor((safeSec % 3600) / 60);
  const secs = safeSec % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationDisplay(rawFmt, durationSec = 0, lang = 'ar') {
  const isAr = lang === 'ar';
  let totalSec = Number.isFinite(durationSec) && durationSec > 0 ? Math.round(durationSec) : 0;

  if (!totalSec && rawFmt && /^\d{1,3}:\d{2}(:\d{2})?$/.test(String(rawFmt).trim())) {
    const parts = String(rawFmt).trim().split(':').map(Number);
    if (parts.length === 3) {
      totalSec = parts[0] * 3600 + parts[1] * 60 + parts[2];
    } else if (parts.length === 2) {
      totalSec = parts[0] * 60 + parts[1];
    }
  }

  if (totalSec <= 0) return rawFmt || '';

  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  if (isAr) {
    if (hrs > 0 && mins > 0) return `${hrs} ساعة و ${mins} دقيقة`;
    if (hrs > 0) return hrs === 1 ? 'ساعة واحدة' : `${hrs} ساعات`;
    if (mins > 0 && secs > 0) return `${mins} دقيقة و ${secs} ثانية`;
    if (mins > 0) return `${mins} دقيقة`;
    return `${secs} ثانية`;
  }

  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0 && secs > 0) return `${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m`;
  return `${secs}s`;
}

const ALLOWED_YT_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be']);
const ALLOWED_VIMEO_HOSTS = new Set(['vimeo.com', 'www.vimeo.com', 'player.vimeo.com']);

function parseSafeHttpsUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || '').trim());
    if (parsed.protocol !== 'https:') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function isEmbedVideoUrl(lesson) {
  if (!lesson) return false;
  const candidate = String(lesson.embedUrl || lesson.videoUrl || '').trim();
  const parsed = parseSafeHttpsUrl(candidate);
  if (!parsed) return false;
  const host = parsed.hostname.toLowerCase();
  return ALLOWED_YT_HOSTS.has(host) || ALLOWED_VIMEO_HOSTS.has(host);
}

/**
 * Convert YouTube / Vimeo URLs into clean embed URLs with optional start-time jump support.
 * Returns '' for any non-allowlisted host so untrusted URLs are never rendered inside an iframe.
 */
export function toEmbedPlayerUrl(rawUrl = '', startSec = 0) {
  const parsed = parseSafeHttpsUrl(rawUrl);
  if (!parsed) return '';
  const host = parsed.hostname.toLowerCase();
  const safeStart = Math.max(0, Math.floor(Number(startSec) || 0));

  if (ALLOWED_YT_HOSTS.has(host)) {
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = parsed.pathname.replace(/^\/+/, '').split('/')[0] || '';
    } else if (parsed.pathname.startsWith('/embed/') || parsed.pathname.startsWith('/shorts/') || parsed.pathname.startsWith('/live/')) {
      videoId = parsed.pathname.split('/')[2] || '';
    } else {
      videoId = parsed.searchParams.get('v') || '';
    }

    if (/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      const params = new URLSearchParams({ rel: '0', modestbranding: '1' });
      if (safeStart > 0) {
        params.set('start', String(safeStart));
        params.set('autoplay', '1');
      }
      return `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
    }
    return '';
  }

  if (ALLOWED_VIMEO_HOSTS.has(host)) {
    const vimeoMatch = parsed.pathname.match(/^\/(?:video\/)?(\d{5,15})(?:\/|$)/);
    if (vimeoMatch?.[1]) {
      const hash = safeStart > 0 ? `#t=${safeStart}s` : '';
      return `https://player.vimeo.com/video/${vimeoMatch[1]}${hash}`;
    }
    return '';
  }

  return '';
}

export function readScopedJson(key, fallback) {
  if (!key) return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeScopedJson(key, value) {
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}
