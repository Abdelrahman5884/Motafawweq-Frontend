import { useCallback, useEffect, useRef, useState } from 'react';

const PREFERRED_MIMES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
  'audio/mp4',
];

function getSpeechRecognitionCtor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function pickRecordingMime() {
  if (typeof MediaRecorder === 'undefined') return '';
  for (const mime of PREFERRED_MIMES) {
    if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

function extensionForMime(mime) {
  if (!mime) return 'webm';
  if (mime.includes('ogg')) return 'ogg';
  if (mime.includes('mp4')) return 'm4a';
  return 'webm';
}

function base64ToBlob(base64, mimeType = 'audio/mpeg') {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

const ttsBlobCache = new Map();
const MAX_TTS_CACHE = 64;

function getCachedTtsBlob(key) {
  if (!ttsBlobCache.has(key)) return null;
  const val = ttsBlobCache.get(key);
  ttsBlobCache.delete(key);
  ttsBlobCache.set(key, val);
  return val;
}

function putCachedTtsBlob(key, blob) {
  ttsBlobCache.set(key, blob);
  if (ttsBlobCache.size > MAX_TTS_CACHE) {
    const oldestKey = ttsBlobCache.keys().next().value;
    ttsBlobCache.delete(oldestKey);
  }
}

/**
 * Crisp 40ms Web Audio confirmation tone (0ms network latency — tactile instant execution feedback).
 */
export function playActionChime(kind = 'ok') {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (kind === 'ok') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (kind === 'error') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.12);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.17);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.09);
    }
    setTimeout(() => ctx.close().catch(() => {}), 260);
  } catch {
    // Audio chime is non-critical
  }
}

/**
 * Continuous Multi-Turn Voice Engine:
 * - In Call Mode (`continuous: true`): keeps ONE Web Speech Recognition session alive across unlimited commands
 *   so command #1, #2, #3, #4 execute back-to-back with ZERO teardown races and ZERO lockups!
 * - In Chat Mode (`continuous: false`): captures one phrase cleanly and submits immediately.
 * - Falls back automatically to MediaRecorder + Groq Whisper LPU on browsers without Web Speech API.
 */
