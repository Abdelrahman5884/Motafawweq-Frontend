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
  Globe,
  RefreshCw,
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
  lessonHasAttachments,
  lessonHasAiSource,
} from './workspaceUtils';

const LANGUAGE_OPTIONS = [
  { value: 'mix', labelAr: 'ميكس — بنفس لغة المصدر (موصى به)', labelEn: 'Mixed — Match Source (Recommended)' },
  { value: 'ar', labelAr: 'عربي بالكامل', labelEn: 'Pure Arabic' },
  { value: 'en', labelAr: 'إنجليزي بالكامل', labelEn: 'Pure English' },
  { value: 'fr', labelAr: 'الفرنسية (Français)', labelEn: 'French' },
  { value: 'de', labelAr: 'الألمانية (Deutsch)', labelEn: 'German' },
];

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
  const [selectedLanguage, setSelectedLanguage] = useState('mix');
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
  const hasAttachments = lessonHasAttachments(lesson);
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

  const handleTriggerAi = async () => {
    if (!onStartAiTranscription || isAiRunning) return;
    setError('');
    try {
      await onStartAiTranscription(lesson.id, {
        language: selectedLanguage,
        force: true,
      });
    } catch (err) {
      setError(err?.message || (isAr ? 'تعذر تشغيل المعالجة بالذكاء الاصطناعي.' : 'Failed to start AI processing.'));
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

  const detectedLangName = sttJob?.detectedLanguage
    ? isAr
      ? sttJob.detectedLanguageNameAr || sttJob.detectedLanguage.toUpperCase()
      : sttJob.detectedLanguageNameEn || sttJob.detectedLanguage.toUpperCase()
    : null;

  return (
    <div className="lw-stage-body">
      {/* Compact AI Toolbar */}
      <div className="lw-ai-toolbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {!isEditing && (
            <div className="lw-subtabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={subView === 'explanation'}
                className={`lw-subtab${subView === 'explanation' ? ' is-active' : ''}`}
                onClick={() => setSubView('explanation')}
              >
                <BookOpen size={13} />
                <span>{isAr ? 'الشرح الذكي' : 'AI Tutor'}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={subView === 'transcript'}
                className={`lw-subtab${subView === 'transcript' ? ' is-active' : ''}`}
                onClick={() => setSubView('transcript')}
              >
                <FileText size={13} />
                <span>{isAr ? 'النص المستخرج' : 'Transcript / OCR'}</span>
                <span className="lw-tabular" style={{ fontSize: '11px', opacity: 0.75 }}>
                  ({segments.length})
                </span>
              </button>
            </div>
          )}

          {detectedLangName && sttJob?.status === 'completed' && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '3px 9px',
                borderRadius: '999px',
                backgroundColor: 'var(--primary-surface)',
                color: 'var(--primary)',
                fontSize: '11.5px',
                fontWeight: 700,
              }}
            >
              <Globe size={12} />
              <span>{detectedLangName}</span>
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {!isEditing ? (
            <>
              {onStartAiTranscription && (
                <>
                  <select
                    className="lw-select"
                    style={{ width: 'auto', minWidth: '175px', height: '32px', fontSize: '12px', fontWeight: 700 }}
                    value={selectedLanguage}
                    disabled={isAiRunning || !hasAiSource}
                    onChange={(e) => setSelectedLanguage(e.target.value)}
                    aria-label={isAr ? 'لغة الشرح' : 'Explanation language'}
                  >
                    {LANGUAGE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {isAr ? opt.labelAr : opt.labelEn}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    className="lw-btn lw-btn-sm lw-btn-primary"
                    disabled={isAiRunning || !hasAiSource}
                    onClick={handleTriggerAi}
                  >
                    {isAiRunning ? (
                      <Loader2 size={13} className="lw-spin" />
                    ) : segments.length > 0 ? (
                      <RefreshCw size={13} />
                    ) : (
                      <Sparkles size={13} />
                    )}
                    <span>
                      {isAiRunning
                        ? isAr
                          ? `جاري المعالجة (${activeJob?.progress || 10}%)`
                          : `Processing (${activeJob?.progress || 10}%)`
                        : segments.length > 0
                          ? isAr
                            ? 'إعادة توليد الشرح بالـ AI'
                            : 'Regenerate AI Explanation'
                          : hasMedia
                            ? isAr
                              ? 'تفريغ وشرح بالـ AI'
                              : 'Transcribe & Explain'
                            : hasAttachments
                              ? isAr
                                ? 'قراءة المرفقات وشرحها بالـ AI'
                                : 'OCR & Explain Attachments'
                              : isAr
                                ? 'توليد الشرح بالـ AI'
                                : 'Generate AI Explanation'}
                    </span>
                  </button>
                </>
              )}

              <button
                type="button"
                className="lw-btn lw-btn-sm"
                disabled={isAiRunning}
                onClick={openEditor}
              >
                <Edit3 size={13} />
                <span>{segments.length > 0 ? (isAr ? 'تعديل النص' : 'Edit Text') : isAr ? 'كتابة يدوية' : 'Write Manually'}</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="lw-btn lw-btn-sm lw-btn-tinted"
                disabled={saving}
                onClick={handleAddSegment}
              >
                <Plus size={13} />
                <span>{isAr ? 'إضافة فقرة' : 'Add Segment'}</span>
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
          )}
        </div>
      </div>

      {/* Helpful source notice if no media or attachments */}
      {!hasAiSource && !isEditing && segments.length === 0 && (
        <div className="lw-empty-box" style={{ padding: '24px 20px' }}>
          <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
            {isAr
              ? 'ارفع ملف صوت أو فيديو أو صور السبورة أو ملزمة PDF لتوليد الشرح الذكي تلقائياً.'
              : 'Upload audio, video, whiteboard photos, or a PDF to generate an AI explanation automatically.'}
          </div>
        </div>
      )}

      {error && (
        <div className="lw-alert">
          <AlertCircle size={15} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      {isEditing ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {drafts.length === 0 ? (
            <div className="lw-empty-box" style={{ padding: '26px' }}>
              <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                {isAr
                  ? 'اضغط «إضافة فقرة» لكتابة نص الحصة مع التوقيت، أو اضغط «حفظ» للمسح.'
                  : 'Click "Add Segment" to write lesson text, or "Save" to clear.'}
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
                    placeholder={isAr ? 'المتحدث أو المصدر' : 'Speaker or source'}
                    style={{ width: '200px', height: '32px', fontSize: '12.5px' }}
                  />
                  <button
                    type="button"
                    className="lw-btn lw-btn-icon-sm lw-btn-danger-ghost"
                    style={{ marginInlineStart: 'auto' }}
                    onClick={() => setDrafts((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label={isAr ? 'حذف الفقرة' : 'Delete segment'}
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
                  placeholder={isAr ? 'نص الشرح في هذا الجزء...' : 'Segment text...'}
                />
              </div>
            ))
          )}
        </div>
      ) : subView === 'transcript' ? (
        <div>
          <div className="lw-section-head">
            <h3 className="lw-section-title">
              <FileText size={15} color="var(--primary)" />
              <span>{isAr ? 'النص المستخرج من الحصة والمرفقات' : 'Extracted Transcript & OCR Text'}</span>
            </h3>
            {segments.length > 0 && (
              <button type="button" className="lw-btn lw-btn-sm" onClick={handleCopyTranscript}>
                {copiedTranscript ? <Check size={13} color="var(--color-success)" /> : <Copy size={13} />}
                <span>{copiedTranscript ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ النص' : 'Copy All'}</span>
              </button>
            )}
          </div>

          {segments.length === 0 ? (
            <div className="lw-empty-box">
              <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                {isAr
                  ? 'لم يتم استخراج نص بعد — شغّل المعالجة بالذكاء الاصطناعي أو أضف النص يدوياً.'
                  : 'No extracted text yet — run AI processing or write segments manually.'}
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
                      <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '4px' }}>
                        {seg.speaker}
                      </div>
                    )}
                    <div
                      dir="auto"
                      style={{
                        fontSize: '13.5px',
                        lineHeight: 1.75,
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
          )}
        </div>
      ) : (
        <LectureExplanationPanel
          key={lesson.aiExplanation?.languageMode || 'none'}
          explanation={lesson.aiExplanation}
          lang={lang}
          selectedLanguageMode={selectedLanguage}
          onJumpToTime={onJumpToTimestamp}
          onGenerateExplanation={
            onGenerateExplanation
              ? (targetMode) => onGenerateExplanation(lesson.id, targetMode || selectedLanguage)
              : null
          }
          isGenerating={isAiRunning}
          canGenerate={segments.length > 0 || hasAiSource}
        />
      )}
    </div>
  );
};
