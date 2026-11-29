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
} from 'lucide-react';
import { LectureExplanationPanel } from '../../../components/lecture/LectureExplanationPanel';
import { formatSecondsToTimestamp, parseTimestampToSeconds } from './workspaceUtils';

const LANGUAGE_OPTIONS = [
  { value: 'mix', labelAr: 'ميكس — كما في المصدر (لا يترجم الإنجليزي — موصى به)', labelEn: 'Mixed — Match Source Language (Recommended)' },
  { value: 'ar', labelAr: 'عربي بالكامل (كل الشرح بالعربية فقط)', labelEn: 'Pure Arabic (100% Arabic Only)' },
  { value: 'en', labelAr: 'إنجليزي بالكامل (100% English)', labelEn: 'Pure English (100% English Only)' },
  { value: 'fr', labelAr: 'الفرنسية (Français)', labelEn: 'French' },
  { value: 'de', labelAr: 'الألمانية (Deutsch)', labelEn: 'German' },
];

const STAGE_TEXT = {
  queued: { ar: 'في قائمة الانتظار...', en: 'Queued...' },
  downloading_media: { ar: 'جاري تجهيز الصوت من رابط الفيديو...', en: 'Fetching audio from video link...' },
  extracting_audio: { ar: 'جاري استخراج الصوت وعزل الضوضاء...', en: 'Extracting & cleaning audio...' },
  loading_model: { ar: 'جاري تجهيز محرك الذكاء الاصطناعي...', en: 'Loading AI speech engine...' },
  detecting_language: { ar: 'جاري التعرف على لغة الصوت تلقائياً...', en: 'Auto-detecting language...' },
  transcribing: { ar: 'جاري التفريغ الصوتي فائق الدقة (Google Gemini / QwenCleo)...', en: 'Transcribing audio (Google Gemini / QwenCleo)...' },
  post_processing: { ar: 'جاري تنسيق الفقرات والتوقيتات...', en: 'Formatting paragraphs...' },
  loading_llm: { ar: 'جاري تجهيز محرك الشرح الذكي (NotebookLM AI)...', en: 'Preparing NotebookLM AI Tutor...' },
  polishing_transcript: { ar: 'جاري تصحيح أخطاء التفريغ العربي وضبط المصطلحات العلمية...', en: 'Proofreading Arabic transcript & terminology...' },
  generating_explanation: { ar: 'جاري كتابة الشرح الذكي الكامل للحصة للطالب...', en: 'Generating full AI tutor lecture explanation...' },
};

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

  const [isEditing, setIsEditing] = useState(false);
  const [drafts, setDrafts] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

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
  const hasMedia = Boolean(lesson.mediaStreamUrl || lesson.embedUrl || lesson.videoUrl);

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
      setError(err?.message || (isAr ? 'تعذر حفظ التفريغ النصي.' : 'Failed to save transcript.'));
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
      setError(err?.message || (isAr ? 'تعذر تشغيل التفريغ النصي الذكي.' : 'Failed to start AI transcription.'));
    }
  };

  const detectedLangName = sttJob?.detectedLanguage
    ? isAr
      ? sttJob.detectedLanguageNameAr || sttJob.detectedLanguage.toUpperCase()
      : sttJob.detectedLanguageNameEn || sttJob.detectedLanguage.toUpperCase()
    : null;

  const detectedProb =
    typeof sttJob?.languageProbability === 'number' && sttJob.languageProbability > 0
      ? Math.round(sttJob.languageProbability * 100)
      : null;

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-surface-elevated)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-xl)',
        padding: '22px 24px',
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
            {isAr ? 'الشرح الذكي للحصة (AI Tutor)' : 'AI Tutor Lesson Explanation'}
          </h3>

          {detectedLangName && sttJob?.status === 'completed' && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '3px 10px',
                borderRadius: '999px',
                backgroundColor: 'var(--primary-surface)',
                color: 'var(--primary)',
                fontSize: '11.5px',
                fontWeight: '800',
              }}
            >
              <Globe size={12} />
              <span>
                {detectedLangName}
                {detectedProb ? ` • ${detectedProb}%` : ''}
              </span>
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {!isEditing ? (
            <button
              type="button"
              disabled={isAiRunning}
              onClick={openEditor}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 13px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-medium)',
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-primary)',
                fontSize: '12.5px',
                fontWeight: '700',
                cursor: isAiRunning ? 'not-allowed' : 'pointer',
                opacity: isAiRunning ? 0.6 : 1,
              }}
            >
              <Edit3 size={14} />
              <span>{segments.length > 0 ? (isAr ? 'تعديل يدوي' : 'Edit') : isAr ? 'كتابة يدوياً' : 'Write Manually'}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={handleAddSegment}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '7px 12px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--primary)',
                  backgroundColor: 'var(--primary-surface)',
                  color: 'var(--primary)',
                  fontSize: '12.5px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                <Plus size={14} />
                <span>{isAr ? 'إضافة فقرة' : 'Add Segment'}</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 14px',
                  borderRadius: 'var(--radius-md)',
                  border: 'none',
                  backgroundColor: 'var(--primary)',
                  color: '#FFFFFF',
                  fontSize: '12.5px',
                  fontWeight: '800',
                  cursor: saving ? 'not-allowed' : 'pointer',
                }}
              >
                {saving ? <Loader2 size={14} className="lw-spin" /> : <Save size={14} />}
                <span>{isAr ? 'حفظ التفريغ' : 'Save'}</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => setIsEditing(false)}
                style={{
                  padding: '7px 10px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  display: 'flex',
                }}
              >
                <X size={15} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* AI Speech-to-Text Action Bar */}
      {!isEditing && onStartAiTranscription && (
        <div
          style={{
            marginBottom: '16px',
            padding: '13px 16px',
            borderRadius: 'var(--radius-lg)',
            backgroundColor: 'var(--primary-surface)',
            border: '1px solid rgba(21, 136, 199, 0.24)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                backgroundColor: 'var(--primary)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Sparkles size={17} />
            </div>
            <div>
              <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-primary)' }}>
                {isAr
                  ? 'التفريغ الصوتي والشرح الذكي للحصة (Google Gemini NotebookLM + Local Fallback)'
                  : 'AI Speech-to-Text & Tutor Explanation (Google Gemini NotebookLM + Local Fallback)'}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                {hasMedia
                  ? isAr
                    ? 'تفريغ عالي الدقة في العربية واللهجة المصرية + تصحيح لغوي ذكي + شرح تفصيلي كامل للحصة للطالب محور بمحور.'
                    : 'High-accuracy Arabic/Egyptian STT + LLM Arabic proofreading + complete section-by-section AI tutor explanation.'
                  : isAr
                    ? 'ارفع ملف صوت/فيديو أو رابط يوتيوب للحصة لتفعيل التفريغ والشرح الذكي تلقائياً.'
                    : 'Upload audio/video or attach a video link to enable AI transcription & explanation.'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <select
              value={selectedLanguage}
              disabled={isAiRunning || !hasMedia}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              aria-label={isAr ? 'لغة التفريغ' : 'Transcription language'}
              style={{
                padding: '7px 10px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-medium)',
                backgroundColor: 'var(--bg-surface-elevated)',
                color: 'var(--text-primary)',
                fontSize: '12px',
                fontWeight: '700',
                fontFamily: 'inherit',
                cursor: isAiRunning || !hasMedia ? 'not-allowed' : 'pointer',
              }}
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {isAr ? opt.labelAr : opt.labelEn}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={isAiRunning || !hasMedia}
              onClick={handleTriggerAi}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 15px',
                borderRadius: 'var(--radius-md)',
                border: 'none',
                backgroundColor: 'var(--primary)',
                color: '#FFFFFF',
                fontSize: '12.5px',
                fontWeight: '800',
                cursor: isAiRunning || !hasMedia ? 'not-allowed' : 'pointer',
                opacity: isAiRunning || !hasMedia ? 0.6 : 1,
                boxShadow: '0 4px 12px rgba(21, 136, 199, 0.25)',
              }}
            >
              {isAiRunning ? (
                <Loader2 size={14} className="lw-spin" />
              ) : segments.length > 0 ? (
                <RefreshCw size={14} />
              ) : (
                <Sparkles size={14} />
              )}
              <span>
                {isAiRunning
                  ? isAr
                    ? `جاري المعالجة (${activeJob?.progress || 10}%)...`
                    : `Processing (${activeJob?.progress || 10}%)...`
                  : segments.length > 0
                    ? isAr
                      ? 'إعادة التفريغ والشرح بالـ AI'
                      : 'Re-Transcribe & Explain'
                    : isAr
                      ? 'تفريغ وشرح الحصة بالـ AI الآن'
                      : 'Transcribe & Explain with AI'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Live AI Progress Card */}
      {isAiRunning && (
        <div
          style={{
            marginBottom: '16px',
            padding: '14px 16px',
            borderRadius: 'var(--radius-lg)',
            backgroundColor: 'var(--bg-subtle)',
            border: '1px solid var(--primary)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              marginBottom: '8px',
              fontSize: '12.5px',
              fontWeight: '800',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--primary)' }}>
              <Loader2 size={15} className="lw-spin" />
              <span>
                {STAGE_TEXT[activeJob?.stage]?.[isAr ? 'ar' : 'en'] ||
                  (isAr ? 'جاري التفريغ النصي والشرح الذكي...' : 'Processing AI transcription & explanation...')}
              </span>
              {detectedLangName && (
                <span style={{ color: 'var(--text-secondary)', fontWeight: '700' }}>
                  • {detectedLangName}
                </span>
              )}
            </span>
            <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--primary)' }}>
              {Math.max(5, Math.min(99, Number(activeJob?.progress || 8)))}%
            </span>
          </div>
          <div
            style={{
              width: '100%',
              height: '7px',
              borderRadius: '999px',
              backgroundColor: 'var(--border-subtle)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${Math.max(5, Math.min(99, Number(activeJob?.progress || 8)))}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #1588C7 0%, #38BDF8 55%, #10B981 100%)',
                transition: 'width 0.35s ease',
              }}
            />
          </div>
        </div>
      )}

      {/* Failed Job Alert */}
      {!isAiRunning && sttJob?.status === 'failed' && sttJob?.error && !error && (
        <div
          style={{
            marginBottom: '14px',
            padding: '10px 12px',
            borderRadius: '8px',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            color: '#EF4444',
            fontSize: '12.5px',
            fontWeight: '700',
            display: 'flex',
            alignItems: 'center',
            gap: '7px',
          }}
        >
          <AlertCircle size={15} style={{ flexShrink: 0 }} />
          <span>{sttJob.error}</span>
        </div>
      )}

      {error && (
        <div
          style={{
            marginBottom: '14px',
            padding: '10px 12px',
            borderRadius: '8px',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            color: '#EF4444',
            fontSize: '12.5px',
            fontWeight: '700',
            display: 'flex',
            alignItems: 'center',
            gap: '7px',
          }}
        >
          <AlertCircle size={15} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      {isEditing ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {drafts.length === 0 ? (
            <div style={{ padding: '28px', textAlign: 'center', borderRadius: '10px', backgroundColor: 'var(--bg-subtle)', color: 'var(--text-muted)', fontSize: '13px' }}>
              {isAr
                ? 'اضغط «إضافة فقرة» لكتابة التفريغ النصي مع التوقيت، أو اضغط «حفظ التفريغ» لمسحه.'
                : 'Click "Add Segment" to write timestamped transcript lines, or "Save" to clear.'}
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
                    value={row.timestamp}
                    onChange={(e) =>
                      setDrafts((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, timestamp: e.target.value } : r))
                      )
                    }
                    placeholder="00:00"
                    style={{
                      width: '74px',
                      padding: '6px 8px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-subtle)',
                      backgroundColor: 'var(--bg-surface-elevated)',
                      color: 'var(--primary)',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '12px',
                      fontWeight: '700',
                      textAlign: 'center',
                    }}
                  />
                  <input
                    type="text"
                    value={row.speaker}
                    onChange={(e) =>
                      setDrafts((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, speaker: e.target.value } : r))
                      )
                    }
                    placeholder={isAr ? 'المتحدث (مثال: المعلم)' : 'Speaker'}
                    style={{
                      width: '160px',
                      padding: '6px 10px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-subtle)',
                      backgroundColor: 'var(--bg-surface-elevated)',
                      color: 'var(--text-primary)',
                      fontSize: '12.5px',
                      fontFamily: 'inherit',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setDrafts((prev) => prev.filter((_, i) => i !== idx))}
                    style={{
                      marginInlineStart: 'auto',
                      padding: '6px',
                      borderRadius: '6px',
                      border: 'none',
                      backgroundColor: 'rgba(239, 68, 68, 0.1)',
                      color: '#EF4444',
                      cursor: 'pointer',
                      display: 'flex',
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <textarea
                  rows={2}
                  dir="auto"
                  value={row.textAr}
                  onChange={(e) =>
                    setDrafts((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, textAr: e.target.value } : r))
                    )
                  }
                  placeholder={isAr ? 'نص الشرح في هذا الجزء...' : 'Transcript text...'}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-surface-elevated)',
                    color: 'var(--text-primary)',
                    fontSize: '13px',
                    fontFamily: 'inherit',
                    resize: 'vertical',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            ))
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
          canGenerate={segments.length > 0 || hasMedia}
        />
      )}
    </div>
  );
};
