import React, { useMemo, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Crown } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSetBreadcrumbs } from '../../context/BreadcrumbContext';
import { SPage } from '../../components/student/ui';
import { STUDENT_PLANS } from '../../constants/studentPlanFeatures';
import {
  ActiveSubscriptionBanner,
  SubscriptionRequestStatusBanner,
  CancelSubscriptionModal,
  SubscriptionPlanCard,
  BillingInvoicesList,
  CheckoutModal,
  useStudentBilling,
} from '../../features/student/billing';

const PERIODS = [
  { id: 'monthly', labelAr: 'شهري', labelEn: 'Monthly' },
  { id: 'term', labelAr: '5 شهور', labelEn: '5 Months' },
  { id: 'annual', labelAr: 'سنة', labelEn: 'Yearly' },
];

export const StudentBillingView = () => {
  const { lang, isRtl } = useLanguage();
  const isAr = lang === 'ar';
  const vm = useStudentBilling(lang);
  const [searchParams] = useSearchParams();
  const plansGridRef = useRef(null);
  const activeBannerRef = useRef(null);
  const requestedTier = searchParams.get('plan');
  const openTopUpFromUrl = searchParams.get('topup') === '1' || searchParams.get('section') === 'credits';
  const [topUpRequested, setTopUpRequested] = useState(openTopUpFromUrl);
  const requestedPlanInfo =
    requestedTier === 'plus' || requestedTier === 'pro' ? STUDENT_PLANS[requestedTier] : null;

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
        labelAr: 'الاشتراك',
        labelEn: 'Subscription',
      },
    ],
    []
  );
  useSetBreadcrumbs(breadcrumbs);

  const activeTier = vm.activeSub?.planTier || 'free';
  const isSwitchLocked = vm.mustCancelToSwitch || vm.hasPendingRequest;

  return (
    <SPage maxWidth={1160}>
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
        {/* Header + Billing Period Switcher */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            paddingBottom: '14px',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <h1 style={{ fontSize: '22px', fontWeight: '900', color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.3px' }}>
            {isAr ? 'الاشتراك' : 'Subscription'}
          </h1>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-subtle)',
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
                    padding: '6px 14px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: isSelected ? 'var(--primary)' : 'transparent',
                    color: isSelected ? '#FFFFFF' : 'var(--text-secondary)',
                    fontWeight: isSelected ? '800' : '600',
                    fontSize: '12.5px',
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

        {/* Highlight Banner when redirected from a locked feature */}
        {requestedPlanInfo && activeTier !== requestedPlanInfo.tier && !(requestedPlanInfo.tier === 'plus' && activeTier === 'pro') && (
          <div
            role="status"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
              padding: '12px 16px',
              borderRadius: '12px',
              backgroundColor: 'var(--primary-surface)',
              border: '1px solid var(--primary)',
              color: 'var(--primary)',
              fontSize: '13px',
              fontWeight: '800',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Crown size={16} />
              <span>
                {vm.mustCancelToSwitch
                  ? isAr
                    ? `ألغِ باقتك الحالية أولاً للاشتراك في ${requestedPlanInfo.nameAr}.`
                    : `Cancel your current plan first to switch to ${requestedPlanInfo.nameEn}.`
                  : isAr
                    ? `تتطلب هذه الميزة ${requestedPlanInfo.nameAr}.`
                    : `Requires ${requestedPlanInfo.nameEn}.`}
              </span>
            </div>
            {vm.mustCancelToSwitch && (
              <button
                type="button"
                onClick={() => {
                  const targetPlan = vm.plans.find((p) => p.tier === requestedPlanInfo.tier);
                  if (!targetPlan) {
                    vm.openCancelModal(null);
                    return;
                  }
                  const pricing = targetPlan.pricing?.[vm.selectedPeriod] || targetPlan.pricing?.monthly || {};
                  vm.openCancelModal({ ...targetPlan, ...pricing });
                }}
                style={{
                  padding: '6px 12px',
                  borderRadius: '9px',
                  backgroundColor: '#DC2626',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: '800',
                  cursor: 'pointer',
                }}
              >
                {isAr ? 'إلغاء للتبديل' : 'Cancel & Switch'}
              </button>
            )}
          </div>
        )}

        {/* Inline Notice Banner */}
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

        {/* Error Banner */}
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
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '20px' }}>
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
              hideUpgrade={isSwitchLocked}
              onUpgrade={isSwitchLocked ? undefined : vm.handleUpgradeFromBanner}
              onCancel={vm.mustCancelToSwitch ? () => vm.openCancelModal(null) : null}
              isCancelling={vm.isCancelling}
              cancelLabel={isAr ? 'إلغاء الاشتراك' : 'Cancel Plan'}
              aiCredits={vm.aiCredits}
              creditPacks={vm.creditPacks}
              onSelectCreditPack={vm.handleSelectCreditPack}
              onCancelPendingCreditPurchase={vm.handleCancelPendingCreditPurchase}
              isCancellingCreditPurchase={vm.isCancellingCreditPurchase}
              defaultTopUpOpen={topUpRequested}
              topUpRef={activeBannerRef}
            />

            {/* 1.5 Pending Super Admin Review / Rejection Status Banner */}
            <SubscriptionRequestStatusBanner
              pendingRequest={vm.pendingRequest}
              latestRejectedRequest={vm.latestRejectedRequest}
              lang={lang}
              isRtl={isRtl}
              onCancelPending={() => vm.openCancelModal(null)}
              isCancelling={vm.isCancelling}
            />

            {/* 2. Three Official Student Tiers (Free, Plus, Pro) */}
            <div
              ref={plansGridRef}
              className="billing-plans-grid"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))',
                gap: '16px',
                alignItems: 'stretch',
              }}
            >
              {vm.plans.map((plan) => {
                const isCurrent =
                  activeTier === plan.tier &&
                  (plan.tier === 'free' || vm.activeSub?.billingPeriod === vm.selectedPeriod);
                const switchBlocked = isSwitchLocked && !isCurrent;
                const switchBlockedLabel = vm.hasPendingRequest
                  ? isAr
                    ? 'ألغِ الطلب المعلّق أولاً'
                    : 'Cancel pending request first'
                  : isAr
                    ? 'ألغِ باقتك الحالية للتبديل'
                    : 'Cancel current plan to switch';

                return (
                  <SubscriptionPlanCard
                    key={plan.id || plan.tier}
                    plan={plan}
                    period={vm.selectedPeriod}
                    lang={lang}
                    isRtl={isRtl}
                    isCurrentPlan={isCurrent}
                    isHighlighted={Boolean(requestedPlanInfo && requestedPlanInfo.tier === plan.tier && !isCurrent)}
                    switchBlocked={switchBlocked}
                    switchBlockedLabel={switchBlockedLabel}
                    freeActionLabel={isAr ? 'مجانية' : 'Free Plan'}
                    onSelectPlan={vm.handleSelectPlan}
                    showCreditsCallout
                    onOpenTopUp={handleOpenTopUp}
                  />
                );
              })}
            </div>

            {/* 3. Payment History & Official Invoices */}
            <BillingInvoicesList invoices={vm.invoices} lang={lang} isRtl={isRtl} />
          </>
        )}

        {/* 4. Cancel Subscription / Pending Request Confirmation Modal */}
        <CancelSubscriptionModal
          open={vm.cancelModalOpen}
          isRtl={isRtl}
          lang={lang}
          role="student"
          activeSub={vm.activeSub}
          pendingRequest={vm.pendingRequest}
          pendingSwitchTarget={vm.pendingSwitchTarget}
          isCancelling={vm.isCancelling}
          cancelError={vm.cancelError}
          onClose={vm.closeCancelModal}
          onConfirm={vm.handleConfirmCancel}
        />

        {/* 5. Checkout Modal */}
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
