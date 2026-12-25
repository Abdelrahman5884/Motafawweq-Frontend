import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Zap,
  AlertTriangle,
  OctagonAlert,
  PlusCircle,
  Clock,
  CheckCircle2,
  XCircle,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Info,
  X,
} from 'lucide-react';
import { AI_CREDIT_PACKS } from '../../constants/studentPlanFeatures';

function formatCredits(val) {
  const n = Number(val || 0);
  if (!Number.isFinite(n)) return '0';
  return Number.isInteger(n) ? n.toLocaleString() : n.toFixed(2).replace(/\.?0+$/, '');
}

/**
 * Reusable AI Credits Meter & Extra Credit Pack Top-Up Component.
 * - `compact`: slim inline meter & 80%/100% alert banner for AI workspaces (Smart Lecture, Studio, Workspace, Quiz, Weak Areas).
 * - full mode (default): complete credit dashboard + extra credit packs (150 @ 69 EGP / 600 @ 249 EGP) + ledger for Billing views.
 */
export const AiCreditMeterCard = ({
  credits = null,
  packs = null,
  lang = 'ar',
  isRtl = true,
  role = 'student', // 'student' | 'teacher'
  compact = false,
  onSelectPack = null,
  onCancelPendingPurchase = null,
  isCancellingPurchase = false,
}) => {
  const navigate = useNavigate();
  const isAr = lang === 'ar';
  const cur = isAr ? 'ج.م' : 'EGP';
  const billingPath = role === 'teacher' ? '/teacher/billing' : '/student/billing';

  const [showHistory, setShowHistory] = useState(false);

  const planTotal = Number(credits?.planCreditsTotal ?? 0);
  const planRemaining = Number(credits?.planCreditsRemaining ?? 0);
  const extraBalance = Number(credits?.extraCreditsBalance ?? 0);
  const usedThisCycle = Number(credits?.usedThisCycle ?? 0);
  const remaining = Number(credits?.remainingCredits ?? 0);
  const totalBudget = Number(credits?.totalBudget ?? Math.max(planTotal + extraBalance, usedThisCycle + remaining));
  const usagePercent = Math.min(100, Math.max(0, Number(credits?.usagePercent ?? (totalBudget > 0 ? (usedThisCycle / totalBudget) * 100 : 100))));
  const isExhausted = Boolean(credits?.isExhausted ?? remaining <= 0);
  const isWarning80 = Boolean(credits?.isWarning80 ?? (!isExhausted && usagePercent >= 80));
  const canPurchaseExtra = Boolean(credits?.canPurchaseExtra ?? (planTotal > 0));
  const ctaPath = canPurchaseExtra ? `${billingPath}?topup=1` : `${billingPath}?plan=plus`;
  const pendingPurchase = credits?.pendingPurchase || null;
  const latestRejectedPurchase = credits?.latestRejectedPurchase || null;
  const recentTransactions = Array.isArray(credits?.recentTransactions) ? credits.recentTransactions : [];
  const availablePacks = Array.isArray(packs) && packs.length > 0
    ? packs
    : (Array.isArray(credits?.packs) && credits.packs.length > 0 ? credits.packs : AI_CREDIT_PACKS);

  const barColor = isExhausted
    ? '#DC2626'
    : isWarning80
      ? '#D97706'
      : 'var(--primary, #1588C7)';

  const statusBg = isExhausted
    ? 'rgba(220, 38, 38, 0.08)'
    : isWarning80
      ? 'rgba(245, 158, 11, 0.1)'
      : 'var(--primary-surface, rgba(21, 136, 199, 0.08))';

  const statusBorder = isExhausted
    ? 'rgba(220, 38, 38, 0.35)'
    : isWarning80
      ? 'rgba(245, 158, 11, 0.42)'
      : 'var(--border-subtle)';

  const resetsDate = credits?.cycleResetsAt ? String(credits.cycleResetsAt).slice(0, 10) : null;

  // ── COMPACT INLINE METER FOR AI WORKSPACES ──
  if (compact) {
    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          padding: '13px 16px',
          borderRadius: '16px',
          backgroundColor: isExhausted || isWarning80 ? statusBg : 'var(--bg-surface)',
          border: `1.5px solid ${statusBorder}`,
          boxShadow: 'var(--shadow-xs)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                backgroundColor: isExhausted
                  ? 'rgba(220, 38, 38, 0.14)'
                  : isWarning80
                    ? 'rgba(245, 158, 11, 0.16)'
                    : 'rgba(21, 136, 199, 0.12)',
                color: barColor,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {isExhausted ? <OctagonAlert size={18} /> : isWarning80 ? <AlertTriangle size={18} /> : <Zap size={18} />}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '13px', fontWeight: '900', color: 'var(--text-primary)' }}>
                  {isAr ? 'المتبقي لك من كريدت AI:' : 'Remaining AI Credits:'}
                </span>
                <span style={{ fontSize: '14px', fontWeight: '900', color: barColor, fontVariantNumeric: 'tabular-nums' }}>
                  {formatCredits(remaining)} {totalBudget > 0 ? `/ ${formatCredits(totalBudget)} ` : ''}{isAr ? 'كريدت متبقٍ' : 'credits left'}
                </span>
                {totalBudget > 0 && (
                  <span style={{ fontSize: '11.5px', fontWeight: '700', color: 'var(--text-secondary)' }}>
                    ({isAr ? `مستهلك ${formatCredits(usedThisCycle)} • ${Math.round(usagePercent)}%` : `${formatCredits(usedThisCycle)} used • ${Math.round(usagePercent)}%`})
                  </span>
                )}
              </div>
              <div style={{ fontSize: '11.5px', color: isExhausted ? '#DC2626' : isWarning80 ? '#B45309' : 'var(--text-secondary)', fontWeight: isExhausted || isWarning80 ? '800' : '600', marginTop: '2px' }}>
                {isExhausted
                  ? isAr
                    ? canPurchaseExtra
                      ? 'تم إيقاف أدوات AI لوصولك للحد (0 كريدت متبقٍ) — اشحن كريدت إضافي للمتابعة.'
                      : 'ليس لديك كريدت ذكاء اصطناعي حالياً (0 كريدت) — اشترك في بلس أو برو لتفعيل أدوات AI.'
                    : canPurchaseExtra
                      ? 'AI tools are paused (0 credits left) — top up extra credits to continue.'
                      : 'You have 0 AI credits — subscribe to Plus or Pro to unlock AI tools.'
                  : isWarning80
                    ? isAr
                      ? `تنبيه: استهلكت ${Math.round(usagePercent)}% من رصيدك — اشحن كريدت إضافي لتجنب التوقف.`
                      : `Warning: ${Math.round(usagePercent)}% of credits used — top up to avoid interruption.`
                    : isAr
                      ? '1 كريدت = دقيقة صوت • صفحة 100 كلمة = 0.13 كريدت'
                      : '1 credit = 1 audio min • 100-word page = 0.13 credit'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate(ctaPath)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 13px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: isExhausted ? '#DC2626' : isWarning80 ? '#D97706' : 'var(--primary)',
              color: '#FFFFFF',
              fontSize: '12px',
              fontWeight: '800',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            <PlusCircle size={14} />
            <span>
              {isAr
                ? !canPurchaseExtra
                  ? 'اشترك في بلس لتفعيل AI'
                  : isExhausted
                    ? 'شحن كريدت الباقة الآن'
                    : 'شحن كريدت للباقة'
                : !canPurchaseExtra
                  ? 'Subscribe to Plus'
                  : isExhausted
                    ? 'Top Up Plan Now'
                    : 'Add Plan Credits'}
            </span>
          </button>
        </div>

        {/* Progress Bar */}
        <div style={{ width: '100%', height: '6px', borderRadius: '999px', backgroundColor: 'var(--bg-subtle)', overflow: 'hidden' }}>
          <div
            style={{
              width: `${totalBudget > 0 ? usagePercent : 100}%`,
              height: '100%',
              borderRadius: '999px',
              backgroundColor: barColor,
              transition: 'width 0.4s ease',
            }}
          />
        </div>
      </div>
    );
  }

  // ── FULL BILLING DASHBOARD CARD ──
  return (
    <div
      id="ai-credits-section"
      dir={isRtl ? 'rtl' : 'ltr'}
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: `1.5px solid ${isExhausted || isWarning80 ? statusBorder : 'var(--border-subtle)'}`,
        borderRadius: '24px',
        padding: '24px',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
      }}
    >
      {/* Top Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '14px',
              backgroundColor: isExhausted ? 'rgba(220, 38, 38, 0.12)' : isWarning80 ? 'rgba(245, 158, 11, 0.14)' : 'rgba(21, 136, 199, 0.12)',
              color: barColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Zap size={23} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: '18.5px', fontWeight: '900', color: 'var(--text-primary)' }}>
                {isAr ? 'عدّاد كريدت الذكاء الاصطناعي (AI Credits)' : 'AI Credits Meter & Top-Ups'}
              </h3>
              <span
                style={{
                  fontSize: '11.5px',
                  fontWeight: '900',
                  padding: '3px 10px',
                  borderRadius: '999px',
                  backgroundColor: statusBg,
                  color: barColor,
                  border: `1px solid ${statusBorder}`,
                }}
              >
                {isExhausted
                  ? isAr ? '100% — تم الإيقاف عند الحد' : '100% — Limit Reached'
                  : isWarning80
                    ? isAr ? `تحذير ${Math.round(usagePercent)}%` : `Warning ${Math.round(usagePercent)}%`
                    : isAr ? `مستهلك ${Math.round(usagePercent)}%` : `${Math.round(usagePercent)}% Used`}
              </span>
            </div>
            <p style={{ margin: '4px 0 0', fontSize: '12.5px', color: 'var(--text-secondary)', fontWeight: '600' }}>
              {isAr
                ? '1 كريدت = دقيقة صوت واحدة (تفريغ وملخص وكويز) • صفحة 100 كلمة = 0.13 كريدت • كل شغل AI يُحسب بالكريدت'
                : '1 credit = 1 audio minute (transcription, summary & quiz) • 100-word page = 0.13 credit • All AI work is metered'}
            </p>
          </div>
        </div>

        <div style={{ textAlign: isRtl ? 'left' : 'right' }}>
          <div style={{ fontSize: '11.5px', fontWeight: '700', color: 'var(--text-secondary)' }}>
            {isAr ? 'الرصيد المتاح حالياً' : 'Available Balance'}
          </div>
          <div style={{ fontSize: '28px', fontWeight: '900', color: barColor, lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' }}>
            {formatCredits(remaining)} <span style={{ fontSize: '13px', fontWeight: '800' }}>{isAr ? 'كريدت' : 'cr'}</span>
          </div>
          {resetsDate && planTotal > 0 && (
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
              {isAr ? `يتجدد رصيد الباقة في ${resetsDate}` : `Plan allowance resets ${resetsDate}`}
            </div>
          )}
        </div>
      </div>

      {/* 80% Warning or 100% Hard-Stop Alert Banner */}
      {(isExhausted || isWarning80) && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '13px 16px',
            borderRadius: '14px',
            backgroundColor: statusBg,
            border: `1.5px solid ${statusBorder}`,
            color: isExhausted ? '#B91C1C' : '#B45309',
            fontSize: '13px',
            fontWeight: '800',
          }}
        >
          {isExhausted ? <OctagonAlert size={20} style={{ flexShrink: 0 }} /> : <AlertTriangle size={20} style={{ flexShrink: 0 }} />}
          <span>
            {isExhausted
              ? isAr
                ? 'وصلت إلى 100% من رصيد الكريدت! تم إيقاف تشغيل أدوات الذكاء الاصطناعي مؤقتاً حتى تشحن باقة كريدت إضافية من الأسفل أو ترقّي باقتك.'
                : 'You have reached 100% of your AI credit limit! AI tools are paused until you buy an extra credit pack below or upgrade your plan.'
              : isAr
                ? `تحذير: وصلت لاستهلاك ${Math.round(usagePercent)}% من رصيدك (${formatCredits(remaining)} كريدت متبقٍ فقط). ننصح بشحن كريدت إضافي الآن لتفادي التوقف عند الحد.`
                : `Warning: You have used ${Math.round(usagePercent)}% of your credits (${formatCredits(remaining)} left). Buy an extra pack below to avoid hitting the hard stop.`}
          </span>
        </div>
      )}

      {/* Visual Progress Bar + 80% Marker */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: '700', color: 'var(--text-secondary)', marginBottom: '7px', flexWrap: 'wrap', gap: '8px' }}>
          <span>
            {isAr
              ? `المستهلك هذه الدورة: ${formatCredits(usedThisCycle)} من ${formatCredits(totalBudget)} كريدت`
              : `Used this cycle: ${formatCredits(usedThisCycle)} / ${formatCredits(totalBudget)} credits`}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '12px' }}>
            <span>{isAr ? `رصيد الباقة المتبقي: ${formatCredits(planRemaining)} / ${formatCredits(planTotal)}` : `Plan left: ${formatCredits(planRemaining)} / ${formatCredits(planTotal)}`}</span>
            <span style={{ color: '#059669', fontWeight: '800' }}>
              {isAr ? `رصيد إضافي (لا ينتهي): ${formatCredits(extraBalance)}` : `Extra (never expires): ${formatCredits(extraBalance)}`}
            </span>
          </span>
        </div>
        <div style={{ position: 'relative', width: '100%', height: '12px', borderRadius: '999px', backgroundColor: 'var(--bg-subtle)', overflow: 'hidden' }}>
          <div
            style={{
              width: `${totalBudget > 0 ? usagePercent : 100}%`,
              height: '100%',
              borderRadius: '999px',
              background: isExhausted
                ? 'linear-gradient(90deg, #DC2626, #EF4444)'
                : isWarning80
                  ? 'linear-gradient(90deg, #D97706, #F59E0B)'
                  : 'linear-gradient(90deg, #0E6BA8, #1588C7)',
              transition: 'width 0.5s ease',
            }}
          />
          {/* 80% threshold indicator line */}
          <div
            title={isAr ? 'حد التحذير 80%' : '80% warning threshold'}
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              insetInlineStart: '80%',
              width: '2px',
              backgroundColor: 'rgba(245, 158, 11, 0.85)',
            }}
          />
        </div>
      </div>

      {/* Pending / Rejected Credit Purchase Status Banner */}
      {pendingPurchase && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            padding: '14px 16px',
            borderRadius: '14px',
            backgroundColor: 'rgba(245, 158, 11, 0.1)',
            border: '1.5px solid rgba(245, 158, 11, 0.4)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Clock size={19} color="#D97706" />
            <div>
              <div style={{ fontSize: '13.5px', fontWeight: '900', color: 'var(--text-primary)' }}>
                {isAr
                  ? `طلب شراء «${pendingPurchase.packNameAr}» (${pendingPurchase.amountEgp} ج.م) قيد المراجعة`
                  : `Pending review: "${pendingPurchase.packNameEn}" (${pendingPurchase.amountEgp} EGP)`}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                {isAr
                  ? `كود العملية: ${pendingPurchase.transactionReference || '—'} • سيتم إضافة ${pendingPurchase.creditsAmount} كريدت فور اعتماد الإدارة.`
                  : `Ref: ${pendingPurchase.transactionReference || '—'} • ${pendingPurchase.creditsAmount} credits will be added immediately upon approval.`}
              </div>
            </div>
          </div>
          {onCancelPendingPurchase && (
            <button
              type="button"
              disabled={isCancellingPurchase}
              onClick={onCancelPendingPurchase}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '7px 12px',
                borderRadius: '10px',
                border: '1px solid rgba(220, 38, 38, 0.35)',
                backgroundColor: 'var(--bg-surface)',
                color: '#DC2626',
                fontSize: '12px',
                fontWeight: '800',
                cursor: 'pointer',
              }}
            >
              <X size={14} />
              <span>{isAr ? 'إلغاء الطلب المعلّق' : 'Cancel Pending'}</span>
            </button>
          )}
        </div>
      )}

      {!pendingPurchase && latestRejectedPurchase && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '13px 16px',
            borderRadius: '14px',
            backgroundColor: 'rgba(220, 38, 38, 0.08)',
            border: '1px solid rgba(220, 38, 38, 0.3)',
            color: '#B91C1C',
            fontSize: '12.5px',
            fontWeight: '700',
          }}
        >
          <XCircle size={18} style={{ flexShrink: 0 }} />
          <span>
            {isAr
              ? `تم رفض آخر طلب شحن كريدت (${latestRejectedPurchase.packNameAr}). السبب: ${latestRejectedPurchase.rejectionReason || 'يرجى التحقق من إيصال التحويل وإعادة الإرسال.'}`
              : `Your last credit top-up (${latestRejectedPurchase.packNameEn}) was rejected. Reason: ${latestRejectedPurchase.rejectionReason || 'Please check your receipt and try again.'}`}
          </span>
        </div>
      )}

      {/* Extra Credit Packs Grid (150 cr / 69 EGP & 600 cr / 249 EGP) */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <Sparkles size={16} color="var(--primary)" />
            <span style={{ fontSize: '14.5px', fontWeight: '900', color: 'var(--text-primary)' }}>
              {isAr ? 'شراء كريدت زيادة (إنستاباي أو فودافون كاش + إيصال)' : 'Buy Extra AI Credits (InstaPay / Vodafone Cash + Receipt)'}
            </span>
          </div>
          <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)', fontWeight: '600', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <Info size={13} />
            {isAr ? 'الكريدت الإضافي لا ينتهي مع نهاية الشهر' : 'Extra credits roll over & never expire'}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '14px' }}>
          {availablePacks.map((pack) => {
            const isPopular = Boolean(pack.popular);
            return (
              <div
                key={pack.key}
                style={{
                  padding: '18px',
                  borderRadius: '18px',
                  backgroundColor: isPopular ? 'var(--primary-surface)' : 'var(--bg-subtle)',
                  border: isPopular ? '1.5px solid var(--primary)' : '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '14px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '8px' }}>
                    <span style={{ fontSize: '15px', fontWeight: '900', color: 'var(--text-primary)' }}>
                      {isAr ? pack.nameAr : pack.nameEn}
                    </span>
                    <span
                      style={{
                        fontSize: '10.5px',
                        fontWeight: '900',
                        padding: '3px 8px',
                        borderRadius: '999px',
                        backgroundColor: isPopular ? 'var(--primary)' : 'var(--bg-surface)',
                        color: isPopular ? '#FFFFFF' : 'var(--primary)',
                        border: isPopular ? 'none' : '1px solid var(--border-subtle)',
                      }}
                    >
                      {isAr ? pack.badgeAr : pack.badgeEn}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginBottom: '6px' }}>
                    <span style={{ fontSize: '26px', fontWeight: '900', color: 'var(--primary)', fontVariantNumeric: 'tabular-nums' }}>
                      {Number(pack.priceEgp).toLocaleString()}
                    </span>
                    <span style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-secondary)' }}>{cur}</span>
                    <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)', marginInlineStart: '4px' }}>
                      / {pack.credits} {isAr ? 'كريدت' : 'credits'}
                    </span>
                  </div>

                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    {isAr ? pack.taglineAr : pack.taglineEn}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={Boolean(pendingPurchase) || !onSelectPack}
                  onClick={() => onSelectPack?.(pack)}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '12px',
                    border: 'none',
                    backgroundColor: pendingPurchase ? 'var(--border-medium)' : 'var(--primary)',
                    color: '#FFFFFF',
                    fontSize: '13px',
                    fontWeight: '900',
                    cursor: pendingPurchase ? 'not-allowed' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                  }}
                >
                  <PlusCircle size={15} />
                  <span>
                    {pendingPurchase
                      ? isAr ? 'يوجد طلب شحن قيد المراجعة' : 'Top-Up Pending Review'
                      : isAr ? `شراء ${pack.credits} كريدت (${pack.priceEgp} ج.م)` : `Buy ${pack.credits} Credits (${pack.priceEgp} EGP)`}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Collapsible Recent Credit Transactions */}
      {recentTransactions.length > 0 && (
        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '12px' }}>
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'none',
              border: 'none',
              padding: '4px 0',
              cursor: 'pointer',
              color: 'var(--text-primary)',
              fontSize: '13px',
              fontWeight: '800',
            }}
          >
            <span>{isAr ? `سجل استهلاك وشحن الكريدت (${recentTransactions.length})` : `AI Credit Activity Log (${recentTransactions.length})`}</span>
            {showHistory ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {showHistory && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px', maxHeight: '260px', overflowY: 'auto' }}>
              {recentTransactions.map((tx) => {
                const isCredit = Number(tx.amount) >= 0;
                return (
                  <div
                    key={tx.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      padding: '9px 12px',
                      borderRadius: '11px',
                      backgroundColor: 'var(--bg-subtle)',
                      fontSize: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                      <CheckCircle2 size={14} color={isCredit ? '#059669' : 'var(--primary)'} style={{ flexShrink: 0 }} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: '700', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {isAr ? tx.descriptionAr : tx.descriptionEn}
                        </div>
                        <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                          {tx.createdDate}
                        </div>
                      </div>
                    </div>
                    <div style={{ textAlign: isRtl ? 'left' : 'right', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
                      <div style={{ fontWeight: '900', color: isCredit ? '#059669' : '#DC2626' }}>
                        {isCredit ? `+${formatCredits(tx.amount)}` : formatCredits(tx.amount)} {isAr ? 'كريدت' : 'cr'}
                      </div>
                      <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                        {isAr ? `الرصيد: ${formatCredits(tx.balanceAfter)}` : `Bal: ${formatCredits(tx.balanceAfter)}`}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AiCreditMeterCard;
