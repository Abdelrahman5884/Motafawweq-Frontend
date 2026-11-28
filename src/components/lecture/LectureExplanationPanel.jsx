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
} from 'lucide-react';

/**
 * Shared Bilingual AI Private-Tutor Lecture Explanation Panel.
 * Renders section-by-section detailed explanations with clickable timestamps,
 * key takeaways, illustrative examples/analogies, key terms glossary, and exam tips.
 */
export const LectureExplanationPanel = ({
  explanation = null,
  lang = 'ar',
  onJumpToTime = null,
  onGenerateExplanation = null,
  isGenerating = false,
  canGenerate = false,
}) => {
  const isAr = lang === 'ar';
  const [copied, setCopied] = useState(false);

  const hasContent =
    explanation &&
    (Boolean(explanation.overviewAr || explanation.overviewEn) ||
      (Array.isArray(explanation.sections) && explanation.sections.length > 0));

  const sections = Array.isArray(explanation?.sections) ? explanation.sections : [];
  const keyTerms = Array.isArray(explanation?.keyTerms) ? explanation.keyTerms : [];
  const examTips = isAr
    ? Array.isArray(explanation?.examTipsAr)
      ? explanation.examTipsAr
      : []
    : Array.isArray(explanation?.examTipsEn) && explanation.examTipsEn.length > 0
      ? explanation.examTipsEn
      : Array.isArray(explanation?.examTipsAr)
        ? explanation.examTipsAr
        : [];

  const handleCopyExplanation = () => {
    if (!hasContent) return;
    const lines = [];
    const overview = isAr ? explanation.overviewAr : explanation.overviewEn || explanation.overviewAr;
    if (overview) lines.push(overview);

    sections.forEach((sec, i) => {
      const title = isAr ? sec.titleAr : sec.titleEn || sec.titleAr;
      const body = isAr ? sec.explanationAr : sec.explanationEn || sec.explanationAr;
      lines.push(`\n${i + 1}. ${title} [${sec.timestamp || '00:00'}]\n${body}`);
      const pts = isAr ? sec.keyPointsAr : sec.keyPointsEn || sec.keyPointsAr;
      if (Array.isArray(pts) && pts.length > 0) {
        pts.forEach((p) => lines.push(`  • ${p}`));
      }
      const ex = isAr ? sec.exampleOrAnalogyAr : sec.exampleOrAnalogyEn || sec.exampleOrAnalogyAr;
      if (ex) lines.push(`  💡 ${ex}`);
    });

    if (keyTerms.length > 0) {
      lines.push(isAr ? '\nأهم المصطلحات والقوانين:' : '\nKey Terms & Laws:');
      keyTerms.forEach((t) => {
        const term = isAr
          ? t.termEn
            ? `${t.termAr} (${t.termEn})`
            : t.termAr
          : t.termEn || t.termAr;
        const meaning = isAr ? t.meaningAr : t.meaningEn || t.meaningAr;
        lines.push(`  - ${term}: ${meaning}`);
      });
    }

    if (examTips.length > 0) {
      lines.push(isAr ? '\nنقاط هامة للامتحان:' : '\nExam Tips:');
      examTips.forEach((tip) => lines.push(`  ★ ${tip}`));
    }

    const takeaway = isAr
      ? explanation.takeawaySummaryAr
      : explanation.takeawaySummaryEn || explanation.takeawaySummaryAr;
    if (takeaway) {
      lines.push(`\n${isAr ? 'الخلاصة:' : 'Summary:'} ${takeaway}`);
    }

    navigator.clipboard?.writeText(lines.join('\n').trim());
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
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
          {isAr ? 'الشرح الذكي للحصة لم يُولَّد بعد' : 'AI Tutor Explanation Not Generated Yet'}
        </h4>
        <p
          style={{
            margin: '0 auto 16px auto',
            maxWidth: '480px',
            fontSize: '13px',
            lineHeight: 1.65,
            color: 'var(--text-secondary)',
            fontFamily: 'var(--font-arabic)',
          }}
        >
          {isAr
            ? 'يقوم محرك متفوق الذكي (Google Gemini NotebookLM) بتصحيح أخطاء التفريغ العربي وشرح الحصة بالكامل للطالب محور بمحور مع الأمثلة والمصطلحات ونقاط الامتحان.'
            : 'Motafawweq AI (Google Gemini NotebookLM Engine) proofreads the Arabic transcript and writes a complete, section-by-section explanation with examples, key terms, and exam tips.'}
        </p>

        {onGenerateExplanation && (
          <button
            type="button"
            disabled={isGenerating || !canGenerate}
            onClick={onGenerateExplanation}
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
                ? isAr
                  ? 'جاري تصحيح النص وكتابة الشرح الذكي...'
                  : 'Proofreading & Generating Explanation...'
                : isAr
                  ? 'توليد الشرح الذكي وتصحيح النص الآن'
                  : 'Generate AI Explanation & Proofread'}
            </span>
          </button>
        )}
      </div>
    );
  }

  const overviewText = isAr ? explanation.overviewAr : explanation.overviewEn || explanation.overviewAr;
  const takeawayText = isAr
    ? explanation.takeawaySummaryAr
    : explanation.takeawaySummaryEn || explanation.takeawaySummaryAr;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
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
            marginBottom: '10px',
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
                  fontFamily: 'var(--font-arabic)',
                }}
              >
                {isAr ? 'الشرح الذكي الكامل للحصة (بأسلوب المعلم الخصوصي)' : 'Complete AI Private-Tutor Explanation'}
              </h4>
              <div
                style={{
                  fontSize: '11.5px',
                  color: 'var(--text-secondary)',
                  fontFamily: 'var(--font-arabic)',
                }}
              >
                {isAr
                  ? `${sections.length} محاور شرح مفصلة • اضغط على أي توقيت للانتقال مباشرة في الشرح`
                  : `${sections.length} detailed study sections • Click any timestamp to jump in media`}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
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
              <span>{copied ? (isAr ? 'تم نسخ الشرح' : 'Copied') : isAr ? 'نسخ الشرح' : 'Copy'}</span>
            </button>

            {onGenerateExplanation && canGenerate && (
              <button
                type="button"
                disabled={isGenerating}
                onClick={onGenerateExplanation}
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
                    ? isAr
                      ? 'جاري التحديث...'
                      : 'Refreshing...'
                    : isAr
                      ? 'تحديث الشرح وتصحيح النص'
                      : 'Refresh Explanation'}
                </span>
              </button>
            )}
          </div>
        </div>

        {overviewText && (
          <p
            dir="auto"
            style={{
              margin: 0,
              fontSize: '13.8px',
              lineHeight: 1.75,
              color: 'var(--text-primary)',
              fontWeight: '600',
              fontFamily: 'var(--font-arabic)',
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
            const title = isAr ? sec.titleAr : sec.titleEn || sec.titleAr;
            const body = isAr ? sec.explanationAr : sec.explanationEn || sec.explanationAr;
            const keyPoints = isAr
              ? Array.isArray(sec.keyPointsAr)
                ? sec.keyPointsAr
                : []
              : Array.isArray(sec.keyPointsEn) && sec.keyPointsEn.length > 0
                ? sec.keyPointsEn
                : Array.isArray(sec.keyPointsAr)
                  ? sec.keyPointsAr
                  : [];
            const example = isAr
              ? sec.exampleOrAnalogyAr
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
                      dir="auto"
                      style={{
                        margin: 0,
                        fontSize: '14.5px',
                        fontWeight: '800',
                        color: 'var(--text-primary)',
                        fontFamily: 'var(--font-arabic)',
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
                  dir="auto"
                  style={{
                    margin: '0 0 12px 0',
                    fontSize: '13.8px',
                    lineHeight: 1.85,
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-arabic)',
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
                        fontFamily: 'var(--font-arabic)',
                      }}
                    >
                      <Layers size={12} color="var(--primary)" />
                      <span>{isAr ? 'أهم النقاط الأساسية:' : 'Key Points:'}</span>
                    </div>
                    {keyPoints.map((pt, pIdx) => (
                      <div
                        key={pIdx}
                        dir="auto"
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '8px',
                          fontSize: '13px',
                          lineHeight: 1.65,
                          color: 'var(--text-primary)',
                          fontFamily: 'var(--font-arabic)',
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
                    dir="auto"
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
                      fontFamily: 'var(--font-arabic)',
                    }}
                  >
                    <Lightbulb
                      size={16}
                      color="#D97706"
                      style={{ marginTop: '3px', flexShrink: 0 }}
                    />
                    <div>
                      <strong style={{ color: '#B45309', marginInlineEnd: '6px' }}>
                        {isAr ? 'مثال / توضيح:' : 'Example / Note:'}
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
              fontFamily: 'var(--font-arabic)',
            }}
          >
            <Bookmark size={16} color="var(--primary)" />
            <span>{isAr ? 'أهم المصطلحات والقوانين في الحصة' : 'Key Terms & Laws Glossary'}</span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
              gap: '10px',
            }}
          >
            {keyTerms.map((term, idx) => (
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
                  dir="auto"
                  style={{
                    fontSize: '13px',
                    fontWeight: '800',
                    color: 'var(--primary)',
                    marginBottom: '4px',
                    fontFamily: 'var(--font-arabic)',
                  }}
                >
                  {isAr ? term.termAr : term.termEn || term.termAr}
                  {isAr && term.termEn && term.termEn !== term.termAr && (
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
                  dir="auto"
                  style={{
                    fontSize: '12.5px',
                    lineHeight: 1.6,
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-arabic)',
                  }}
                >
                  {isAr ? term.meaningAr : term.meaningEn || term.meaningAr}
                </div>
              </div>
            ))}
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
                  fontFamily: 'var(--font-arabic)',
                }}
              >
                <Award size={16} />
                <span>{isAr ? 'نقاط هامة للامتحان' : 'Important Exam Tips'}</span>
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
                  fontFamily: 'var(--font-arabic)',
                }}
              >
                {examTips.map((tip, idx) => (
                  <li key={idx} dir="auto">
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
                  fontFamily: 'var(--font-arabic)',
                }}
              >
                <Sparkles size={15} />
                <span>{isAr ? 'الخلاصة للمراجعة السريعة' : 'Quick Revision Takeaway'}</span>
              </div>
              <p
                dir="auto"
                style={{
                  margin: 0,
                  fontSize: '13px',
                  lineHeight: 1.75,
                  color: 'var(--text-primary)',
                  fontFamily: 'var(--font-arabic)',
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
