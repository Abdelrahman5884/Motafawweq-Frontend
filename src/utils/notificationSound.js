/**
 * Motafawweq — Web Audio API Notification Sound Engine
 * Zero external MP3/WAV dependencies, instant playback, browser-autoplay-safe,
 * with cooldown throttling and two pleasant harmonic tones ('normal' & 'urgent').
 */

const DEFAULT_SOUND_PREF_KEY = 'motafawweq_student_notif_sound';
const MIN_PLAY_COOLDOWN_MS = 2500;

let sharedAudioCtx = null;
let unlockListenersAttached = false;
let lastPlayedAt = 0;

function getAudioContextConstructor() {
  if (typeof window === 'undefined') return null;
  return window.AudioContext || window.webkitAudioContext || null;
}

function getOrCreateAudioContext() {
  const Ctor = getAudioContextConstructor();
  if (!Ctor) return null;

  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  return sharedAudioCtx;
}

function tryResumeContext() {
  const ctx = getOrCreateAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  if (ctx.state === 'running') {
    detachUnlockListeners();
  }
}

function detachUnlockListeners() {
  if (!unlockListenersAttached || typeof window === 'undefined') return;
  window.removeEventListener('pointerdown', tryResumeContext, true);
  window.removeEventListener('keydown', tryResumeContext, true);
  unlockListenersAttached = false;
}

/**
 * Attach one-time passive user-gesture unlock listeners so Web Audio plays
 * smoothly the moment a live notification arrives after any page click/keypress.
 */
export function primeNotificationAudio() {
  if (unlockListenersAttached || typeof window === 'undefined') return;
  if (!getAudioContextConstructor()) return;

  unlockListenersAttached = true;
  window.addEventListener('pointerdown', tryResumeContext, { capture: true, passive: true });
  window.addEventListener('keydown', tryResumeContext, { capture: true, passive: true });
}

export function getSavedNotificationSoundEnabled(storageKey = DEFAULT_SOUND_PREF_KEY) {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw === null) return true;
    return raw !== '0' && raw !== 'false';
  } catch {
    return true;
  }
}

export function setSavedNotificationSoundEnabled(enabled, storageKey = DEFAULT_SOUND_PREF_KEY) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey, enabled ? '1' : '0');
  } catch {
    // Ignore storage quota / private-mode restrictions
  }
}

function scheduleTone(ctx, startTime, freq, durationSec, peakGain, type = 'sine') {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  // Smooth attack + natural bell exponential decay (prevents clicks/pops)
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + durationSec + 0.02);
}

/**
 * Play a crisp, pleasant notification chime.
 * @param {'normal' | 'urgent'} variant
 * @param {{ bypassCooldown?: boolean }} [options]
 * @returns {boolean} true if playback was scheduled
 */
export function playNotificationChime(variant = 'normal', { bypassCooldown = false } = {}) {
  const nowMs = Date.now();
  if (!bypassCooldown && nowMs - lastPlayedAt < MIN_PLAY_COOLDOWN_MS) {
    return false;
  }

  const ctx = getOrCreateAudioContext();
  if (!ctx) return false;

  const triggerNotes = () => {
    try {
      const t0 = ctx.currentTime + 0.015;
      if (variant === 'urgent') {
        // Crisp 3-note uplifting alert chime: E6 -> G#6 -> B6
        scheduleTone(ctx, t0, 1318.51, 0.14, 0.16, 'sine');
        scheduleTone(ctx, t0, 2637.02, 0.09, 0.035, 'triangle');
        scheduleTone(ctx, t0 + 0.095, 1661.22, 0.15, 0.16, 'sine');
        scheduleTone(ctx, t0 + 0.19, 1975.53, 0.28, 0.17, 'sine');
      } else {
        // Warm 2-note modern bell chime: C6 -> E6 with gentle harmonic overtone
        scheduleTone(ctx, t0, 1046.5, 0.18, 0.15, 'sine');
        scheduleTone(ctx, t0, 2093.0, 0.11, 0.03, 'triangle');
        scheduleTone(ctx, t0 + 0.105, 1318.51, 0.28, 0.16, 'sine');
        scheduleTone(ctx, t0 + 0.105, 2637.02, 0.14, 0.025, 'triangle');
      }
      lastPlayedAt = Date.now();
      return true;
    } catch {
      return false;
    }
  };

  if (ctx.state === 'suspended') {
    ctx
      .resume()
      .then(() => {
        if (ctx.state === 'running') {
          triggerNotes();
        }
      })
      .catch(() => {});
    return false;
  }

  return triggerNotes();
}
