import React, { useEffect, useRef } from 'react';
import { Trophy, Eye, EyeOff, Target, CheckCircle2, AlertCircle } from 'lucide-react';
import { SCard, SSection, SBadge } from '../../../components/student/ui';
import { Avatar } from '../../../components/common/Avatar';
import {
  DAILY_GOAL_OPTIONS,
  WEEKLY_EXAMS_OPTIONS,
  TARGET_SCORE_OPTIONS,
  formatLeaderboardPreview,
} from './studentSettingsConfig';

export const StudyGoalsPrivacySection = ({
  formData,
  handleSelectChange,
  handleChange,
  onSyncPrivacy,
  privacySyncState = 'idle',
  lang,
  isRtl,
}) => {
  const isAr = lang === 'ar';
  const nicknameTimerRef = useRef(null);

  useEffect(
    () => () => {
      if (nicknameTimerRef.current) clearTimeout(nicknameTimerRef.current);
    },
    []
  );

  const updatePrivacy = (patch) => {
    if (onSyncPrivacy) {
      onSyncPrivacy(patch);
      return;
    }
    Object.entries(patch).forEach(([key, val]) => handleSelectChange(key, val));
  };

  const handleNicknameChange = (e) => {
    handleChange(e);
    if (!onSyncPrivacy) return;
    const nextValue = e.target.value;
    if (nicknameTimerRef.current) clearTimeout(nicknameTimerRef.current);
    nicknameTimerRef.current = setTimeout(() => {
      onSyncPrivacy({ nickname: nextValue });
    }, 550);
  };

  const handleNicknameBlur = (e) => {
    if (!onSyncPrivacy) return;
    if (nicknameTimerRef.current) {
      clearTimeout(nicknameTimerRef.current);
      nicknameTimerRef.current = null;
    }
    onSyncPrivacy({ nickname: e.target.value });
  };

  const displayModes = [
    { id: 'full', labelAr: 'الاسم الكامل', labelEn: 'Full Name' },
    { id: 'initials', labelAr: 'الاسم الأول + حرف', labelEn: 'First + Initial' },
    { id: 'nickname', labelAr: 'اللقب', labelEn: 'Nickname' },
  ];

  const previewName = formatLeaderboardPreview({
    name: formData.name,
    showOnLeaderboard: formData.showOnLeaderboard,
    displayNameMode: formData.displayNameMode,
    nickname: formData.nickname,
    isAr,
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* ── 1. أهداف المذاكرة ── */}
      <SCard padding={24} style={{ border: '1px solid var(--border-subtle)', boxShadow: 'var(--shadow-xs)' }}>
        <SSection
          title={isAr ? 'أهداف المذاكرة' : 'Study Goals'}
          style={{ marginBottom: 0 }}
        >
          {/* هدف المذاكرة اليومي */}
          <div style={{ marginBottom: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <Target size={16} color="var(--primary)" />
              <span style={{ fontSize: '13.5px', fontWeight: '700', color: 'var(--text-primary)' }}>
                {isAr ? 'الهدف اليومي' : 'Daily Goal'}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(115px, 1fr))', gap: '10px' }}>
              {DAILY_GOAL_OPTIONS.map((mins) => {
                const isSelected = Number(formData.dailyStudyGoalMinutes) === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => handleSelectChange('dailyStudyGoalMinutes', mins)}
                    style={{
                      padding: '14px 10px',
                      borderRadius: 'var(--radius-lg)',
                      border: isSelected ? '2px solid var(--primary)' : '1px solid var(--border-medium)',
                      backgroundColor: isSelected ? 'var(--primary-surface)' : 'var(--bg-subtle)',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '4px',
                      transition: 'all 0.15s ease',
                      boxShadow: isSelected ? '0 4px 12px rgba(21, 136, 199, 0.16)' : 'none',
                    }}
                  >
                    <span style={{ fontSize: '20px', fontWeight: '800', color: isSelected ? 'var(--primary)' : 'var(--text-primary)' }}>
                      {mins}
                    </span>
                    <span style={{ fontSize: '11.5px', fontWeight: isSelected ? '700' : '500', color: isSelected ? 'var(--primary)' : 'var(--text-secondary)' }}>
                      {isAr ? 'دقيقة / يوم' : 'min / day'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ height: '1px', backgroundColor: 'var(--border-subtle)', marginBottom: '20px' }} />

          {/* هدف الاختبارات الأسبوعية + الدرجة المستهدفة */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '16px' }}>
            <div>
              <label htmlFor="weekly-exams-goal" style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '6px' }}>
                {isAr ? 'الاختبارات الأسبوعية' : 'Weekly Exams'}
              </label>
              <select
                id="weekly-exams-goal"
                value={formData.weeklyExamsGoal}
                onChange={(e) => handleSelectChange('weeklyExamsGoal', Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-medium)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  fontSize: '13.5px',
                  outline: 'none',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-arabic)',
                }}
              >
                {WEEKLY_EXAMS_OPTIONS.map((num) => (
                  <option key={num} value={num}>
                    {isAr
                      ? (num === 1 ? 'اختبار أسبوعياً' : num === 2 ? 'اختباران أسبوعياً' : `${num} اختبارات أسبوعياً`)
                      : `${num} ${num === 1 ? 'exam' : 'exams'} / week`}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="target-score-percent" style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '6px' }}>
                {isAr ? 'الدرجة المستهدفة' : 'Target Score'}
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                {TARGET_SCORE_OPTIONS.map((pct) => {
                  const active = Number(formData.targetScorePercent) === pct;
                  return (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => handleSelectChange('targetScorePercent', pct)}
                      style={{
                        padding: '8px 12px',
                        borderRadius: 'var(--radius-md)',
                        border: active ? '1.5px solid var(--primary)' : '1px solid var(--border-medium)',
                        backgroundColor: active ? 'var(--primary-surface)' : 'var(--bg-surface)',
                        color: active ? 'var(--primary)' : 'var(--text-primary)',
                        fontSize: '13px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {pct}%
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </SSection>
      </SCard>

      {/* ── 2. الخصوصية في الدوري ── */}
      <SCard padding={24} style={{ border: '1px solid var(--border-subtle)', boxShadow: 'var(--shadow-xs)' }}>
        <SSection
          title={isAr ? 'الخصوصية في الدوري' : 'Leaderboard Privacy'}
          style={{ marginBottom: 0 }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* تفعيل / إخفاء الظهور */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '10px',
                    backgroundColor: formData.showOnLeaderboard ? 'var(--primary-surface)' : 'var(--bg-subtle)',
                    color: formData.showOnLeaderboard ? 'var(--primary)' : 'var(--text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {formData.showOnLeaderboard ? <Trophy size={18} /> : <EyeOff size={18} />}
                </div>
                <div style={{ fontSize: '13.5px', fontWeight: '700', color: 'var(--text-primary)' }}>
                  {isAr ? 'الظهور في لوحة المتصدرين' : 'Show on leaderboard'}
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={Boolean(formData.showOnLeaderboard)}
                aria-label={isAr ? 'الظهور في لوحة المتصدرين' : 'Show on leaderboard'}
                onClick={() => updatePrivacy({ showOnLeaderboard: !formData.showOnLeaderboard })}
                style={{
                  position: 'relative',
                  width: '46px',
                  height: '26px',
                  borderRadius: '99px',
                  border: 'none',
                  backgroundColor: formData.showOnLeaderboard ? 'var(--primary)' : 'var(--border-medium)',
                  cursor: 'pointer',
                  flexShrink: 0,
                  transition: 'background-color 0.2s ease',
                  padding: 0,
                }}
              >
                <span
                  style={{
                    position: 'absolute',
                    top: '3px',
                    insetInlineStart: formData.showOnLeaderboard ? '23px' : '3px',
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    backgroundColor: '#FFFFFF',
                    boxShadow: '0 1px 4px rgba(0,0,0,0.22)',
                    transition: 'inset-inline-start 0.2s ease',
                  }}
                />
              </button>
            </div>

            {/* اختيار طريقة عرض الاسم عند تفعيل الظهور */}
            {formData.showOnLeaderboard && (
              <>
                <div style={{ height: '1px', backgroundColor: 'var(--border-subtle)' }} />

                <div>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '10px' }}>
                    {isAr ? 'عرض الاسم' : 'Display Name'}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
                    {displayModes.map((mode) => {
                      const active = formData.displayNameMode === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => updatePrivacy({ displayNameMode: mode.id })}
                          style={{
                            padding: '11px 14px',
                            borderRadius: 'var(--radius-md)',
                            border: active ? '2px solid var(--primary)' : '1px solid var(--border-medium)',
                            backgroundColor: active ? 'var(--primary-surface)' : 'var(--bg-subtle)',
                            textAlign: isRtl ? 'right' : 'left',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <div style={{ fontSize: '13px', fontWeight: '700', color: active ? 'var(--primary)' : 'var(--text-primary)' }}>
                            {isAr ? mode.labelAr : mode.labelEn}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {formData.displayNameMode === 'nickname' && (
                  <div style={{ maxWidth: '420px' }}>
                    <label htmlFor="league-nickname" style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '6px' }}>
                      {isAr ? 'اللقب' : 'Nickname'}
                    </label>
                    <input
                      id="league-nickname"
                      type="text"
                      name="nickname"
                      value={formData.nickname}
                      onChange={handleNicknameChange}
                      onBlur={handleNicknameBlur}
                      maxLength={60}
                      placeholder={isAr ? 'أدخل اللقب' : 'Enter nickname'}
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border-medium)',
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                        fontSize: '13.5px',
                        outline: 'none',
                        boxSizing: 'border-box',
                        fontFamily: 'var(--font-arabic)',
                      }}
                    />
                  </div>
                )}
              </>
            )}

            {/* معاينة مباشرة */}
            <div
              style={{
                padding: '12px 16px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-subtle)',
                border: '1px dashed var(--border-medium)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Avatar
                  src={formData.showOnLeaderboard ? formData.avatar : null}
                  name={previewName}
                  size={36}
                />
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Eye size={12} />
                    <span>{isAr ? 'المعاينة' : 'Preview'}</span>
                  </div>
                  <div
                    dir="auto"
                    style={{ fontSize: '13.5px', fontWeight: '800', color: 'var(--text-primary)', marginTop: '2px' }}
                  >
                    {previewName}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                {privacySyncState === 'saving' && (
                  <SBadge variant="info" size="xs">
                    {isAr ? 'جاري الحفظ...' : 'Saving...'}
                  </SBadge>
                )}
                {privacySyncState === 'saved' && (
                  <SBadge variant="success" size="xs">
                    <CheckCircle2 size={11} />
                    <span>{isAr ? 'تم الحفظ' : 'Saved'}</span>
                  </SBadge>
                )}
                {privacySyncState === 'error' && (
                  <SBadge variant="danger" size="xs">
                    <AlertCircle size={11} />
                    <span>{isAr ? 'تعذر الحفظ' : 'Save failed'}</span>
                  </SBadge>
                )}
                <SBadge variant={formData.showOnLeaderboard ? 'success' : 'default'} size="xs">
                  {formData.showOnLeaderboard
                    ? (isAr ? 'ظاهر' : 'Visible')
                    : (isAr ? 'مخفي' : 'Hidden')}
                </SBadge>
              </div>
            </div>
          </div>
        </SSection>
      </SCard>
    </div>
  );
};
