/**
 * Motafawweq — Web Audio API Notification Sound & Continuous Alarm Engine
 * Zero external MP3/WAV dependencies, instant playback, browser-autoplay-safe,
 * with cooldown throttling, pleasant harmonic tones ('normal' & 'urgent'),
 * and a continuous repeating alarm ringtone for Super Admin subscription requests.
 */

const DEFAULT_SOUND_PREF_KEY = 'motafawweq_student_notif_sound';
const MIN_PLAY_COOLDOWN_MS = 2500;
const DEFAULT_ALARM_INTERVAL_MS = 2600;

let sharedAudioCtx = null;
let unlockListenersAttached = false;
let lastPlayedAt = 0;

// Continuous Alarm state
let alarmActive = false;
let alarmIntervalId = null;
const activeAlarmNodes = new Set();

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
    ctx
      .resume()
      .then(() => {
        if (ctx.state === 'running') {
          detachUnlockListeners();
          if (alarmActive) {
            playSubscriptionAlarmPulse();
          }
        }
      })
      .catch(() => {});
    return;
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

function scheduleTone(ctx, startTime, freq, durationSec, peakGain, type = 'sine', trackForAlarm = false) {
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

  if (trackForAlarm) {
    const entry = { osc, gain };
    activeAlarmNodes.add(entry);
    osc.onended = () => {
      activeAlarmNodes.delete(entry);
    };
  }

  osc.start(startTime);
  osc.stop(startTime + durationSec + 0.02);
}

/**
 * Play one unmistakable dual-burst harmonic alarm ringtone pulse (used for Super Admin subscription alerts & settings preview).
 * @returns {boolean} true if playback was scheduled
 */
export function playSubscriptionAlarmPulse() {
  const ctx = getOrCreateAudioContext();
  if (!ctx) return false;

  const triggerBurst = () => {
    try {
      const t0 = ctx.currentTime + 0.02;
      // Distinctive dual-burst bright bell alarm: (A5 -> C#6 -> E6 -> A6) x 2
      const notes = [
        // Burst 1
        { offset: 0.0, freq: 880.0, dur: 0.11, gain: 0.2, type: 'triangle' },
        { offset: 0.0, freq: 1760.0, dur: 0.08, gain: 0.06, type: 'sine' },
        { offset: 0.1, freq: 1108.73, dur: 0.11, gain: 0.21, type: 'triangle' },
        { offset: 0.2, freq: 1318.51, dur: 0.12, gain: 0.22, type: 'triangle' },
        { offset: 0.31, freq: 1760.0, dur: 0.2, gain: 0.23, type: 'sine' },
        // Burst 2 (brighter accent after brief pause)
        { offset: 0.62, freq: 880.0, dur: 0.11, gain: 0.22, type: 'triangle' },
        { offset: 0.72, freq: 1108.73, dur: 0.11, gain: 0.23, type: 'triangle' },
        { offset: 0.82, freq: 1318.51, dur: 0.12, gain: 0.24, type: 'triangle' },
        { offset: 0.93, freq: 1760.0, dur: 0.28, gain: 0.25, type: 'sine' },
        { offset: 0.93, freq: 2637.02, dur: 0.16, gain: 0.055, type: 'triangle' },
      ];

      for (const n of notes) {
        scheduleTone(ctx, t0 + n.offset, n.freq, n.dur, n.gain, n.type, true);
      }
      return true;
    } catch {
      return false;
    }
  };

  if (ctx.state === 'suspended') {
    primeNotificationAudio();
    ctx
      .resume()
      .then(() => {
        if (ctx.state === 'running') {
          triggerBurst();
        }
      })
      .catch(() => {});
    return false;
  }

  return triggerBurst();
}

/**
 * Start a continuous repeating alarm ringtone until `stopNotificationAlarm()` is called.
 * Safe to call repeatedly (idempotent while already ringing).
 * @param {{ intervalMs?: number }} [options]
 * @returns {boolean}
 */
export function startNotificationAlarm({ intervalMs = DEFAULT_ALARM_INTERVAL_MS } = {}) {
  if (typeof window === 'undefined') return false;
  if (alarmActive) return true;

  alarmActive = true;
  primeNotificationAudio();
  playSubscriptionAlarmPulse();

  const safeInterval = Math.max(1500, Number(intervalMs) || DEFAULT_ALARM_INTERVAL_MS);
  alarmIntervalId = window.setInterval(() => {
    if (!alarmActive) return;
    playSubscriptionAlarmPulse();
  }, safeInterval);

  return true;
}

/**
 * Immediately stop the continuous repeating alarm and silence any currently playing alarm notes.
 */
export function stopNotificationAlarm() {
  alarmActive = false;

  if (alarmIntervalId !== null && typeof window !== 'undefined') {
    window.clearInterval(alarmIntervalId);
    alarmIntervalId = null;
  }

  const ctx = sharedAudioCtx;
  for (const entry of activeAlarmNodes) {
    try {
      if (ctx) {
        entry.gain.gain.cancelScheduledValues(ctx.currentTime);
        entry.gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      }
      entry.osc.stop();
    } catch {
      // Oscillator already stopped
    }
  }
  activeAlarmNodes.clear();
}

/**
 * Whether the continuous repeating alarm is currently ringing.
 * @returns {boolean}
 */
export function isNotificationAlarmRinging() {
  return alarmActive;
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
