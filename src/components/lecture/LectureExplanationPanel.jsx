import React, { useState } from 'react';
import {
  BookOpen,
  Sparkles,
  Play,
  Lightbulb,
  CheckCircle2,
  Bookmark,
  Award,
  Copy,
  Check,
  RefreshCw,
  Loader2,
  Layers,
  Languages,
} from 'lucide-react';

const EXPLANATION_MODES = [
  {
    id: 'ar',
    labelAr: 'عربي بالكامل',
    labelEn: 'Pure Arabic',
    hintAr: 'كل الشرح والمصطلحات باللغة العربية فقط بدون إنجليزي',
    hintEn: '100% Arabic explanation & terms only',
  },
  {
    id: 'mix',
    labelAr: 'ميكس (كما بالمصدر)',
    labelEn: 'Mixed (Source)',
    hintAr: 'نفس خليط اللغات من المصدر بالضبط بدون ترجمة الإنجليزي',
    hintEn: 'Preserves exact source language mix verbatim',
  },
  {
    id: 'en',
    labelAr: 'English بالكامل',
    labelEn: 'Pure English',
    hintAr: 'كل الشرح والمصطلحات باللغة الإنجليزية فقط',
    hintEn: '100% English explanation & terms only',
  },
];

const normalizeMode = (value) => {
  const clean = String(value || '').trim().toLowerCase();
  if (clean === 'ar' || clean === 'en' || clean === 'mix') return clean;
  return 'mix';
};

/**
 * Shared AI Private-Tutor Lecture Explanation Panel with 3-mode language control:
 * - 'ar'  : 100% Pure Arabic (RTL, no English term badges)
 * - 'mix' : Exact source language mix (keeps English subject matter/examples verbatim)
 * - 'en'  : 100% Pure English (LTR, English headings & content even in Arabic UI)
 */
