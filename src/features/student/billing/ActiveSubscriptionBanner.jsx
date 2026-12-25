import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Calendar,
  Sparkles,
  CheckCircle2,
  XCircle,
  Loader2,
  Zap,
  AlertTriangle,
  OctagonAlert,
  PlusCircle,
  Clock,
  ChevronDown,
  ChevronUp,
  Info,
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
  subtitleOverride = null,
  upgradeLabelOverride = null,
  hideUpgrade = false,
  onCancel = null,
  isCancelling = false,
  cancelLabel = null,
  // Integrated AI Credits props (embedded inside the active plan — Student & Teacher only)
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
  const planRemaining = Number(aiCredits?.planCreditsRemaining ?? 0);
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

  if (!activeSub) {
    return (
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px dashed var(--border-subtle)',
          borderRadius: '20px',
          padding: '28px 24px',
          textAlign: 'center',
          direction: isRtl ? 'rtl' : 'ltr',
        }}
      >
        <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '6px' }}>
          {isAr ? 'لا يوجد اشتراك نشط حالياً' : 'No Active Subscription'}
        </div>
        <div style={{ fontSize: '13.5px', color: 'var(--text-secondary)' }}>
          {isAr
            ? 'اختر الباقة المناسبة لك من الباقات المتاحة بالأسفل.'
            : 'Choose a subscription tier from the plans below.'}
        </div>
      </div>
    );
  }

  const highlights = isAr
    ? Array.isArray(activeSub.highlightsAr) && activeSub.highlightsAr.length > 0
      ? activeSub.highlightsAr
      : ['الحصص والمقررات', 'الدوريات والأوسمة', 'الشهادات المعتمدة بـ QR']
    : Array.isArray(activeSub.highlightsEn) && activeSub.highlightsEn.length > 0
      ? activeSub.highlightsEn
      : ['Courses & Lessons', 'Leagues & Badges', 'Verified QR Certificates'];

  const subtitle = subtitleOverride
    ? subtitleOverride
    : isFree
      ? isAr
        ? 'حسابك مفعّل على الباقة المجانية (شاملة الدوريات والأوسمة والشهادات — 0 كريدت AI). اشترك في باقة بلس (75 ج.م • 150 كريدت) أو برو (149 ج.م • 300 كريدت) لفتح أدوات الذكاء الاصطناعي.'
        : 'Your account is on Student Free (Leagues, badges & certificates — 0 AI credits). Upgrade to Plus (75 EGP • 150 cr) or Pro (149 EGP • 300 cr) to unlock AI tools.'
      : tier === 'plus'
        ? isAr
          ? 'تمتلك صلاحيات باقة الطالب بلس: 150 كريدت ذكاء اصطناعي شهرياً لتحويل المحاضرات وتوليد الكويزات وخرائط المفاهيم مع إمكانية شحن كريدت زيادة ضمن باقتك.'
          : 'Student Plus active: 150 monthly AI credits for Smart Lectures, quizzes & mind maps, with optional extra credit add-ons.'
        : isAr
          ? 'تمتلك كامل صلاحيات باقة الطالب برو: 300 كريدت ذكاء اصطناعي شهرياً مع أولوية المعالجة وكافة أدوات التفوق.'
          : 'Student Pro active: 300 monthly AI credits, priority processing, and the complete AI study suite.';

  const upgradeLabel = upgradeLabelOverride
    ? upgradeLabelOverride
    : tier === 'pro'
      ? isAr
        ? 'التحويل للاشتراك السنوي'
        : 'Switch to Annual Plan'
      : tier === 'plus'
        ? isAr
          ? 'الترقية إلى باقة برو (300 كريدت AI)'
          : 'Upgrade to Pro (300 AI Credits)'
        : isAr
          ? 'الترقية إلى باقة بلس (150 كريدت AI)'
          : 'Upgrade to Plus (150 AI Credits)';

  const barColor = isExhausted
    ? '#DC2626'
    : isWarning80
      ? '#D97706'
      : 'var(--primary, #1588C7)';

  const statusBg = isExhausted
    ? 'rgba(220, 38, 38, 0.08)'
    : isWarning80
      ? 'rgba(245, 158, 11, 0.1)'
      : 'rgba(21, 136, 199, 0.08)';

  const statusBorder = isExhausted
    ? 'rgba(220, 38, 38, 0.35)'
    : isWarning80
      ? 'rgba(245, 158, 11, 0.42)'
      : 'rgba(21, 136, 199, 0.22)';

  return (
    <div
      ref={topUpRef}
      id="active-plan-banner"
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: `1.5px solid ${isExhausted ? 'rgba(220, 38, 38, 0.4)' : isWarning80 ? 'rgba(245, 158, 11, 0.45)' : 'rgba(21, 136, 199, 0.28)'}`,
        borderRadius: '24px',
        padding: '24px 28px',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        background:
          'linear-gradient(135deg, rgba(21, 136, 199, 0.08) 0%, var(--bg-surface) 55%, rgba(21, 136, 199, 0.04) 100%)',
        position: 'relative',
        overflow: 'hidden',
        direction: isRtl ? 'rtl' : 'ltr',
        fontFamily: isRtl
          ? 'var(--font-arabic), "Cairo", system-ui, sans-serif'
          : 'var(--font-heading), "Outfit", sans-serif',
      }}
    >
      {/* Decorative subtle glow */}
      <div
        style={{
          position: 'absolute',
          top: '-40px',
          insetInlineEnd: '-40px',
          width: '180px',
          height: '180px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(21, 136, 199, 0.14) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      {/* Top Row: Plan Info + Price & Actions */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '24px',
          position: 'relative',
          zIndex: 2,
        }}
      >
        <div style={{ flex: 1, minWidth: 'min(100%, 260px)' }}>
          {/* Status Chip & Renewal Date */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '8px' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '4px 12px',
                borderRadius: '99px',
                backgroundColor: 'rgba(21, 136, 199, 0.12)',
                color: 'var(--primary)',
                border: '1px solid rgba(21, 136, 199, 0.28)',
                fontSize: '11.5px',
                fontWeight: '900',
              }}
            >
              <ShieldCheck size={14} color="var(--primary)" />
              <span>{isAr ? 'باقتك النشطة حالياً' : 'Active Plan'}</span>
            </div>

            {isFreePromo && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '4px 10px',
                  borderRadius: '99px',
                  backgroundColor: 'rgba(16, 185, 129, 0.14)',
                  color: '#059669',
                  border: '1px solid rgba(16, 185, 129, 0.35)',
                  fontSize: '11px',
                  fontWeight: '900',
                }}
              >
                <Sparkles size={12} color="#059669" />
                <span>{isAr ? 'مفعّلة بعرض مجاني مؤقت' : 'Temporary Free Promo'}</span>
              </div>
            )}

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12px',
                color: 'var(--text-secondary)',
                fontWeight: '700',
              }}
            >
              <Calendar size={13} color="var(--text-muted)" />
              <span>
                {isFree || !activeSub.renewalDate
                  ? isAr
                    ? 'فعّالة مدى الحياة بدون تاريخ انتهاء'
                    : 'Active forever • No expiry'
                  : isAr
                    ? `سارية حتى ${activeSub.renewalDate} (متبقي ${activeSub.daysRemaining ?? 0} يوم)`
                    : `Valid until ${activeSub.renewalDate} (${activeSub.daysRemaining ?? 0} days left)`}
              </span>
            </div>
          </div>

          {/* Plan Title */}
          <h2
            style={{
              fontSize: '21px',
              fontWeight: '900',
              color: 'var(--text-primary)',
              margin: '0 0 6px 0',
              lineHeight: 1.3,
              letterSpacing: '-0.3px',
            }}
          >
            {isAr ? activeSub.planNameAr : activeSub.planNameEn || activeSub.planNameAr}
          </h2>

          {/* Subtitle */}
          <div
            style={{
              fontSize: '13.5px',
              color: 'var(--text-secondary)',
              lineHeight: 1.55,
              marginBottom: '14px',
            }}
          >
            {subtitle}
          </div>

          {/* Feature Pills */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {highlights.map((tag, idx) => (
              <span
                key={idx}
                style={{
                  fontSize: '11px',
                  fontWeight: '800',
                  padding: '3px 10px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-subtle)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <CheckCircle2 size={11} color="var(--primary)" />
                <span>{tag}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Right Side: Price Box & Upgrade/Cancel Buttons */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: isRtl ? 'flex-start' : 'flex-end',
            gap: '12px',
          }}
        >
          <div
            style={{
              padding: '14px 22px',
              borderRadius: '18px',
              backgroundColor: 'var(--bg-app)',
              border: '1px solid var(--border-subtle)',
              boxShadow: 'var(--shadow-xs)',
              textAlign: 'center',
              minWidth: '150px',
            }}
          >
            <div style={{ fontSize: '11.5px', fontWeight: '800', color: 'var(--text-muted)', marginBottom: '2px' }}>
              {isAr ? 'قيمة باقتك الحالية' : 'Current Plan Value'}
            </div>
            <div style={{ fontSize: '24px', fontWeight: '900', color: isFreePromo ? '#059669' : 'var(--primary)', letterSpacing: '-0.5px' }}>
              {isFree
                ? isAr
                  ? 'مجاناً'
                  : 'Free'
                : Number(activeSub.amountEgp || 0) === 0
                  ? isAr
                    ? 'مجاناً (عرض)'
                    : 'Free (Promo)'
                  : `${Number(activeSub.amountEgp || 0).toLocaleString()} ${cur}`}
            </div>
          </div>

          {!hideUpgrade && onUpgrade && !isMaxPlan && (
            <button
              type="button"
              onClick={onUpgrade}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 16px',
                borderRadius: '12px',
                backgroundColor: 'rgba(21, 136, 199, 0.1)',
                color: 'var(--primary)',
                border: '1px solid rgba(21, 136, 199, 0.28)',
                fontSize: '12px',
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
                gap: '6px',
                padding: '9px 16px',
                borderRadius: '12px',
                backgroundColor: 'rgba(239, 68, 68, 0.08)',
                color: '#DC2626',
                border: '1px solid rgba(239, 68, 68, 0.35)',
                fontSize: '12px',
                fontWeight: '800',
                cursor: isCancelling ? 'wait' : 'pointer',
                opacity: isCancelling ? 0.7 : 1,
              }}
            >
              {isCancelling ? <Loader2 size={13} className="animate-spin" /> : <XCircle size={13} />}
              <span>{cancelLabel || (isAr ? 'إلغاء الاشتراك الحالي' : 'Cancel Subscription')}</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Integrated Plan AI Credits Bar (Part of the Active Plan, not a standalone card) ── */}
      {hasCreditsSection && (
        <div
          id="ai-credits-section"
          style={{
            position: 'relative',
            zIndex: 2,
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: '18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          {isFree ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '10px',
                padding: '12px 16px',
                borderRadius: '14px',
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
                fontSize: '12.5px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '9px', color: 'var(--text-secondary)', fontWeight: '700' }}>
                <Zap size={16} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                <span>
                  {isAr
                    ? 'رصيد كريدت الذكاء الاصطناعي ضمن الباقة المجانية: 0 كريدت — اشترك في بلس (150 كريدت) أو برو (300 كريدت) لتفعيل أدوات AI وشحن كريدت إضافي عند الحاجة.'
                    : 'AI credits included in Free plan: 0 credits — subscribe to Plus (150 cr/mo) or Pro (300 cr/mo) to unlock AI tools and extra credit add-ons.'}
                </span>
              </div>
              {extraBalance > 0 && (
                <span
                  style={{
                    fontSize: '11.5px',
                    fontWeight: '800',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(5, 150, 105, 0.1)',
                    color: '#059669',
                  }}
                >
                  {isAr
                    ? `رصيد إضافي محفوظ: ${formatCredits(extraBalance)} كريدت (يُفعّل مع اشتراك بلس/برو)`
                    : `Saved extra balance: ${formatCredits(extraBalance)} cr (active with Plus/Pro)`}
                </span>
              )}
            </div>
          ) : (
            <>
              {/* Active Paid Plan Credits Meter Row */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '11px',
                      backgroundColor: statusBg,
                      color: barColor,
                      border: `1px solid ${statusBorder}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {isExhausted ? <OctagonAlert size={18} /> : isWarning80 ? <AlertTriangle size={18} /> : <Zap size={18} />}
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '14px', fontWeight: '900', color: 'var(--text-primary)' }}>
                        {isAr ? 'رصيد كريدت الذكاء الاصطناعي ضمن باقتك:' : 'Included Plan AI Credits:'}
                      </span>
                      <span style={{ fontSize: '16px', fontWeight: '900', color: barColor, fontVariantNumeric: 'tabular-nums' }}>
                        {formatCredits(remaining)} {isAr ? 'كريدت متبقٍ' : 'credits left'}
                      </span>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: '900',
                          padding: '2px 9px',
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
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', fontWeight: '600', marginTop: '2px' }}>
                      {isAr
                        ? `رصيد الباقة: ${formatCredits(planRemaining)} / ${formatCredits(planTotal)} كريدت${extraBalance > 0 ? ` • كريدت إضافي: ${formatCredits(extraBalance)}` : ''}${resetsDate ? ` • يتجدد في ${resetsDate}` : ''}`
                        : `Plan allowance: ${formatCredits(planRemaining)} / ${formatCredits(planTotal)} cr${extraBalance > 0 ? ` • Extra: ${formatCredits(extraBalance)}` : ''}${resetsDate ? ` • Resets ${resetsDate}` : ''}`}
                    </div>
                  </div>
                </div>

                {onSelectCreditPack && (
                  <button
                    type="button"
                    onClick={() => setShowTopUp((prev) => !prev)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 14px',
                      borderRadius: '11px',
                      border: showTopUp ? '1.5px solid var(--primary)' : 'none',
                      backgroundColor: showTopUp
                        ? 'var(--primary-surface)'
                        : isExhausted
                          ? '#DC2626'
                          : isWarning80
                            ? '#D97706'
                            : 'var(--primary)',
                      color: showTopUp ? 'var(--primary)' : '#FFFFFF',
                      fontSize: '12px',
                      fontWeight: '900',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <PlusCircle size={14} />
                    <span>
                      {showTopUp
                        ? isAr ? 'إخفاء إضافات الكريدت' : 'Hide Credit Add-Ons'
                        : isAr ? 'شحن كريدت زيادة للباقة' : 'Add Extra Credits to Plan'}
                    </span>
                    {showTopUp ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                )}
              </div>

              {/* Progress Bar with 80% Marker */}
              <div>
                <div style={{ position: 'relative', width: '100%', height: '10px', borderRadius: '999px', backgroundColor: 'var(--bg-subtle)', overflow: 'hidden' }}>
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
                      transition: 'width 0.45s ease',
                    }}
                  />
                  <div
                    title={isAr ? 'حد التحذير 80%' : '80% warning threshold'}
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      insetInlineStart: '80%',
                      width: '2px',
                      backgroundColor: 'rgba(245, 158, 11, 0.9)',
                    }}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginTop: '6px', fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600' }}>
                  <span>
                    {isAr
                      ? '1 كريدت = دقيقة صوت واحدة (تفريغ وملخص وكويز) • صفحة 100 كلمة = 0.13 كريدت'
                      : '1 credit = 1 audio min (transcript, summary & quiz) • 100-word page = 0.13 cr'}
                  </span>
                  <span>
                    {isAr
                      ? `المستهلك هذه الدورة: ${formatCredits(usedThisCycle)} / ${formatCredits(totalBudget)} كريدت`
                      : `Used this cycle: ${formatCredits(usedThisCycle)} / ${formatCredits(totalBudget)} cr`}
                  </span>
                </div>
              </div>

              {/* 80% Warning or 100% Hard-Stop Alert */}
              {(isExhausted || isWarning80) && (
                <div
                  role="alert"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '11px 14px',
                    borderRadius: '12px',
                    backgroundColor: statusBg,
                    border: `1.5px solid ${statusBorder}`,
                    color: isExhausted ? '#B91C1C' : '#B45309',
                    fontSize: '12.5px',
                    fontWeight: '800',
                  }}
                >
                  {isExhausted ? <OctagonAlert size={18} style={{ flexShrink: 0 }} /> : <AlertTriangle size={18} style={{ flexShrink: 0 }} />}
                  <span>
                    {isExhausted
                      ? isAr
                        ? 'وصلت إلى 100% من رصيد الكريدت! تم إيقاف أدوات AI مؤقتاً حتى تشحن كريدت إضافي لباقتك من الأسفل.'
                        : 'You hit 100% of your plan credits! AI tools are paused until you add extra credits below.'
                      : isAr
                        ? `تحذير: استهلكت ${Math.round(usagePercent)}% من رصيد باقتك (${formatCredits(remaining)} كريدت متبقٍ). يمكنك شحن كريدت زيادة الآن لتفادي التوقف.`
                        : `Warning: ${Math.round(usagePercent)}% of your plan credits used (${formatCredits(remaining)} left). Add extra credits below to stay uninterrupted.`}
                  </span>
                </div>
              )}

              {/* Pending / Rejected Credit Add-On Status */}
              {pendingPurchase && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '10px',
                    padding: '12px 14px',
                    borderRadius: '12px',
                    backgroundColor: 'rgba(245, 158, 11, 0.1)',
                    border: '1.5px solid rgba(245, 158, 11, 0.4)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                    <Clock size={17} color="#D97706" />
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: '900', color: 'var(--text-primary)' }}>
                        {isAr
                          ? `طلب إضافة «${pendingPurchase.packNameAr}» (${pendingPurchase.amountEgp} ج.م) قيد المراجعة`
                          : `Pending add-on: "${pendingPurchase.packNameEn}" (${pendingPurchase.amountEgp} EGP)`}
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                        {isAr
                          ? `كود العملية: ${pendingPurchase.transactionReference || '—'} • يُضاف ${pendingPurchase.creditsAmount} كريدت لباقتك فور اعتماد الإدارة.`
                          : `Ref: ${pendingPurchase.transactionReference || '—'} • ${pendingPurchase.creditsAmount} credits will be added upon approval.`}
                      </div>
                    </div>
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
                        padding: '6px 11px',
                        borderRadius: '9px',
                        border: '1px solid rgba(220, 38, 38, 0.35)',
                        backgroundColor: 'var(--bg-surface)',
                        color: '#DC2626',
                        fontSize: '11.5px',
                        fontWeight: '800',
                        cursor: 'pointer',
                      }}
                    >
                      <X size={13} />
                      <span>{isAr ? 'إلغاء الطلب' : 'Cancel'}</span>
                    </button>
                  )}
                </div>
              )}

              {!pendingPurchase && latestRejectedPurchase && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '9px',
                    padding: '11px 14px',
                    borderRadius: '12px',
                    backgroundColor: 'rgba(220, 38, 38, 0.08)',
                    border: '1px solid rgba(220, 38, 38, 0.3)',
                    color: '#B91C1C',
                    fontSize: '12px',
                    fontWeight: '700',
                  }}
                >
                  <XCircle size={16} style={{ flexShrink: 0 }} />
                  <span>
                    {isAr
                      ? `تم رفض آخر طلب شحن كريدت (${latestRejectedPurchase.packNameAr}). السبب: ${latestRejectedPurchase.rejectionReason || 'يرجى التحقق من الإيصال وإعادة الإرسال.'}`
                      : `Last credit add-on (${latestRejectedPurchase.packNameEn}) rejected. Reason: ${latestRejectedPurchase.rejectionReason || 'Please verify receipt.'}`}
                  </span>
                </div>
              )}

              {/* Expandable Inline Credit Add-On Packs (attached inside Active Plan) */}
              {showTopUp && onSelectCreditPack && (
                <div
                  style={{
                    padding: '16px',
                    borderRadius: '16px',
                    backgroundColor: 'var(--bg-app)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                    <span style={{ fontSize: '13.5px', fontWeight: '900', color: 'var(--text-primary)' }}>
                      {isAr ? 'إضافات كريدت لباقتك الحالية (إنستاباي أو فودافون كاش + إيصال)' : 'Extra Credit Add-Ons for Your Plan (InstaPay / Vodafone Cash + Receipt)'}
                    </span>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: '600', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Info size={12} />
                      {isAr ? 'الكريدت الإضافي لا ينتهي مع نهاية الشهر' : 'Extra credits roll over & never expire'}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: '12px' }}>
                    {availablePacks.map((pack) => {
                      const isPopular = Boolean(pack.popular);
                      return (
                        <div
                          key={pack.key}
                          style={{
                            padding: '14px 16px',
                            borderRadius: '14px',
                            backgroundColor: isPopular ? 'var(--primary-surface)' : 'var(--bg-surface)',
                            border: isPopular ? '1.5px solid var(--primary)' : '1px solid var(--border-subtle)',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: '10px',
                          }}
                        >
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '4px' }}>
                              <span style={{ fontSize: '14px', fontWeight: '900', color: 'var(--text-primary)' }}>
                                {isAr ? pack.nameAr : pack.nameEn}
                              </span>
                              <span
                                style={{
                                  fontSize: '10px',
                                  fontWeight: '900',
                                  padding: '2px 8px',
                                  borderRadius: '999px',
                                  backgroundColor: isPopular ? 'var(--primary)' : 'var(--bg-subtle)',
                                  color: isPopular ? '#FFFFFF' : 'var(--primary)',
                                }}
                              >
                                {isAr ? pack.badgeAr : pack.badgeEn}
                              </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '5px', marginBottom: '4px' }}>
                              <span style={{ fontSize: '22px', fontWeight: '900', color: 'var(--primary)', fontVariantNumeric: 'tabular-nums' }}>
                                {Number(pack.priceEgp).toLocaleString()}
                              </span>
                              <span style={{ fontSize: '12px', fontWeight: '800', color: 'var(--text-secondary)' }}>{cur}</span>
                              <span style={{ fontSize: '11.5px', fontWeight: '700', color: 'var(--text-muted)' }}>
                                / +{pack.credits} {isAr ? 'كريدت' : 'cr'}
                              </span>
                            </div>
                            <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                              {isAr ? pack.taglineAr : pack.taglineEn}
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={Boolean(pendingPurchase)}
                            onClick={() => onSelectCreditPack(pack)}
                            style={{
                              width: '100%',
                              padding: '9px 12px',
                              borderRadius: '10px',
                              border: 'none',
                              backgroundColor: pendingPurchase ? 'var(--border-medium)' : 'var(--primary)',
                              color: '#FFFFFF',
                              fontSize: '12.5px',
                              fontWeight: '900',
                              cursor: pendingPurchase ? 'not-allowed' : 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '6px',
                            }}
                          >
                            <PlusCircle size={14} />
                            <span>
                              {pendingPurchase
                                ? isAr ? 'يوجد طلب قيد المراجعة' : 'Top-Up Pending'
                                : isAr ? `إضافة ${pack.credits} كريدت (${pack.priceEgp} ج.م)` : `Add ${pack.credits} Credits (${pack.priceEgp} EGP)`}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Collapsible Activity Log inside Active Plan */}
              {recentTransactions.length > 0 && (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowHistory((v) => !v)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: 'none',
                      border: 'none',
                      padding: '2px 0',
                      cursor: 'pointer',
                      color: 'var(--text-secondary)',
                      fontSize: '12px',
                      fontWeight: '800',
                    }}
                  >
                    <span>{isAr ? `سجل استهلاك وشحن كريدت الباقة (${recentTransactions.length})` : `Plan Credit Activity (${recentTransactions.length})`}</span>
                    {showHistory ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>

                  {showHistory && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '8px', maxHeight: '210px', overflowY: 'auto' }}>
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
                              padding: '8px 11px',
                              borderRadius: '10px',
                              backgroundColor: 'var(--bg-subtle)',
                              fontSize: '11.5px',
                            }}
                          >
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: '700', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {isAr ? tx.descriptionAr : tx.descriptionEn}
                              </div>
                              <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{tx.createdDate}</div>
                            </div>
                            <div style={{ textAlign: isRtl ? 'left' : 'right', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
                              <div style={{ fontWeight: '900', color: isCredit ? '#059669' : '#DC2626' }}>
                                {isCredit ? `+${formatCredits(tx.amount)}` : formatCredits(tx.amount)} {isAr ? 'كريدت' : 'cr'}
                              </div>
                              <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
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
            </>
          )}
        </div>
      )}
    </div>
  );
};
