import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  UploadCloud,
  Link as LinkIcon,
  Trash2,
  RotateCcw,
  CheckCircle2,
  Film,
  AlertCircle,
} from 'lucide-react';
import { MAX_STORAGE_FILE_SIZE_BYTES } from '../../../services/storageService';

const ALLOWED_VIDEO_EXTS = new Set(['mp4', 'webm', 'mov', 'ogv', 'ogg']);

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function parseVideoEmbedUrl(rawInput) {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) return { error: 'empty' };
  if (!/^https:\/\//i.test(trimmed)) return { error: 'https_required' };

  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?.*v=|shorts\/|live\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,20})/i
  );
  if (ytMatch) {
    return {
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}`,
      isYoutube: true,
      isIframe: true,
    };
  }

  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?(\d{5,15})/i);
  if (vimeoMatch) {
    return {
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
      isYoutube: false,
      isIframe: true,
    };
  }

  return {
    embedUrl: trimmed,
    isYoutube: false,
    isIframe: false,
  };
}

export const VideoLessonUploader = ({
  videoData: externalVideoData,
  setVideoData: externalSetVideoData,
  lang = 'ar',
  isRtl = true,
  isSubmitting = false,
}) => {
  const isAr = lang === 'ar';
  const [internalVideoData, setInternalVideoData] = useState(null);
  const videoData = externalVideoData !== undefined ? externalVideoData : internalVideoData;
  const setVideoData = externalSetVideoData || setInternalVideoData;

  const [videoSourceTab, setVideoSourceTab] = useState(videoData?.type === 'url' ? 'url' : 'file');
  const [videoUrlInput, setVideoUrlInput] = useState(
    videoData?.type === 'url' ? videoData.rawUrl || videoData.url : ''
  );
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const localVideoFile = videoData?.type === 'file' ? videoData.file : null;
  const localVideoPreviewUrl = useMemo(
    () => (localVideoFile ? URL.createObjectURL(localVideoFile) : ''),
    [localVideoFile]
  );

  useEffect(() => {
    if (!localVideoPreviewUrl) return undefined;
    return () => URL.revokeObjectURL(localVideoPreviewUrl);
  }, [localVideoPreviewUrl]);

  const handleVideoFileSelect = (file) => {
    setError('');
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const isVideo = (file.type || '').startsWith('video/') || ALLOWED_VIDEO_EXTS.has(ext);

    if (!isVideo) {
      setError(
        isAr
          ? 'صيغة الملف غير مدعومة. اختر ملف فيديو (MP4, WebM, MOV, OGG).'
          : 'Unsupported video format. Choose MP4, WebM, MOV, or OGG.'
      );
      return;
    }

    if (file.size > MAX_STORAGE_FILE_SIZE_BYTES) {
      setError(
        isAr
          ? `حجم الفيديو (${formatBytes(file.size)}) يتجاوز 50 ميجابايت. للفيديوهات الطويلة، استخدم تبويب «رابط فيديو» (YouTube / Vimeo).`
          : `Video (${formatBytes(file.size)}) exceeds the 50 MB direct limit. Paste a YouTube or Vimeo link instead.`
      );
      return;
    }

    setVideoData({
      type: 'file',
      file,
      name: file.name,
      size: formatBytes(file.size),
      durationSeconds: 0,
      isYoutube: false,
    });
  };

  const handleVideoUrlChange = (val) => {
    setVideoUrlInput(val);
    setError('');
    const trimmed = val.trim();
    if (!trimmed) {
      if (videoData?.type === 'url') {
        setVideoData(null);
      }
      return;
    }
    const parsed = parseVideoEmbedUrl(trimmed);
    if (!parsed.error) {
      setVideoData({
        type: 'url',
        file: null,
        url: parsed.embedUrl,
        rawUrl: trimmed,
        name: parsed.isYoutube
          ? isAr
            ? 'فيديو يوتيوب مضمّن'
            : 'Embedded YouTube Video'
          : isAr
            ? 'رابط فيديو خارجي'
            : 'External Video Link',
        isYoutube: parsed.isYoutube,
        isIframe: parsed.isIframe,
        durationSeconds: 0,
      });
    } else if (videoData?.type === 'url') {
      setVideoData(null);
    }
  };

  const handleApplyUrl = (e) => {
    if (e) e.preventDefault();
    setError('');

    const parsed = parseVideoEmbedUrl(videoUrlInput);
    if (parsed.error === 'empty') {
      setError(isAr ? 'يرجى لصق رابط الفيديو أولاً.' : 'Please enter a video URL first.');
      return;
    }
    if (parsed.error === 'https_required') {
      setError(
        isAr
          ? 'يجب أن يبدأ الرابط بـ https:// (مثل روابط YouTube أو Vimeo).'
          : 'Video URL must start with https:// (e.g., YouTube or Vimeo).'
      );
      return;
    }

    setVideoData({
      type: 'url',
      file: null,
      url: parsed.embedUrl,
      rawUrl: videoUrlInput.trim(),
      name: parsed.isYoutube
        ? isAr
          ? 'فيديو يوتيوب مضمّن'
          : 'Embedded YouTube Video'
        : isAr
          ? 'رابط فيديو خارجي'
          : 'External Video Link',
      isYoutube: parsed.isYoutube,
      isIframe: parsed.isIframe,
      durationSeconds: 0,
    });
  };

  const handleClearVideo = () => {
    setVideoData(null);
    setVideoUrlInput('');
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', direction: isRtl ? 'rtl' : 'ltr' }}>
      {/* Video Source Switcher */}
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <div className="rs-subtabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={videoSourceTab === 'file'}
            className={`rs-subtab${videoSourceTab === 'file' ? ' is-active' : ''}`}
            onClick={() => {
              setVideoSourceTab('file');
              setError('');
            }}
          >
            <Film size={14} />
            <span>{isAr ? 'ملف فيديو (حتى 50 م.ب)' : 'Video File (50 MB)'}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={videoSourceTab === 'url'}
            className={`rs-subtab${videoSourceTab === 'url' ? ' is-active' : ''}`}
            onClick={() => {
              setVideoSourceTab('url');
              setError('');
            }}
          >
            <LinkIcon size={14} />
            <span>{isAr ? 'رابط YouTube / Vimeo' : 'YouTube / Vimeo URL'}</span>
          </button>
        </div>
      </div>

      {/* Local Video Upload Mode */}
      {videoSourceTab === 'file' && (
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="video/mp4,video/webm,video/ogg,video/quicktime,.mp4,.webm,.mov"
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) handleVideoFileSelect(file);
            }}
          />

          {!localVideoFile ? (
            <div
              role="button"
              tabIndex={0}
              className={`rs-dropzone${isDragging ? ' is-dragging' : ''}`}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handleVideoFileSelect(file);
              }}
            >
              <div className="rs-dropzone-icon">
                <UploadCloud size={22} />
              </div>
              <div style={{ fontSize: '14.5px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '4px' }}>
                {isAr ? 'اسحب ملف الفيديو إلى هنا أو اضغط للاختيار' : 'Drag & drop video file or click to browse'}
              </div>
              <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', margin: '0 0 14px', lineHeight: 1.5 }}>
                {isAr
                  ? 'MP4, WebM, MOV حتى 50 ميجابايت — للفيديوهات الطويلة استخدم رابط YouTube / Vimeo'
                  : 'MP4, WebM, MOV up to 50 MB — use YouTube / Vimeo embed for longer videos'}
              </p>
              <span className="rs-btn rs-btn-sm rs-btn-tinted">
                {isAr ? 'اختيار ملف فيديو' : 'Browse Video'}
              </span>
            </div>
          ) : (
            <div className="rs-media-ready">
              {localVideoPreviewUrl && (
                <video
                  controls
                  src={localVideoPreviewUrl}
                  onLoadedMetadata={(e) => {
                    const dur = Math.round(e.currentTarget.duration || 0);
                    if (dur > 0 && videoData?.durationSeconds !== dur) {
                      setVideoData((prev) => (prev ? { ...prev, durationSeconds: dur } : prev));
                    }
                  }}
                  style={{
                    width: '100%',
                    maxHeight: '300px',
                    borderRadius: '10px',
                    backgroundColor: '#090d16',
                    display: 'block',
                  }}
                />
              )}

              <div className="rs-file-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                  <div className="rs-file-icon">
                    <Film size={17} />
                  </div>
                  <div style={{ textAlign: 'start', minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: '13px',
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {videoData.name}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--color-success)', fontWeight: 700 }} className="rs-tabular">
                      {videoData.size} · {isAr ? 'جاهز للرفع مع الحصة' : 'Ready to upload'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '6px' }}>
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
                    onClick={handleClearVideo}
                    aria-label={isAr ? 'حذف الفيديو' : 'Remove video'}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* URL Embed Mode */}
      {videoSourceTab === 'url' && (
        <div className="rs-media-ready">
          <form onSubmit={handleApplyUrl} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <input
              type="url"
              dir="ltr"
              className="rs-input"
              value={videoUrlInput}
              onChange={(e) => handleVideoUrlChange(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... / https://vimeo.com/..."
              style={{ flex: 1, minWidth: '210px' }}
            />
            <button type="submit" className="rs-btn rs-btn-primary">
              {isAr ? 'تضمين ومعاينة' : 'Embed & Preview'}
            </button>
          </form>

          {videoData && videoData.type === 'url' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div
                style={{
                  position: 'relative',
                  paddingBottom: '56.25%',
                  height: 0,
                  borderRadius: '10px',
                  overflow: 'hidden',
                  backgroundColor: '#090d16',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {videoData.isIframe || videoData.isYoutube ? (
                  <iframe
                    src={videoData.url}
                    title="Embedded video"
                    style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none' }}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <video
                    controls
                    src={videoData.url}
                    style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
                  />
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                <span
                  style={{
                    fontSize: '12px',
                    color: 'var(--color-success)',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <CheckCircle2 size={14} />
                  <span>{isAr ? 'تم تضمين رابط الفيديو بنجاح' : 'Video URL embedded successfully'}</span>
                </span>
                <button type="button" className="rs-btn rs-btn-sm rs-btn-danger-ghost" onClick={handleClearVideo}>
                  <Trash2 size={13} />
                  <span>{isAr ? 'إلغاء الرابط' : 'Remove Link'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="rs-inline-alert" role="alert">
          <AlertCircle size={15} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};

export default VideoLessonUploader;
