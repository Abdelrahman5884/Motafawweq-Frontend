import React, { useRef, useState, useMemo, useEffect } from 'react';
import { UploadCloud, Music, Trash2, AlertCircle, RotateCcw } from 'lucide-react';
import { MAX_STORAGE_FILE_SIZE_BYTES } from '../../../services/storageService';

const ALLOWED_AUDIO_EXTS = new Set(['mp3', 'wav', 'm4a', 'aac', 'ogg', 'webm', 'flac']);

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const AudioFileUploader = ({
  uploadedFile,
  lang,
  isSubmitting = false,
  onSelectFile,
}) => {
  const isAr = lang === 'ar';
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');

  const rawFile = uploadedFile?.rawFile || null;
  const previewUrl = useMemo(() => (rawFile ? URL.createObjectURL(rawFile) : ''), [rawFile]);

  useEffect(() => {
    if (!previewUrl) return undefined;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const handleFiles = (files) => {
    setError('');
    if (!files || files.length === 0) return;
    const file = files[0];
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const isAudio = (file.type || '').startsWith('audio/') || ALLOWED_AUDIO_EXTS.has(ext);

    if (!isAudio) {
      setError(
        isAr
          ? 'صيغة الملف غير مدعومة. اختر ملف صوتي (MP3, WAV, M4A, AAC, OGG, WebM).'
          : 'Unsupported format. Choose an audio file (MP3, WAV, M4A, AAC, OGG, WebM).'
      );
      return;
    }

    if (file.size > MAX_STORAGE_FILE_SIZE_BYTES) {
      setError(
        isAr
          ? `حجم الملف (${formatBytes(file.size)}) يتجاوز الحد الأقصى (50 ميجابايت).`
          : `File (${formatBytes(file.size)}) exceeds the 50 MB cloud limit.`
      );
      return;
    }

    onSelectFile({
      name: file.name,
      size: formatBytes(file.size),
      rawFile: file,
    });
  };

  return (
    <div>
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.webm"
        style={{ display: 'none' }}
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {!uploadedFile ? (
        <div
          role="button"
          tabIndex={0}
          className={`rs-dropzone${isDragging ? ' is-dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files) handleFiles(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
        >
          <div className="rs-dropzone-icon">
            <UploadCloud size={22} />
          </div>
          <div style={{ fontSize: '14.5px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '4px' }}>
            {isAr ? 'اسحب ملف الصوت إلى هنا أو اضغط للاختيار' : 'Drag & drop lecture audio or click to browse'}
          </div>
          <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', margin: '0 0 14px' }}>
            {isAr ? 'MP3, WAV, M4A, AAC, OGG, WebM — حتى 50 ميجابايت' : 'MP3, WAV, M4A, AAC, OGG, WebM — up to 50 MB'}
          </p>
          <span className="rs-btn rs-btn-sm rs-btn-tinted">
            {isAr ? 'اختيار ملف صوتي' : 'Browse Audio File'}
          </span>
        </div>
      ) : (
        <div className="rs-media-ready">
          <div className="rs-file-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
              <div className="rs-file-icon">
                <Music size={18} />
              </div>
              <div style={{ textAlign: 'start', minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    fontSize: '13.5px',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {uploadedFile.name}
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }} className="rs-tabular">
                  {uploadedFile.size} · {isAr ? 'جاهز للرفع مع الحصة' : 'Ready to publish'}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                className="rs-btn rs-btn-sm"
                disabled={isSubmitting}
                onClick={() => fileInputRef.current?.click()}
              >
                <RotateCcw size={13} />
                <span>{isAr ? 'تغيير' : 'Change'}</span>
              </button>
              <button
                type="button"
                className="rs-btn rs-btn-icon-sm rs-btn-danger-ghost"
                disabled={isSubmitting}
                onClick={() => {
                  setError('');
                  onSelectFile(null);
                }}
                title={isAr ? 'إزالة الملف' : 'Remove file'}
                aria-label={isAr ? 'إزالة الملف' : 'Remove file'}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>

          {previewUrl && <audio controls src={previewUrl} style={{ width: '100%' }} />}
        </div>
      )}

      {error && (
        <div className="rs-inline-alert" role="alert">
          <AlertCircle size={15} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};
