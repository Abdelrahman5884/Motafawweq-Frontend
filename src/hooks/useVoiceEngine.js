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

// Client-side LRU cache for synthesized neural TTS blobs (0ms instant replay on repeated phrases!)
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
 * High-Speed Voice Engine:
 * 1. PRIMARY Listening: Browser Live Web Speech API (`ar-EG` / `en-US`) — 0ms upload latency, live streaming captions!
 * 2. FALLBACK Listening: `MediaRecorder` -> Groq Whisper LPU (~300ms) for browsers without SpeechRecognition.
 * 3. Non-Blocking Speech Output: Plays cached Neural MP3 instantly (0ms), or fetches Neural Egyptian TTS
 *    asynchronously with a tight timeout and automatic instant browser `speechSynthesis` fallback.
 */
export function useVoiceEngine() {
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [micError, setMicError] = useState('');

  const recognitionRef = useRef(null);
  const recPulseIntervalRef = useRef(null);
  const cancelRecognitionRef = useRef(false);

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

  const cleanupRecordingResources = useCallback(() => {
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
    recognitionRef.current = null;
    setAudioLevel(0);
    setIsRecording(false);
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
      utterance.rate = 1.08;

      const voices = window.speechSynthesis.getVoices?.() || [];
      const matched =
        voices.find((v) => isArabic && v.lang?.toLowerCase().includes('ar-eg')) ||
        voices.find((v) => (isArabic ? v.lang?.toLowerCase().startsWith('ar') : v.lang?.toLowerCase().startsWith('en')));
      if (matched) utterance.voice = matched;

      setIsSpeaking(true);
      utterance.onend = () => {
        setIsSpeaking(false);
        const cb = speakEndCallbackRef.current;
        speakEndCallbackRef.current = null;
        cb?.();
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        const cb = speakEndCallbackRef.current;
        speakEndCallbackRef.current = null;
        cb?.();
      };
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

  /**
   * Non-blocking TTS: plays immediately from local cache (0ms) or fetches neural MP3 asynchronously
   * with a tight timeout so it NEVER delays UI actions or freezes the conversation.
   */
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
          setTimeout(() => reject(new Error('tts_timeout')), 2600)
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
      cancelNextRecordingRef.current = Boolean(cancel);
      cancelRecognitionRef.current = Boolean(cancel);

      if (recognitionRef.current) {
        const rec = recognitionRef.current;
        try {
          if (cancel) rec.abort();
          else rec.stop();
        } catch {
          cleanupRecordingResources();
        }
        return;
      }

      const recorder = mediaRecorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          cleanupRecordingResources();
        }
      } else {
        cleanupRecordingResources();
      }
    },
    [cleanupRecordingResources]
  );

  /**
   * MediaRecorder fallback for browsers without native Web Speech API (e.g., Firefox).
   */
  const startAudioBlobRecording = useCallback(
    async ({
      autoStopOnSilence = false,
      silenceMs = 1100,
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
          cleanupRecordingResources();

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
              if (autoStopOnSilence) {
                if (speechDetected && now - lastVoiceAt >= silenceMs && elapsed >= 700) {
                  stopRecording(false);
                  return;
                }
                if (!speechDetected && elapsed >= 6500) {
                  stopRecording(false);
                  return;
                }
              }

              rafRef.current = requestAnimationFrame(tick);
            };
            rafRef.current = requestAnimationFrame(tick);
          }
        } catch {
          // AudioContext meter optional
        }

        recorder.start(250);
        setIsRecording(true);
        return true;
      } catch (err) {
        cleanupRecordingResources();
        const name = err?.name || '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') setMicError('permission_denied');
        else if (name === 'NotFoundError') setMicError('no_microphone');
        else setMicError('mic_failed');
        return false;
      }
    },
    [cleanupRecordingResources, stopRecording]
  );

  /**
   * Primary startListening: uses Zero-Latency Browser Live SpeechRecognition (`ar-EG`/`en-US`) first,
   * automatically falling back to MediaRecorder + Groq Whisper LPU if unsupported.
   */
  const startListening = useCallback(
    async ({
      language = 'ar',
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
        try {
          const rec = new SpeechRec();
          rec.lang = language === 'en' ? 'en-US' : 'ar-EG';
          rec.continuous = false;
          rec.interimResults = true;
          rec.maxAlternatives = 1;

          recognitionRef.current = rec;
          cancelRecognitionRef.current = false;

          let latestText = '';
          let settled = false;

          rec.onstart = () => {
            setIsRecording(true);
            setAudioLevel(0.35);
            recPulseIntervalRef.current = setInterval(() => {
              setAudioLevel((prev) => 0.25 + Math.random() * 0.55 + (prev > 0.6 ? -0.15 : 0.1));
            }, 140);
          };

          rec.onresult = (event) => {
            let combined = '';
            let isFinal = false;
            for (let i = event.resultIndex; i < event.results.length; i += 1) {
              const res = event.results[i];
              combined += res[0]?.transcript || '';
              if (res.isFinal) isFinal = true;
            }
            const clean = combined.trim();
            if (clean) {
              latestText = clean;
              setLiveTranscript(clean);
              setAudioLevel(0.88);
            }
            if (isFinal && clean && !settled && !cancelRecognitionRef.current) {
              settled = true;
              try {
                rec.stop();
              } catch {
                // ignore
              }
              cleanupRecordingResources();
              setLiveTranscript('');
              onTranscript(clean);
            }
          };

          rec.onerror = (event) => {
            const err = event?.error || '';
            cleanupRecordingResources();
            setLiveTranscript('');
            if (cancelRecognitionRef.current || settled) return;
            if (err === 'not-allowed' || err === 'service-not-allowed') {
              setMicError('permission_denied');
              return;
            }
            if (err === 'audio-capture') {
              setMicError('no_microphone');
              return;
            }
            if (err === 'no-speech' || err === 'aborted') {
              onNoSpeech?.();
              return;
            }
            // Network error on browser SpeechRecognition -> seamlessly fall back to MediaRecorder + Groq Whisper!
            if (typeof onAudioComplete === 'function') {
              startAudioBlobRecording({ autoStopOnSilence, onAudioComplete, onNoSpeech });
            } else {
              onNoSpeech?.();
            }
          };

          rec.onend = () => {
            const cancelled = cancelRecognitionRef.current;
            cleanupRecordingResources();
            if (settled || cancelled) {
              setLiveTranscript('');
              return;
            }
            settled = true;
            const captured = latestText.trim();
            setLiveTranscript('');
            if (captured) {
              onTranscript(captured);
            } else {
              onNoSpeech?.();
            }
          };

          rec.start();
          return true;
        } catch {
          cleanupRecordingResources();
          // fall through to MediaRecorder
        }
      }

      return startAudioBlobRecording({
        autoStopOnSilence,
        onAudioComplete,
        onNoSpeech,
      });
    },
    [stopSpeaking, cleanupRecordingResources, startAudioBlobRecording]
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
