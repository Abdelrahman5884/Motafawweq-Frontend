import React, { useState } from 'react';
import {
  Edit3,
  Plus,
  Save,
  X,
  Trash2,
  Loader2,
  AlertCircle,
  Sparkles,
  FileText,
  BookOpen,
  Copy,
  Check,
} from 'lucide-react';
import { LectureExplanationPanel } from '../../../components/lecture/LectureExplanationPanel';
import {
  formatSecondsToTimestamp,
  parseTimestampToSeconds,
  lessonHasMedia,
  lessonHasAiSource,
} from './workspaceUtils';

export const WorkspaceTranscriptTab = ({
  lesson,
  lang,
  onJumpToTimestamp,
  onGetCurrentTime,
  onSyncTranscript,
  onStartAiTranscription,
  onGenerateExplanation,
  isStartingAi = false,
  isGeneratingExplanation = false,
}) => {
  const isAr = lang === 'ar';
  const [subView, setSubView] = useState('explanation'); // 'explanation' | 'transcript'

  const [isEditing, setIsEditing] = useState(false);
  const [drafts, setDrafts] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [copiedTranscript, setCopiedTranscript] = useState(false);

  const segments = lesson.transcript || [];
  const sttJob = lesson.aiSttJob || null;
  const analysisJob = lesson.aiAnalysisJob || null;
  const isSttActive = sttJob?.status === 'queued' || sttJob?.status === 'processing';
  const isAnalysisExplainActive =
    (analysisJob?.status === 'queued' || analysisJob?.status === 'processing') &&
    (analysisJob?.tasks?.includes('explanation') ||
      analysisJob?.tasks?.includes('polish_transcript') ||
      analysisJob?.stage === 'polishing_transcript' ||
      analysisJob?.stage === 'generating_explanation');
  const activeJob = isSttActive ? sttJob : isAnalysisExplainActive ? analysisJob : sttJob;
  const isAiRunning = isStartingAi || isGeneratingExplanation || isSttActive || isAnalysisExplainActive;

  const hasMedia = lessonHasMedia(lesson);
  const hasAiSource = lessonHasAiSource(lesson);

  const openEditor = () => {
    setError('');
    setDrafts(
      segments.map((seg, idx) => ({
        key: seg.id || `seg-${idx}`,
        speaker: seg.speaker || (isAr ? 'المعلم' : 'Teacher'),
        timestamp: seg.timestamp || formatSecondsToTimestamp(seg.startSeconds || 0),
        textAr: seg.textAr || seg.text || '',
      }))
    );
    setSubView('transcript');
    setIsEditing(true);
  };

  const handleAddSegment = () => {
    const nowSecs = onGetCurrentTime ? onGetCurrentTime() : 0;
    setDrafts((prev) => [
      ...prev,
      {
        key: `new-seg-${Date.now()}-${prev.length}`,
        speaker: isAr ? 'المعلم' : 'Teacher',
        timestamp: formatSecondsToTimestamp(nowSecs),
        textAr: '',
      },
    ]);
  };

  const handleSave = async () => {
    setError('');
    const cleaned = drafts
      .map((row) => ({
        speaker: row.speaker.trim() || (isAr ? 'المعلم' : 'Teacher'),
        start_seconds: parseTimestampToSeconds(row.timestamp),
        timestamp: formatSecondsToTimestamp(parseTimestampToSeconds(row.timestamp)),
        text_ar: row.textAr.trim(),
      }))
      .filter((row) => row.text_ar.length > 0);

    setSaving(true);
    try {
      await onSyncTranscript(lesson.id, cleaned);
      setIsEditing(false);
    } catch (err) {
      setError(err?.message || (isAr ? 'تعذر حفظ النص.' : 'Failed to save transcript.'));
    } finally {
      setSaving(false);
    }
  };

  // Single unified AI trigger: if no text extracted yet, extract + explain; otherwise generate/switch explanation language.
  const handleUnifiedExplanation = async (targetMode = 'mix') => {
    if (isAiRunning) return;
    setError('');
    try {
      if (segments.length === 0 && onStartAiTranscription && hasAiSource) {
        await onStartAiTranscription(lesson.id, {
          language: targetMode || 'mix',
          force: true,
        });
      } else if (onGenerateExplanation) {
        await onGenerateExplanation(lesson.id, targetMode || 'mix');
      }
    } catch (err) {
      setError(err?.message || (isAr ? 'تعذر توليد الشرح.' : 'Failed to generate explanation.'));
    }
  };

  const handleExtractTranscript = async () => {
    if (!onStartAiTranscription || isAiRunning || !hasAiSource) return;
    setError('');
    try {
      await onStartAiTranscription(lesson.id, { language: 'mix', force: true });
    } catch (err) {
      setError(err?.message || (isAr ? 'تعذر استخراج النص.' : 'Failed to extract text.'));
    }
  };

  const handleCopyTranscript = async () => {
    const fullText = segments.map((s) => `[${s.timestamp || '00:00'}] ${s.textAr || s.text || ''}`).join('\n\n');
    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedTranscript(true);
      window.setTimeout(() => setCopiedTranscript(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div className="lw-stage-body">
      {/* Minimal Subtab Switcher & Contextual Controls */}
      <div className="lw-ai-toolbar">
        {!isEditing ? (
          <div className="lw-subtabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={subView === 'explanation'}
              className={`lw-subtab${subView === 'explanation' ? ' is-active' : ''}`}
              onClick={() => setSubView('explanation')}
            >
              <BookOpen size={13} />
              <span>{isAr ? 'الشرح' : 'Explanation'}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subView === 'transcript'}
              className={`lw-subtab${subView === 'transcript' ? ' is-active' : ''}`}
              onClick={() => setSubView('transcript')}
            >
              <FileText size={13} />
              <span>{isAr ? 'النص' : 'Transcript'}</span>
              {segments.length > 0 && (
                <span className="lw-tabular" style={{ fontSize: '11px', opacity: 0.78 }}>
                  ({segments.length})
                </span>
              )}
            </button>
          </div>
        ) : (
          <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>
            {isAr ? 'تعديل النص' : 'Edit Transcript'}
          </span>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
          {isEditing ? (
            <>
              <button
                type="button"
                className="lw-btn lw-btn-sm lw-btn-tinted"
                disabled={saving}
                onClick={handleAddSegment}
              >
                <Plus size={13} />
                <span>{isAr ? 'فقرة' : 'Add'}</span>
              </button>
              <button
                type="button"
                className="lw-btn lw-btn-sm lw-btn-primary"
                disabled={saving}
                onClick={handleSave}
              >
                {saving ? <Loader2 size={13} className="lw-spin" /> : <Save size={13} />}
                <span>{isAr ? 'حفظ' : 'Save'}</span>
              </button>
              <button
                type="button"
                className="lw-btn lw-btn-icon-sm lw-btn-ghost"
                disabled={saving}
                onClick={() => setIsEditing(false)}
                aria-label={isAr ? 'إلغاء' : 'Cancel'}
              >
                <X size={15} />
              </button>
            </>
          ) : subView === 'transcript' ? (
            <>
              {onStartAiTranscription && hasAiSource && (
                <button
                  type="button"
                  className="lw-btn lw-btn-sm lw-btn-primary"
                  disabled={isAiRunning}
                  onClick={handleExtractTranscript}
                >
                  {isAiRunning ? <Loader2 size={13} className="lw-spin" /> : <Sparkles size={13} />}
                  <span>
                    {isAiRunning
                      ? `${activeJob?.progress || 10}%`
                      : segments.length > 0
                        ? isAr
                          ? 'تحديث النص'
                          : 'Re-extract'
                        : isAr
                          ? 'استخراج بالذكاء'
                          : 'Extract AI'}
                  </span>
                </button>
              )}
              {segments.length > 0 && (
                <button type="button" className="lw-btn lw-btn-sm" onClick={handleCopyTranscript}>
                  {copiedTranscript ? <Check size={13} color="var(--color-success)" /> : <Copy size={13} />}
                  <span>{copiedTranscript ? (isAr ? 'تم' : 'Copied') : isAr ? 'نسخ' : 'Copy'}</span>
                </button>
              )}
              <button
                type="button"
                className="lw-btn lw-btn-sm"
                disabled={isAiRunning}
                onClick={openEditor}
              >
                <Edit3 size={13} />
                <span>{isAr ? 'تعديل' : 'Edit'}</span>
              </button>
            </>
          ) : null}
        </div>
      </div>

      {error && (
        <div className="lw-alert">
          <AlertCircle size={15} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      {isEditing ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {drafts.length === 0 ? (
            <div className="lw-empty-box" style={{ padding: '24px' }}>
              <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                {isAr ? 'اضغط «فقرة» للإضافة أو «حفظ» للمسح.' : 'Click "Add" to add text or "Save" to clear.'}
              </div>
            </div>
          ) : (
            drafts.map((row, idx) => (
              <div
                key={row.key}
                style={{
                  padding: '12px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--bg-subtle)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    dir="ltr"
                    className="lw-input lw-tabular"
                    value={row.timestamp}
                    onChange={(e) =>
                      setDrafts((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, timestamp: e.target.value } : r))
                      )
                    }
                    placeholder="00:00"
                    style={{ width: '76px', height: '32px', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: 700, color: 'var(--primary)' }}
                  />
                  <input
                    type="text"
                    className="lw-input"
                    value={row.speaker}
                    onChange={(e) =>
                      setDrafts((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, speaker: e.target.value } : r))
                      )
                    }
                    placeholder={isAr ? 'المتحدث' : 'Speaker'}
                    style={{ width: '180px', height: '32px', fontSize: '12.5px' }}
                  />
                  <button
                    type="button"
                    className="lw-btn lw-btn-icon-sm lw-btn-danger-ghost"
                    style={{ marginInlineStart: 'auto' }}
                    onClick={() => setDrafts((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label={isAr ? 'حذف' : 'Delete'}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <textarea
                  rows={3}
                  dir="auto"
                  className="lw-textarea"
                  value={row.textAr}
                  onChange={(e) =>
                    setDrafts((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, textAr: e.target.value } : r))
                    )
                  }
                  placeholder={isAr ? 'نص الشرح...' : 'Text...'}
                />
              </div>
            ))
          )}
        </div>
      ) : subView === 'transcript' ? (
        segments.length === 0 ? (
          <div className="lw-empty-box">
            <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-secondary)' }}>
              {isAr ? 'لا يوجد نص مستخرج بعد' : 'No transcript yet'}
            </div>
          </div>
        ) : (
          <div className="lw-transcript-list">
            {segments.map((seg, idx) => (
              <div key={seg.id || idx} className="lw-transcript-item">
                <button
                  type="button"
                  className="lw-timestamp-chip lw-tabular"
                  style={{
                    border: 'none',
                    cursor: hasMedia ? 'pointer' : 'default',
                    alignSelf: 'start',
                  }}
                  onClick={() => (hasMedia ? onJumpToTimestamp(seg.startSeconds || 0) : undefined)}
                >
                  {seg.timestamp || formatSecondsToTimestamp(seg.startSeconds || 0)}
                </button>
                <div style={{ minWidth: 0 }}>
                  {seg.speaker && (
                    <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '3px' }}>
                      {seg.speaker}
                    </div>
                  )}
                  <div
                    dir="auto"
                    style={{
                      fontSize: '13.5px',
                      lineHeight: 1.7,
                      color: 'var(--text-primary)',
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {seg.textAr || seg.text}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <LectureExplanationPanel
          key={lesson.aiExplanation?.languageMode || 'none'}
          explanation={lesson.aiExplanation}
          lang={lang}
          onJumpToTime={onJumpToTimestamp}
          onGenerateExplanation={
            onGenerateExplanation || onStartAiTranscription ? handleUnifiedExplanation : null
          }
          isGenerating={isAiRunning}
          canGenerate={segments.length > 0 || hasAiSource}
        />
      )}
    </div>
  );
};
