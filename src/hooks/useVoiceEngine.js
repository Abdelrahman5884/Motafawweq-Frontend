import { useCallback, useEffect, useRef, useState } from 'react';

const PREFERRED_MIMES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
  'audio/mp4',
];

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

/**
 * Unified Web Audio capture (MediaRecorder + RMS Silence Detection VAD + live meter)
 * and dual-tier Speech Playback (Neural Edge-TTS MP3 with instant browser speechSynthesis fallback).
 */
export function useVoiceEngine() {
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [micError, setMicError] = useState('');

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

  const cleanupRecordingResources = useCallback(() => {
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
    setIsRecording(false);
  }, []);

  const stopSpeaking = useCallback(() => {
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
      utterance.rate = 1.04;

      const voices = window.speechSynthesis.getVoices?.() || [];
      const matched = voices.find((v) =>
        isArabic ? v.lang?.toLowerCase().startsWith('ar') : v.lang?.toLowerCase().startsWith('en')
      );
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

  const playSpeech = useCallback(
    ({ audio, fallbackText, language = 'ar', onEnded }) => {
      stopSpeaking();

      if (audio?.audio_base64) {
        try {
          const blob = base64ToBlob(audio.audio_base64, audio.mime_type || 'audio/mpeg');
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
          return;
        } catch {
          // fall through to browser speechSynthesis
        }
      }

      speakWithBrowserFallback(fallbackText, language, onEnded);
    },
    [stopSpeaking, speakWithBrowserFallback]
  );

  const stopRecording = useCallback((cancel = false) => {
    cancelNextRecordingRef.current = Boolean(cancel);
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
  }, [cleanupRecordingResources]);

  const startRecording = useCallback(
    async ({
      autoStopOnSilence = false,
      silenceMs = 1500,
      maxDurationMs = 18000,
      onComplete,
      onNoSpeech,
    } = {}) => {
      setMicError('');
      stopSpeaking();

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
        const recorder = mime
          ? new MediaRecorder(stream, { mimeType: mime })
          : new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;

        let speechDetected = false;
        const startedAt = performance.now();
        let lastVoiceAt = startedAt;

        recorder.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) {
            chunksRef.current.push(event.data);
          }
        };

        recorder.onstop = () => {
          const cancelled = cancelNextRecordingRef.current;
          const recordedChunks = chunksRef.current;
          const finalMime = recorder.mimeType || mime || 'audio/webm';
          cleanupRecordingResources();

          if (cancelled) return;
          if (!recordedChunks.length) {
            onNoSpeech?.();
            return;
          }
          if (autoStopOnSilence && !speechDetected) {
            onNoSpeech?.();
            return;
          }

          const blob = new Blob(recordedChunks, { type: finalMime });
          if (blob.size < 600) {
            onNoSpeech?.();
            return;
          }
          onComplete?.(blob, `voice.${extensionForMime(finalMime)}`);
        };

        // Web Audio RMS meter & optional hands-free VAD silence auto-stop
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
              const normalized = Math.min(1, rms * 5.2);
              setAudioLevel(normalized);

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
                if (speechDetected && now - lastVoiceAt >= silenceMs && elapsed >= 900) {
                  stopRecording(false);
                  return;
                }
                if (!speechDetected && elapsed >= 7500) {
                  stopRecording(false);
                  return;
                }
              }

              rafRef.current = requestAnimationFrame(tick);
            };
            rafRef.current = requestAnimationFrame(tick);
          }
        } catch {
          // AudioContext meter unavailable — recording still works fine
        }

        recorder.start(250);
        setIsRecording(true);
        return true;
      } catch (err) {
        cleanupRecordingResources();
        const name = err?.name || '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setMicError('permission_denied');
        } else if (name === 'NotFoundError') {
          setMicError('no_microphone');
        } else {
          setMicError('mic_failed');
        }
        return false;
      }
    },
    [stopSpeaking, cleanupRecordingResources, stopRecording]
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
    micError,
    clearMicError: () => setMicError(''),
    startRecording,
    stopRecording,
    playSpeech,
    stopSpeaking,
  };
}
