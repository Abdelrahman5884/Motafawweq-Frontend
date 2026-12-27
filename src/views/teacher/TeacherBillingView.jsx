import React, { useMemo, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Crown,
  BookOpen,
  Mic,
  Building2,
  Users,
  Lock,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { useTeacherNotifications } from '../../hooks/useTeacherNotifications';
import { useLiveSync } from '../../hooks/useLiveSync';
import { useSetBreadcrumbs } from '../../context/BreadcrumbContext';
import { SPage } from '../../components/student/ui';
import { TEACHER_PLANS } from '../../constants/teacherPlanFeatures';
import {
  ActiveSubscriptionBanner,
  SubscriptionRequestStatusBanner,
  CancelSubscriptionModal,
  SubscriptionPlanCard,
  BillingInvoicesList,
  CheckoutModal,
} from '../../features/student/billing';
import { useTeacherBilling } from '../../features/teacher/billing/useTeacherBilling';

const PERIODS = [
  { id: 'monthly', labelAr: 'شهري', labelEn: 'Monthly' },
  { id: 'term', labelAr: 'نصف سنة', labelEn: '5 Mo' },
  { id: 'annual', labelAr: 'سنة', labelEn: '10 Mo' },
];

const DEFAULT_FREE_QUOTAS = {
  maxCourses: 1,
  maxLessons: 3,
  maxGroups: 1,
  maxStudents: 50,
  allowsAi: false,
};

export const TeacherBillingView = () => {
  const { lang, isRtl } = useLanguage();
  const { isDark } = useTheme();
  const isAr = lang === 'ar';
  const cardBorder = isDark ? 'var(--border-subtle)' : '#C2DCF0';
  const headingColor = isDark ? 'var(--text-primary)' : '#06254E';
  const vm = useTeacherBilling(lang);
  const [searchParams] = useSearchParams();
  const plansGridRef = useRef(null);
  const activeBannerRef = useRef(null);

  const requestedTier = searchParams.get('plan');
  const openTopUpFromUrl = searchParams.get('topup') === '1' || searchParams.get('section') === 'credits';
  const [topUpRequested, setTopUpRequested] = useState(openTopUpFromUrl);
  const requestedPlanInfo = requestedTier === 'plus' || requestedTier === 'pro' ? TEACHER_PLANS[requestedTier] : null;

  useEffect(() => {
    if (!vm.loading && requestedPlanInfo && plansGridRef.current) {
      plansGridRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [vm.loading, requestedPlanInfo]);

  const handleOpenTopUp = () => {
    setTopUpRequested(true);
    activeBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const breadcrumbs = useMemo(
    () => [
      {
        labelAr: 'الاشتراكات وباقات المعلم',
        labelEn: 'Teacher Plans & Billing',
      },
    ],
    []
  );
  useSetBreadcrumbs(breadcrumbs);

  const activeTier = vm.activeSub?.planTier || 'free';
  const activeQuotas = vm.activeSub?.quotas || DEFAULT_FREE_QUOTAS;
  const { liveRevision } = useTeacherNotifications();

  useLiveSync(() => vm.handleRefresh?.(), {
    enabled: !vm.loading,
    intervalMs: 45000,
    revision: liveRevision,
  });

  const teacherBannerSubtitle = useMemo(() => {
    const liveCredits = Number(vm.aiCredits?.planCreditsTotal || activeQuotas.monthlyAiCredits || (activeTier === 'pro' ? 300 : activeTier === 'plus' ? 150 : 0));
    if (activeTier === 'pro') {
      return isAr ? `${liveCredits} كريدت AI · مجموعات غير محدودة` : `${liveCredits} AI credits · Unlimited groups`;
    }
    if (activeTier === 'plus') {
      return isAr ? `${liveCredits} كريدت AI · حتى 12 مجموعة` : `${liveCredits} AI credits · Up to 12 groups`;
    }
    return isAr ? 'كورس واحد · 3 حصص · مجموعة واحدة' : '1 course · 3 lessons · 1 group';
  }, [activeTier, activeQuotas.monthlyAiCredits, vm.aiCredits?.planCreditsTotal, isAr]);

  const quotaItems = useMemo(() => {
    const fmt = (used, max) => ({
      text: max === null || max === undefined ? `${used} / ∞` : `${used}/${max}`,
      isFull: max !== null && max !== undefined && used >= max,
    });
    return [
      { key: 'courses', icon: BookOpen, label: isAr ? 'المقررات' : 'Courses', ...fmt(vm.usage.coursesCount, activeQuotas.maxCourses) },
      { key: 'lessons', icon: Mic, label: isAr ? 'الحصص' : 'Lessons', ...fmt(vm.usage.lessonsCount, activeQuotas.maxLessons) },
      { key: 'groups', icon: Building2, label: isAr ? 'المجموعات' : 'Groups', ...fmt(vm.usage.groupsCount, activeQuotas.maxGroups) },
      { key: 'students', icon: Users, label: isAr ? 'الطلاب' : 'Students', ...fmt(vm.usage.studentsCount, activeQuotas.maxStudents) },
    ];
  }, [activeQuotas, isAr, vm.usage]);

  return (
    <SPage maxWidth={1180}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
          direction: isRtl ? 'rtl' : 'ltr',
          fontFamily: isRtl
            ? 'var(--font-arabic), "Cairo", system-ui, sans-serif'
            : 'var(--font-heading), "Outfit", sans-serif',
          minWidth: 0,
        }}
      >
        {/* ── Header ── */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <h1 style={{ fontSize: '22px', fontWeight: '900', color: headingColor, margin: 0 }}>
            {isAr ? 'الاشتراك' : 'Subscription'}
          </h1>

          {/* Duration Toggle */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              backgroundColor: isDark ? 'var(--bg-subtle)' : '#EAF4FC',
              border: `1px solid ${cardBorder}`,
              borderRadius: '11px',
              padding: '3px',
              gap: '3px',
            }}
          >
            {PERIODS.map((dur) => {
              const isSelected = vm.selectedPeriod === dur.id;
              return (
                <button
                  key={dur.id}
                  type="button"
                  onClick={() => vm.setSelectedPeriod(dur.id)}
                  style={{
                    padding: '6px 13px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: isSelected ? (isDark ? 'var(--primary)' : '#06254E') : 'transparent',
                    color: isSelected ? '#FFFFFF' : headingColor,
                    fontWeight: '800',
                    fontSize: '12px',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {isAr ? dur.labelAr : dur.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Redirect Highlight Banner (from locked feature) ── */}
        {requestedPlanInfo && activeTier !== requestedPlanInfo.tier && !(requestedPlanInfo.tier === 'plus' && activeTier === 'pro') && (
          <div
            role="status"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              padding: '14px 18px',
              borderRadius: '14px',
              backgroundColor: 'var(--primary-surface)',
              border: '1.5px solid var(--primary)',
              color: 'var(--primary)',
              fontSize: '13.5px',
              fontWeight: '800',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Crown size={18} />
              <span>
                {vm.mustCancelToSwitch
                  ? isAr
                    ? `لفتح هذه الميزة، يرجى إلغاء اشتراكك الحالي أولاً ثم الاشتراك في ${requestedPlanInfo.nameAr}.`
                    : `To unlock this feature, please cancel your active subscription first and then subscribe to ${requestedPlanInfo.nameEn}.`
                  : isAr
                    ? `لفتح الميزة التي حاولت الوصول إليها، يرجى الاشتراك في ${requestedPlanInfo.nameAr}.`
                    : `To unlock the feature you requested, please subscribe to ${requestedPlanInfo.nameEn}.`}
              </span>
            </div>
            {vm.mustCancelToSwitch && (
              <button
                type="button"
                onClick={() => vm.openCancelModal(vm.plans.find((p) => p.tier === requestedPlanInfo.tier) || null)}
                style={{
                  padding: '7px 14px',
                  borderRadius: '10px',
                  backgroundColor: '#DC2626',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: '800',
                  cursor: 'pointer',
                }}
              >
                {isAr ? 'إلغاء الاشتراك الحالي للتبديل' : 'Cancel Active Plan to Switch'}
              </button>
            )}
          </div>
        )}

        {/* ── Inline Notice Banner ── */}
        {vm.notice && (
          <div
            role="status"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '13px 16px',
              borderRadius: '14px',
              backgroundColor:
                vm.notice.type === 'success' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(21, 136, 199, 0.08)',
              border: `1px solid ${
                vm.notice.type === 'success' ? 'rgba(16, 185, 129, 0.35)' : 'rgba(21, 136, 199, 0.28)'
              }`,
              color: vm.notice.type === 'success' ? 'var(--success, #059669)' : 'var(--primary)',
              fontSize: '13px',
              fontWeight: '800',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={16} />
              <span>{vm.notice.text}</span>
            </div>
            <button
              type="button"
              onClick={() => vm.setNotice(null)}
              style={{ background: 'none', border: 'none', color: 'inherit', fontWeight: '800', cursor: 'pointer', fontSize: '12px' }}
            >
              {isAr ? 'إخفاء' : 'Dismiss'}
            </button>
          </div>
        )}

        {/* ── Error Banner ── */}
        {vm.error && (
          <div
            role="alert"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              padding: '14px 16px',
              borderRadius: '14px',
              backgroundColor: 'rgba(239, 68, 68, 0.08)',
              border: '1px solid rgba(239, 68, 68, 0.32)',
              color: '#DC2626',
              fontSize: '13px',
              fontWeight: '700',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle size={16} />
              <span>{vm.error}</span>
            </div>
            <button
              type="button"
              onClick={vm.handleRefresh}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid rgba(239, 68, 68, 0.35)',
                color: '#DC2626',
                fontSize: '12px',
                fontWeight: '800',
                cursor: 'pointer',
              }}
            >
              {isAr ? 'إعادة المحاولة' : 'Retry'}
            </button>
          </div>
        )}

        {vm.loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ height: '165px', borderRadius: '24px', backgroundColor: 'var(--bg-subtle)' }} />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
              {[1, 2, 3].map((i) => (
                <div key={i} style={{ height: '420px', borderRadius: '26px', backgroundColor: 'var(--bg-subtle)' }} />
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* 1. Active Subscription Banner (with integrated Plan AI Credits & Add-On Top-Up) */}
            <ActiveSubscriptionBanner
              activeSub={vm.activeSub}
              lang={lang}
              isRtl={isRtl}
              subtitleOverride={teacherBannerSubtitle}
              hideUpgrade={vm.mustCancelToSwitch || vm.hasPendingRequest}
              upgradeLabelOverride={
                activeTier === 'plus'
                  ? isAr ? 'الترقية إلى باقة المعلم برو (300 كريدت)' : 'Upgrade to Teacher Pro (300 cr)'
                  : isAr ? 'الترقية إلى باقة المعلم بلس (150 كريدت)' : 'Upgrade to Teacher Plus (150 cr)'
              }
              onUpgrade={vm.mustCancelToSwitch || vm.hasPendingRequest ? undefined : vm.handleUpgradeFromBanner}
              onCancel={vm.mustCancelToSwitch ? () => vm.openCancelModal(null) : null}
              isCancelling={vm.isCancelling}
              cancelLabel={isAr ? 'إلغاء الاشتراك الحالي' : 'Cancel Subscription'}
              aiCredits={vm.aiCredits}
              creditPacks={vm.creditPacks}
              onSelectCreditPack={vm.handleSelectCreditPack}
              onCancelPendingCreditPurchase={vm.handleCancelPendingCreditPurchase}
              isCancellingCreditPurchase={vm.isCancellingCreditPurchase}
              defaultTopUpOpen={topUpRequested}
              topUpRef={activeBannerRef}
            />

            {/* 1.5 Pending Super Admin Review / Rejection Banner */}
            <SubscriptionRequestStatusBanner
              pendingRequest={vm.pendingRequest}
              latestRejectedRequest={vm.latestRejectedRequest}
              lang={lang}
              isRtl={isRtl}
              onCancelPending={() => vm.openCancelModal(null)}
              isCancelling={vm.isCancelling}
            />

            {/* 2. Compact Usage Pills */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {quotaItems.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.key}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '7px',
                      padding: '7px 12px',
                      borderRadius: '10px',
                      backgroundColor: isDark ? 'var(--bg-surface)' : '#F5FAFE',
                      border: `1px solid ${item.isFull ? 'rgba(245, 158, 11, 0.45)' : cardBorder}`,
                      fontSize: '12px',
                      fontWeight: '800',
                    }}
                  >
                    <Icon size={13} color={item.isFull ? '#D97706' : (isDark ? 'var(--primary)' : '#0E6BA8')} />
                    <span style={{ color: 'var(--text-secondary)' }}>{item.label}:</span>
                    <span style={{ color: item.isFull ? '#D97706' : headingColor }}>{item.text}</span>
                  </div>
                );
              })}
            </div>

            {/* 3. Cancel-Before-Switch Policy Banner (when currently on paid tier) */}
            {vm.mustCancelToSwitch && (
              <div
                style={{
                  backgroundColor: 'rgba(245, 158, 11, 0.08)',
                  border: '1px solid rgba(245, 158, 11, 0.35)',
                  borderRadius: '12px',
                  padding: '11px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                  fontSize: '12.5px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: headingColor, fontWeight: '700' }}>
                  <Lock size={15} color="#D97706" style={{ flexShrink: 0 }} />
                  <span>
                    {isAr
                      ? 'لتغيير الباقة، ألغِ اشتراكك الحالي أولاً.'
                      : 'Cancel your current plan first to switch.'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => vm.openCancelModal(null)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid rgba(239, 68, 68, 0.35)',
                    color: '#DC2626',
                    fontSize: '12px',
                    fontWeight: '800',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {isAr ? 'إلغاء الاشتراك' : 'Cancel Plan'}
                </button>
              </div>
            )}

            {/* 4. Plans Grid */}
            <div
              ref={plansGridRef}
              className="teacher-billing-plans-grid"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
                gap: '18px',
                alignItems: 'stretch',
              }}
            >
              {vm.plans.map((plan) => {
                const isCurrent =
                  activeTier === plan.tier &&
                  (plan.tier === 'free' || vm.activeSub?.billingPeriod === vm.selectedPeriod);
                const isSwitchBlocked = (vm.mustCancelToSwitch || vm.hasPendingRequest) && !isCurrent;

                return (
                  <SubscriptionPlanCard
                    key={plan.id || plan.tier}
                    plan={plan}
                    period={vm.selectedPeriod}
                    lang={lang}
                    isRtl={isRtl}
                    isCurrentPlan={isCurrent}
                    isHighlighted={Boolean(requestedPlanInfo && requestedPlanInfo.tier === plan.tier && !isCurrent)}
                    switchBlocked={isSwitchBlocked}
                    switchBlockedLabel={
                      vm.hasPendingRequest
                        ? isAr ? 'ألغِ الطلب المعلّق أولاً' : 'Cancel pending request first'
                        : isAr ? 'ألغِ اشتراكك الحالي أولاً' : 'Cancel current plan first'
                    }
                    freeActionLabel={isAr ? 'مجانية' : 'Free'}
                    onSelectPlan={vm.handleSelectPlan}
                    showCreditsCallout
                    onOpenTopUp={handleOpenTopUp}
                  />
                );
              })}
            </div>

            {/* 5. Official Invoices List */}
            <BillingInvoicesList invoices={vm.invoices} lang={lang} isRtl={isRtl} />
          </>
        )}

        {/* 6. Cancel Subscription / Pending Request Confirmation Modal */}
        <CancelSubscriptionModal
          open={vm.cancelModalOpen}
          isRtl={isRtl}
          lang={lang}
          role="teacher"
          activeSub={vm.activeSub}
          pendingRequest={vm.pendingRequest}
          pendingSwitchTarget={vm.pendingSwitchTarget}
          isCancelling={vm.isCancelling}
          cancelError={vm.cancelError}
          onClose={vm.closeCancelModal}
          onConfirm={vm.handleConfirmCancel}
        />

        {/* 7. Electronic Checkout Modal */}
        <CheckoutModal
          selectedPlan={vm.selectedPlanForCheckout}
          isRtl={isRtl}
          lang={lang}
          couponCode={vm.couponCode}
          setCouponCode={vm.setCouponCode}
          couponApplied={vm.couponApplied}
          discountPercent={vm.discountPercent}
          discountEgp={vm.discountEgp}
          couponError={vm.couponError}
          isApplyingCoupon={vm.isApplyingCoupon}
          onClearCoupon={vm.handleClearCoupon}
          selectedPaymentMethod={vm.selectedPaymentMethod}
          setSelectedPaymentMethod={vm.setSelectedPaymentMethod}
          isProcessingPayment={vm.isProcessingPayment}
          paymentSuccess={vm.paymentSuccess}
          paymentResult={vm.paymentResult}
          checkoutError={vm.checkoutError}
          onApplyCoupon={vm.handleApplyCoupon}
          onCompletePayment={vm.handleCompletePayment}
          onClose={vm.closeCheckout}
        />
      </div>
    </SPage>
  );
};

export default TeacherBillingView;
