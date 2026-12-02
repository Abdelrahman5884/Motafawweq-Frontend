import React, { useState, useEffect } from 'react';
import { ShieldAlert, CheckCircle2, RotateCw, Clock, MailCheck, LogOut } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';

export const EmailVerificationBanner = ({ variant = 'banner' }) => {
  const { isAuthenticated, currentUser, verifyEmailOtp, resendEmailOtp, logout } = useAuth();
  const { lang, isRtl } = useLanguage();

  const [code, setCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text: string }

  useEffect(() => {
    const applySyncedOtp = (payload) => {
      const syncedCode = String(payload?.code || '').replace(/\D/g, '').slice(0, 6);
      if (syncedCode.length !== 6) return;
      const syncedEmail = String(payload?.email || '').trim().toLowerCase();
      const userEmail = String(currentUser?.email || '').trim().toLowerCase();
      if (syncedEmail && userEmail && syncedEmail !== userEmail) return;
      setCode(syncedCode);
      setFeedback({
        type: 'success',
        text: lang === 'ar'
          ? `تم نسخ وملء الرمز (${syncedCode}) تلقائياً!`
          : `Code (${syncedCode}) copied and filled automatically!`
      });
    };

    // Check if an OTP was just synced in the last 2 minutes
    try {
      const saved = localStorage.getItem('motafawweq_otp_sync');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.ts && Date.now() - parsed.ts < 120000) {
          applySyncedOtp(parsed);
        }
      }
    } catch {
      // ignore
    }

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
  }, [lang, currentUser?.email]);

  if (!isAuthenticated || !currentUser) return null;

  const isUnverified = currentUser.email_verified === false;
  const isPendingApproval = currentUser.status === 'pending';

  if (!isUnverified && !isPendingApproval) return null;

  const handleVerify = async (e) => {
    e.preventDefault();
    if (code.length !== 6) return;
    setIsSubmitting(true);
    setFeedback(null);

    try {
      await verifyEmailOtp(code);
      setCode('');
      setFeedback({
        type: 'success',
        text: lang === 'ar' ? 'تم تأكيد البريد الإلكتروني بنجاح!' : 'Email verified successfully!'
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || (lang === 'ar' ? 'الرمز غير صحيح أو منتهي الصلاحية.' : 'Invalid or expired code.')
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    setIsResending(true);
    setFeedback(null);

    try {
      await resendEmailOtp();
      setFeedback({
        type: 'success',
        text: lang === 'ar' ? 'تم إرسال رمز تحقق جديد إلى بريدك الإلكتروني.' : 'New verification code sent to your email.'
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || (lang === 'ar' ? 'يرجى الانتظار قليلاً قبل طلب رمز جديد.' : 'Please wait before requesting a new code.')
      });
    } finally {
      setIsResending(false);
    }
  };

  if (variant === 'gate') {
    const isAr = lang === 'ar';
    return (
      <div
        style={{
          minHeight: 'calc(100vh - 140px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '28px 16px',
          direction: isRtl ? 'rtl' : 'ltr',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '480px',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '20px',
            padding: '32px 28px',
            boxShadow: '0 14px 40px rgba(15, 23, 42, 0.08)',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: '58px',
              height: '58px',
              borderRadius: '16px',
              margin: '0 auto 16px',
              backgroundColor: isUnverified ? 'rgba(245, 158, 11, 0.12)' : 'rgba(21, 136, 199, 0.12)',
              color: isUnverified ? '#D97706' : 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {isUnverified ? <MailCheck size={28} /> : <Clock size={28} />}
          </div>

          <h2 style={{ margin: '0 0 8px', fontSize: '20px', fontWeight: '900', color: 'var(--text-primary)' }}>
            {isUnverified
              ? isAr
                ? 'تأكيد البريد الإلكتروني لتفعيل حسابك'
                : 'Verify your email to unlock your account'
              : isAr
                ? 'حسابك قيد المراجعة والاعتماد'
                : 'Your account is pending approval'}
          </h2>

          <p style={{ margin: '0 0 22px', fontSize: '13.5px', lineHeight: 1.7, color: 'var(--text-secondary)' }}>
            {isUnverified
              ? isAr
                ? `أرسلنا رمز تحقق مكوّناً من 6 أرقام إلى بريدك الإلكتروني (${currentUser.email}). أدخل الرمز أدناه لبدء استخدام المنصة فوراً.`
                : `We sent a 6-digit verification code to ${currentUser.email}. Enter it below to unlock your workspace immediately.`
              : isAr
                ? 'حسابك قيد المراجعة والاعتماد من قِبل إدارة المنصة. سيتم تفعيل كامل الصلاحيات فور الموافقة.'
                : 'Your account is pending administrator approval. Full access will unlock automatically once approved.'}
          </p>

          {isUnverified && (
            <form onSubmit={handleVerify} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input
                type="text"
                inputMode="numeric"
                autoFocus
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                onPaste={(e) => {
                  e.preventDefault();
                  const pasted = (e.clipboardData || window.clipboardData).getData('text');
                  setCode(String(pasted || '').replace(/\D/g, '').slice(0, 6));
                }}
                placeholder="000000"
                dir="ltr"
                style={{
                  width: '100%',
                  padding: '13px 16px',
                  borderRadius: '12px',
                  border: '1.5px solid var(--border-medium)',
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-primary)',
                  fontWeight: '900',
                  letterSpacing: '8px',
                  textAlign: 'center',
                  fontSize: '20px',
                }}
              />

              {feedback && (
                <div
                  style={{
                    fontSize: '12.5px',
                    fontWeight: '700',
                    color: feedback.type === 'success' ? 'var(--success, #16a34a)' : 'var(--error, #dc2626)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                  }}
                >
                  {feedback.type === 'success' && <CheckCircle2 size={15} />}
                  <span>{feedback.text}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting || code.length !== 6}
                className="btn btn-primary"
                style={{ width: '100%', padding: '12px', fontSize: '14px', fontWeight: '800', borderRadius: '12px' }}
              >
                {isSubmitting
                  ? isAr
                    ? 'جاري التأكيد...'
                    : 'Verifying...'
                  : isAr
                    ? 'تأكيد الرمز والمتابعة'
                    : 'Verify & Continue'}
              </button>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginTop: '4px' }}>
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={isResending}
                  style={{
                    padding: '8px 12px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-medium)',
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--text-secondary)',
                    fontSize: '12.5px',
                    fontWeight: '700',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <RotateCw size={13} />
                  <span>{isAr ? 'إعادة إرسال الرمز' : 'Resend Code'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => logout()}
                  style={{
                    padding: '8px 12px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'transparent',
                    color: 'var(--text-muted)',
                    fontSize: '12.5px',
                    fontWeight: '700',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <LogOut size={13} />
                  <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{
      padding: '10px 20px',
      backgroundColor: 'var(--primary-surface)',
      borderBottom: '1px solid var(--border-medium)',
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '12px',
      fontSize: '13px'
    }}>
      {isUnverified ? (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-primary)' }}>
            <ShieldAlert size={17} color="var(--warning, #f59e0b)" />
            <span>
              {lang === 'ar'
                ? `يرجى تأكيد بريدك الإلكتروني (${currentUser.email}) بإدخال الرمز المكون من 6 أرقام:`
                : `Please verify your email (${currentUser.email}) with the 6-digit OTP code:`}
            </span>
          </div>

          <form onSubmit={handleVerify} style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <input
              type="text"
              inputMode="numeric"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              onPaste={(e) => {
                e.preventDefault();
                const pasted = (e.clipboardData || window.clipboardData).getData('text');
                setCode(String(pasted || '').replace(/\D/g, '').slice(0, 6));
              }}
              placeholder="000000"
              dir="ltr"
              style={{
                width: '105px',
                padding: '6px 10px',
                borderRadius: 'var(--radius-sm, 6px)',
                border: '1px solid var(--border-medium)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontWeight: '800',
                letterSpacing: '3px',
                textAlign: 'center',
                fontSize: '13px'
              }}
            />
            <button
              type="submit"
              disabled={isSubmitting || code.length !== 6}
              className="btn btn-primary"
              style={{ padding: '6px 12px', fontSize: '12px', fontWeight: '700' }}
            >
              {isSubmitting
                ? (lang === 'ar' ? 'جاري التأكيد...' : 'Verifying...')
                : (lang === 'ar' ? 'تأكيد الرمز' : 'Verify')}
            </button>
            <button
              type="button"
              onClick={handleResend}
              disabled={isResending}
              style={{
                padding: '6px 10px',
                borderRadius: 'var(--radius-sm, 6px)',
                border: '1px solid var(--border-medium)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <RotateCw size={12} />
              <span>{lang === 'ar' ? 'إعادة إرسال' : 'Resend'}</span>
            </button>

            {feedback && (
              <span style={{
                fontSize: '12px',
                fontWeight: '600',
                color: feedback.type === 'success' ? 'var(--success, #16a34a)' : 'var(--error, #dc2626)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}>
                {feedback.type === 'success' && <CheckCircle2 size={14} />}
                {feedback.text}
              </span>
            )}
          </form>
        </>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-primary)' }}>
          <Clock size={16} color="var(--primary)" />
          <span>
            {lang === 'ar'
              ? 'حسابك قيد المراجعة والاعتماد من قِبل إدارة المنصة. سيتم تفعيل كامل الصلاحيات فور الموافقة.'
              : 'Your account is pending administrator approval.'}
          </span>
        </div>
      )}
    </div>
  );
};

