import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BellRing, BellOff, ArrowLeft, ArrowRight, CreditCard, Volume2 } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAdminNotifications } from '../../hooks/useAdminNotifications';

export const AdminSubscriptionAlarmBar = () => {
  const navigate = useNavigate();
  const { lang, isRtl } = useLanguage();
  const isAr = lang === 'ar';

  const {
    isEnabled,
    hasActiveAlarm,
    activeAlarmCount,
    activeAlarmItem,
    isAlarmRinging,
    stopAlarm,
  } = useAdminNotifications();

  const [stopping, setStopping] = useState(false);

  if (!isEnabled || (!hasActiveAlarm && !isAlarmRinging)) {
    return null;
  }

  const title = isAr
    ? activeAlarmItem?.titleAr || '🚨 طلب اشتراك جديد بانتظار المراجعة والاعتماد!'
    : activeAlarmItem?.titleEn || '🚨 New Subscription Request Awaiting Approval!';

  const body = isAr
    ? activeAlarmItem?.bodyAr || 'أرسل أحد المستخدمين طلب ترقية باقة وإيصال دفع بانتظار قرار الإدارة.'
    : activeAlarmItem?.bodyEn || 'A user submitted a paid subscription upgrade request awaiting review.';

  const targetUrl =
    activeAlarmItem?.actionUrl && activeAlarmItem.actionUrl.startsWith('/')
      ? activeAlarmItem.actionUrl
      : '/admin/dashboard?tab=financials&sub=approvals';

  const handleStopAlarm = async () => {
    if (stopping) return;
    setStopping(true);
    try {
      await stopAlarm({ acknowledgeOnServer: true });
    } finally {
      setStopping(false);
    }
  };

  const handleReviewNow = async () => {
    if (stopping) return;
    setStopping(true);
    try {
      await stopAlarm({ acknowledgeOnServer: true });
    } finally {
      setStopping(false);
    }
    navigate(targetUrl);
  };

  return (
    <div
      role="alertdialog"
      aria-live="assertive"
      aria-label={isAr ? 'منبه طلبات الاشتراك الجديدة' : 'New Subscription Request Alarm'}
      dir={isRtl ? 'rtl' : 'ltr'}
      style={{
        position: 'fixed',
        top: '74px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 2500,
        width: 'min(760px, calc(100vw - 24px))',
        borderRadius: '18px',
        background: 'linear-gradient(135deg, #991B1B 0%, #DC2626 52%, #EA580C 100%)',
        color: '#FFFFFF',
        padding: '14px 18px',
        boxShadow: '0 20px 50px rgba(220, 38, 38, 0.45), 0 0 0 2px rgba(254, 202, 202, 0.4)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '14px',
        animation: isAlarmRinging ? 'mfq-admin-alarm-glow 1.35s ease-in-out infinite' : 'none',
      }}
    >
      <style>{`
        @keyframes mfq-admin-alarm-shake {
          0%, 100% { transform: rotate(0deg) scale(1); }
          15% { transform: rotate(-16deg) scale(1.08); }
          30% { transform: rotate(16deg) scale(1.08); }
          45% { transform: rotate(-12deg) scale(1.05); }
          60% { transform: rotate(12deg) scale(1.05); }
          75% { transform: rotate(-6deg) scale(1.02); }
        }
        @keyframes mfq-admin-alarm-glow {
          0%, 100% {
            box-shadow: 0 20px 50px rgba(220, 38, 38, 0.42), 0 0 0 2px rgba(254, 226, 226, 0.45);
          }
          50% {
            box-shadow: 0 24px 62px rgba(239, 68, 68, 0.72), 0 0 0 5px rgba(254, 202, 202, 0.85);
          }
        }
      `}</style>

      {/* Left: Animated Bell + Details */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '13px', flex: '1 1 320px', minWidth: 0 }}>
        <div
          style={{
            width: '46px',
            height: '46px',
            borderRadius: '14px',
            backgroundColor: 'rgba(255, 255, 255, 0.2)',
            border: '1px solid rgba(255, 255, 255, 0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            animation: isAlarmRinging ? 'mfq-admin-alarm-shake 0.85s ease-in-out infinite' : 'none',
          }}
        >
          <BellRing size={23} color="#FFFFFF" strokeWidth={2.3} />
        </div>

        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '3px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '11px',
                fontWeight: '800',
                padding: '2px 8px',
                borderRadius: '999px',
                backgroundColor: 'rgba(255, 255, 255, 0.22)',
                color: '#FFFFFF',
              }}
            >
              <Volume2 size={11} />
              {isAlarmRinging
                ? isAr
                  ? 'المنبه يرن الآن'
                  : 'ALARM RINGING'
                : isAr
                ? 'طلب اشتراك معلّق'
                : 'PENDING REQUEST'}
            </span>
            {activeAlarmCount > 1 && (
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: '800',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  backgroundColor: '#FEF08A',
                  color: '#7C2D12',
                }}
              >
                {isAr ? `${activeAlarmCount} طلبات معلّقة` : `${activeAlarmCount} pending`}
              </span>
            )}
          </div>

          <div
            style={{
              fontSize: '14.5px',
              fontWeight: '800',
              lineHeight: 1.35,
              fontFamily: 'var(--font-arabic)',
              color: '#FFFFFF',
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: '12.5px',
              lineHeight: 1.45,
              color: 'rgba(255, 255, 255, 0.92)',
              marginTop: '2px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
            }}
          >
            {body}
          </div>
        </div>
      </div>

      {/* Right: Action Buttons */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0, flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={handleReviewNow}
          disabled={stopping}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '9px 15px',
            borderRadius: '12px',
            border: 'none',
            backgroundColor: '#FFFFFF',
            color: '#991B1B',
            fontSize: '13px',
            fontWeight: '800',
            cursor: stopping ? 'wait' : 'pointer',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.18)',
          }}
        >
          <CreditCard size={15} />
          <span>{isAr ? 'مراجعة الطلب الآن' : 'Review Request Now'}</span>
          {isRtl ? <ArrowLeft size={14} /> : <ArrowRight size={14} />}
        </button>

        <button
          type="button"
          onClick={handleStopAlarm}
          disabled={stopping}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '9px 14px',
            borderRadius: '12px',
            border: '1.5px solid rgba(255, 255, 255, 0.55)',
            backgroundColor: 'rgba(15, 23, 42, 0.28)',
            color: '#FFFFFF',
            fontSize: '13px',
            fontWeight: '800',
            cursor: stopping ? 'wait' : 'pointer',
          }}
        >
          <BellOff size={15} />
          <span>{isAr ? 'إيقاف المنبه' : 'Stop Alarm'}</span>
        </button>
      </div>
    </div>
  );
};
