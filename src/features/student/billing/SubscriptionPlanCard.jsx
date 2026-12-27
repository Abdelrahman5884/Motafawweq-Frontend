import React from 'react';
import {
  Check,
  X,
  ArrowRight,
  ArrowLeft,
  Zap,
  Lock,
  Gift,
} from 'lucide-react';

function formatShortDate(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
    return d.toISOString().slice(0, 10);
  } catch {
    return String(iso).slice(0, 10);
  }
}

export const SubscriptionPlanCard = ({
  plan,
  period = 'monthly',
  lang = 'ar',
  isRtl = true,
  onSelectPlan,
  isCurrentPlan,
  switchBlocked = false,
  switchBlockedLabel = null,
  freeActionLabel = null,
  isHighlighted = false,
  showCreditsCallout = false,
}) => {
  const isAr = lang === 'ar';

  const currentPricing = plan.pricing?.[period] || {
    priceEgp: plan.priceEgp,
    originalPriceEgp: plan.originalPriceEgp,
    discountPercent: plan.discountPercent,
    isFreePromo: plan.isFreePromo,
    freePromoUntil: plan.freePromoUntil,
    freePromoLabelAr: plan.freePromoLabelAr,
    freePromoLabelEn: plan.freePromoLabelEn,
    periodAr: plan.periodAr,
    periodEn: plan.periodEn,
    badgeAr: plan.badgeAr,
    badgeEn: plan.badgeEn,
  };

  const name = isAr ? plan.nameAr : plan.nameEn || plan.nameAr;
  const features = isAr ? plan.featuresAr || [] : plan.featuresEn || plan.featuresAr || [];
  const limitations = isAr ? plan.limitationsAr || [] : plan.limitationsEn || plan.limitationsAr || [];

  const isFreeTier = plan.tier === 'free' || plan.id === 'plan-free';
  const isPro = plan.tier === 'pro' || plan.id === 'plan-pro' || plan.popular;
  const isFreePromo = Boolean(!isFreeTier && (currentPricing.isFreePromo || plan.isFreePromo));

  const effectivePrice = isFreePromo ? 0 : Number(currentPricing.priceEgp ?? 0);
  const originalPrice =
    currentPricing.originalPriceEgp !== null && currentPricing.originalPriceEgp !== undefined
      ? Number(currentPricing.originalPriceEgp)
      : null;
  const hasCompareAt = originalPrice !== null && originalPrice > effectivePrice;
  const discountPct = hasCompareAt
    ? currentPricing.discountPercent !== null && currentPricing.discountPercent !== undefined
      ? Math.round(Number(currentPricing.discountPercent))
      : Math.round(((originalPrice - effectivePrice) / originalPrice) * 100)
    : null;
  const freePromoUntilDate = formatShortDate(currentPricing.freePromoUntil || plan.freePromoUntil);

  const periodUnit =
    period === 'annual'
      ? isAr ? '/ سنة' : '/ yr'
      : period === 'term'
        ? isAr ? '/ 5 شهور' : '/ 5 mo'
        : isAr ? '/ شهر' : '/ mo';

  const inlineBadge = isCurrentPlan
    ? { label: isAr ? 'الحالية' : 'Current', bg: 'var(--primary)', color: '#FFFFFF' }
    : isFreePromo
      ? { label: isAr ? 'عرض مجاني' : 'Free Promo', bg: '#059669', color: '#FFFFFF' }
      : isPro
        ? { label: isAr ? 'الأكثر طلباً' : 'Popular', bg: 'var(--primary-surface)', color: 'var(--primary)' }
        : null;

  const borderColor = isCurrentPlan || isHighlighted || isPro
    ? 'var(--primary)'
    : isFreePromo
      ? '#059669'
      : 'var(--border-medium)';

  const monthlyCredits = Number(plan.monthlyAiCredits || 0);

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: `${isCurrentPlan || isHighlighted || isPro ? '2px' : '1px'} solid ${borderColor}`,
        borderRadius: '16px',
        padding: '22px 20px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '18px',
        direction: isRtl ? 'rtl' : 'ltr',
        fontFamily: isRtl
          ? 'var(--font-arabic), "Cairo", system-ui, sans-serif'
          : 'var(--font-heading), "Outfit", sans-serif',
      }}
    >
      <div>
        {/* Title + Inline Badge */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '12px' }}>
          <h4 style={{ fontSize: '17px', fontWeight: '900', color: 'var(--text-primary)', margin: 0 }}>
            {name}
          </h4>
          {inlineBadge && (
            <span
              style={{
                fontSize: '11px',
                fontWeight: '800',
                padding: '3px 9px',
                borderRadius: '99px',
                backgroundColor: inlineBadge.bg,
                color: inlineBadge.color,
                whiteSpace: 'nowrap',
              }}
            >
              {inlineBadge.label}
            </span>
          )}
        </div>

        {/* Price Row */}
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', flexWrap: 'wrap', marginBottom: '8px' }}>
          <span
            style={{
              fontSize: '32px',
              fontWeight: '900',
              color: isFreePromo ? '#059669' : isPro ? 'var(--primary)' : 'var(--text-primary)',
              lineHeight: 1,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {isFreeTier || isFreePromo || effectivePrice === 0
              ? isAr ? 'مجاناً' : 'Free'
              : effectivePrice.toLocaleString()}
          </span>

          {!isFreeTier && !isFreePromo && effectivePrice > 0 && (
            <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-secondary)' }}>
              {isAr ? 'ج.م' : 'EGP'} {periodUnit}
            </span>
          )}

          {hasCompareAt && (
            <span
              style={{
                fontSize: '13px',
                color: 'var(--text-muted)',
                textDecoration: 'line-through',
                fontWeight: '700',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {originalPrice.toLocaleString()}
            </span>
          )}

          {!isFreePromo && discountPct > 0 && (
            <span
              style={{
                fontSize: '11px',
                fontWeight: '800',
                padding: '2px 7px',
                borderRadius: '6px',
                backgroundColor: 'rgba(220, 38, 38, 0.1)',
                color: '#DC2626',
              }}
            >
              -{discountPct}%
            </span>
          )}
        </div>

        {isFreePromo && freePromoUntilDate && (
          <div style={{ fontSize: '11.5px', fontWeight: '700', color: '#059669', marginBottom: '8px' }}>
            {isAr ? `متاح حتى ${freePromoUntilDate}` : `Until ${freePromoUntilDate}`}
          </div>
        )}

        {/* Compact AI Credits Line */}
        {showCreditsCallout && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12.5px',
              fontWeight: '800',
              color: monthlyCredits > 0 ? 'var(--primary)' : 'var(--text-muted)',
              padding: '5px 10px',
              borderRadius: '8px',
              backgroundColor: monthlyCredits > 0 ? 'var(--primary-surface)' : 'var(--bg-subtle)',
              marginTop: '4px',
              marginBottom: '16px',
            }}
          >
            <Zap size={13} />
            <span>
              {monthlyCredits > 0
                ? isAr
                  ? `${monthlyCredits} كريدت AI / شهر`
                  : `${monthlyCredits} AI credits / mo`
                : isAr
                  ? 'بدون AI'
                  : 'No AI'}
            </span>
          </div>
        )}

        <div style={{ height: '1px', backgroundColor: 'var(--border-subtle)', marginBottom: '14px' }} />

        {/* Clean Feature List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
          {features.map((f, idx) => (
            <div
              key={`feat-${idx}`}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
                fontSize: '13px',
                color: 'var(--text-primary)',
                lineHeight: 1.45,
                fontWeight: '600',
              }}
            >
              <Check size={15} strokeWidth={2.5} color={isFreePromo ? '#059669' : 'var(--primary)'} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{f}</span>
            </div>
          ))}

          {limitations.map((lim, idx) => (
            <div
              key={`lim-${idx}`}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
                fontSize: '12.5px',
                color: 'var(--text-muted)',
                lineHeight: 1.45,
              }}
            >
              <X size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span style={{ textDecoration: 'line-through' }}>{lim}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Single Clean CTA Button */}
      <button
        type="button"
        disabled={isCurrentPlan}
        onClick={() => !isCurrentPlan && onSelectPlan?.({ ...plan, ...currentPricing })}
        style={{
          width: '100%',
          padding: '11px 16px',
          borderRadius: '11px',
          backgroundColor: isCurrentPlan
            ? 'var(--bg-subtle)'
            : switchBlocked
              ? 'rgba(245, 158, 11, 0.1)'
              : isFreePromo
                ? '#059669'
                : isFreeTier
                  ? 'var(--bg-subtle)'
                  : 'var(--primary)',
          color: isCurrentPlan
            ? 'var(--text-secondary)'
            : switchBlocked
              ? '#B45309'
              : isFreeTier && !isFreePromo
                ? 'var(--text-primary)'
                : '#FFFFFF',
          border: isCurrentPlan || (isFreeTier && !isFreePromo)
            ? '1px solid var(--border-medium)'
            : switchBlocked
              ? '1px solid rgba(245, 158, 11, 0.35)'
              : 'none',
          fontSize: '13px',
          fontWeight: '800',
          cursor: isCurrentPlan ? 'default' : 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '7px',
        }}
      >
        {!isCurrentPlan && switchBlocked && <Lock size={14} />}
        {!isCurrentPlan && !switchBlocked && isFreePromo && <Gift size={14} />}
        <span>
          {isCurrentPlan
            ? isAr ? 'باقتك الحالية' : 'Current Plan'
            : switchBlocked
              ? switchBlockedLabel || (isAr ? 'ألغِ باقتك للتبديل' : 'Cancel plan to switch')
              : isFreeTier
                ? freeActionLabel || (isAr ? 'الباقة المجانية' : 'Free Plan')
                : isFreePromo
                  ? isAr ? 'تفعيل مجاني' : 'Activate Free'
                  : isAr ? 'اشترك الآن' : 'Subscribe'}
        </span>
        {!isCurrentPlan && !switchBlocked && (isRtl ? <ArrowLeft size={14} /> : <ArrowRight size={14} />)}
      </button>
    </div>
  );
};
