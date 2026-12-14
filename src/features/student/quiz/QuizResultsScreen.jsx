import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Award, Target, Zap, Trophy, ArrowRight, ArrowLeft } from 'lucide-react';

export const QuizResultsScreen = ({
  scorePercent,
  selectedAnswersCount,
  totalQuestions,
  correctCount,
  lang,
  isRtl
}) => {
  const navigate = useNavigate();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Main Results Hero Card */}
      <div style={{
        background: scorePercent >= 80
          ? 'linear-gradient(135deg, rgba(22, 163, 74, 0.08) 0%, rgba(21, 136, 199, 0.06) 100%)'
          : 'linear-gradient(135deg, rgba(21, 136, 199, 0.06) 0%, rgba(245, 158, 11, 0.06) 100%)',
        border: `2px solid ${scorePercent >= 80 ? 'var(--success)' : 'var(--warning)'}`,
        borderRadius: '24px',
        padding: '28px',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Decorative glow */}
        <div style={{
          position: 'absolute',
          top: '-40px',
          insetInlineEnd: '-40px',
          width: '160px',
          height: '160px',
          borderRadius: '50%',
          backgroundColor: scorePercent >= 80 ? 'rgba(22, 163, 74, 0.12)' : 'rgba(245, 158, 11, 0.12)',
          filter: 'blur(40px)',
          pointerEvents: 'none'
        }} />

        <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '20px' }}>
          <div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              fontWeight: '800',
              color: scorePercent >= 80 ? 'var(--success)' : 'var(--warning)',
              marginBottom: '8px'
            }}>
              <CheckCircle2 size={14} />
              <span>{lang === 'ar' ? 'تم تسليم الكويز وتصحيحه بنجاح' : 'Quiz Submitted & Graded'}</span>
            </div>

            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px' }}>
              {lang === 'ar'
                ? `أجبت على ${selectedAnswersCount} من ${totalQuestions} سؤال`
                : `Answered ${selectedAnswersCount} of ${totalQuestions} questions`}
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
              <span style={{ fontSize: '48px', fontWeight: '900', color: scorePercent >= 80 ? 'var(--success)' : 'var(--warning)', lineHeight: 1 }}>
                {scorePercent}%
              </span>
              <span style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-secondary)' }}>
                ({correctCount}/{totalQuestions})
              </span>
            </div>

            <div style={{ fontSize: '13.5px', color: 'var(--text-secondary)', marginTop: '8px', maxWidth: '400px', lineHeight: 1.6 }}>
              {scorePercent === 100
                ? (lang === 'ar' ? 'درجة مثالية! تم إضافة +1 نقطة إلى رصيدك في صفحة «إنجازاتي».' : 'Perfect score! +1 Achievement Point added to your achievements.')
                : scorePercent >= 80
                ? (lang === 'ar' ? 'أداء ممتاز! تم إضافة +1 نقطة إلى رصيدك في صفحة «إنجازاتي».' : 'Excellent performance! +1 Achievement Point added.')
                : (lang === 'ar' ? 'أداء جيد. تم إضافة +1 نقطة إلى «إنجازاتي»، وراجع الأسئلة الخاطئة لتقوية فهمك.' : 'Good effort! +1 Achievement Point added. Review incorrect answers to improve.')}
            </div>
          </div>

          {/* Score Circle Visual */}
          <div style={{ textAlign: 'center', flexShrink: 0 }}>
            <div style={{
              width: '90px',
              height: '90px',
              borderRadius: '50%',
              background: scorePercent >= 80
                ? 'linear-gradient(135deg, var(--success) 0%, #22C55E 100%)'
                : 'linear-gradient(135deg, var(--warning) 0%, #FBBF24 100%)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: scorePercent >= 80
                ? '0 8px 24px rgba(22, 163, 74, 0.35)'
                : '0 8px 24px rgba(245, 158, 11, 0.35)',
              color: '#FFFFFF'
            }}>
              {scorePercent >= 80 ? <Award size={28} /> : <Target size={28} />}
              <div style={{ fontSize: '10px', fontWeight: '700', marginTop: '2px' }}>
                {scorePercent >= 80 ? (lang === 'ar' ? 'ممتاز' : 'Excellent') : (lang === 'ar' ? 'جيد' : 'Good')}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Points Breakdown Card (Achievements vs League distinction) */}
      <div style={{
        backgroundColor: 'var(--bg-surface)',
        border: '1.5px solid var(--border-medium)',
        borderRadius: '20px',
        padding: '22px 26px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
          <Zap size={17} color="#059669" />
          <h3 style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
            {lang === 'ar' ? 'نقاط الإنجازات المكتسبة' : 'Achievement Points Earned'}
          </h3>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px' }}>
          {/* Achievement Point */}
          <div style={{
            padding: '16px 18px',
            borderRadius: '14px',
            backgroundColor: 'rgba(16, 185, 129, 0.08)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '11.5px', color: '#059669', fontWeight: '800', marginBottom: '4px' }}>
              {lang === 'ar' ? 'نقاط الإنجازات (إنجازاتي)' : 'Achievement Points'}
            </div>
            <div style={{ fontSize: '26px', fontWeight: '900', color: '#059669' }}>+1</div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '3px', fontWeight: '600' }}>
              {lang === 'ar' ? 'نقطة واحدة تُضاف لصفحة إنجازاتي' : '1 pt added to My Achievements'}
            </div>
          </div>

          {/* League Points Note */}
          <div style={{
            padding: '16px 18px',
            borderRadius: '14px',
            backgroundColor: 'var(--bg-subtle)',
            border: '1px solid var(--border-subtle)',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', fontWeight: '800', marginBottom: '4px' }}>
              {lang === 'ar' ? 'نقاط الدوري' : 'League Points'}
            </div>
            <div style={{ fontSize: '26px', fontWeight: '900', color: 'var(--text-muted)' }}>0</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '3px', fontWeight: '600' }}>
              {lang === 'ar' ? 'نقاط الدوري تُحتسب من امتحانات دوريات المواد فقط' : 'League pts come from official subject league exams'}
            </div>
          </div>
        </div>
      </div>

      {/* Achievements CTA Card */}
      <div style={{
        backgroundColor: 'var(--bg-surface)',
        border: '1.5px solid rgba(16, 185, 129, 0.32)',
        borderRadius: '20px',
        padding: '20px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px',
        background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.05) 0%, rgba(21, 136, 199, 0.05) 100%)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, #059669 0%, #10B981 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Trophy size={22} color="#FFFFFF" />
          </div>
          <div>
            <div style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '2px' }}>
              {lang === 'ar' ? 'تابع تقدمك في صفحة إنجازاتي' : 'Track Progress in My Achievements'}
            </div>
            <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
              {lang === 'ar'
                ? 'تمت إضافة +1 نقطة إنجازات — الحصص (+3)، الاختبارات (+5)، والكويزات (+1)'
                : '+1 Achievement Point added — Lessons (+3), Exams (+5), Quizzes (+1)'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/student/gamification')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '13px 24px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, #059669 0%, #10B981 100%)',
            color: '#FFFFFF',
            border: 'none',
            fontSize: '14px',
            fontWeight: '800',
            cursor: 'pointer',
            boxShadow: '0 6px 18px rgba(16, 185, 129, 0.3)',
            whiteSpace: 'nowrap'
          }}
        >
          <Award size={17} />
          <span>{lang === 'ar' ? 'عرض إنجازاتي' : 'View Achievements'}</span>
          {isRtl ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
        </button>
      </div>
    </div>
  );
};
