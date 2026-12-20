import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Sparkles,
  RefreshCw,
  Loader2,
  Languages,
} from 'lucide-react';
import { LessonSlideDeck } from './LessonSlideDeck';
import { buildSlidesFromExplanation } from './markdownSlideParser';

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
 * Shared Lecture Explanation Presenter (Slide Deck + Continuous Sheet + 3-Mode Language Control).
 * Works seamlessly for both Ministry curriculum Markdown explanations and AI Tutor JSON explanations.
 */
export const LectureExplanationPanel = ({
  explanation = null,
  lang = 'ar',
  selectedLanguageMode = null,
  onJumpToTime = null,
  onGenerateExplanation = null,
  isGenerating = false,
  canGenerate = false,
  lessonTitle = '',
  unitTitle = '',
  branchTitle = '',
  teacherName = '',
  subjectTitle = '',
  deckKey = '',
}) => {
  const uiIsAr = lang === 'ar';
  const [copied, setCopied] = useState(false);
  const [draftMode, setDraftMode] = useState(() =>
    normalizeMode(selectedLanguageMode || explanation?.languageMode || 'mix')
  );
  const [pendingMode, setPendingMode] = useState(null);

  const hasContent =
    explanation &&
    (Boolean(explanation.rawMarkdown) ||
      Boolean(explanation.overviewAr || explanation.overviewEn) ||
      (Array.isArray(explanation.sections) && explanation.sections.length > 0));

  const serverMode = ['ar', 'mix', 'en'].includes(explanation?.languageMode)
    ? explanation.languageMode
    : null;
  const activeMode = serverMode || normalizeMode(selectedLanguageMode || draftMode);
  const isPureEn = activeMode === 'en';
  const isPureAr = activeMode === 'ar';
  const isMix = activeMode === 'mix';

  const isContentAr = isPureEn ? false : isPureAr ? true : uiIsAr;
  const useArContentField = !isPureEn;
  const contentDir = isPureEn ? 'ltr' : isPureAr ? 'rtl' : uiIsAr ? 'rtl' : 'ltr';
  const contentFont = isPureEn ? 'var(--font-latin, system-ui, sans-serif)' : 'var(--font-arabic)';

  const slides = useMemo(() => {
    if (!hasContent) return [];
    return buildSlidesFromExplanation(explanation, {
      useArContentField,
      isContentAr,
      isMix,
      lessonTitle,
      unitTitle,
      branchTitle,
      teacherName,
    });
  }, [
    hasContent,
    explanation,
    useArContentField,
    isContentAr,
    isMix,
    lessonTitle,
    unitTitle,
    branchTitle,
    teacherName,
  ]);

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
    if (explanation.rawMarkdown) {
      navigator.clipboard?.writeText(String(explanation.rawMarkdown).trim());
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
      return;
    }

    const lines = [];
    const overview = useArContentField
      ? explanation.overviewAr || explanation.overviewEn
      : explanation.overviewEn || explanation.overviewAr;
    if (overview) lines.push(overview);

    const sections = Array.isArray(explanation.sections) ? explanation.sections : [];
    sections.forEach((sec, i) => {
      const title = useArContentField ? sec.titleAr || sec.titleEn : sec.titleEn || sec.titleAr;
      const body = useArContentField ? sec.explanationAr || sec.explanationEn : sec.explanationEn || sec.explanationAr;
      lines.push(`\n${i + 1}. ${title}${sec.timestamp ? ` [${sec.timestamp}]` : ''}\n${body}`);
      const pts = useArContentField
        ? Array.isArray(sec.keyPointsAr) && sec.keyPointsAr.length > 0
          ? sec.keyPointsAr
          : sec.keyPointsEn
        : Array.isArray(sec.keyPointsEn) && sec.keyPointsEn.length > 0
          ? sec.keyPointsEn
          : sec.keyPointsAr;
      if (Array.isArray(pts) && pts.length > 0) {
        pts.forEach((p) => lines.push(`  • ${p}`));
      }
      const ex = useArContentField
        ? sec.exampleOrAnalogyAr || sec.exampleOrAnalogyEn
        : sec.exampleOrAnalogyEn || sec.exampleOrAnalogyAr;
      if (ex) lines.push(`  - ${ex}`);
    });

    const keyTerms = Array.isArray(explanation.keyTerms) ? explanation.keyTerms : [];
    if (keyTerms.length > 0) {
      lines.push(isContentAr ? '\nأهم المصطلحات والقوانين:' : '\nKey Terms & Laws:');
      keyTerms.forEach((t) => {
        const showEnBadge =
          isMix && t.termEn && t.termEn.toLowerCase() !== String(t.termAr || '').toLowerCase();
        const term = useArContentField
          ? showEnBadge
            ? `${t.termAr} (${t.termEn})`
            : t.termAr || t.termEn
          : t.termEn || t.termAr;
        const meaning = useArContentField ? t.meaningAr || t.meaningEn : t.meaningEn || t.meaningAr;
        lines.push(`  - ${term}: ${meaning}`);
      });
    }

    const examTips = useArContentField
      ? Array.isArray(explanation.examTipsAr) && explanation.examTipsAr.length > 0
        ? explanation.examTipsAr
        : explanation.examTipsEn || []
      : Array.isArray(explanation.examTipsEn) && explanation.examTipsEn.length > 0
        ? explanation.examTipsEn
        : explanation.examTipsAr || [];
    if (examTips.length > 0) {
      lines.push(isContentAr ? '\nنقاط هامة للامتحان:' : '\nExam Tips:');
      examTips.forEach((tip) => lines.push(`  - ${tip}`));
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
    if (!interactive) return null;

    return (
      <div
        role="group"
        aria-label={uiIsAr ? 'لغة الشرح' : 'Explanation Language Mode'}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          padding: '3px',
          borderRadius: '10px',
          backgroundColor: 'var(--bg-subtle)',
          flexWrap: 'wrap',
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            paddingInline: '5px',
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
                padding: '5px 9px',
                borderRadius: '7px',
                border: 'none',
                backgroundColor: isSelected ? 'var(--primary)' : 'transparent',
                color: isSelected ? 'var(--text-inverse)' : 'var(--text-secondary)',
                fontSize: '11.5px',
                fontWeight: isSelected ? '800' : '700',
                cursor: isGenerating ? 'wait' : isSelected ? 'default' : 'pointer',
                fontFamily: m.id === 'en' ? 'var(--font-latin, system-ui, sans-serif)' : 'var(--font-arabic)',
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

  if (!hasContent || slides.length === 0) {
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
            ? 'اختر لغة الشرح المطلوبة (عربي بالكامل، ميكس كما بالمصدر بدون ترجمة الإنجليزي، أو إنجليزي بالكامل) وسيقوم محرك متفوق بشرح الحصة شريحة تلو الأخرى.'
            : 'Choose your preferred explanation mode (Pure Arabic, Authentic Source Mix, or Pure English) and Motafawweq AI will build an interactive slide deck for the lesson.'}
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
                color: 'var(--text-inverse)',
                fontSize: '13px',
                fontWeight: '800',
                cursor: isGenerating || !canGenerate ? 'not-allowed' : 'pointer',
                opacity: isGenerating || !canGenerate ? 0.65 : 1,
                fontFamily: 'var(--font-arabic)',
              }}
            >
              {isGenerating ? <Loader2 size={15} className="lw-spin spin" /> : <Sparkles size={15} />}
              <span>
                {isGenerating
                  ? uiIsAr
                    ? 'جاري تجهيز شرائح الشرح...'
                    : 'Generating Slide Deck...'
                  : uiIsAr
                    ? 'توليد شرائح الشرح الذكي'
                    : 'Generate AI Slide Deck'}
              </span>
            </button>
          </div>
        )}
      </div>
    );
  }

  const toolbarExtras =
    onGenerateExplanation && canGenerate ? (
      <>
        {renderModeSwitcher(activeMode, true)}
        <button
          type="button"
          className="lsd-action-btn"
          disabled={isGenerating}
          onClick={() => {
            setPendingMode(activeMode);
            onGenerateExplanation(activeMode);
          }}
        >
          {isGenerating ? <Loader2 size={13} className="lw-spin spin" /> : <RefreshCw size={13} />}
          <span>
            {isGenerating
              ? uiIsAr
                ? 'تحديث...'
                : 'Refreshing...'
              : uiIsAr
                ? 'تحديث الشرح'
                : 'Refresh'}
          </span>
        </button>
      </>
    ) : null;

  return (
    <LessonSlideDeck
      slides={slides}
      lang={isContentAr ? 'ar' : 'en'}
      contentDir={contentDir}
      contentFont={contentFont}
      onJumpToTime={onJumpToTime}
      onCopyAll={handleCopyExplanation}
      copied={copied}
      toolbarExtras={toolbarExtras}
      subjectTitle={subjectTitle}
      deckKey={deckKey || lessonTitle || explanation.lessonTitleAr || ''}
    />
  );
};
