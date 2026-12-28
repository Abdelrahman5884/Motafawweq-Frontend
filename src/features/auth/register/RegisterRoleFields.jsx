import React, { useState } from 'react';
import { ChevronDown, ChevronUp, MapPin, Phone, Check } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import {
  EGYPT_GOVERNORATES,
  STUDENT_STAGES,
  TEACHER_SUBJECTS,
  getStageForGrade,
  getTracksForGrade,
} from './registerOptions';

export const RegisterRoleFields = ({
  role,
  grade,
  setGrade,
  track,
  setTrack,
  governorate,
  setGovernorate,
  parentPhone,
  setParentPhone,
  studentCode,
  setStudentCode,
  subject,
  setSubject,
  centerName,
  setCenterName,
  fieldErrors = {}
}) => {
  const { lang, t, isRtl } = useLanguage();
  const [showOptionalStudent, setShowOptionalStudent] = useState(false);
  const isOptionalOpen = showOptionalStudent || Boolean(fieldErrors.parent_phone || fieldErrors.governorate);

  const handleSelectGrade = (newGrade) => {
    setGrade(newGrade);
    if (setTrack) {
      if (newGrade.includes('Primary') || newGrade.includes('Preparatory') || newGrade === '1st Secondary') {
        setTrack('عام');
      } else if (newGrade === '2nd Secondary') {
        setTrack('علمي');
      } else if (newGrade.includes('3rd Secondary')) {
        setTrack('علمي علوم');
      }
    }
  };

  if (role === 'student') {
    const activeStageId = getStageForGrade(grade);
    const activeStage = STUDENT_STAGES.find((s) => s.id === activeStageId) || STUDENT_STAGES[0];
    const trackOptions = getTracksForGrade(grade, lang);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* 1. Stage Switcher */}
        <div>
          <span className="reg-field-label">
            {lang === 'ar' ? 'المرحلة الدراسية' : 'Educational Stage'}
          </span>
          <div className="reg-stage-tabs" role="tablist" aria-label={lang === 'ar' ? 'المرحلة الدراسية' : 'Educational Stage'}>
            {STUDENT_STAGES.map((stage) => {
              const isSelected = stage.id === activeStageId;
              return (
                <button
                  key={stage.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`reg-stage-tab ${isSelected ? 'is-active' : ''}`}
                  onClick={() => {
                    const defaultGrade = stage.id === 'secondary'
                      ? '3rd Secondary (Thanawya Amma)'
                      : stage.grades[stage.grades.length - 1].value;
                    handleSelectGrade(defaultGrade);
                  }}
                >
                  {lang === 'ar' ? stage.labelAr : stage.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Grade Quick-Pick Pills */}
        <div>
          <span className="reg-field-label">
            {lang === 'ar' ? 'اختر صفك الدراسي' : 'Select Your Grade'}
          </span>
          <div className={`reg-choice-grid ${activeStage.grades.length > 3 ? 'is-compact' : ''}`}>
            {activeStage.grades.map((g) => {
              const isSelected = grade === g.value;
              return (
                <button
                  key={g.value}
                  type="button"
                  className={`reg-choice-pill ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => handleSelectGrade(g.value)}
                >
                  <span>{lang === 'ar' ? g.labelAr : g.labelEn}</span>
                  {isSelected && <Check size={14} strokeWidth={2.6} />}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Track Quick-Pick Pills */}
        <div>
          <span className="reg-field-label">
            {lang === 'ar' ? 'الشعبة / التخصص' : 'Track / Stream'}
          </span>
          <div className="reg-choice-wrap">
            {trackOptions.map((opt) => {
              const isSelected = track === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  className={`reg-choice-chip ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => setTrack && setTrack(opt.value)}
                >
                  {isSelected && <Check size={13} strokeWidth={2.6} />}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Optional Details (Governorate & Parent Phone) — Collapsed by default to keep it effortless */}
        <div className="reg-optional-box">
          <button
            type="button"
            className="reg-optional-trigger"
            onClick={() => setShowOptionalStudent((v) => !v)}
            aria-expanded={isOptionalOpen}
          >
            <span>
              {lang === 'ar'
                ? 'المحافظة ورقم ولي الأمر (اختياري)'
                : 'Governorate & Parent Phone (Optional)'}
            </span>
            {isOptionalOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {isOptionalOpen && (
            <div className="auth-grid-2" style={{ marginTop: '12px' }}>
              <div>
                <label htmlFor="register-gov-select" className="reg-field-label">
                  {lang === 'ar' ? 'المحافظة' : 'Governorate'}
                </label>
                <div style={{ position: 'relative' }}>
                  <select
                    id="register-gov-select"
                    value={governorate || 'الجيزة'}
                    onChange={(e) => setGovernorate && setGovernorate(e.target.value)}
                    className="reg-input"
                    style={isRtl ? { paddingRight: '38px' } : { paddingLeft: '38px' }}
                  >
                    {EGYPT_GOVERNORATES.map((gov) => (
                      <option key={gov} value={gov}>{gov}</option>
                    ))}
                  </select>
                  <MapPin size={15} className="reg-input-icon" style={{ [isRtl ? 'right' : 'left']: '12px' }} />
                </div>
              </div>

              <div>
                <label htmlFor="register-parent-phone" className="reg-field-label">
                  {lang === 'ar' ? 'رقم ولي الأمر' : 'Parent Phone'}
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="register-parent-phone"
                    type="tel"
                    inputMode="tel"
                    value={parentPhone || ''}
                    onChange={(e) => setParentPhone && setParentPhone(e.target.value)}
                    placeholder="012 3456 7890"
                    dir="ltr"
                    className={`reg-input ${fieldErrors.parent_phone ? 'is-error' : ''}`}
                    style={
                      isRtl
                        ? { paddingRight: '38px', paddingLeft: '13px', textAlign: 'right' }
                        : { paddingLeft: '38px', paddingRight: '13px', textAlign: 'left' }
                    }
                  />
                  <Phone size={15} className="reg-input-icon" style={{ [isRtl ? 'right' : 'left']: '12px' }} />
                </div>
                {fieldErrors.parent_phone && (
                  <span className="reg-field-error">{fieldErrors.parent_phone}</span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (role === 'teacher') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <span className="reg-field-label">{t('subjectLabel')}</span>
          <div className="reg-choice-grid is-compact">
            {TEACHER_SUBJECTS.map((subj) => {
              const isSelected = subject === subj.value;
              return (
                <button
                  key={subj.value}
                  type="button"
                  className={`reg-choice-pill ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => setSubject(subj.value)}
                >
                  <span>{lang === 'ar' ? subj.labelAr : subj.labelEn}</span>
                  {isSelected && <Check size={14} strokeWidth={2.6} />}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="register-teacher-center" className="reg-field-label">
            {lang === 'ar' ? 'السنتر الرئيسي أو أونلاين (اختياري)' : 'Main Center or Online (Optional)'}
          </label>
          <input
            id="register-teacher-center"
            type="text"
            value={centerName}
            onChange={(e) => setCenterName(e.target.value)}
            placeholder={lang === 'ar' ? 'مثال: سنتر الرواد بالدقي أو أونلاين' : 'e.g. Dokki Center or Online'}
            className="reg-input"
          />
        </div>
      </div>
    );
  }

  if (role === 'parent') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <label htmlFor="register-student-code" className="reg-field-label">
          {lang === 'ar' ? 'كود الطالب لربط المتابعة *' : 'Student Link Code *'}
        </label>
        <input
          id="register-student-code"
          type="text"
          required
          value={studentCode}
          onChange={(e) => setStudentCode(e.target.value.toUpperCase())}
          placeholder="STD-XXXXXX"
          dir="ltr"
          className={`reg-input ${fieldErrors.student_code ? 'is-error' : ''}`}
          style={{ fontFamily: 'var(--font-mono)', letterSpacing: '1px', textAlign: 'center', fontWeight: '700' }}
        />
        {fieldErrors.student_code ? (
          <span className="reg-field-error">{fieldErrors.student_code}</span>
        ) : (
          <span style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
            {lang === 'ar'
              ? 'يمكن للطالب إيجاد الكود الخاص به داخل صفحة الإعدادات في حسابه.'
              : 'Your child can find their unique Student Code inside Account Settings.'}
          </span>
        )}
      </div>
    );
  }

  if (role === 'center') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div>
          <label htmlFor="register-center-name" className="reg-field-label">
            {t('centerNameLabel')} *
          </label>
          <input
            id="register-center-name"
            type="text"
            required
            value={centerName}
            onChange={(e) => setCenterName(e.target.value)}
            placeholder={lang === 'ar' ? 'أكاديمية النور التعليمية' : 'Al-Noor Academy'}
            className={`reg-input ${fieldErrors.center_name ? 'is-error' : ''}`}
          />
          {fieldErrors.center_name && (
            <span className="reg-field-error">{fieldErrors.center_name}</span>
          )}
        </div>
        <div>
          <label htmlFor="register-center-gov" className="reg-field-label">
            {t('governorateLabel')} *
          </label>
          <input
            id="register-center-gov"
            type="text"
            required
            value={governorate || ''}
            onChange={(e) => setGovernorate && setGovernorate(e.target.value)}
            placeholder={lang === 'ar' ? 'الجيزة / الدقي' : 'Giza / Dokki'}
            className={`reg-input ${fieldErrors.governorate ? 'is-error' : ''}`}
          />
          {fieldErrors.governorate && (
            <span className="reg-field-error">{fieldErrors.governorate}</span>
          )}
        </div>
      </div>
    );
  }

  return null;
};
