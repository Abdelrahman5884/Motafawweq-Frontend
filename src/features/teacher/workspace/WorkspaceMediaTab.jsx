import React, { useState } from 'react';
import {
  Video,
  Mic,
  FileText,
  Image as ImageIcon,
  ExternalLink,
  Eye,
  Trash2,
  ArrowUp,
  ArrowDown,
  Plus,
  Edit3,
  Save,
  X,
  Clock,
  Cloud,
  Loader2,
  AlertCircle,
  Sparkles,
  Maximize2,
  Upload,
} from 'lucide-react';
import {
  formatBytesLabel,
  formatSecondsToTimestamp,
  parseTimestampToSeconds,
  getEmbedIframeSrc,
  isIframeEmbedUrl,
  lessonHasAiSource,
} from './workspaceUtils';

export const WorkspaceMediaTab = ({
  lesson,
  audioRef,
  videoRef,
  lang,
  canUseLessonAi = false,
  onJumpToTimestamp,
  onGetCurrentTime,
  onSyncChapters,
  onGenerateAiChapters,
  isStartingChaptersAi = false,
  onReorderWhiteboards,
  onDeleteAttachment,
  onOpenLightbox,
  onPreviewPdf,
  onOpenEditModal,
}) => {
  const isAr = lang === 'ar';

  const analysisJob = lesson.aiAnalysisJob || null;
  const sttJob = lesson.aiSttJob || null;
  const isChaptersAiActive =
    isStartingChaptersAi ||
    ((analysisJob?.status === 'queued' || analysisJob?.status === 'processing') &&
      (!analysisJob?.tasks?.length || analysisJob.tasks.includes('chapters'))) ||
    ((sttJob?.status === 'queued' || sttJob?.status === 'processing') &&
      Array.isArray(sttJob?.pendingAnalysisTasks) &&
      sttJob.pendingAnalysisTasks.includes('chapters'));

  const canGenerateChaptersWithAi =
    canUseLessonAi &&
    Boolean(onGenerateAiChapters) &&
    Boolean(lesson.transcript?.length > 0 || lessonHasAiSource(lesson));

  // Chapters inline editor state
  const [editingChapters, setEditingChapters] = useState(false);
  const [chapterDrafts, setChapterDrafts] = useState([]);
  const [savingChapters, setSavingChapters] = useState(false);
  const [chaptersError, setChaptersError] = useState('');
  const [busyAttachmentId, setBusyAttachmentId] = useState(null);

  const openChaptersEditor = () => {
    setChaptersError('');
    setChapterDrafts(
      (lesson.chapters || []).map((ch, idx) => ({
        key: ch.id || `ch-${idx}`,
        titleAr: ch.titleAr || ch.title || '',
        timestamp: ch.timestamp || formatSecondsToTimestamp(ch.startSeconds || 0),
      }))
    );
    setEditingChapters(true);
  };

  const handleAddChapterRow = () => {
    const nowSecs = onGetCurrentTime ? onGetCurrentTime() : 0;
    setChapterDrafts((prev) => [
      ...prev,
      {
        key: `new-${Date.now()}-${prev.length}`,
        titleAr: '',
        timestamp: formatSecondsToTimestamp(nowSecs),
      },
    ]);
  };

  const handleSaveChapters = async () => {
    setChaptersError('');
    const cleaned = chapterDrafts
      .map((row) => ({
        title_ar: row.titleAr.trim(),
        start_seconds: parseTimestampToSeconds(row.timestamp),
        timestamp: formatSecondsToTimestamp(parseTimestampToSeconds(row.timestamp)),
      }))
      .filter((row) => row.title_ar.length > 0);

    setSavingChapters(true);
    try {
      await onSyncChapters(lesson.id, cleaned);
      setEditingChapters(false);
    } catch (err) {
      setChaptersError(err?.message || (isAr ? 'تعذر حفظ فصول الحصة.' : 'Failed to save chapters.'));
    } finally {
      setSavingChapters(false);
    }
  };

  const handleMoveWhiteboard = async (index, delta) => {
    const images = lesson.lessonImages || [];
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= images.length || busyAttachmentId) return;
    const reordered = [...images];
    [reordered[index], reordered[targetIdx]] = [reordered[targetIdx], reordered[index]];

    setBusyAttachmentId(images[index].id);
    try {
      await onReorderWhiteboards(
        lesson.id,
        reordered.map((i) => i.id)
      );
    } finally {
      setBusyAttachmentId(null);
    }
  };

  const handleDeleteAtt = async (attId) => {
    if (busyAttachmentId) return;
    setBusyAttachmentId(attId);
    try {
      await onDeleteAttachment(lesson.id, attId);
    } finally {
      setBusyAttachmentId(null);
    }
  };

  const hasEmbed = Boolean(lesson.embedUrl);
  const useEmbed = lesson.mode === 'embed' || (!lesson.mediaStreamUrl && hasEmbed);
  const showVideoPlayer = !useEmbed && lesson.mediaType === 'video' && Boolean(lesson.mediaStreamUrl);
  const showAudioPlayer = !useEmbed && lesson.mediaType === 'audio' && Boolean(lesson.mediaStreamUrl);
  const hasAnyPlayer = useEmbed || showVideoPlayer || showAudioPlayer;

  const pdfs = lesson.lessonPdfs || [];
  const images = lesson.lessonImages || [];
  const hasAnyAttachment = pdfs.length > 0 || images.length > 0;
  const chapters = lesson.chapters || [];

  const renderChaptersSection = (compactPanel = false) => (
    <div className={compactPanel ? 'lw-chapters-panel' : ''}>
      <div className="lw-section-head" style={{ marginBottom: compactPanel ? '4px' : '12px' }}>
        <h3 className="lw-section-title" style={{ fontSize: compactPanel ? '13.5px' : '15px' }}>
          <Clock size={15} color="var(--primary)" />
          <span>{isAr ? 'فصول ومحاور الحصة' : 'Lesson Chapters'}</span>
          <span className="lw-tab-badge lw-tabular">{chapters.length}</span>
        </h3>

        {!editingChapters ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {canGenerateChaptersWithAi && (
              <button
                type="button"
                className="lw-btn lw-btn-sm lw-btn-tinted"
                disabled={isChaptersAiActive}
                onClick={() => onGenerateAiChapters(lesson.id)}
              >
                {isChaptersAiActive ? <Loader2 size={13} className="lw-spin" /> : <Sparkles size={13} />}
                <span>
                  {isChaptersAiActive
                    ? isAr
                      ? 'جاري الفهرسة...'
                      : 'Indexing...'
                    : chapters.length > 0
                      ? isAr
                        ? 'إعادة فهرسة AI'
                        : 'Re-index AI'
                      : isAr
                        ? 'فهرسة بالـ AI'
                        : 'Index with AI'}
                </span>
              </button>
            )}
            <button
              type="button"
              className="lw-btn lw-btn-sm"
              onClick={openChaptersEditor}
            >
              <Edit3 size={12} />
              <span>{isAr ? 'تعديل' : 'Edit'}</span>
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              className="lw-btn lw-btn-sm lw-btn-tinted"
              disabled={savingChapters}
              onClick={handleAddChapterRow}
            >
              <Plus size={13} />
              <span>{isAr ? 'فصل' : 'Add'}</span>
            </button>
            <button
              type="button"
              className="lw-btn lw-btn-sm lw-btn-primary"
              disabled={savingChapters}
              onClick={handleSaveChapters}
            >
              {savingChapters ? <Loader2 size={13} className="lw-spin" /> : <Save size={13} />}
              <span>{isAr ? 'حفظ' : 'Save'}</span>
            </button>
            <button
              type="button"
              className="lw-btn lw-btn-icon-sm lw-btn-ghost"
              disabled={savingChapters}
              onClick={() => setEditingChapters(false)}
              aria-label={isAr ? 'إلغاء' : 'Cancel'}
            >
              <X size={14} />
            </button>
          </div>
        )}
      </div>

      {chaptersError && (
        <div className="lw-alert" style={{ marginBottom: '8px' }}>
          <AlertCircle size={14} />
          <span>{chaptersError}</span>
        </div>
      )}

      {editingChapters ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {chapterDrafts.length === 0 ? (
            <div style={{ padding: '14px', borderRadius: '9px', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', textAlign: 'center', fontSize: '12.5px', color: 'var(--text-muted)' }}>
              {isAr ? 'اضغط «فصل» لإضافة محور جديد، أو «حفظ» لمسح الفصول.' : 'Click "Add" to add a chapter, or "Save" to clear.'}
            </div>
          ) : (
            chapterDrafts.map((row, idx) => (
              <div
                key={row.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px',
                  borderRadius: '9px',
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <input
                  type="text"
                  dir="ltr"
                  className="lw-input lw-tabular"
                  value={row.timestamp}
                  onChange={(e) =>
                    setChapterDrafts((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, timestamp: e.target.value } : r))
                    )
                  }
                  placeholder="00:00"
                  style={{ width: '74px', height: '32px', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: 700, color: 'var(--primary)' }}
                />
                <input
                  type="text"
                  className="lw-input"
                  value={row.titleAr}
                  onChange={(e) =>
                    setChapterDrafts((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, titleAr: e.target.value } : r))
                    )
                  }
                  placeholder={isAr ? 'عنوان الفصل أو المحور...' : 'Chapter title...'}
                  style={{ flex: 1, height: '32px', fontSize: '12.5px' }}
                />
                <button
                  type="button"
                  className="lw-btn lw-btn-icon-sm lw-btn-danger-ghost"
                  onClick={() => setChapterDrafts((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label={isAr ? 'حذف الفصل' : 'Remove chapter'}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </div>
      ) : chapters.length > 0 ? (
        <div className="lw-chapter-list">
          {chapters.map((ch, idx) => (
            <button
              key={ch.id || idx}
              type="button"
              className="lw-chapter-item"
              onClick={() => (hasAnyPlayer ? onJumpToTimestamp(ch.startSeconds || 0) : undefined)}
              style={{ cursor: hasAnyPlayer ? 'pointer' : 'default' }}
            >
              <span dir="auto" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {isAr ? ch.titleAr : ch.title}
              </span>
              <span className="lw-timestamp-chip lw-tabular">{ch.timestamp}</span>
            </button>
          ))}
        </div>
      ) : (
        <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', lineHeight: 1.6, padding: compactPanel ? '8px 4px' : '0' }}>
          {isAr
            ? 'لا توجد فصول مضافة بعد. استخدم «فهرسة بالـ AI» لاستخراج المحاور تلقائياً أو أضفها يدوياً.'
            : 'No chapters yet. Use "Index with AI" or add chapters manually.'}
        </div>
      )}
    </div>
  );

  const renderAttachmentsSection = () => (
    <div>
      <div className="lw-section-head">
        <h3 className="lw-section-title">
          <ImageIcon size={16} color="var(--primary)" />
          <span>{isAr ? 'الملازم وصور السبورة' : 'PDFs & Whiteboard Notes'}</span>
          <span className="lw-tab-badge lw-tabular">{pdfs.length + images.length}</span>
        </h3>

        {!hasAnyPlayer && onOpenEditModal && (
          <button
            type="button"
            className="lw-btn lw-btn-sm"
            onClick={onOpenEditModal}
          >
            <Upload size={13} />
            <span>{isAr ? 'إضافة صوت / فيديو / ملفات' : 'Add Audio, Video or Files'}</span>
          </button>
        )}
      </div>

      {!hasAnyAttachment ? (
        <div className="lw-empty-box" style={{ padding: '28px 20px' }}>
          <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)' }}>
            {isAr ? 'لا توجد ملازم PDF أو صور سبورة مرفقة بهذه الحصة.' : 'No PDFs or whiteboard photos attached yet.'}
          </div>
          {onOpenEditModal && (
            <button type="button" className="lw-btn lw-btn-sm lw-btn-tinted" onClick={onOpenEditModal}>
              <Plus size={13} />
              <span>{isAr ? 'إرفاق ملازم أو صور سبورة' : 'Attach Files or Whiteboards'}</span>
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Whiteboard Images Gallery */}
          {images.length > 0 && (
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <ImageIcon size={13} color="var(--primary)" />
                <span>{isAr ? `صور السبورة (${images.length})` : `Whiteboard Images (${images.length})`}</span>
              </div>
              <div className="lw-board-grid">
                {images.map((img, idx) => (
                  <div key={img.id} className="lw-board-card">
                    <div
                      className="lw-board-thumb"
                      role="button"
                      tabIndex={0}
                      onClick={() => onOpenLightbox(img, idx)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onOpenLightbox(img, idx);
                        }
                      }}
                      aria-label={img.title || `Whiteboard ${idx + 1}`}
                    >
                      <img src={img.url} alt={img.title || `Whiteboard ${idx + 1}`} />
                      <span className="lw-board-order lw-tabular">#{img.order || idx + 1}</span>
                      <span className="lw-board-zoom-badge" aria-hidden="true">
                        <Maximize2 size={13} />
                      </span>
                    </div>

                    <div className="lw-board-meta">
                      <div
                        style={{
                          fontSize: '12.5px',
                          fontWeight: 700,
                          color: 'var(--text-primary)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={img.title}
                      >
                        {img.title}
                      </div>
                      {img.caption && (
                        <div
                          style={{
                            fontSize: '11.5px',
                            color: 'var(--text-muted)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {img.caption}
                        </div>
                      )}

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '4px' }}>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button
                            type="button"
                            className="lw-btn lw-btn-icon-sm"
                            disabled={idx === 0 || Boolean(busyAttachmentId)}
                            onClick={() => handleMoveWhiteboard(idx, -1)}
                            title={isAr ? 'تقديم' : 'Move earlier'}
                            aria-label={isAr ? 'تقديم' : 'Move earlier'}
                          >
                            <ArrowUp size={12} />
                          </button>
                          <button
                            type="button"
                            className="lw-btn lw-btn-icon-sm"
                            disabled={idx === images.length - 1 || Boolean(busyAttachmentId)}
                            onClick={() => handleMoveWhiteboard(idx, 1)}
                            title={isAr ? 'تأخير' : 'Move later'}
                            aria-label={isAr ? 'تأخير' : 'Move later'}
                          >
                            <ArrowDown size={12} />
                          </button>
                        </div>
                        <button
                          type="button"
                          className="lw-btn lw-btn-icon-sm lw-btn-danger-ghost"
                          disabled={Boolean(busyAttachmentId)}
                          onClick={() => handleDeleteAtt(img.id)}
                          title={isAr ? 'حذف الصورة' : 'Delete image'}
                          aria-label={isAr ? 'حذف الصورة' : 'Delete image'}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PDFs */}
          {pdfs.length > 0 && (
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <FileText size={13} color="var(--danger)" />
                <span>{isAr ? `ملفات وملازم PDF (${pdfs.length})` : `PDF Materials (${pdfs.length})`}</span>
              </div>
              <div className="lw-pdf-grid">
                {pdfs.map((pdf) => (
                  <div key={pdf.id} className="lw-pdf-row">
                    <div style={{ minWidth: 0, flex: 1 }}>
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
                        {pdf.title || pdf.fileName}
                      </div>
                      <div className="lw-tabular" style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {pdf.fileSize || ''}
                        {pdf.pagesCount ? ` · ${pdf.pagesCount} ${isAr ? 'صفحة' : 'pages'}` : ''}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                      <button
                        type="button"
                        className="lw-btn lw-btn-icon-sm"
                        onClick={() => onPreviewPdf(pdf)}
                        title={isAr ? 'معاينة' : 'Preview'}
                        aria-label={isAr ? 'معاينة' : 'Preview'}
                      >
                        <Eye size={13} />
                      </button>
                      <a
                        href={pdf.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="lw-btn lw-btn-icon-sm"
                        title={isAr ? 'فتح في تبويب جديد' : 'Open in new tab'}
                        aria-label={isAr ? 'فتح في تبويب جديد' : 'Open in new tab'}
                        style={{ color: 'var(--primary)', textDecoration: 'none' }}
                      >
                        <ExternalLink size={13} />
                      </a>
                      <button
                        type="button"
                        className="lw-btn lw-btn-icon-sm lw-btn-danger-ghost"
                        disabled={busyAttachmentId === pdf.id}
                        onClick={() => handleDeleteAtt(pdf.id)}
                        title={isAr ? 'حذف الملف' : 'Delete file'}
                        aria-label={isAr ? 'حذف الملف' : 'Delete file'}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  // Adaptive Stage: If no audio/video but attachments exist, promote attachments to top!
  if (!hasAnyPlayer && hasAnyAttachment) {
    return (
      <div className="lw-stage-body">
        {renderAttachmentsSection()}
        <div className="lw-section-divider">{renderChaptersSection(false)}</div>
      </div>
    );
  }

  // Empty lesson with neither media nor attachments
  if (!hasAnyPlayer && !hasAnyAttachment) {
    return (
      <div className="lw-stage-body">
        <div className="lw-empty-box">
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '11px',
              backgroundColor: 'var(--primary-surface)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Upload size={20} />
          </div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>
            {isAr ? 'أضف محتوى الحصة للبدء' : 'Add Lesson Media or Materials'}
          </div>
          <p style={{ margin: 0, maxWidth: '48ch', fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {isAr
              ? 'ارفع تسجيلاً صوتياً أو فيديو أو صور السبورة أو ملزمة PDF لتفعيل الشرح الذكي والفصول وخريطة المفاهيم.'
              : 'Upload audio, video, whiteboard photos, or PDF handouts to unlock AI tutoring, chapters, and concept maps.'}
          </p>
          {onOpenEditModal && (
            <button type="button" className="lw-btn lw-btn-primary" style={{ marginTop: '6px' }} onClick={onOpenEditModal}>
              <Edit3 size={14} />
              <span>{isAr ? 'رفع وسائط أو مرفقات الحصة' : 'Upload Lesson Content'}</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // Standard Media + Split Chapters Timeline + Attachments below
  return (
    <div className="lw-stage-body">
      <div className="lw-media-grid">
        {/* Media Player Column */}
        <div>
          <div className="lw-section-head">
            <h3 className="lw-section-title">
              {useEmbed || lesson.mediaType === 'video' ? (
                <Video size={16} color="var(--primary)" />
              ) : (
                <Mic size={16} color="var(--primary)" />
              )}
              <span>
                {useEmbed || lesson.mediaType === 'video'
                  ? isAr
                    ? 'فيديو الحصة'
                    : 'Lesson Video'
                  : isAr
                    ? 'التسجيل الصوتي'
                    : 'Audio Recording'}
              </span>
              {['b2', 'r2', 'supabase', 's3'].includes(lesson.mediaDisk) && !useEmbed && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '999px',
                    backgroundColor: 'var(--success-light)',
                    color: 'var(--color-success)',
                  }}
                >
                  <Cloud size={11} />
                  <span>{isAr ? 'سحابي' : 'Cloud'}</span>
                </span>
              )}
            </h3>

            {lesson.mediaOriginalName && !useEmbed && (
              <span className="lw-tabular" style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                {lesson.mediaOriginalName}
                {lesson.mediaSizeBytes ? ` (${formatBytesLabel(lesson.mediaSizeBytes)})` : ''}
              </span>
            )}
          </div>

          {useEmbed ? (
            isIframeEmbedUrl(lesson.embedUrl) ? (
              <div className="lw-player-frame" style={{ position: 'relative', paddingBottom: '56.25%', height: 0 }}>
                <iframe
                  src={getEmbedIframeSrc(lesson.embedUrl)}
                  title={lesson.titleAr}
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none' }}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="lw-player-frame">
                <video
                  ref={videoRef}
                  key={lesson.embedUrl}
                  controls
                  src={lesson.embedUrl}
                  style={{ width: '100%', maxHeight: '440px', display: 'block' }}
                />
              </div>
            )
          ) : showVideoPlayer ? (
            <div className="lw-player-frame">
              <video
                ref={videoRef}
                key={lesson.mediaStreamUrl}
                controls
                src={lesson.mediaStreamUrl}
                style={{ width: '100%', maxHeight: '440px', display: 'block' }}
              />
            </div>
          ) : (
            <div className="lw-audio-deck">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {lesson.mediaOriginalName || (isAr ? 'التسجيل الصوتي للحصة' : 'Lesson audio track')}
                </span>
                {lesson.durationSeconds > 0 && (
                  <span className="lw-timestamp-chip lw-tabular">{lesson.durationFormatted}</span>
                )}
              </div>
              <audio
                ref={audioRef}
                key={lesson.mediaStreamUrl}
                controls
                src={lesson.mediaStreamUrl}
                style={{ width: '100%' }}
              />
            </div>
          )}
        </div>

        {/* Chapters Side Rail */}
        {renderChaptersSection(true)}
      </div>

      <div className="lw-section-divider">{renderAttachmentsSection()}</div>
    </div>
  );
};
