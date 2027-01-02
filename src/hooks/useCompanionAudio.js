import { useCallback, useEffect, useRef, useState } from 'react';
import { getStaticAudioUrl } from '../services/platformKnowledgeBase';

/**
 * Zero-Token Companion Audio Engine with Real-Time Lip-Sync Amplitude
 *
 * - Plays pre-generated static Egyptian Arabic & English MP3 clips (`/audio/companion/*.mp3`)
 *   with ZERO AI tokens and ZERO backend requests.
 * - Uses Web Audio API `AnalyserNode` to measure real-time speech volume (0..1) at 60fps
 *   so the Motafawweq character's mouth & gestures stay in crisp sync with the audio.
 * - Gracefully handles browser autoplay restrictions: if autoplay is blocked on page load,
 *   flags `awaitingAudioUnlock` and automatically unlocks on the user's very first tap/click/key!
 * - Falls back smoothly to browser `speechSynthesis` (with an organic cadence oscillator)
 *   for dynamic local replies that do not have a pre-recorded MP3.
 */
export function useCompanionAudio({ speakerMuted = false } = {}) {
  const [isPlayingLocalAudio, setIsPlayingLocalAudio] = useState(false);
  const [localAudioLevel, setLocalAudioLevel] = useState(0);
  const [awaitingAudioUnlock, setAwaitingAudioUnlock] = useState(false);

  const audioElRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceRef = useRef(null);
  const rafRef = useRef(null);
  const synthTimerRef = useRef(null);
  const mutedRef = useRef(Boolean(speakerMuted));
  const pendingUnlockRef = useRef(null);
  const unlockCleanupRef = useRef(null);
  const playStaticClipRef = useRef(null);

  useEffect(() => {
    mutedRef.current = Boolean(speakerMuted);
    if (audioElRef.current) {
      audioElRef.current.muted = mutedRef.current;
    }
    if (mutedRef.current) {
      setLocalAudioLevel(0);
    }
  }, [speakerMuted]);

  const stopMeter = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (synthTimerRef.current) {
      clearInterval(synthTimerRef.current);
      synthTimerRef.current = null;
    }
    setLocalAudioLevel(0);
  }, []);

  const clearPendingUnlock = useCallback(() => {
    pendingUnlockRef.current = null;
    setAwaitingAudioUnlock(false);
    if (unlockCleanupRef.current) {
      unlockCleanupRef.current();
      unlockCleanupRef.current = null;
    }
  }, []);

  const stopLocalAudio = useCallback(() => {
    clearPendingUnlock();
    stopMeter();
    if (audioElRef.current) {
      try {
        audioElRef.current.pause();
        audioElRef.current.currentTime = 0;
      } catch {
        // ignore
      }
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    setIsPlayingLocalAudio(false);
  }, [clearPendingUnlock, stopMeter]);

  const startAnalyserMeter = useCallback(() => {
    stopMeter();
    const analyser = analyserRef.current;
    if (!analyser) {
      // Smooth fallback meter if AudioContext couldn't attach
      let phase = 0;
      synthTimerRef.current = setInterval(() => {
        if (mutedRef.current) {
          setLocalAudioLevel(0);
          return;
        }
        phase += 0.55;
        const val = 0.28 + Math.abs(Math.sin(phase) * Math.cos(phase * 0.43)) * 0.62;
        setLocalAudioLevel(val);
      }, 65);
      return;
    }

    const data = new Uint8Array(analyser.fftSize);
    const tick = () => {
      if (!analyserRef.current || !audioElRef.current || audioElRef.current.paused) {
        setLocalAudioLevel(0);
        return;
      }
      if (mutedRef.current) {
        setLocalAudioLevel(0);
      } else {
        analyserRef.current.getByteTimeDomainData(data);
        let sumSq = 0;
        for (let i = 0; i < data.length; i += 1) {
          const v = (data[i] - 128) / 128;
          sumSq += v * v;
        }
        const rms = Math.sqrt(sumSq / data.length);
        setLocalAudioLevel(Math.min(1, rms * 5.6));
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [stopMeter]);

  const ensureAudioElement = useCallback(() => {
    if (typeof window === 'undefined') return null;
    if (!audioElRef.current) {
      const el = new Audio();
      el.preload = 'auto';
      el.crossOrigin = 'anonymous';
      audioElRef.current = el;
    }
    // Wire Web Audio AnalyserNode once for real-time lip-sync
    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        try {
          const ctx = new AudioCtx();
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          analyser.smoothingTimeConstant = 0.68;
          const src = ctx.createMediaElementSource(audioElRef.current);
          src.connect(analyser);
          analyser.connect(ctx.destination);
          audioCtxRef.current = ctx;
          analyserRef.current = analyser;
          sourceRef.current = src;
        } catch {
          // Graceful fallback to synthetic lip-sync cadence
        }
      }
    }
    return audioElRef.current;
  }, []);

  const speakBrowserFallback = useCallback(
    (text, lang = 'ar', onEnded) => {
      if (mutedRef.current || typeof window === 'undefined' || !('speechSynthesis' in window) || !text?.trim()) {
        onEnded?.();
        return false;
      }
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(text.slice(0, 420));
        const isArabic = /[\u0600-\u06FF]/.test(text) || lang !== 'en';
        utt.lang = isArabic ? 'ar-EG' : 'en-US';
        utt.rate = 1.06;

        const voices = window.speechSynthesis.getVoices?.() || [];
        const chosen =
          voices.find((v) => isArabic && v.lang?.toLowerCase().includes('ar-eg')) ||
          voices.find((v) => (isArabic ? v.lang?.toLowerCase().startsWith('ar') : v.lang?.toLowerCase().startsWith('en')));
        if (chosen) utt.voice = chosen;

        let phase = 0;
        const finish = () => {
          stopMeter();
          setIsPlayingLocalAudio(false);
          onEnded?.();
        };

        utt.onstart = () => {
          setIsPlayingLocalAudio(true);
          if (synthTimerRef.current) clearInterval(synthTimerRef.current);
          synthTimerRef.current = setInterval(() => {
            if (mutedRef.current) {
              setLocalAudioLevel(0);
              return;
            }
            phase += 0.6;
            setLocalAudioLevel(0.26 + Math.abs(Math.sin(phase) * Math.cos(phase * 0.37)) * 0.64);
          }, 65);
        };
        utt.onend = finish;
        utt.onerror = finish;
        window.speechSynthesis.speak(utt);
        return true;
      } catch {
        onEnded?.();
        return false;
      }
    },
    [stopMeter]
  );

  const playStaticClip = useCallback(
    async ({ clipKey, lang = 'ar', voiceGender = 'female', fallbackText = '', allowGestureUnlock = false, onEnded } = {}) => {
      stopLocalAudio();
      if (mutedRef.current) {
        onEnded?.();
        return false;
      }

      const url = clipKey ? getStaticAudioUrl(clipKey, lang, voiceGender) : null;
      if (!url) {
        if (fallbackText) {
          return speakBrowserFallback(fallbackText, lang, onEnded);
        }
        onEnded?.();
        return false;
      }

      const el = ensureAudioElement();
      if (!el) {
        onEnded?.();
        return false;
      }

      el.muted = mutedRef.current;
      el.src = url;
      el.currentTime = 0;

      el.onended = () => {
        stopMeter();
        setIsPlayingLocalAudio(false);
        onEnded?.();
      };

      el.onerror = () => {
        stopMeter();
        setIsPlayingLocalAudio(false);
        if (fallbackText) {
          speakBrowserFallback(fallbackText, lang, onEnded);
        } else {
          onEnded?.();
        }
      };

      try {
        if (audioCtxRef.current?.state === 'suspended') {
          await audioCtxRef.current.resume().catch(() => {});
        }
        await el.play();
        setIsPlayingLocalAudio(true);
        startAnalyserMeter();
        return true;
      } catch (err) {
        const isAutoplayBlocked = err?.name === 'NotAllowedError';
        if (isAutoplayBlocked && allowGestureUnlock && typeof window !== 'undefined') {
          // Arm one-time gesture unlock so the welcome voice starts cleanly on the visitor's first interaction
          pendingUnlockRef.current = { clipKey, lang, voiceGender, fallbackText, onEnded };
          setAwaitingAudioUnlock(true);

          const unlockHandler = () => {
            const pending = pendingUnlockRef.current;
            clearPendingUnlock();
            if (pending && !mutedRef.current) {
              playStaticClipRef.current?.({ ...pending, allowGestureUnlock: false });
            }
          };

          window.addEventListener('pointerdown', unlockHandler, { once: true, passive: true });
          window.addEventListener('keydown', unlockHandler, { once: true, passive: true });
          unlockCleanupRef.current = () => {
            window.removeEventListener('pointerdown', unlockHandler);
            window.removeEventListener('keydown', unlockHandler);
          };
          return false;
        }
        setIsPlayingLocalAudio(false);
        if (!isAutoplayBlocked && fallbackText) {
          return speakBrowserFallback(fallbackText, lang, onEnded);
        }
        return false;
      }
    },
    [stopLocalAudio, ensureAudioElement, stopMeter, startAnalyserMeter, speakBrowserFallback, clearPendingUnlock]
  );

  useEffect(() => {
    playStaticClipRef.current = playStaticClip;
  }, [playStaticClip]);

  const unlockPendingAudio = useCallback(() => {
    const pending = pendingUnlockRef.current;
    clearPendingUnlock();
    if (pending && !mutedRef.current) {
      playStaticClip({ ...pending, allowGestureUnlock: false });
      return true;
    }
    return false;
  }, [clearPendingUnlock, playStaticClip]);

  useEffect(() => {
    return () => {
      stopLocalAudio();
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [stopLocalAudio]);

  return {
    isPlayingLocalAudio,
    localAudioLevel,
    awaitingAudioUnlock,
    playStaticClip,
    speakBrowserFallback,
    stopLocalAudio,
    unlockPendingAudio,
  };
}
