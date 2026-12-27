import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Calendar,
  Sparkles,
  XCircle,
  Loader2,
  Zap,
  AlertTriangle,
  OctagonAlert,
  PlusCircle,
  Clock,
  ChevronDown,
  ChevronUp,
  X,
} from 'lucide-react';
import { AI_CREDIT_PACKS } from '../../../constants/studentPlanFeatures';

function formatCredits(val) {
  const n = Number(val || 0);
  if (!Number.isFinite(n)) return '0';
  return Number.isInteger(n) ? n.toLocaleString() : n.toFixed(2).replace(/\.?0+$/, '');
}

export const ActiveSubscriptionBanner = ({
  activeSub,
  lang = 'ar',
  isRtl = true,
  onUpgrade,
  upgradeLabelOverride = null,
  hideUpgrade = false,
  onCancel = null,
  isCancelling = false,
  cancelLabel = null,
  aiCredits = null,
  creditPacks = null,
  onSelectCreditPack = null,
  onCancelPendingCreditPurchase = null,
  isCancellingCreditPurchase = false,
  defaultTopUpOpen = false,
  topUpRef = null,
}) => {
  const isAr = lang === 'ar';
  const cur = isAr ? 'ج.م' : 'EGP';

  const tier = activeSub?.planTier || 'free';
  const isFree = Boolean(activeSub?.isFree || tier === 'free');
  const isFreePromo = Boolean(!isFree && activeSub?.isFreePromo);
  const isMaxPlan = tier === 'pro' && activeSub?.billingPeriod === 'annual';

  const hasCreditsSection = Boolean(aiCredits);
  const planTotal = Number(aiCredits?.planCreditsTotal ?? 0);
  const extraBalance = Number(aiCredits?.extraCreditsBalance ?? 0);
  const usedThisCycle = Number(aiCredits?.usedThisCycle ?? 0);
  const remaining = Number(aiCredits?.remainingCredits ?? 0);
  const totalBudget = Number(aiCredits?.totalBudget ?? Math.max(planTotal + extraBalance, usedThisCycle + remaining));
  const usagePercent = Math.min(
    100,
    Math.max(0, Number(aiCredits?.usagePercent ?? (totalBudget > 0 ? (usedThisCycle / totalBudget) * 100 : 0)))
  );
  const isExhausted = !isFree && Boolean(aiCredits?.isExhausted ?? remaining <= 0);
  const isWarning80 = !isFree && Boolean(aiCredits?.isWarning80 ?? (!isExhausted && usagePercent >= 80));
  const pendingPurchase = aiCredits?.pendingPurchase || null;
  const latestRejectedPurchase = aiCredits?.latestRejectedPurchase || null;
  const recentTransactions = Array.isArray(aiCredits?.recentTransactions) ? aiCredits.recentTransactions : [];
  const availablePacks =
    Array.isArray(creditPacks) && creditPacks.length > 0
      ? creditPacks
      : Array.isArray(aiCredits?.packs) && aiCredits.packs.length > 0
        ? aiCredits.packs
        : AI_CREDIT_PACKS;
  const resetsDate = aiCredits?.cycleResetsAt ? String(aiCredits.cycleResetsAt).slice(0, 10) : null;

  const [showTopUp, setShowTopUp] = useState(
    Boolean(defaultTopUpOpen || isExhausted || isWarning80 || pendingPurchase)
  );
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    if (defaultTopUpOpen && !isFree) {
      setShowTopUp(true);
    }
  }, [defaultTopUpOpen, isFree]);

  if (!activeSub) return null;

  const upgradeLabel = upgradeLabelOverride
    ? upgradeLabelOverride
    : tier === 'pro'
      ? isAr ? 'تحويل للسنوي' : 'Switch to Yearly'
      : tier === 'plus'
        ? isAr ? 'ترقية لبرو' : 'Upgrade to Pro'
        : isAr ? 'ترقية الباقة' : 'Upgrade';

  const barColor = isExhausted
    ? '#DC2626'
    : isWarning80
      ? '#D97706'
      : 'var(--primary)';

  const priceDisplay = isFree
    ? isAr ? 'مجاناً' : 'Free'
    : Number(activeSub.amountEgp || 0) === 0
      ? isAr ? 'مجاني (عرض)' : 'Free Promo'
      : `${Number(activeSub.amountEgp || 0).toLocaleString()} ${cur}`;

  return (
    <div
      ref={topUpRef}
      id="active-plan-banner"
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: `1.5px solid ${isExhausted ? 'rgba(220, 38, 38, 0.4)' : isWarning80 ? 'rgba(245, 158, 11, 0.45)' : 'var(--border-medium)'}`,
        borderRadius: '16px',
        padding: '18px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        direction: isRtl ? 'rtl' : 'ltr',
        fontFamily: isRtl
          ? 'var(--font-arabic), "Cairo", system-ui, sans-serif'
          : 'var(--font-heading), "Outfit", sans-serif',
      }}
    >
      {/* Top Row: Active Plan Summary + Actions */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', minWidth: 0 }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '11px',
              backgroundColor: 'var(--primary-surface)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <ShieldCheck size={20} />
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '17px', fontWeight: '900', color: 'var(--text-primary)', margin: 0 }}>
                {isAr ? activeSub.planNameAr : activeSub.planNameEn || activeSub.planNameAr}
              </h2>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: '800',
                  padding: '2px 8px',
                  borderRadius: '99px',
                  backgroundColor: isFreePromo ? 'rgba(16, 185, 129, 0.14)' : 'var(--primary-surface)',
                  color: isFreePromo ? '#059669' : 'var(--primary)',
                }}
              >
                {priceDisplay}
              </span>
            </div>

            {!isFree && activeSub.renewalDate && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px', fontWeight: '600' }}>
                <Calendar size={12} />
                <span>
                  {isAr
                    ? `حتى ${activeSub.renewalDate} • متبقي ${activeSub.daysRemaining ?? 0} يوم`
                    : `Until ${activeSub.renewalDate} • ${activeSub.daysRemaining ?? 0}d left`}
                </span>
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {!hideUpgrade && onUpgrade && !isMaxPlan && (
            <button
              type="button"
              onClick={onUpgrade}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '8px 14px',
                borderRadius: '10px',
                backgroundColor: 'var(--primary)',
                color: '#FFFFFF',
                border: 'none',
                fontSize: '12.5px',
                fontWeight: '800',
                cursor: 'pointer',
              }}
            >
              <Sparkles size={13} />
              <span>{upgradeLabel}</span>
            </button>
          )}

          {onCancel && !isFree && (
            <button
              type="button"
              disabled={isCancelling}
              onClick={onCancel}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '8px 13px',
                borderRadius: '10px',
                backgroundColor: 'transparent',
                color: '#DC2626',
                border: '1px solid rgba(239, 68, 68, 0.35)',
                fontSize: '12px',
                fontWeight: '800',
                cursor: isCancelling ? 'wait' : 'pointer',
                opacity: isCancelling ? 0.7 : 1,
              }}
            >
              {isCancelling ? <Loader2 size={13} className="animate-spin" /> : <XCircle size={13} />}
              <span>{cancelLabel || (isAr ? 'إلغاء' : 'Cancel')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Compact AI Credits Section (Paid Plans Only) */}
      {hasCreditsSection && !isFree && (
        <div
          id="ai-credits-section"
          style={{
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <Zap size={15} color={barColor} />
              <span style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-primary)' }}>
                {isAr ? 'رصيد AI:' : 'AI Credits:'}
              </span>
              <span style={{ fontSize: '14px', fontWeight: '900', color: barColor, fontVariantNumeric: 'tabular-nums' }}>
                {formatCredits(remaining)} / {formatCredits(totalBudget)} {isAr ? 'كريدت' : 'cr'}
              </span>
              {resetsDate && (
                <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: '600' }}>
                  • {isAr ? `التجديد ${resetsDate}` : `Resets ${resetsDate}`}
                </span>
              )}
            </div>

            {onSelectCreditPack && (
              <button
                type="button"
                onClick={() => setShowTopUp((prev) => !prev)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 12px',
                  borderRadius: '9px',
                  border: showTopUp ? '1px solid var(--primary)' : 'none',
                  backgroundColor: showTopUp
                    ? 'var(--primary-surface)'
                    : isExhausted
                      ? '#DC2626'
                      : 'var(--primary)',
                  color: showTopUp ? 'var(--primary)' : '#FFFFFF',
                  fontSize: '12px',
                  fontWeight: '800',
                  cursor: 'pointer',
                }}
              >
                <PlusCircle size={13} />
                <span>{showTopUp ? (isAr ? 'إخفاء' : 'Hide') : (isAr ? 'شحن كريدت' : 'Top Up')}</span>
                {showTopUp ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            )}
          </div>

          <div style={{ width: '100%', height: '7px', borderRadius: '999px', backgroundColor: 'var(--bg-subtle)', overflow: 'hidden' }}>
            <div
              style={{
                width: `${totalBudget > 0 ? usagePercent : 100}%`,
                height: '100%',
                borderRadius: '999px',
                backgroundColor: barColor,
                transition: 'width 0.35s ease',
              }}
            />
          </div>

          {(isExhausted || isWarning80) && (
            <div
              role="alert"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 12px',
                borderRadius: '10px',
                backgroundColor: isExhausted ? 'rgba(220, 38, 38, 0.08)' : 'rgba(245, 158, 11, 0.1)',
                color: isExhausted ? '#B91C1C' : '#B45309',
                fontSize: '12px',
                fontWeight: '800',
              }}
            >
              {isExhausted ? <OctagonAlert size={15} style={{ flexShrink: 0 }} /> : <AlertTriangle size={15} style={{ flexShrink: 0 }} />}
              <span>
                {isExhausted
                  ? isAr ? 'انتهى رصيد AI. اشحن كريدت للمتابعة.' : 'AI credits depleted. Top up to continue.'
                  : isAr ? `تبقّى ${formatCredits(remaining)} كريدت فقط.` : `Only ${formatCredits(remaining)} credits left.`}
              </span>
            </div>
          )}

          {pendingPurchase && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px',
                padding: '10px 12px',
                borderRadius: '10px',
                backgroundColor: 'rgba(245, 158, 11, 0.1)',
                border: '1px solid rgba(245, 158, 11, 0.35)',
                fontSize: '12.5px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '800', color: 'var(--text-primary)' }}>
                <Clock size={15} color="#D97706" />
                <span>
                  {isAr
                    ? `طلب شحن ${pendingPurchase.creditsAmount} كريدت (${pendingPurchase.amountEgp} ج.م) قيد المراجعة`
                    : `Pending +${pendingPurchase.creditsAmount} cr (${pendingPurchase.amountEgp} EGP)`}
                </span>
              </div>
              {onCancelPendingCreditPurchase && (
                <button
                  type="button"
                  disabled={isCancellingCreditPurchase}
                  onClick={onCancelPendingCreditPurchase}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '5px 10px',
                    borderRadius: '8px',
                    border: '1px solid rgba(220, 38, 38, 0.35)',
                    backgroundColor: 'var(--bg-surface)',
                    color: '#DC2626',
                    fontSize: '11.5px',
                    fontWeight: '800',
                    cursor: 'pointer',
                  }}
                >
                  <X size={12} />
                  <span>{isAr ? 'إلغاء' : 'Cancel'}</span>
                </button>
              )}
            </div>
          )}

          {!pendingPurchase && latestRejectedPurchase && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 12px',
                borderRadius: '10px',
                backgroundColor: 'rgba(220, 38, 38, 0.08)',
                color: '#B91C1C',
                fontSize: '12px',
                fontWeight: '700',
              }}
            >
              <XCircle size={15} style={{ flexShrink: 0 }} />
              <span>
                {isAr
                  ? `تم رفض آخر طلب شحن: ${latestRejectedPurchase.rejectionReason || 'تحقق من الإيصال.'}`
                  : `Last top-up rejected: ${latestRejectedPurchase.rejectionReason || 'Check receipt.'}`}
              </span>
            </div>
          )}

          {showTopUp && onSelectCreditPack && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
                gap: '10px',
                paddingTop: '4px',
              }}
            >
              {availablePacks.map((pack) => {
                const isPopular = Boolean(pack.popular);
                return (
                  <div
                    key={pack.key}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '12px',
                      backgroundColor: isPopular ? 'var(--primary-surface)' : 'var(--bg-subtle)',
                      border: isPopular ? '1.5px solid var(--primary)' : '1px solid var(--border-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: '900', color: 'var(--text-primary)' }}>
                        +{pack.credits} {isAr ? 'كريدت' : 'cr'}
                      </div>
                      <div style={{ fontSize: '12.5px', fontWeight: '800', color: 'var(--primary)' }}>
                        {Number(pack.priceEgp).toLocaleString()} {cur}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={Boolean(pendingPurchase)}
                      onClick={() => onSelectCreditPack(pack)}
                      style={{
                        padding: '7px 14px',
                        borderRadius: '9px',
                        border: 'none',
                        backgroundColor: pendingPurchase ? 'var(--border-medium)' : 'var(--primary)',
                        color: '#FFFFFF',
                        fontSize: '12px',
                        fontWeight: '800',
                        cursor: pendingPurchase ? 'not-allowed' : 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {pendingPurchase ? (isAr ? 'معلّق' : 'Pending') : (isAr ? 'شحن' : 'Buy')}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {recentTransactions.length > 0 && (
            <div>
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  color: 'var(--text-secondary)',
                  fontSize: '12px',
                  fontWeight: '700',
                }}
              >
                <span>{isAr ? `السجل (${recentTransactions.length})` : `History (${recentTransactions.length})`}</span>
                {showHistory ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>

              {showHistory && (
                <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {recentTransactions.slice(0, 8).map((tx, idx) => {
                    const isCredit = Number(tx.amount || 0) > 0;
                    return (
                      <div
                        key={tx.id || idx}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px',
                          padding: '7px 10px',
                          borderRadius: '9px',
                          backgroundColor: 'var(--bg-subtle)',
                          fontSize: '12px',
                        }}
                      >
                        <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>
                          {isAr ? tx.descriptionAr || tx.action : tx.descriptionEn || tx.action}
                        </span>
                        <span style={{ fontWeight: '900', color: isCredit ? '#059669' : 'var(--text-secondary)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                          {isCredit ? `+${formatCredits(tx.amount)}` : formatCredits(tx.amount)} {isAr ? 'كريدت' : 'cr'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
