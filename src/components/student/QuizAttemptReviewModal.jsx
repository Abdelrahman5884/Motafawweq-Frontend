import React from 'react';
import { X, CheckCircle2, XCircle, HelpCircle, Award } from 'lucide-react';

export const QuizAttemptReviewModal = ({ attempt, onClose, lang = 'ar' }) => {
  const isAr = lang === 'ar';
  if (!attempt) return null;

  const questions = Array.isArray(attempt.questions) ? attempt.questions : [];
  const pct = Number(attempt.scorePercent || 0);
  const isHigh = pct >= 85;
  const isPassed = pct >= 60;
  const accentColor = isHigh ? '#059669' : isPassed ? '#0284C7' : '#D97706';

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: 'rgba(15, 23, 42, 0.62)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '680px',
          maxHeight: '86vh',
          backgroundColor: 'var(--bg-surface)',
          borderRadius: '20px',
          border: '1px solid var(--border-subtle)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          direction: isAr ? 'rtl' : 'ltr',
          fontFamily: isAr ? 'var(--font-arabic, sans-serif)' : 'inherit',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 22px',
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                backgroundColor: `${accentColor}18`,
                color: accentColor,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '15px',
                fontWeight: '900',
                flexShrink: 0,
              }}
            >
              {pct}%
            </div>
            <div style={{ minWidth: 0 }}>
              <h3
                style={{
                  fontSize: '15.5px',
                  fontWeight: '900',
                  color: 'var(--text-primary)',
                  margin: 0,
                  overflowWrap: 'anywhere',
                }}
              >
                {isAr ? 'مراجعة إجابات الكويز' : 'Quiz Attempt Review'}
                {attempt.title ? ` — ${attempt.title}` : ''}
              </h3>
              <div
                style={{
                  fontSize: '12px',
                  color: 'var(--text-secondary)',
                  fontWeight: '600',
                  marginTop: '2px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  flexWrap: 'wrap',
                }}
              >
                <span>
                  {isAr
                    ? `${attempt.correctCount || 0} من ${attempt.totalQuestions || questions.length} إجابات صحيحة`
                    : `${attempt.correctCount || 0} / ${attempt.totalQuestions || questions.length} correct`}
                </span>
                {attempt.dateStr && <span>• {attempt.dateStr}</span>}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '9px',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Questions List */}
        <div
          style={{
            padding: '18px 22px 22px',
            overflowY: 'auto',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          {questions.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '32px 16px',
                color: 'var(--text-secondary)',
                fontSize: '13px',
                fontWeight: '700',
              }}
            >
              <Award size={28} color="var(--primary)" style={{ opacity: 0.7, marginBottom: '8px' }} />
              <div>
                {isAr
                  ? 'تم تسجيل النتيجة بنجاح. تفاصيل الأسئلة متاحة للمحاولات الجديدة.'
                  : 'Result recorded. Detailed question review is available for new attempts.'}
              </div>
            </div>
          ) : (
            questions.map((q, idx) => {
              const selected = q.selectedIndex;
              const correct = q.correctIndex;
              const isRight = selected !== null && selected !== undefined && Number(selected) === Number(correct);
              const isUnanswered = selected === null || selected === undefined;
              const options = Array.isArray(q.optionsAr) ? q.optionsAr : [];

              return (
                <div
                  key={idx}
                  style={{
                    padding: '14px 16px',
                    borderRadius: '14px',
                    backgroundColor: 'var(--bg-subtle)',
                    border: `1.5px solid ${
                      isRight
                        ? 'rgba(5, 150, 105, 0.35)'
                        : isUnanswered
                          ? 'var(--border-subtle)'
                          : 'rgba(239, 68, 68, 0.32)'
                    }`,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '10px',
                      marginBottom: '10px',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '13.5px',
                        fontWeight: '800',
                        color: 'var(--text-primary)',
                        lineHeight: 1.5,
                        overflowWrap: 'anywhere',
                      }}
                    >
                      <span style={{ color: 'var(--primary)', marginInlineEnd: '6px' }}>{idx + 1}.</span>
                      {q.questionAr}
                    </div>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '11px',
                        fontWeight: '800',
                        padding: '3px 8px',
                        borderRadius: '8px',
                        flexShrink: 0,
                        backgroundColor: isRight
                          ? 'rgba(5, 150, 105, 0.12)'
                          : isUnanswered
                            ? 'var(--bg-surface)'
                            : 'rgba(239, 68, 68, 0.1)',
                        color: isRight ? '#059669' : isUnanswered ? 'var(--text-muted)' : '#DC2626',
                      }}
                    >
                      {isRight ? (
                        <>
                          <CheckCircle2 size={12} />
                          <span>{isAr ? 'إجابة صحيحة' : 'Correct'}</span>
                        </>
                      ) : isUnanswered ? (
                        <>
                          <HelpCircle size={12} />
                          <span>{isAr ? 'بدون إجابة' : 'Unanswered'}</span>
                        </>
                      ) : (
                        <>
                          <XCircle size={12} />
                          <span>{isAr ? 'إجابة خاطئة' : 'Wrong'}</span>
                        </>
                      )}
                    </span>
                  </div>

                  {/* Options */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {options.map((opt, optIdx) => {
                      const isCorrectOpt = Number(optIdx) === Number(correct);
                      const isSelectedOpt = !isUnanswered && Number(optIdx) === Number(selected);
                      let bg = 'var(--bg-surface)';
                      let border = 'var(--border-subtle)';
                      let color = 'var(--text-secondary)';

                      if (isCorrectOpt) {
                        bg = 'rgba(5, 150, 105, 0.1)';
                        border = 'rgba(5, 150, 105, 0.45)';
                        color = '#047857';
                      } else if (isSelectedOpt && !isCorrectOpt) {
                        bg = 'rgba(239, 68, 68, 0.09)';
                        border = 'rgba(239, 68, 68, 0.4)';
                        color = '#B91C1C';
                      }

                      return (
                        <div
                          key={optIdx}
                          style={{
                            padding: '8px 11px',
                            borderRadius: '9px',
                            backgroundColor: bg,
                            border: `1px solid ${border}`,
                            color,
                            fontSize: '12.5px',
                            fontWeight: isCorrectOpt || isSelectedOpt ? '800' : '600',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px',
                          }}
                        >
                          <span style={{ overflowWrap: 'anywhere' }}>{opt}</span>
                          {isCorrectOpt && (
                            <span style={{ fontSize: '10.5px', fontWeight: '800', flexShrink: 0 }}>
                              {isAr ? 'الإجابة الصحيحة' : 'Correct'}
                            </span>
                          )}
                          {isSelectedOpt && !isCorrectOpt && (
                            <span style={{ fontSize: '10.5px', fontWeight: '800', flexShrink: 0 }}>
                              {isAr ? 'إجابتك' : 'Your choice'}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {q.explanationAr && (
                    <div
                      style={{
                        marginTop: '10px',
                        padding: '9px 12px',
                        borderRadius: '9px',
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px dashed var(--border-subtle)',
                        fontSize: '12px',
                        color: 'var(--text-secondary)',
                        lineHeight: 1.55,
                      }}
                    >
                      <strong style={{ color: 'var(--text-primary)' }}>
                        {isAr ? 'التوضيح: ' : 'Explanation: '}
                      </strong>
                      {q.explanationAr}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
