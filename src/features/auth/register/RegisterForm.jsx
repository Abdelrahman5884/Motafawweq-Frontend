import React, { useState } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Check,
  Plus,
  PencilLine,
} from 'lucide-react';
import { RoleSelectorTabs } from '../login';
import { RegisterRoleFields } from './RegisterRoleFields';
import { getGradeLabel } from './registerOptions';

const PHONE_REGEX = /^\+?[0-9]{8,15}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizePhoneDigits(val) {
  return String(val || '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[\s\-().]+/g, '')
    .trim();
}

export const RegisterForm = ({
  formRef,
  aiFilledFields = {},
  step,
  setStep,
  contactMode,
  setContactMode,
  showExtraContact,
  setShowExtraContact,
  role,
  roleOptions,
  onRoleChange,
  fullName,
  setFullName,
  email,
  setEmail,
  phone,
  setPhone,
  password,
  setPassword,
  passwordConfirmation,
  setPasswordConfirmation,
  grade,
  setGrade,
  track,
  setTrack,
  governorate,
  setGovernorate,
  parentPhone,
  setParentPhone,
  subject,
  setSubject,
  centerName,
  setCenterName,
  studentCode,
  setStudentCode,
  agreedTerms,
  setAgreedTerms,
  isLoading,
  errorMsg,
  setErrorMsg,
  fieldErrors = {},
  setFieldErrors,
  onSubmit,
}) => {
  const { lang, t, isRtl } = useLanguage();
  const [showPassword, setShowPassword] = useState(false);

  const isAr = lang === 'ar';

  const pwChecks = {
    length: password.length >= 10,
    mixed: /[a-z]/.test(password) && /[A-Z]/.test(password),
    number: /[0-9]/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  };
  const passwordStrong = pwChecks.length && pwChecks.mixed && pwChecks.number && pwChecks.symbol;
  const passwordsMatch = password.length > 0 && password === passwordConfirmation;

  const clearErrorFor = (key) => {
    if (errorMsg) setErrorMsg('');
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const validateStep1 = () => {
    const errs = {};
    const trimmedName = fullName.trim();
    const cleanedPhone = normalizePhoneDigits(phone);
    const trimmedEmail = email.trim();

    if (trimmedName.length < 3) {
      errs.name = isAr ? 'اكتب اسمك (3 حروف على الأقل).' : 'Please enter your full name (at least 3 characters).';
    }

    if (contactMode === 'phone') {
      if (!cleanedPhone) {
        errs.phone = isAr ? 'أدخل رقم موبايلك أو بدّل للتسجيل بالبريد الإلكتروني.' : 'Enter your phone number or switch to email.';
      } else if (!PHONE_REGEX.test(cleanedPhone)) {
        errs.phone = isAr ? 'رقم الموبايل غير صحيح (مثال: 01012345678).' : 'Please enter a valid mobile number (e.g. 01012345678).';
      }
      if (showExtraContact && trimmedEmail && !EMAIL_REGEX.test(trimmedEmail)) {
        errs.email = isAr ? 'صيغة البريد الإلكتروني غير صحيحة.' : 'Please enter a valid email address.';
      }
    } else {
      if (!trimmedEmail) {
        errs.email = isAr ? 'أدخل بريدك الإلكتروني أو بدّل للتسجيل برقم الموبايل.' : 'Enter your email or switch to phone number.';
      } else if (!EMAIL_REGEX.test(trimmedEmail)) {
        errs.email = isAr ? 'صيغة البريد الإلكتروني غير صحيحة.' : 'Please enter a valid email address.';
      }
      if (showExtraContact && cleanedPhone && !PHONE_REGEX.test(cleanedPhone)) {
        errs.phone = isAr ? 'رقم الموبايل غير صحيح.' : 'Please enter a valid mobile number.';
      }
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setErrorMsg(Object.values(errs)[0]);
      return false;
    }

    setFieldErrors({});
    setErrorMsg('');
    return true;
  };

  const validateStep2 = () => {
    const errs = {};

    if (role === 'parent' && !studentCode.trim()) {
      errs.student_code = isAr ? 'أدخل كود الطالب لربط المتابعة.' : 'Please enter the student link code.';
    }

    if (role === 'center') {
      if (centerName.trim().length < 2) {
        errs.center_name = isAr ? 'أدخل اسم السنتر التعليمي.' : 'Please enter the center name.';
      }
      if (!governorate.trim()) {
        errs.governorate = isAr ? 'أدخل المحافظة أو المنطقة.' : 'Please enter the governorate or area.';
      }
    }

    if (role === 'student' && parentPhone.trim()) {
      const cleanedParent = normalizePhoneDigits(parentPhone);
      if (!PHONE_REGEX.test(cleanedParent)) {
        errs.parent_phone = isAr ? 'رقم ولي الأمر غير صحيح.' : 'Please enter a valid parent phone number.';
      }
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setErrorMsg(Object.values(errs)[0]);
      return false;
    }

    setFieldErrors({});
    setErrorMsg('');
    return true;
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
    } else if (step === 2 && validateStep2()) {
      setStep(3);
    }
  };

  const handleBack = () => {
    setErrorMsg('');
    setStep((s) => Math.max(1, s - 1));
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (step < 3) {
      handleNext();
      return;
    }

    const errs = {};
    if (!passwordStrong) {
      errs.password = isAr
        ? 'اختر كلمة مرور تستوفي الشروط الأربعة بالأسفل.'
        : 'Please make sure your password meets all 4 checks below.';
    } else if (password !== passwordConfirmation) {
      errs.password_confirmation = isAr ? 'تأكيد كلمة المرور غير متطابق.' : 'Passwords do not match.';
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setErrorMsg(Object.values(errs)[0]);
      return;
    }

    onSubmit(e);
  };

  const activeContactDisplay = contactMode === 'phone'
    ? (phone.trim() || email.trim())
    : (email.trim() || phone.trim());

  const roleSummaryLabel = roleOptions.find((r) => r.id === role)?.label || '';

  const iconSidePadding = isRtl
    ? { paddingRight: '42px', paddingLeft: '13px' }
    : { paddingLeft: '42px', paddingRight: '13px' };
  const ltrIconInputStyle = {
    ...iconSidePadding,
    textAlign: isRtl ? 'right' : 'left',
  };

  return (
    <form ref={formRef} onSubmit={handleFormSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {errorMsg && (
        <div role="alert" className="reg-alert-error">
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ────────────────────── STEP 1: Role + Name + Phone OR Email ────────────────────── */}
      {step === 1 && (
        <div key="step-1" className="reg-step-panel">
          <div className="reg-role-tabs-wrap">
            <RoleSelectorTabs
              roleOptions={roleOptions}
              selectedRole={role}
              onRoleChange={onRoleChange}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {/* Full Name */}
            <div>
              <label htmlFor="register-fullname" className="reg-field-label">
                {isAr ? 'الاسم بالكامل' : 'Full Name'}
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="register-fullname"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    clearErrorFor('name');
                  }}
                  placeholder={isAr ? 'مثال: أحمد محمد مصطفى' : 'e.g. Ahmed Mostafa'}
                  className={`reg-input ${fieldErrors.name ? 'is-error' : ''} ${aiFilledFields.name ? 'is-ai-filled' : ''}`}
                  style={iconSidePadding}
                />
                <User size={16} className="reg-input-icon" style={{ [isRtl ? 'right' : 'left']: '13px' }} />
              </div>
              {fieldErrors.name && <span className="reg-field-error">{fieldErrors.name}</span>}
            </div>

            {/* Phone OR Email Switcher */}
            <div>
              <div className="reg-contact-header">
                <label
                  htmlFor={contactMode === 'phone' ? 'register-phone' : 'register-email'}
                  className="reg-field-label"
                  style={{ marginBottom: 0 }}
                >
                  {isAr ? 'سجّل برقم الموبايل أو البريد الإلكتروني' : 'Phone or Email'}
                </label>
                <span className="reg-one-enough-badge">
                  {isAr ? 'واحد بس يكفي' : 'Either one'}
                </span>
              </div>

              <div className="reg-contact-toggle" role="tablist" aria-label={isAr ? 'طريقة التسجيل' : 'Contact method'}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={contactMode === 'phone'}
                  className={`reg-contact-btn ${contactMode === 'phone' ? 'is-active' : ''}`}
                  onClick={() => {
                    setContactMode('phone');
                    clearErrorFor('email');
                    clearErrorFor('phone');
                  }}
                >
                  <Phone size={14} />
                  <span>{isAr ? 'رقم الموبايل' : 'Mobile Number'}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={contactMode === 'email'}
                  className={`reg-contact-btn ${contactMode === 'email' ? 'is-active' : ''}`}
                  onClick={() => {
                    setContactMode('email');
                    clearErrorFor('email');
                    clearErrorFor('phone');
                  }}
                >
                  <Mail size={14} />
                  <span>{isAr ? 'البريد الإلكتروني' : 'Email Address'}</span>
                </button>
              </div>

              {contactMode === 'phone' ? (
                <div>
                  <div style={{ position: 'relative' }}>
                    <input
                      id="register-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      dir="ltr"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        clearErrorFor('phone');
                      }}
                      placeholder="010 1234 5678"
                      className={`reg-input ${fieldErrors.phone ? 'is-error' : ''} ${aiFilledFields.phone ? 'is-ai-filled' : ''}`}
                      style={ltrIconInputStyle}
                    />
                    <Phone size={16} className="reg-input-icon" style={{ [isRtl ? 'right' : 'left']: '13px' }} />
                  </div>
                  {fieldErrors.phone && <span className="reg-field-error">{fieldErrors.phone}</span>}
                </div>
              ) : (
                <div>
                  <div style={{ position: 'relative' }}>
                    <input
                      id="register-email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      dir="ltr"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        clearErrorFor('email');
                      }}
                      placeholder="name@gmail.com"
                      className={`reg-input ${fieldErrors.email ? 'is-error' : ''} ${aiFilledFields.email ? 'is-ai-filled' : ''}`}
                      style={ltrIconInputStyle}
                    />
                    <Mail size={16} className="reg-input-icon" style={{ [isRtl ? 'right' : 'left']: '13px' }} />
                  </div>
                  {fieldErrors.email && <span className="reg-field-error">{fieldErrors.email}</span>}
                </div>
              )}

              {/* Subtle optional second contact */}
              {!showExtraContact ? (
                <button
                  type="button"
                  className="reg-extra-contact-btn"
                  onClick={() => setShowExtraContact(true)}
                >
                  <Plus size={13} />
                  <span>
                    {contactMode === 'phone'
                      ? (isAr ? 'إضافة بريد إلكتروني أيضاً (اختياري)' : 'Add email address too (optional)')
                      : (isAr ? 'إضافة رقم موبايل أيضاً (اختياري)' : 'Add mobile number too (optional)')}
                  </span>
                </button>
              ) : (
                <div style={{ marginTop: '12px' }}>
                  <label
                    htmlFor={contactMode === 'phone' ? 'register-email-opt' : 'register-phone-opt'}
                    className="reg-field-label"
                  >
                    {contactMode === 'phone'
                      ? (isAr ? 'البريد الإلكتروني (اختياري)' : 'Email Address (Optional)')
                      : (isAr ? 'رقم الموبايل (اختياري)' : 'Mobile Number (Optional)')}
                  </label>
                  {contactMode === 'phone' ? (
                    <>
                      <div style={{ position: 'relative' }}>
                        <input
                          id="register-email-opt"
                          type="email"
                          inputMode="email"
                          dir="ltr"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            clearErrorFor('email');
                          }}
                          placeholder="name@gmail.com"
                          className={`reg-input ${fieldErrors.email ? 'is-error' : ''}`}
                          style={ltrIconInputStyle}
                        />
                        <Mail size={16} className="reg-input-icon" style={{ [isRtl ? 'right' : 'left']: '13px' }} />
                      </div>
                      {fieldErrors.email && <span className="reg-field-error">{fieldErrors.email}</span>}
                    </>
                  ) : (
                    <>
                      <div style={{ position: 'relative' }}>
                        <input
                          id="register-phone-opt"
                          type="tel"
                          inputMode="tel"
                          dir="ltr"
                          value={phone}
                          onChange={(e) => {
                            setPhone(e.target.value);
                            clearErrorFor('phone');
                          }}
                          placeholder="010 1234 5678"
                          className={`reg-input ${fieldErrors.phone ? 'is-error' : ''}`}
                          style={ltrIconInputStyle}
                        />
                        <Phone size={16} className="reg-input-icon" style={{ [isRtl ? 'right' : 'left']: '13px' }} />
                      </div>
                      {fieldErrors.phone && <span className="reg-field-error">{fieldErrors.phone}</span>}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          <button type="submit" className="btn btn-primary reg-primary-btn" style={{ marginTop: '6px' }}>
            <span>{isAr ? 'التالي' : 'Continue'}</span>
            {isRtl ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
          </button>
        </div>
      )}

      {/* ────────────────────── STEP 2: Role-Specific Profile (Zero-Friction Pickers) ────────────────────── */}
      {step === 2 && (
        <div key="step-2" className="reg-step-panel">
          <RegisterRoleFields
            role={role}
            grade={grade}
            setGrade={setGrade}
            track={track}
            setTrack={setTrack}
            governorate={governorate}
            setGovernorate={setGovernorate}
            parentPhone={parentPhone}
            setParentPhone={setParentPhone}
            studentCode={studentCode}
            setStudentCode={(val) => {
              setStudentCode(val);
              clearErrorFor('student_code');
            }}
            subject={subject}
            setSubject={setSubject}
            centerName={centerName}
            setCenterName={(val) => {
              setCenterName(val);
              clearErrorFor('center_name');
            }}
            fieldErrors={fieldErrors}
          />

          <div className="reg-actions-row">
            <button type="button" onClick={handleBack} className="reg-secondary-btn">
              {isRtl ? <ArrowRight size={15} /> : <ArrowLeft size={15} />}
              <span>{isAr ? 'رجوع' : 'Back'}</span>
            </button>
            <button type="submit" className="btn btn-primary reg-primary-btn" style={{ flex: 1 }}>
              <span>{isAr ? 'الخطوة الأخيرة' : 'Final Step'}</span>
              {isRtl ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
            </button>
          </div>
        </div>
      )}

      {/* ────────────────────── STEP 3: Password + Terms + Finish ────────────────────── */}
      {step === 3 && (
        <div key="step-3" className="reg-step-panel">
          {/* Calm summary strip of user's details */}
          <div className="reg-summary-strip">
            <div className="reg-summary-text">
              <strong style={{ color: 'var(--text-primary)' }}>{fullName.trim()}</strong>
              <span aria-hidden="true">·</span>
              <span>{roleSummaryLabel}</span>
              {role === 'student' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{getGradeLabel(grade, lang)}</span>
                </>
              )}
              {activeContactDisplay && (
                <>
                  <span aria-hidden="true">·</span>
                  <span dir="ltr">{activeContactDisplay}</span>
                </>
              )}
            </div>
            <button
              type="button"
              className="reg-summary-edit"
              onClick={() => {
                setErrorMsg('');
                setStep(1);
              }}
            >
              <PencilLine size={12} />
              <span>{isAr ? 'تعديل' : 'Edit'}</span>
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {/* Password */}
            <div>
              <label htmlFor="register-password" className="reg-field-label">
                {t('passwordLabel')}
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearErrorFor('password');
                  }}
                  placeholder="••••••••••"
                  className={`reg-input ${fieldErrors.password ? 'is-error' : ''}`}
                  style={{ paddingRight: '42px', paddingLeft: '42px' }}
                />
                <Lock size={16} className="reg-input-icon" style={{ [isRtl ? 'right' : 'left']: '13px' }} />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={isAr ? (showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور') : (showPassword ? 'Hide password' : 'Show password')}
                  aria-pressed={showPassword}
                  className="reg-eye-btn"
                  style={{ [isRtl ? 'left' : 'right']: '6px' }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {fieldErrors.password && <span className="reg-field-error">{fieldErrors.password}</span>}

              {/* Live visual password checklist */}
              <div className="reg-pw-checks" aria-live="polite">
                {[
                  { ok: pwChecks.length, label: isAr ? '10 أحرف فأكثر' : '10+ characters' },
                  { ok: pwChecks.mixed, label: isAr ? 'حرف كبير وصغير (A-a)' : 'Upper & lowercase' },
                  { ok: pwChecks.number, label: isAr ? 'رقم واحد على الأقل' : 'At least 1 number' },
                  { ok: pwChecks.symbol, label: isAr ? 'رمز خاص (@ ! #)' : 'Special symbol (@ ! #)' },
                ].map((item) => (
                  <div key={item.label} className={`reg-pw-check ${item.ok ? 'is-ok' : ''}`}>
                    <span className="reg-pw-dot">
                      {item.ok && <Check size={10} strokeWidth={3} />}
                    </span>
                    <span>{item.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <label htmlFor="register-password-confirm" className="reg-field-label" style={{ marginBottom: 0 }}>
                  {isAr ? 'تأكيد كلمة المرور' : 'Confirm Password'}
                </label>
                {passwordsMatch && (
                  <span style={{ fontSize: '11.5px', fontWeight: '700', color: 'var(--success)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Check size={13} strokeWidth={2.8} />
                    {isAr ? 'متطابقة' : 'Matched'}
                  </span>
                )}
              </div>
              <div style={{ position: 'relative' }}>
                <input
                  id="register-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={passwordConfirmation}
                  onChange={(e) => {
                    setPasswordConfirmation(e.target.value);
                    clearErrorFor('password_confirmation');
                  }}
                  placeholder="••••••••••"
                  className={`reg-input ${fieldErrors.password_confirmation ? 'is-error' : ''}`}
                  style={iconSidePadding}
                />
                <Lock size={16} className="reg-input-icon" style={{ [isRtl ? 'right' : 'left']: '13px' }} />
              </div>
              {fieldErrors.password_confirmation && (
                <span className="reg-field-error">{fieldErrors.password_confirmation}</span>
              )}
            </div>

            {/* Terms checkbox */}
            <label htmlFor="register-agree-terms" className="reg-terms-label">
              <input
                id="register-agree-terms"
                type="checkbox"
                required
                checked={agreedTerms}
                onChange={(e) => setAgreedTerms(e.target.checked)}
                style={{ accentColor: 'var(--primary)', width: '16px', height: '16px', flexShrink: 0 }}
              />
              <span>
                {isAr
                  ? 'أوافق على شروط الخدمة وسياسة الخصوصية الخاصة بمنصة متفوّق'
                  : 'I agree to Motafawweq Terms of Service and Privacy Policy'}
              </span>
            </label>
          </div>

          <div className="reg-actions-row">
            <button type="button" onClick={handleBack} disabled={isLoading} className="reg-secondary-btn">
              {isRtl ? <ArrowRight size={15} /> : <ArrowLeft size={15} />}
              <span>{isAr ? 'رجوع' : 'Back'}</span>
            </button>
            <button
              type="submit"
              disabled={isLoading || !agreedTerms}
              className="btn btn-primary reg-primary-btn"
              style={{ flex: 1 }}
            >
              {isLoading ? (
                <span>{isAr ? 'جاري إنشاء الحساب...' : 'Creating Account...'}</span>
              ) : (
                <>
                  <span>{t('signUpBtn')}</span>
                  {isRtl ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </form>
  );
};