export function useVoiceEngine() {
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [micError, setMicError] = useState('');

  const recognitionRef = useRef(null);
  const recPulseIntervalRef = useRef(null);
  const manualStopRef = useRef(false);
  const restartTimerRef = useRef(null);
  const continuousConfigRef = useRef(null);
  const launchRecognitionRef = useRef(null);
  const lastEmittedRef = useRef({ text: '', ts: 0 });

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const rafRef = useRef(null);
  const chunksRef = useRef([]);
  const cancelNextRecordingRef = useRef(false);

  const currentAudioRef = useRef(null);
  const currentObjectUrlRef = useRef(null);
  const speakEndCallbackRef = useRef(null);
  const speakRequestIdRef = useRef(0);

  const clearTimersAndMeters = useCallback(() => {
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (recPulseIntervalRef.current) {
      clearInterval(recPulseIntervalRef.current);
      recPulseIntervalRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    mediaRecorderRef.current = null;
    setAudioLevel(0);
  }, []);

  const stopSpeaking = useCallback(() => {
    speakRequestIdRef.current += 1;
    speakEndCallbackRef.current = null;
    if (currentAudioRef.current) {
      try {
        currentAudioRef.current.pause();
        currentAudioRef.current.src = '';
      } catch {
        // ignore
      }
      currentAudioRef.current = null;
    }
    if (currentObjectUrlRef.current) {
      try {
        URL.revokeObjectURL(currentObjectUrlRef.current);
      } catch {
        // ignore
      }
      currentObjectUrlRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    setIsSpeaking(false);
  }, []);

  const speakWithBrowserFallback = useCallback((text, lang, onEnded) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text?.trim()) {
      setIsSpeaking(false);
      onEnded?.();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const isArabic = /[\u0600-\u06FF]/.test(text) || lang !== 'en';
      utterance.lang = isArabic ? 'ar-EG' : 'en-US';
      utterance.rate = 1.1;

      const voices = window.speechSynthesis.getVoices?.() || [];
      const matched =
        voices.find((v) => isArabic && v.lang?.toLowerCase().includes('ar-eg')) ||
        voices.find((v) => (isArabic ? v.lang?.toLowerCase().startsWith('ar') : v.lang?.toLowerCase().startsWith('en')));
      if (matched) utterance.voice = matched;

      setIsSpeaking(true);
      const finish = () => {
        setIsSpeaking(false);
        const cb = speakEndCallbackRef.current;
        speakEndCallbackRef.current = null;
        cb?.();
      };
      utterance.onend = finish;
      utterance.onerror = finish;
      speakEndCallbackRef.current = onEnded || null;
      window.speechSynthesis.speak(utterance);
    } catch {
      setIsSpeaking(false);
      onEnded?.();
    }
  }, []);

  const playAudioBlob = useCallback(
    (blob, fallbackText, language, onEnded) => {
      try {
        const url = URL.createObjectURL(blob);
        currentObjectUrlRef.current = url;
        const el = new Audio(url);
        currentAudioRef.current = el;
        speakEndCallbackRef.current = onEnded || null;

        el.onended = () => {
          if (currentObjectUrlRef.current === url) {
            URL.revokeObjectURL(url);
            currentObjectUrlRef.current = null;
          }
          currentAudioRef.current = null;
          setIsSpeaking(false);
          const cb = speakEndCallbackRef.current;
          speakEndCallbackRef.current = null;
          cb?.();
        };

        el.onerror = () => {
          if (currentObjectUrlRef.current === url) {
            URL.revokeObjectURL(url);
            currentObjectUrlRef.current = null;
          }
          currentAudioRef.current = null;
          speakWithBrowserFallback(fallbackText, language, onEnded);
        };

        setIsSpeaking(true);
        const playPromise = el.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            speakWithBrowserFallback(fallbackText, language, onEnded);
          });
        }
      } catch {
        speakWithBrowserFallback(fallbackText, language, onEnded);
      }
    },
    [speakWithBrowserFallback]
  );

  const playSpeech = useCallback(
    ({ audio, fallbackText, language = 'ar', onEnded }) => {
      stopSpeaking();
      if (audio?.audio_base64) {
        const blob = base64ToBlob(audio.audio_base64, audio.mime_type || 'audio/mpeg');
        playAudioBlob(blob, fallbackText, language, onEnded);
        return;
      }
      speakWithBrowserFallback(fallbackText, language, onEnded);
    },
    [stopSpeaking, playAudioBlob, speakWithBrowserFallback]
  );

  const speakSmart = useCallback(
    async ({ text, language = 'ar', voiceGender = 'female', fetchTts, onEnded }) => {
      const clean = (text || '').trim();
      if (!clean) {
        onEnded?.();
        return;
      }

      stopSpeaking();
      const myReqId = speakRequestIdRef.current;
      const cacheKey = `${language}:${voiceGender}:${clean}`;
      const cached = getCachedTtsBlob(cacheKey);
      if (cached) {
        playAudioBlob(cached, clean, language, onEnded);
        return;
      }

      if (typeof fetchTts !== 'function') {
        speakWithBrowserFallback(clean, language, onEnded);
        return;
      }

      try {
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('tts_timeout')), 2200)
        );
        const res = await Promise.race([fetchTts({ text: clean, language, voiceGender }), timeoutPromise]);
        if (speakRequestIdRef.current !== myReqId) return;

        const audio = res?.data?.audio;
        if (audio?.audio_base64) {
          const blob = base64ToBlob(audio.audio_base64, audio.mime_type || 'audio/mpeg');
          putCachedTtsBlob(cacheKey, blob);
          playAudioBlob(blob, clean, language, onEnded);
          return;
        }
      } catch {
        if (speakRequestIdRef.current !== myReqId) return;
      }

      speakWithBrowserFallback(clean, language, onEnded);
    },
    [stopSpeaking, playAudioBlob, speakWithBrowserFallback]
  );

  const stopRecording = useCallback(
    (cancel = false) => {
      manualStopRef.current = true;
      continuousConfigRef.current = null;
      cancelNextRecordingRef.current = Boolean(cancel);

      if (restartTimerRef.current) {
        clearTimeout(restartTimerRef.current);
        restartTimerRef.current = null;
      }

      if (recognitionRef.current) {
        const rec = recognitionRef.current;
        recognitionRef.current = null;
        try {
          if (cancel) rec.abort();
          else rec.stop();
        } catch {
          // ignore
        }
        clearTimersAndMeters();
        setLiveTranscript('');
        setIsRecording(false);
        return;
      }

      const recorder = mediaRecorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          clearTimersAndMeters();
          setIsRecording(false);
        }
      } else {
        clearTimersAndMeters();
        setIsRecording(false);
      }
    },
    [clearTimersAndMeters]
  );

  const startAudioBlobRecording = useCallback(
    async ({
      autoStopOnSilence = false,
      silenceMs = 1000,
      maxDurationMs = 14000,
      onAudioComplete,
      onNoSpeech,
    } = {}) => {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices?.getUserMedia ||
        typeof MediaRecorder === 'undefined'
      ) {
        setMicError('browser_unsupported');
        return false;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });

        streamRef.current = stream;
        chunksRef.current = [];
        cancelNextRecordingRef.current = false;

        const mime = pickRecordingMime();
        const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;

        let speechDetected = false;
        const startedAt = performance.now();
        let lastVoiceAt = startedAt;

        recorder.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) chunksRef.current.push(event.data);
        };

        recorder.onstop = () => {
          const cancelled = cancelNextRecordingRef.current;
          const recordedChunks = chunksRef.current;
          const finalMime = recorder.mimeType || mime || 'audio/webm';
          clearTimersAndMeters();
          setIsRecording(false);

          if (cancelled) return;
          if (!recordedChunks.length || (autoStopOnSilence && !speechDetected)) {
            onNoSpeech?.();
            return;
          }
          const blob = new Blob(recordedChunks, { type: finalMime });
          if (blob.size < 600) {
            onNoSpeech?.();
            return;
          }
          onAudioComplete?.(blob, `voice.${extensionForMime(finalMime)}`);
        };

        try {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (AudioCtx) {
            const ctx = new AudioCtx();
            audioCtxRef.current = ctx;
            const source = ctx.createMediaStreamSource(stream);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 512;
            analyser.smoothingTimeConstant = 0.72;
            source.connect(analyser);
            analyserRef.current = analyser;

            const data = new Uint8Array(analyser.fftSize);
            const tick = () => {
              if (!analyserRef.current || !mediaRecorderRef.current || mediaRecorderRef.current.state !== 'recording') {
                return;
              }
              analyserRef.current.getByteTimeDomainData(data);
              let sumSq = 0;
              for (let i = 0; i < data.length; i += 1) {
                const v = (data[i] - 128) / 128;
                sumSq += v * v;
              }
              const rms = Math.sqrt(sumSq / data.length);
              setAudioLevel(Math.min(1, rms * 5.2));

              const now = performance.now();
              if (rms > 0.024) {
                speechDetected = true;
                lastVoiceAt = now;
              }

              const elapsed = now - startedAt;
              if (elapsed >= maxDurationMs) {
                stopRecording(false);
                return;
              }
              if (autoStopOnSilence && speechDetected && now - lastVoiceAt >= silenceMs && elapsed >= 650) {
                stopRecording(false);
                return;
              }

              rafRef.current = requestAnimationFrame(tick);
            };
            rafRef.current = requestAnimationFrame(tick);
          }
        } catch {
          // optional meter
        }

        recorder.start(250);
        setIsRecording(true);
        return true;
      } catch (err) {
        clearTimersAndMeters();
        setIsRecording(false);
        const name = err?.name || '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') setMicError('permission_denied');
        else if (name === 'NotFoundError') setMicError('no_microphone');
        else setMicError('mic_failed');
        return false;
      }
    },
    [clearTimersAndMeters, stopRecording]
  );

  const launchRecognitionSession = useCallback(
    (opts) => {
      const SpeechRec = getSpeechRecognitionCtor();
      if (!SpeechRec) return false;

      // Ensure no stale recognition instance is still running
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.onerror = null;
          recognitionRef.current.onresult = null;
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
      }

      const { language = 'ar', continuous = false, onTranscript, onAudioComplete, onNoSpeech } = opts;

      try {
        const rec = new SpeechRec();
        rec.lang = language === 'en' ? 'en-US' : 'ar-EG';
        rec.continuous = Boolean(continuous);
        rec.interimResults = true;
        rec.maxAlternatives = 1;

        recognitionRef.current = rec;
        manualStopRef.current = false;

        let singleShotEmitted = false;
        let lastFinalResultIndex = -1;

        rec.onstart = () => {
          setIsRecording(true);
          setAudioLevel(0.32);
          if (recPulseIntervalRef.current) clearInterval(recPulseIntervalRef.current);
          recPulseIntervalRef.current = setInterval(() => {
            setAudioLevel((prev) => Math.max(0.2, Math.min(0.85, 0.3 + Math.random() * 0.45 + (prev > 0.6 ? -0.1 : 0.08))));
          }, 150);
        };

        rec.onresult = (event) => {
          let interim = '';
          for (let i = Math.max(event.resultIndex, lastFinalResultIndex + 1); i < event.results.length; i += 1) {
            const res = event.results[i];
            const transcript = (res[0]?.transcript || '').trim();
            if (!transcript) continue;

            if (res.isFinal) {
              lastFinalResultIndex = i;
              setLiveTranscript('');
              setAudioLevel(0.92);

              const now = Date.now();
              if (lastEmittedRef.current.text === transcript && now - lastEmittedRef.current.ts < 900) {
                continue;
              }
              lastEmittedRef.current = { text: transcript, ts: now };

              if (!continuous) {
                singleShotEmitted = true;
                try {
                  rec.stop();
                } catch {
                  // ignore
                }
              }
              onTranscript?.(transcript);
            } else {
              interim += (interim ? ' ' : '') + transcript;
            }
          }

          if (interim) {
            setLiveTranscript(interim);
            setAudioLevel(0.82);
          }
        };

        rec.onerror = (event) => {
          const err = event?.error || '';
          if (manualStopRef.current) return;
          if (err === 'not-allowed' || err === 'service-not-allowed') {
            continuousConfigRef.current = null;
            clearTimersAndMeters();
            setIsRecording(false);
            setLiveTranscript('');
            setMicError('permission_denied');
            return;
          }
          if (err === 'audio-capture') {
            continuousConfigRef.current = null;
            clearTimersAndMeters();
            setIsRecording(false);
            setLiveTranscript('');
            setMicError('no_microphone');
            return;
          }
          if (err === 'network' && !continuous && typeof onAudioComplete === 'function') {
            clearTimersAndMeters();
            setIsRecording(false);
            setLiveTranscript('');
            startAudioBlobRecording({ autoStopOnSilence: true, onAudioComplete, onNoSpeech });
          }
          // For 'no-speech' or 'aborted' in continuous mode, let `onend` cleanly auto-restart!
        };

        rec.onend = () => {
          if (recognitionRef.current === rec) {
            recognitionRef.current = null;
          }
          clearTimersAndMeters();
          setLiveTranscript('');

          // If continuous mode is still active and NOT manually stopped, auto-restart cleanly after 260ms!
          if (continuous && continuousConfigRef.current && !manualStopRef.current) {
            restartTimerRef.current = setTimeout(() => {
              if (continuousConfigRef.current && !manualStopRef.current) {
                launchRecognitionRef.current?.(continuousConfigRef.current);
              }
            }, 260);
            return;
          }

          setIsRecording(false);
          if (!continuous && !singleShotEmitted && !manualStopRef.current) {
            onNoSpeech?.();
          }
        };

        rec.start();
        return true;
      } catch {
        clearTimersAndMeters();
        setIsRecording(false);
        return false;
      }
    },
    [clearTimersAndMeters, startAudioBlobRecording]
  );

  useEffect(() => {
    launchRecognitionRef.current = launchRecognitionSession;
  }, [launchRecognitionSession]);

  const startListening = useCallback(
    async ({
      language = 'ar',
      continuous = false,
      autoStopOnSilence = true,
      onTranscript,
      onAudioComplete,
      onNoSpeech,
    } = {}) => {
      setMicError('');
      setLiveTranscript('');
      stopSpeaking();

      const SpeechRec = getSpeechRecognitionCtor();
      if (SpeechRec && typeof onTranscript === 'function') {
        const opts = { language, continuous, onTranscript, onAudioComplete, onNoSpeech };
        continuousConfigRef.current = continuous ? opts : null;
        const ok = launchRecognitionSession(opts);
        if (ok) return true;
        continuousConfigRef.current = null;
      }

      return startAudioBlobRecording({
        autoStopOnSilence,
        onAudioComplete,
        onNoSpeech,
      });
    },
    [stopSpeaking, launchRecognitionSession, startAudioBlobRecording]
  );

  useEffect(() => {
    return () => {
      stopRecording(true);
      stopSpeaking();
    };
  }, [stopRecording, stopSpeaking]);

  return {
    isRecording,
    isSpeaking,
    audioLevel,
    liveTranscript,
    micError,
    clearMicError: () => setMicError(''),
    startListening,
    stopRecording,
    playSpeech,
    speakSmart,
    stopSpeaking,
  };
}
