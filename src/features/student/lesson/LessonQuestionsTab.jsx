import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Star,
  HelpCircle,
  Play,
  RotateCcw,
  Award,
  BookOpen,
  Eye,
  ClipboardCheck,
  Landmark,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { QuizAttemptReviewModal } from '../../../components/student/QuizAttemptReviewModal';

export const LessonQuestionsTab = ({
  lessonId = '',
  lessonTitleAr = '',
  hasTranscript = false,
  ministryExam = null,
  courseExamCode = null,
  questions = [],
  savedQ = {},
  handleSaveQuestionClick,
  revealedA = {},
  setRevealedA,
  lang = 'ar',
}) => {
  const navigate = useNavigate();
  const isAr = lang === 'ar';
  const { currentUser } = useAuth();
  const userScope = currentUser?.id ? String(currentUser.id) : 'guest';
  const [reviewAttempt, setReviewAttempt] = useState(null);

  // Read previous interactive quiz attempts saved for this lesson
  const lessonQuizHistory = useMemo(() => {
    if (!lessonId) return [];
    try {
      const key = `mtfq_quiz_results_${userScope}_${lessonId}`;
      const saved = localStorage.getItem(key);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [lessonId, userScope]);

  return (
    <div className="lv-questions" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 0. Official Ministry Per-Lesson 30-Question Exam Card */}
      {ministryExam?.examCode && (
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(5, 150, 105, 0.1) 0%, rgba(21, 136, 199, 0.08) 100%)',
            border: '1.5px solid rgba(5, 150, 105, 0.35)',
            borderRadius: '16px',
            padding: '18px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px',
            boxShadow: 'var(--shadow-xs)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: '1 1 280px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '13px',
                background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                boxShadow: '0 4px 12px rgba(5, 150, 105, 0.28)',
              }}
            >
              <ClipboardCheck size={22} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '15px', fontWeight: '900', color: 'var(--text-primary)' }}>
                  {isAr
                    ? `امتحان الحصة الرسمي (${ministryExam.questionsCount || 30} سؤالاً)`
                    : `Official Lesson Exam (${ministryExam.questionsCount || 30} Questions)`}
                </span>
                {ministryExam.bestPercentage !== null && ministryExam.bestPercentage !== undefined && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '2px 9px',
                      borderRadius: '999px',
                      backgroundColor: '#059669',
                      color: '#FFFFFF',
                      fontSize: '11.5px',
                      fontWeight: '800',
                    }}
                  >
                    <Award size={12} />
                    {isAr
                      ? `أعلى درجة: ${Math.round(ministryExam.bestPercentage)}%`
                      : `Best: ${Math.round(ministryExam.bestPercentage)}%`}
                  </span>
                )}
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: 1.55 }}>
                {isAr
                  ? `امتحان شامل على «${lessonTitleAr}» بنظام البابل شيت (${ministryExam.questionsCount || 30} سؤال اختيار من متعدد وصح وخطأ • المدة ${ministryExam.durationMinutes || 30} دقيقة) مع تصحيح تلقائي فوري وشرح تفصيلي لكل إجابة.`
                  : `Complete ${ministryExam.questionsCount || 30}-question timed exam on "${lessonTitleAr}" with instant auto-grading and explanations.`}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', flex: '1 1 220px' }}>
            <button
              type="button"
              onClick={() =>
                navigate(`/student/exam?source=ministry&examCode=${encodeURIComponent(ministryExam.examCode)}`)
              }
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                minHeight: '44px',
                flex: '1 1 180px',
                padding: '11px 18px',
                borderRadius: '11px',
                background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                color: '#FFFFFF',
                border: 'none',
                fontSize: '13px',
                fontWeight: '900',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                boxShadow: '0 4px 12px rgba(5, 150, 105, 0.28)',
              }}
            >
              <Play size={14} fill="currentColor" />
              <span>
                {ministryExam.bestPercentage !== null && ministryExam.bestPercentage !== undefined
                  ? isAr
                    ? 'إعادة امتحان الحصة أو مراجعة النتيجة'
                    : 'Retake or Review Exam'
                  : isAr
                    ? `ابدأ امتحان الحصة (${ministryExam.questionsCount || 30} سؤال)`
                    : `Start Lesson Exam (${ministryExam.questionsCount || 30} Qs)`}
              </span>
            </button>

            {courseExamCode && courseExamCode !== ministryExam.examCode && (
              <button
                type="button"
                onClick={() =>
                  navigate(`/student/exam?source=ministry&examCode=${encodeURIComponent(courseExamCode)}`)
                }
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                  minHeight: '44px',
                  flex: '1 1 160px',
                  padding: '10px 14px',
                  borderRadius: '11px',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '12.5px',
                  fontWeight: '800',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <Landmark size={13} color="#059669" />
                <span>{isAr ? 'الاختبار الشامل للمادة' : 'Comprehensive Exam'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 1. Instant Practice Quiz from this lesson */}
      {lessonId && hasTranscript && (
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.08) 0%, rgba(99, 102, 241, 0.07) 100%)',
            border: '1.5px solid rgba(2, 132, 199, 0.28)',
            borderRadius: '16px',
            padding: '16px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px',
            boxShadow: 'var(--shadow-xs)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: '1 1 280px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '12px',
                backgroundColor: 'var(--primary)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                boxShadow: '0 4px 12px rgba(2, 132, 199, 0.25)',
              }}
            >
              <BookOpen size={20} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '14px', fontWeight: '900', color: 'var(--text-primary)' }}>
                {isAr ? 'كويز تقييمي تفاعلي للحصة' : 'Interactive Lesson Assessment Quiz'}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px', lineHeight: 1.45 }}>
                {isAr
                  ? `أسئلة تدريبية سريعة مبنية مباشرة على محاور شرح «${lessonTitleAr || 'هذه الحصة'}» لاختبار مدى استيعابك وتثبيت المعلومة مع التفسير النموذجي.`
                  : `Quick practice questions based on "${lessonTitleAr || 'this lesson'}" to evaluate comprehension with detailed model answers.`}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/student/quiz?lesson=${encodeURIComponent(lessonId)}&autostart=1`)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '10px 18px',
              borderRadius: '11px',
              backgroundColor: 'var(--primary)',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '13px',
              fontWeight: '800',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              boxShadow: '0 4px 12px rgba(2, 132, 199, 0.22)',
            }}
          >
            <Play size={14} fill="currentColor" />
            <span>{isAr ? 'بدء كويز تدريبي فوري' : 'Start Practice Quiz'}</span>
          </button>
        </div>
      )}

      {/* 2. Previous Quiz Attempts in this lesson (with Review modal) */}
      {lessonQuizHistory.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              fontSize: '13px',
              fontWeight: '900',
              color: 'var(--text-primary)',
            }}
          >
            <Award size={16} color="var(--primary)" />
            <span>
              {isAr
                ? `سجل نتائج كويزاتك في هذه الحصة (${lessonQuizHistory.length})`
                : `Previous Quiz Results for this Lesson (${lessonQuizHistory.length})`}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {lessonQuizHistory.map((att, idx) => {
              const pct = Number(att.scorePercent || 0);
              const isHigh = pct >= 85;
              const isPassed = pct >= 60;
              const badgeColor = isHigh ? '#059669' : isPassed ? '#0284C7' : '#D97706';
              const badgeBg = isHigh
                ? 'rgba(5, 150, 105, 0.1)'
                : isPassed
                  ? 'rgba(2, 132, 199, 0.1)'
                  : 'rgba(217, 119, 6, 0.1)';

              return (
                <div
                  key={att.id || idx}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '12px',
                    padding: '11px 15px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: '8px',
                        backgroundColor: badgeBg,
                        color: badgeColor,
                        fontSize: '13px',
                        fontWeight: '900',
                        fontFamily: 'var(--font-heading)',
                      }}
                    >
                      {pct}%
                    </span>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-primary)' }}>
                        {isAr
                          ? `${att.correctCount || 0} من أصل ${att.totalQuestions || 5} إجابات صحيحة`
                          : `${att.correctCount || 0} / ${att.totalQuestions || 5} correct answers`}
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: '700',
                            color: badgeColor,
                            marginInlineStart: '8px',
                          }}
                        >
                          {isHigh
                            ? isAr ? '• أداء ممتاز' : '• Excellent'
                            : isPassed
                              ? isAr ? '• اجتياز جيد' : '• Passed'
                              : isAr ? '• يحتاج مراجعة' : '• Needs Revision'}
                        </span>
                      </div>
                      {att.dateStr && (
                        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                          {att.dateStr}
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => setReviewAttempt(att)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        border: '1px solid rgba(2, 132, 199, 0.28)',
                        backgroundColor: 'var(--primary-surface)',
                        color: 'var(--primary)',
                        fontSize: '11.5px',
                        fontWeight: '800',
                        cursor: 'pointer',
                      }}
                    >
                      <Eye size={12} />
                      <span>{isAr ? 'مراجعة الإجابات' : 'Review Answers'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate(`/student/quiz?lesson=${encodeURIComponent(lessonId)}&autostart=1`)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: 'var(--bg-subtle)',
                        color: 'var(--text-primary)',
                        fontSize: '11.5px',
                        fontWeight: '800',
                        cursor: 'pointer',
                      }}
                    >
                      <RotateCcw size={12} />
                      <span>{isAr ? 'إعادة المحاولة' : 'Retake'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Lesson Practice Questions (if available) */}
      {questions.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ fontSize: '13px', fontWeight: '900', color: 'var(--text-secondary)' }}>
            {isAr
              ? `أسئلة المراجعة والإجابات النموذجية (${questions.length}):`
              : `Review Questions & Model Answers (${questions.length}):`}
          </div>

          {questions.map((q, i) => (
            <div key={q.id} className="lv-q" style={{ animationDelay: `${Math.min(i, 8) * 0.05}s` }}>
              <div className="lv-q__head">
                <span
                  className={`lv-q__diff ${q.diff === 'صعب' ? 'hard' : q.diff === 'سهل' ? 'easy' : 'med'}`}
                >
                  {q.diff}
                </span>
                <span className="lv-q__src">{q.src}</span>
                <button
                  type="button"
                  className={`lv-q__save ${savedQ[q.id] ? 'on' : ''}`}
                  onClick={() => handleSaveQuestionClick(q)}
                  title={isAr ? 'حفظ السؤال للمراجعة' : 'Bookmark question'}
                  aria-label={isAr ? 'حفظ السؤال للمراجعة' : 'Bookmark question'}
                >
                  <Star size={14} fill={savedQ[q.id] ? 'currentColor' : 'transparent'} />
                </button>
              </div>

              <p
                className="lv-q__text"
                style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}
              >
                {q.q}
              </p>

              {Array.isArray(q.options) && q.options.length > 0 && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))',
                    gap: '6px',
                    marginBottom: '10px',
                  }}
                >
                  {q.options.map((opt, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '7px 10px',
                        borderRadius: '8px',
                        backgroundColor: 'var(--bg-subtle)',
                        border: '1px solid var(--border-subtle)',
                        fontSize: '12px',
                        color: 'var(--text-secondary)',
                        fontWeight: '600',
                      }}
                    >
                      {idx + 1}. {opt}
                    </div>
                  ))}
                </div>
              )}

              <div className="lv-q__reveal-action">
                <button
                  type="button"
                  className="lv-q__toggle-btn"
                  onClick={() => setRevealedA((p) => ({ ...p, [q.id]: !p[q.id] }))}
                >
                  {revealedA[q.id]
                    ? isAr
                      ? 'إخفاء الإجابة النموذجية'
                      : 'Hide Answer'
                    : isAr
                      ? 'عرض الإجابة النموذجية والتفسير'
                      : 'Show Model Answer'}
                </button>
              </div>

              {revealedA[q.id] && (
                <div className="lv-q__answer">
                  <div className="lv-q__answer-bar" />
                  <div
                    className="lv-q__answer-content"
                    style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}
                  >
                    <strong>{isAr ? 'الإجابة المعتمدة: ' : 'Official Answer: '}</strong>
                    <span>{q.a}</span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        lessonQuizHistory.length === 0 && !ministryExam?.examCode && (
          <div
            style={{
              padding: '30px 18px',
              textAlign: 'center',
              color: 'var(--text-secondary)',
              backgroundColor: 'var(--bg-surface)',
              borderRadius: '16px',
              border: '1px dashed var(--border-subtle)',
              fontSize: '13px',
              fontWeight: '600',
              lineHeight: 1.5,
            }}
          >
            <HelpCircle size={28} color="var(--primary)" style={{ opacity: 0.65, margin: '0 auto 8px' }} />
            <div>
              {isAr
                ? 'ابدأ أول كويز تدريبي للحصة من الأعلى، وستُسجّل نتائجك هنا لمراجعتها في أي وقت.'
                : 'Start your first practice quiz above to save and review your results here anytime.'}
            </div>
          </div>
        )
      )}

      {/* Quiz Attempt Review Modal */}
      <QuizAttemptReviewModal
        attempt={reviewAttempt}
        onClose={() => setReviewAttempt(null)}
        lang={lang}
      />
    </div>
  );
};
