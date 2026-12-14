import React, { useRef, useState, useEffect, useMemo } from 'react';
import { Mic, Play, Pause, Square, AlertCircle, Trash2, CheckCircle2 } from 'lucide-react';
import { getOptimalAudioConfig, MAX_STORAGE_FILE_SIZE_BYTES } from '../../../services/storageService';

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const LiveMicRecorder = ({
  isRecording,
  isPaused,
  elapsedSeconds,
  formatTime,
  lang,
  recordedFile,
  onStartRecording,
  onPauseRecording,
  onResetTimer,
  onRecordedFileReady,
}) => {
  const isAr = lang === 'ar';
  const [micError, setMicError] = useState('');
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);

  const recordedAudioUrl = useMemo(
    () => (recordedFile ? URL.createObjectURL(recordedFile) : ''),
    [recordedFile]
  );

  useEffect(() => {
    if (!recordedAudioUrl) return undefined;
    return () => URL.revokeObjectURL(recordedAudioUrl);
  }, [recordedAudioUrl]);

  // Cleanup active media stream on unmount
  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const stopStreamTracks = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const startRealRecording = async () => {
    setMicError('');

    if (!navigator.mediaDevices?.getUserMedia || typeof window.MediaRecorder === 'undefined') {
      setMicError(
        isAr
          ? 'المتصفح لا يدعم التسجيل المباشر بالميكروفون. يرجى استخدام تبويب «رفع ملف صوتي».'
          : 'Live microphone recording is not supported in this browser. Please use Upload Audio.'
      );
      return;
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
      audioChunksRef.current = [];

      const audioConfig = getOptimalAudioConfig();
      let mediaRecorder;
      try {
        mediaRecorder = new MediaRecorder(stream, audioConfig);
      } catch {
        mediaRecorder = new MediaRecorder(stream);
      }

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onerror = () => {
        stopStreamTracks();
        setMicError(
          isAr
            ? 'حدث خطأ أثناء التسجيل الصوتي. يرجى المحاولة مرة أخرى.'
            : 'An error occurred during audio recording. Please try again.'
        );
      };

      if (onRecordedFileReady) onRecordedFileReady(null);
      if (onResetTimer) onResetTimer();

      mediaRecorder.start(250);
      onStartRecording();
    } catch (err) {
      stopStreamTracks();
      const denied = err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';
      setMicError(
        denied
          ? isAr
            ? 'تم رفض صلاحية الوصول للميكروفون. اسمح بالوصول من إعدادات المتصفح ثم أعد المحاولة.'
            : 'Microphone permission denied. Please allow access in your browser settings.'
          : isAr
            ? 'تعذر العثور على ميكروفون متصل. يمكنك رفع ملف صوتي جاهز من تبويب «رفع صوت».'
            : `Microphone unavailable: ${err?.message || 'No device found'}`
      );
    }
  };

  const pauseRealRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (recorder) {
      if (recorder.state === 'recording') {
        recorder.pause();
      } else if (recorder.state === 'paused') {
        recorder.resume();
      }
    }
    onPauseRecording();
  };

  const stopRealRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = () => {
        const audioConfig = getOptimalAudioConfig();
        const rawMime = recorder.mimeType || audioConfig.mimeType || 'audio/webm';
        const baseMime = rawMime.split(';')[0].trim().toLowerCase() || 'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: baseMime });
        stopStreamTracks();

        if (audioBlob.size === 0) {
          setMicError(
            isAr
              ? 'لم يتم التقاط أي صوت. تأكد من عمل الميكروفون ثم أعد المحاولة.'
              : 'No audio data captured. Check your microphone and try again.'
          );
          if (onRecordedFileReady) onRecordedFileReady(null);
          return;
        }

        if (audioBlob.size > MAX_STORAGE_FILE_SIZE_BYTES) {
          setMicError(
            isAr
              ? 'حجم التسجيل يتجاوز الحد الأقصى المسموح به (50 ميجابايت).'
              : 'Recording exceeds the 50 MB cloud storage limit.'
          );
          if (onRecordedFileReady) onRecordedFileReady(null);
          return;
        }

        const ext = baseMime.includes('mp4') ? 'm4a' : baseMime.includes('ogg') ? 'ogg' : 'webm';
        const audioFile = new File([audioBlob], `lecture_${Date.now()}.${ext}`, { type: baseMime });
        if (onRecordedFileReady) onRecordedFileReady(audioFile);
      };
      recorder.stop();
    } else {
      stopStreamTracks();
      if (onRecordedFileReady) onRecordedFileReady(null);
    }
  };

  const handleDeleteRecording = () => {
    audioChunksRef.current = [];
    setMicError('');
    if (onResetTimer) onResetTimer();
    if (onRecordedFileReady) onRecordedFileReady(null);
  };

  const statusLabel = isRecording
    ? isPaused
      ? isAr
        ? 'متوقف مؤقتاً'
        : 'Paused'
      : isAr
        ? 'جاري التسجيل المباشر'
        : 'Recording Live'
    : recordedFile
      ? isAr
        ? 'تسجيل جاهز للنشر'
        : 'Recording Ready'
      : isAr
        ? 'جاهز للتسجيل (64 kbps)'
        : 'Ready to Record (64 kbps)';

  return (
    <div className="rs-mic-deck">
      <div className={`rs-mic-status${isRecording && !isPaused ? ' is-live' : ''}`}>
        <span className="rs-live-dot" aria-hidden="true" />
        <span>{statusLabel}</span>
      </div>

      {/* Waveform Bars */}
      <div className="rs-waveform" aria-hidden="true">
        {Array.from({ length: 34 }).map((_, idx) => {
          const height =
            isRecording && !isPaused
              ? Math.max(8, Math.sin(idx * 0.48 + elapsedSeconds * 2.4) * 22 + 28)
              : isRecording && isPaused
                ? 14
                : 10 + (idx % 4) * 3;
          return (
            <div
              key={idx}
              className="rs-waveform-bar"
              style={{
                height: `${height}px`,
                backgroundColor:
                  isRecording && !isPaused
                    ? idx % 2 === 0
                      ? 'var(--primary)'
                      : 'var(--primary-hover)'
                    : 'var(--border-medium)',
              }}
            />
          );
        })}
      </div>

      {/* Monospace Timer */}
      <div dir="ltr" className={`rs-timer rs-tabular${isRecording ? ' is-live' : ''}`}>
        {formatTime(elapsedSeconds)}
      </div>

      {/* Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
        {!isRecording ? (
          <button type="button" className="rs-btn rs-btn-lg rs-btn-primary" onClick={startRealRecording}>
            <Mic size={18} />
            <span>
              {recordedFile
                ? isAr
                  ? 'إعادة التسجيل بالميكروفون'
                  : 'Record Again'
                : isAr
                  ? 'بدء تسجيل الحصة مباشرة'
                  : 'Start Live Recording'}
            </span>
          </button>
        ) : (
          <>
            <button type="button" className="rs-btn rs-btn-lg" onClick={pauseRealRecording}>
              {isPaused ? <Play size={16} /> : <Pause size={16} />}
              <span>{isPaused ? (isAr ? 'استئناف' : 'Resume') : isAr ? 'إيقاف مؤقت' : 'Pause'}</span>
            </button>

            <button type="button" className="rs-btn rs-btn-lg rs-btn-danger" onClick={stopRealRecording}>
              <Square size={14} fill="#ffffff" />
              <span>{isAr ? 'إيقاف وحفظ التسجيل' : 'Stop & Save'}</span>
            </button>
          </>
        )}
      </div>

      {/* Mic Error */}
      {micError && (
        <div className="rs-inline-alert" role="alert">
          <AlertCircle size={15} style={{ flexShrink: 0 }} />
          <span>{micError}</span>
        </div>
      )}

      {/* Recorded Audio Preview */}
      {recordedAudioUrl && recordedFile && !isRecording && (
        <div
          style={{
            marginTop: '16px',
            padding: '12px 14px',
            borderRadius: '10px',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12.5px',
                fontWeight: 700,
                color: 'var(--color-success)',
              }}
              className="rs-tabular"
            >
              <CheckCircle2 size={14} />
              <span>
                {isAr
                  ? `تسجيل جاهز للرفع (${formatBytes(recordedFile.size)})`
                  : `Recording ready (${formatBytes(recordedFile.size)})`}
              </span>
            </span>
            <button type="button" className="rs-btn rs-btn-sm rs-btn-danger-ghost" onClick={handleDeleteRecording}>
              <Trash2 size={13} />
              <span>{isAr ? 'حذف التسجيل' : 'Discard'}</span>
            </button>
          </div>
          <audio controls src={recordedAudioUrl} style={{ width: '100%' }} />
        </div>
      )}

      <p style={{ margin: '12px 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
        {isAr
          ? 'ضغط تلقائي عالي الوضوح (64 kbps) — يستوعب ساعة شرح كاملة بأقل من 50 ميجابايت.'
          : 'Auto-compressed speech (64 kbps) — fits ~60 min lectures under the 50 MB limit.'}
      </p>
    </div>
  );
};