export const LectureExplanationPanel = ({
  explanation = null,
  lang = 'ar',
  selectedLanguageMode = null,
  onJumpToTime = null,
  onGenerateExplanation = null,
  isGenerating = false,
  canGenerate = false,
}) => {
  const uiIsAr = lang === 'ar';
  const [copied, setCopied] = useState(false);
  const [draftMode, setDraftMode] = useState(() => normalizeMode(selectedLanguageMode || explanation?.languageMode || 'mix'));
  const [pendingMode, setPendingMode] = useState(null);

  const hasContent =
    explanation &&
    (Boolean(explanation.overviewAr || explanation.overviewEn) ||
      (Array.isArray(explanation.sections) && explanation.sections.length > 0));

  const serverMode = ['ar', 'mix', 'en'].includes(explanation?.languageMode)
    ? explanation.languageMode
    : null;
  const activeMode = serverMode || normalizeMode(selectedLanguageMode || draftMode);
  const isPureEn = activeMode === 'en';
  const isPureAr = activeMode === 'ar';
  const isMix = activeMode === 'mix';

  // In Pure English mode, render English headings & LTR layout even if the website UI is Arabic.
  // In Pure Arabic or Mix mode, render Arabic/source-mix content cleanly.
  const isContentAr = isPureEn ? false : (isPureAr ? true : uiIsAr);
  const useArContentField = !isPureEn;
  const contentDir = isPureEn ? 'ltr' : (isPureAr ? 'rtl' : 'auto');
  const contentFont = isPureEn ? 'var(--font-sans, system-ui, sans-serif)' : 'var(--font-arabic)';

  const sections = Array.isArray(explanation?.sections) ? explanation.sections : [];
  const keyTerms = Array.isArray(explanation?.keyTerms) ? explanation.keyTerms : [];
  const examTips = useArContentField
    ? Array.isArray(explanation?.examTipsAr) && explanation.examTipsAr.length > 0
      ? explanation.examTipsAr
      : Array.isArray(explanation?.examTipsEn)
        ? explanation.examTipsEn
        : []
    : Array.isArray(explanation?.examTipsEn) && explanation.examTipsEn.length > 0
      ? explanation.examTipsEn
      : Array.isArray(explanation?.examTipsAr)
        ? explanation.examTipsAr
        : [];

  const handleSelectMode = (targetMode) => {
    const cleanTarget = normalizeMode(targetMode);
    if (!hasContent) {
      setDraftMode(cleanTarget);
      return;
    }
    if (!onGenerateExplanation || !canGenerate || isGenerating) return;
    if (cleanTarget === activeMode) return;
    setPendingMode(cleanTarget);
    onGenerateExplanation(cleanTarget);
  };

  const handleCopyExplanation = () => {
    if (!hasContent) return;
    const lines = [];
    const overview = useArContentField
      ? explanation.overviewAr || explanation.overviewEn
      : explanation.overviewEn || explanation.overviewAr;
    if (overview) lines.push(overview);

    sections.forEach((sec, i) => {
      const title = useArContentField ? sec.titleAr || sec.titleEn : sec.titleEn || sec.titleAr;
      const body = useArContentField ? sec.explanationAr || sec.explanationEn : sec.explanationEn || sec.explanationAr;
      lines.push(`\n${i + 1}. ${title} [${sec.timestamp || '00:00'}]\n${body}`);
      const pts = useArContentField
        ? (Array.isArray(sec.keyPointsAr) && sec.keyPointsAr.length > 0 ? sec.keyPointsAr : sec.keyPointsEn)
        : (Array.isArray(sec.keyPointsEn) && sec.keyPointsEn.length > 0 ? sec.keyPointsEn : sec.keyPointsAr);
      if (Array.isArray(pts) && pts.length > 0) {
        pts.forEach((p) => lines.push(`  • ${p}`));
      }
      const ex = useArContentField
        ? sec.exampleOrAnalogyAr || sec.exampleOrAnalogyEn
        : sec.exampleOrAnalogyEn || sec.exampleOrAnalogyAr;
      if (ex) lines.push(`  💡 ${ex}`);
    });

    if (keyTerms.length > 0) {
      lines.push(isContentAr ? '\nأهم المصطلحات والقوانين:' : '\nKey Terms & Laws:');
      keyTerms.forEach((t) => {
        const showEnBadge = isMix && t.termEn && t.termEn.toLowerCase() !== String(t.termAr || '').toLowerCase();
        const term = useArContentField
          ? (showEnBadge ? `${t.termAr} (${t.termEn})` : t.termAr || t.termEn)
          : t.termEn || t.termAr;
        const meaning = useArContentField ? t.meaningAr || t.meaningEn : t.meaningEn || t.meaningAr;
        lines.push(`  - ${term}: ${meaning}`);
      });
    }

    if (examTips.length > 0) {
      lines.push(isContentAr ? '\nنقاط هامة للامتحان:' : '\nExam Tips:');
      examTips.forEach((tip) => lines.push(`  ★ ${tip}`));
    }

    const takeaway = useArContentField
      ? explanation.takeawaySummaryAr || explanation.takeawaySummaryEn
      : explanation.takeawaySummaryEn || explanation.takeawaySummaryAr;
    if (takeaway) {
      lines.push(`\n${isContentAr ? 'الخلاصة:' : 'Summary:'} ${takeaway}`);
    }

    navigator.clipboard?.writeText(lines.join('\n').trim());
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const renderModeSwitcher = (currentMode, interactive) => {
    if (!interactive) {
      const activeMeta = EXPLANATION_MODES.find((m) => m.id === currentMode) || EXPLANATION_MODES[1];
      return (
        <span
          title={uiIsAr ? activeMeta.hintAr : activeMeta.hintEn}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '4px 10px',
            borderRadius: '999px',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-secondary)',
            fontSize: '11.5px',
            fontWeight: '700',
            fontFamily: 'var(--font-arabic)',
          }}
        >
          <Languages size={12} color="var(--primary)" />
          <span>{uiIsAr ? activeMeta.labelAr : activeMeta.labelEn}</span>
        </span>
      );
    }

    return (
      <div
        role="group"
        aria-label={uiIsAr ? 'لغة الشرح' : 'Explanation Language Mode'}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          padding: '3px',
          borderRadius: '11px',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          flexWrap: 'wrap',
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            paddingInline: '6px',
            color: 'var(--text-secondary)',
          }}
          title={uiIsAr ? 'اختر لغة الشرح' : 'Choose explanation language'}
        >
          <Languages size={13} />
        </span>
        {EXPLANATION_MODES.map((m) => {
          const isSelected = currentMode === m.id;
          const isLoadingThis = isGenerating && pendingMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              disabled={isGenerating}
              title={uiIsAr ? m.hintAr : m.hintEn}
              onClick={() => handleSelectMode(m.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 10px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: isSelected ? 'var(--primary)' : 'transparent',
                color: isSelected ? '#FFFFFF' : 'var(--text-secondary)',
                fontSize: '11.5px',
                fontWeight: isSelected ? '800' : '700',
                cursor: isGenerating ? 'wait' : isSelected ? 'default' : 'pointer',
                fontFamily: m.id === 'en' ? 'var(--font-sans, system-ui, sans-serif)' : 'var(--font-arabic)',
                transition: 'all 0.15s ease',
              }}
            >
              {isLoadingThis && <Loader2 size={11} className="lw-spin spin" />}
              <span>{uiIsAr ? m.labelAr : m.labelEn}</span>
            </button>
          );
        })}
      </div>
    );
  };

  if (!hasContent) {
    return (
      <div
        style={{
          padding: '32px 22px',
          borderRadius: '16px',
          backgroundColor: 'var(--bg-subtle)',
          border: '1px dashed var(--border-medium)',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '14px',
            backgroundColor: 'var(--primary-surface)',
            color: 'var(--primary)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '12px',
          }}
        >
          <BookOpen size={24} />
        </div>
        <h4
          style={{
            margin: '0 0 6px 0',
            fontSize: '15px',
            fontWeight: '800',
            color: 'var(--text-primary)',
            fontFamily: 'var(--font-arabic)',
          }}
        >
          {uiIsAr ? 'الشرح الذكي للحصة لم يُولَّد بعد' : 'AI Tutor Explanation Not Generated Yet'}
        </h4>
        <p
          style={{
            margin: '0 auto 14px auto',
            maxWidth: '480px',
            fontSize: '13px',
            lineHeight: 1.65,
            color: 'var(--text-secondary)',
            fontFamily: 'var(--font-arabic)',
          }}
        >
          {uiIsAr
            ? 'اختر لغة الشرح المطلوبة (عربي بالكامل، ميكس كما بالمصدر بدون ترجمة الإنجليزي، أو إنجليزي بالكامل) وسيقوم محرك متفوق بشرح الحصة محور بمحور.'
            : 'Choose your preferred explanation mode (Pure Arabic, Authentic Source Mix, or Pure English) and Motafawweq AI will teach the lecture section by section.'}
        </p>

        {onGenerateExplanation && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
            {renderModeSwitcher(draftMode, true)}
            <button
              type="button"
              disabled={isGenerating || !canGenerate}
              onClick={() => {
                setPendingMode(draftMode);
                onGenerateExplanation(draftMode);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 20px',
                borderRadius: '12px',
                border: 'none',
                backgroundColor: 'var(--primary)',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: '800',
                cursor: isGenerating || !canGenerate ? 'not-allowed' : 'pointer',
                opacity: isGenerating || !canGenerate ? 0.65 : 1,
                fontFamily: 'var(--font-arabic)',
                boxShadow: '0 4px 14px rgba(21, 136, 199, 0.28)',
              }}
            >
              {isGenerating ? <Loader2 size={15} className="lw-spin spin" /> : <Sparkles size={15} />}
              <span>
                {isGenerating
                  ? uiIsAr
                    ? 'جاري تجهيز الشرح الذكي...'
                    : 'Generating AI Explanation...'
                  : uiIsAr
                    ? 'توليد الشرح الذكي الآن'
                    : 'Generate AI Explanation'}
              </span>
            </button>
          </div>
        )}
      </div>
    );
  }

  const overviewText = useArContentField
    ? explanation.overviewAr || explanation.overviewEn
    : explanation.overviewEn || explanation.overviewAr;
  const takeawayText = useArContentField
    ? explanation.takeawaySummaryAr || explanation.takeawaySummaryEn
    : explanation.takeawaySummaryEn || explanation.takeawaySummaryAr;

  return (
    <div dir={contentDir} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Hero Overview Card */}
      <div
        style={{
          padding: '18px 20px',
          borderRadius: '16px',
          background:
            'linear-gradient(135deg, var(--primary-surface) 0%, rgba(16, 185, 129, 0.08) 100%)',
          border: '1px solid rgba(21, 136, 199, 0.24)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
            marginBottom: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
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
              <BookOpen size={17} />
            </div>
            <div>
              <h4
                style={{
                  margin: 0,
                  fontSize: '14.5px',
                  fontWeight: '800',
                  color: 'var(--text-primary)',
                  fontFamily: contentFont,
                }}
              >
                {isContentAr ? 'الشرح الذكي الكامل للحصة (بأسلوب المعلم الخصوصي)' : 'Complete AI Private-Tutor Explanation'}
              </h4>
              <div
                style={{
                  fontSize: '11.5px',
                  color: 'var(--text-secondary)',
                  fontFamily: contentFont,
                }}
              >
                {isContentAr
                  ? `${sections.length} محاور شرح مفصلة • اضغط على أي توقيت للانتقال مباشرة في الشرح`
                  : `${sections.length} detailed study sections • Click any timestamp to jump in media`}
              </div>
            </div>
          </div>

          <div dir={uiIsAr ? 'rtl' : 'ltr'} style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {renderModeSwitcher(activeMode, Boolean(onGenerateExplanation && canGenerate))}

            <button
              type="button"
              onClick={handleCopyExplanation}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '9px',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontSize: '12px',
                fontWeight: '700',
                cursor: 'pointer',
                fontFamily: 'var(--font-arabic)',
              }}
            >
              {copied ? <Check size={13} color="#10B981" /> : <Copy size={13} />}
              <span>{copied ? (uiIsAr ? 'تم نسخ الشرح' : 'Copied') : uiIsAr ? 'نسخ الشرح' : 'Copy'}</span>
            </button>

            {onGenerateExplanation && canGenerate && (
              <button
                type="button"
                disabled={isGenerating}
                onClick={() => {
                  setPendingMode(activeMode);
                  onGenerateExplanation(activeMode);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '9px',
                  border: '1px solid rgba(21, 136, 199, 0.35)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--primary)',
                  fontSize: '12px',
                  fontWeight: '700',
                  cursor: isGenerating ? 'wait' : 'pointer',
                  fontFamily: 'var(--font-arabic)',
                }}
              >
                {isGenerating ? <Loader2 size={13} className="lw-spin spin" /> : <RefreshCw size={13} />}
                <span>
                  {isGenerating
                    ? uiIsAr
                      ? 'جاري التحديث...'
                      : 'Refreshing...'
                    : uiIsAr
                      ? 'تحديث الشرح'
                      : 'Refresh'}
                </span>
              </button>
            )}
          </div>
        </div>

        {overviewText && (
          <p
            dir={contentDir}
            style={{
              margin: 0,
              fontSize: '13.8px',
              lineHeight: 1.75,
              color: 'var(--text-primary)',
              fontWeight: '600',
              fontFamily: contentFont,
            }}
          >
            {overviewText}
          </p>
        )}
      </div>

      {/* Detailed Teaching Sections */}
      {sections.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {sections.map((sec, idx) => {
            const title = useArContentField ? sec.titleAr || sec.titleEn : sec.titleEn || sec.titleAr;
            const body = useArContentField ? sec.explanationAr || sec.explanationEn : sec.explanationEn || sec.explanationAr;
            const keyPoints = useArContentField
              ? Array.isArray(sec.keyPointsAr) && sec.keyPointsAr.length > 0
                ? sec.keyPointsAr
                : Array.isArray(sec.keyPointsEn)
                  ? sec.keyPointsEn
                  : []
              : Array.isArray(sec.keyPointsEn) && sec.keyPointsEn.length > 0
                ? sec.keyPointsEn
                : Array.isArray(sec.keyPointsAr)
                  ? sec.keyPointsAr
                  : [];
            const example = useArContentField
              ? sec.exampleOrAnalogyAr || sec.exampleOrAnalogyEn
              : sec.exampleOrAnalogyEn || sec.exampleOrAnalogyAr;

            return (
              <div
                key={sec.id || `exp-sec-${idx}`}
                style={{
                  padding: '16px 18px',
                  borderRadius: '14px',
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  boxShadow: 'var(--shadow-xs)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    flexWrap: 'wrap',
                    marginBottom: '10px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <span
                      style={{
                        width: '26px',
                        height: '26px',
                        borderRadius: '8px',
                        backgroundColor: 'var(--primary)',
                        color: '#FFFFFF',
                        fontSize: '12px',
                        fontWeight: '800',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {idx + 1}
                    </span>
                    <h5
                      dir={contentDir}
                      style={{
                        margin: 0,
                        fontSize: '14.5px',
                        fontWeight: '800',
                        color: 'var(--text-primary)',
                        fontFamily: contentFont,
                      }}
                    >
                      {title}
                    </h5>
                  </div>

                  {sec.timestamp && onJumpToTime && (
                    <button
                      type="button"
                      onClick={() => onJumpToTime(Number(sec.startSeconds || 0))}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '4px 10px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: 'var(--primary-surface)',
                        color: 'var(--primary)',
                        fontSize: '11.5px',
                        fontWeight: '800',
                        fontFamily: 'var(--font-mono)',
                        cursor: 'pointer',
                        flexShrink: 0,
                      }}
                    >
                      <Play size={10} fill="currentColor" />
                      <span>{sec.timestamp}</span>
                    </button>
                  )}
                </div>

                <p
                  dir={contentDir}
                  style={{
                    margin: '0 0 12px 0',
                    fontSize: '13.8px',
                    lineHeight: 1.85,
                    color: 'var(--text-primary)',
                    fontFamily: contentFont,
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {body}
                </p>

                {keyPoints.length > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                      marginBottom: example ? '12px' : 0,
                      padding: '10px 12px',
                      borderRadius: '10px',
                      backgroundColor: 'var(--bg-subtle)',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '11.5px',
                        fontWeight: '800',
                        color: 'var(--text-secondary)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        marginBottom: '2px',
                        fontFamily: contentFont,
                      }}
                    >
                      <Layers size={12} color="var(--primary)" />
                      <span>{isContentAr ? 'أهم النقاط الأساسية:' : 'Key Points:'}</span>
                    </div>
                    {keyPoints.map((pt, pIdx) => (
                      <div
                        key={pIdx}
                        dir={contentDir}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '8px',
                          fontSize: '13px',
                          lineHeight: 1.65,
                          color: 'var(--text-primary)',
                          fontFamily: contentFont,
                        }}
                      >
                        <CheckCircle2
                          size={14}
                          color="#10B981"
                          style={{ marginTop: '4px', flexShrink: 0 }}
                        />
                        <span>{pt}</span>
                      </div>
                    ))}
                  </div>
                )}

                {example && (
                  <div
                    dir={contentDir}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '9px',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      backgroundColor: 'rgba(245, 158, 11, 0.09)',
                      border: '1px solid rgba(245, 158, 11, 0.25)',
                      fontSize: '13px',
                      lineHeight: 1.7,
                      color: 'var(--text-primary)',
                      fontFamily: contentFont,
                    }}
                  >
                    <Lightbulb
                      size={16}
                      color="#D97706"
                      style={{ marginTop: '3px', flexShrink: 0 }}
                    />
                    <div>
                      <strong style={{ color: '#B45309', marginInlineEnd: '6px' }}>
                        {isContentAr ? 'مثال / توضيح:' : 'Example / Note:'}
                      </strong>
                      <span>{example}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Key Terms & Laws Glossary */}
      {keyTerms.length > 0 && (
        <div
          style={{
            padding: '16px 18px',
            borderRadius: '14px',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '12px',
              fontSize: '14px',
              fontWeight: '800',
              color: 'var(--text-primary)',
              fontFamily: contentFont,
            }}
          >
            <Bookmark size={16} color="var(--primary)" />
            <span>{isContentAr ? 'أهم المصطلحات والقوانين في الحصة' : 'Key Terms & Laws Glossary'}</span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
              gap: '10px',
            }}
          >
            {keyTerms.map((term, idx) => {
              const showEnBadge =
                isMix &&
                term.termEn &&
                term.termEn.toLowerCase() !== String(term.termAr || '').toLowerCase();

              return (
                <div
                  key={idx}
                  style={{
                    padding: '11px 13px',
                    borderRadius: '11px',
                    backgroundColor: 'var(--bg-subtle)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div
                    dir={contentDir}
                    style={{
                      fontSize: '13px',
                      fontWeight: '800',
                      color: 'var(--primary)',
                      marginBottom: '4px',
                      fontFamily: contentFont,
                    }}
                  >
                    {useArContentField ? term.termAr || term.termEn : term.termEn || term.termAr}
                    {showEnBadge && (
                      <span
                        dir="ltr"
                        style={{
                          display: 'inline-block',
                          marginInlineStart: '6px',
                          fontSize: '11.5px',
                          fontWeight: '700',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        ({term.termEn})
                      </span>
                    )}
                  </div>
                  <div
                    dir={contentDir}
                    style={{
                      fontSize: '12.5px',
                      lineHeight: 1.6,
                      color: 'var(--text-primary)',
                      fontFamily: contentFont,
                    }}
                  >
                    {useArContentField ? term.meaningAr || term.meaningEn : term.meaningEn || term.meaningAr}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Exam Tips & Quick Takeaway */}
      {(examTips.length > 0 || takeawayText) && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '12px',
          }}
        >
          {examTips.length > 0 && (
            <div
              style={{
                padding: '15px 17px',
                borderRadius: '14px',
                backgroundColor: 'rgba(124, 58, 237, 0.06)',
                border: '1px solid rgba(124, 58, 237, 0.2)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  marginBottom: '9px',
                  fontSize: '13.5px',
                  fontWeight: '800',
                  color: '#6D28D9',
                  fontFamily: contentFont,
                }}
              >
                <Award size={16} />
                <span>{isContentAr ? 'نقاط هامة للامتحان' : 'Important Exam Tips'}</span>
              </div>
              <ul
                style={{
                  margin: 0,
                  paddingInlineStart: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  fontSize: '12.8px',
                  lineHeight: 1.65,
                  color: 'var(--text-primary)',
                  fontFamily: contentFont,
                }}
              >
                {examTips.map((tip, idx) => (
                  <li key={idx} dir={contentDir}>
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {takeawayText && (
            <div
              style={{
                padding: '15px 17px',
                borderRadius: '14px',
                backgroundColor: 'rgba(16, 185, 129, 0.07)',
                border: '1px solid rgba(16, 185, 129, 0.22)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  marginBottom: '8px',
                  fontSize: '13.5px',
                  fontWeight: '800',
                  color: '#047857',
                  fontFamily: contentFont,
                }}
              >
                <Sparkles size={15} />
                <span>{isContentAr ? 'الخلاصة للمراجعة السريعة' : 'Quick Revision Takeaway'}</span>
              </div>
              <p
                dir={contentDir}
                style={{
                  margin: 0,
                  fontSize: '13px',
                  lineHeight: 1.75,
                  color: 'var(--text-primary)',
                  fontFamily: contentFont,
                }}
              >
                {takeawayText}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
