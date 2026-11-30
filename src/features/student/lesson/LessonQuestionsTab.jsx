import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Star,
  ClipboardCheck,
  Clock,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Play,
  RotateCcw,
  Award,
  BookOpen
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';

export const LessonQuestionsTab = ({
  lessonId = '',
  lessonTitleAr = '',
  hasTranscript = false,
  relatedExams = [],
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
              transition: 'transform 0.15s ease',
            }}
          >
            <Play size={14} fill="currentColor" />
            <span>{isAr ? 'بدء كويز تدريبي فوري' : 'Start Practice Quiz'}</span>
          </button>
        </div>
      )}

      {/* 2. Previous Quiz Attempts in this lesson */}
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
            <span>{isAr ? 'نتائج كويزاتك السابقة في هذه الحصة' : 'Previous Quiz Results for this Lesson'}</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {lessonQuizHistory.slice(0, 4).map((att, idx) => {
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
                            ? (isAr ? '• أداء ممتاز' : '• Excellent')
                            : isPassed
                            ? (isAr ? '• اجتياز جيد' : '• Passed')
                            : (isAr ? '• يحتاج مراجعة' : '• Needs Revision')}
                        </span>
                      </div>
                      {att.dateStr && (
                        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                          {att.dateStr}
                        </div>
                      )}
                    </div>
                  </div>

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
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Linked Course Exams / Quizzes */}
      {relatedExams.length > 0 && (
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
            <ClipboardCheck size={16} color="var(--primary)" />
            <span>{isAr ? 'اختبارات وتدريبات المقرر المرتبطة' : 'Linked Course Exams & Tests'}</span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
              gap: '12px',
            }}
          >
            {relatedExams.map((exam) => {
              const isGraded = exam.submissionStatus === 'graded';
              return (
                <div
                  key={exam.id}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '14px',
                    padding: '14px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    minWidth: 0,
                    boxShadow: 'var(--shadow-xs)',
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: '13.5px',
                        fontWeight: '900',
                        color: 'var(--text-primary)',
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {exam.titleAr}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        flexWrap: 'wrap',
                        marginTop: '5px',
                        fontSize: '11.5px',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={12} color="var(--primary)" />
                        {exam.durationMinutes} {isAr ? 'دقيقة' : 'min'}
                      </span>
                      <span>
                        {exam.questionsCount} {isAr ? 'أسئلة' : 'Q'}
                      </span>
                      {isGraded && exam.percentage !== null && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontWeight: '800',
                            padding: '2px 7px',
                            borderRadius: '6px',
                            backgroundColor: exam.isPassed ? 'rgba(5, 150, 105, 0.1)' : 'rgba(217, 119, 6, 0.1)',
                            color: exam.isPassed ? '#059669' : '#D97706',
                          }}
                        >
                          <CheckCircle2 size={12} />
                          {Math.round(exam.percentage)}%
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate(`/student/exam?id=${encodeURIComponent(exam.id)}`)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '8px 14px',
                      borderRadius: '9px',
                      border: 'none',
                      backgroundColor: isGraded ? 'var(--bg-subtle)' : 'var(--primary)',
                      color: isGraded ? 'var(--primary)' : '#FFFFFF',
                      fontSize: '12px',
                      fontWeight: '800',
                      cursor: 'pointer',
                      flexShrink: 0,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <span>
                      {isGraded
                        ? isAr
                          ? 'مراجعة الاختبار'
                          : 'Review Exam'
                        : isAr
                          ? 'ابدأ الاختبار'
                          : 'Start Exam'}
                    </span>
                    {isAr ? <ArrowLeft size={13} /> : <ArrowRight size={13} />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Review / Practice Questions Section */}
      {questions.length === 0 ? (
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
            {relatedExams.length > 0
              ? isAr
                ? 'ستظهر هنا جميع الأسئلة النموذجية وتفسيراتها العلمية فور إتمامك لاختبار المقرر أعلاه للمراجعة في أي وقت.'
                : 'Complete the course exam above to unlock all practice questions and detailed explanations here.'
              : isAr
                ? 'لا توجد أسئلة تدريبية مسجلة لهذا الدرس حالياً.'
                : 'No practice questions registered for this lesson yet.'}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ fontSize: '13px', fontWeight: '900', color: 'var(--text-secondary)' }}>
            {isAr
              ? `أسئلة المراجعة والإجابات النموذجية المعتمدة (${questions.length}):`
              : `Review Questions & Official Model Answers (${questions.length}):`}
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
      )}
    </div>
  );
};
