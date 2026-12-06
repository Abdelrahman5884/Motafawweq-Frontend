import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import {
  ForgotPasswordStep1Request,
  ForgotPasswordStep2Otp,
  ForgotPasswordStep3NewPassword,
  ForgotPasswordStep4Success
} from '../../features/auth/forgot-password';

export const ForgotPasswordPage = () => {
  const { currentUser, requestPasswordReset, verifyOtp, completePasswordReset } = useAuth();
  const { lang, isRtl } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();

  const [step, setStep] = useState(1); // 1: request, 2: verify OTP, 3: set new password, 4: success
  const [emailOrPhone, setEmailOrPhone] = useState(() => {
    const saved = currentUser?.email;
    if (saved && !saved.endsWith('@motafawweq.me')) return saved;
    return location.state?.email || searchParams.get('email') || '';
  });
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Handle clicking the Copy Icon in the email (?email=...&code=...) and sync across open tabs
  useEffect(() => {
    const urlEmail = searchParams.get('email');
    const urlCode = String(searchParams.get('code') || '').replace(/\D/g, '').slice(0, 6);

    if (urlCode.length === 6) {
      if (urlEmail) setEmailOrPhone(urlEmail);
      setOtpCode(urlCode);
      setStep(2);
      setInfoMsg(
        lang === 'ar'
          ? 'تم نسخ وملء رمز التحقق تلقائياً من البريد الإلكتروني.'
          : 'Verification code copied and filled automatically from your email.'
      );

      // Copy to clipboard if permitted by browser
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(urlCode).catch(() => {});
      }

      // Broadcast to any already-open /forgot-password tab so it fills there immediately too
      try {
        localStorage.setItem(
          'motafawweq_otp_sync',
          JSON.stringify({ email: urlEmail || '', code: urlCode, ts: Date.now() })
        );
        if (typeof BroadcastChannel !== 'undefined') {
          const ch = new BroadcastChannel('motafawweq_otp');
          ch.postMessage({ email: urlEmail || '', code: urlCode });
          ch.close();
        }
      } catch {
        // ignore storage errors
      }

      // Remove code from address bar for security
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, lang]);

  // Listen for OTP copied from email in another tab
  useEffect(() => {
    const applySyncedOtp = (payload) => {
      const cleanCode = String(payload?.code || '').replace(/\D/g, '');
      if (!/^\d{6}$/.test(cleanCode)) return;
      const incomingEmail = String(payload?.email || '').trim().toLowerCase();
      const currentEmail = String(emailOrPhone || '').trim().toLowerCase();
      // SECURITY: Only accept cross-tab OTP when it matches the already-entered account email
      if (!currentEmail || (incomingEmail && incomingEmail !== currentEmail)) return;

      setOtpCode(cleanCode);
      setStep(2);
      setInfoMsg(
        lang === 'ar'
          ? 'تم نسخ وملء رمز التحقق تلقائياً من البريد الإلكتروني.'
          : 'Verification code copied and filled automatically from your email.'
      );
      try {
        localStorage.removeItem('motafawweq_otp_sync');
      } catch {
        // ignore
      }
    };

    const onStorage = (e) => {
      if (e.key === 'motafawweq_otp_sync' && e.newValue) {
        try {
          applySyncedOtp(JSON.parse(e.newValue));
        } catch {
          // ignore
        }
      }
    };

    window.addEventListener('storage', onStorage);
    let ch = null;
    if (typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel('motafawweq_otp');
      ch.onmessage = (ev) => applySyncedOtp(ev.data);
    }

    return () => {
      window.removeEventListener('storage', onStorage);
      if (ch) ch.close();
    };
  }, [lang, emailOrPhone]);

  const handleRequestOtp = async (e) => {
    if (e) e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');
    setInfoMsg('');

    try {
      await requestPasswordReset(emailOrPhone);
      setInfoMsg(
        lang === 'ar'
          ? 'تم إرسال رمز التحقق المكون من 6 أرقام إلى بريدك الإلكتروني (صالح لمدة 10 دقائق).'
          : 'A 6-digit verification code has been sent to your email (valid for 10 minutes).'
      );
      setStep(2);
    } catch (err) {
      const fieldErrors = err?.getFieldErrors ? err.getFieldErrors() : {};
      setErrorMsg(
        fieldErrors.email ||
          err?.message ||
          (lang === 'ar' ? 'تعذر إرسال رمز التحقق، يرجى التأكد من البريد الإلكتروني.' : 'Could not send verification code.')
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!/^\d{6}$/.test(String(otpCode).trim())) {
      setErrorMsg(
        lang === 'ar'
          ? 'رمز التحقق يجب أن يتكون من 6 أرقام.'
          : 'OTP code must be 6 digits.'
      );
      return;
    }

    setIsLoading(true);
    try {
      await verifyOtp(otpCode, emailOrPhone);
      setStep(3);
    } catch (err) {
      const fieldErrors = err?.getFieldErrors ? err.getFieldErrors() : {};
      setErrorMsg(
        fieldErrors.code ||
          err?.message ||
          (lang === 'ar' ? 'رمز التحقق غير صحيح أو منتهي الصلاحية.' : 'Invalid or expired verification code.')
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSetNewPassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setErrorMsg(lang === 'ar' ? 'كلمتا المرور غير متطابقتين' : 'Passwords do not match');
      return;
    }
    setIsLoading(true);
    setErrorMsg('');

    try {
      await completePasswordReset({
        email: emailOrPhone,
        code: otpCode,
        newPassword,
        confirmPassword
      });
      setStep(4);
    } catch (err) {
      const fieldErrors = err?.getFieldErrors ? err.getFieldErrors() : {};
      // If the OTP code itself was rejected by backend, return user to Step 2
      if (fieldErrors.code) {
        setStep(2);
        setErrorMsg(fieldErrors.code);
      } else {
        setErrorMsg(
          err?.message ||
            (lang === 'ar' ? 'فشل إعادة تعيين كلمة المرور.' : 'Failed to reset password.')
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-page-container">
      <div className="auth-split-card">
        {/* Form Panel */}
        <div className="auth-split-form">
          {step === 1 && (
            <ForgotPasswordStep1Request
              emailOrPhone={emailOrPhone}
              setEmailOrPhone={setEmailOrPhone}
              errorMsg={errorMsg}
              isLoading={isLoading}
              onSubmit={handleRequestOtp}
            />
          )}

          {step === 2 && (
            <ForgotPasswordStep2Otp
              emailOrPhone={emailOrPhone}
              otpCode={otpCode}
              setOtpCode={setOtpCode}
              errorMsg={errorMsg}
              infoMsg={infoMsg}
              isLoading={isLoading}
              onResend={() => handleRequestOtp()}
              onChangeEmail={() => {
                setErrorMsg('');
                setInfoMsg('');
                setOtpCode('');
                setStep(1);
              }}
              onSubmit={handleVerifyOtp}
            />
          )}

          {step === 3 && (
            <ForgotPasswordStep3NewPassword
              newPassword={newPassword}
              setNewPassword={setNewPassword}
              confirmPassword={confirmPassword}
              setConfirmPassword={setConfirmPassword}
              errorMsg={errorMsg}
              isLoading={isLoading}
              onSubmit={handleSetNewPassword}
            />
          )}

          {step === 4 && <ForgotPasswordStep4Success />}

          {step !== 4 && (
            <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '13px' }}>
              <Link
                to={searchParams.get('role') ? `/login?role=${encodeURIComponent(searchParams.get('role'))}` : '/login'}
                style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontWeight: '600' }}
              >
                {lang === 'ar' ? 'تذكرت كلمة المرور؟ تسجيل الدخول' : 'Remembered password? Sign in'}
              </Link>
            </div>
          )}

          {/* Back to Home */}
          <div style={{ textAlign: 'center', marginTop: '14px' }}>
            <Link to="/" style={{ color: 'var(--text-muted)', fontSize: '12px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              {isRtl ? <ArrowRight size={13} /> : <ArrowLeft size={13} />}
              {lang === 'ar' ? 'العودة للصفحة الرئيسية' : 'Back to Home'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
