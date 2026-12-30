import React, { useEffect, useMemo, useRef } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Crown,
  DoorOpen,
  GraduationCap,
  Layers,
  Lock,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { useSetBreadcrumbs } from '../../context/BreadcrumbContext';
import { SButton, SPage, SSkeleton } from '../../components/student/ui';
import { CENTER_PLANS, CENTER_PLAN_QUOTAS } from '../../constants/centerPlanFeatures';
import {
  ActiveSubscriptionBanner,
  SubscriptionRequestStatusBanner,
  CancelSubscriptionModal,
  BillingInvoicesList,
  CheckoutModal,
  SubscriptionPlanCard,
} from '../../features/student/billing';
import { useCenterBilling } from '../../features/center/billing/useCenterBilling';

const PERIODS = [
  { id: 'monthly', labelAr: 'شهري', labelEn: 'Monthly' },
  { id: 'term', labelAr: 'نصف سنة', labelEn: '5 Mo' },
  { id: 'annual', labelAr: 'سنة', labelEn: '10 Mo' },
];

export const CenterBillingView = () => {
  const { authLoading, isAuthenticated, hasActiveToken, currentUser } = useAuth();
  const { lang, isRtl } = useLanguage();
  const { isDark } = useTheme();
  const isAr = lang === 'ar';
  const [searchParams] = useSearchParams();
  const plansGridRef = useRef(null);

  const vm = useCenterBilling(lang);

  const requestedTier = searchParams.get('plan');
  const requestedPlanInfo =
    requestedTier === 'plus' || requestedTier === 'pro' ? CENTER_PLANS[requestedTier] : null;

  useEffect(() => {
    if (!vm.loading && requestedPlanInfo && plansGridRef.current) {
      plansGridRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [vm.loading, requestedPlanInfo]);

  const breadcrumbs = useMemo(() => [], []);
  useSetBreadcrumbs(breadcrumbs);

  const activeTier = vm.activeSub?.planTier || 'free';
  const activeQuotas = vm.activeSub?.quotas || CENTER_PLAN_QUOTAS[activeTier] || CENTER_PLAN_QUOTAS.free;

  const centerBannerSubtitle = useMemo(() => {
    if (activeTier === 'pro') {
      return isAr ? 'سعة مفتوحة · هوية مخصصة · واتساب' : 'Unlimited · White-label · WhatsApp';
    }
    if (activeTier === 'plus') {
      return isAr ? 'حتى 500 مستخدم · 12 معلماً · بوابة ولي الأمر' : 'Up to 500 users · 12 teachers · Parent Portal';
    }
    return isAr ? 'حتى 100 مستخدم · 3 معلمين' : 'Up to 100 users · 3 teachers';
  }, [activeTier, isAr]);

  const quotaItems = useMemo(() => {
    const fmt = (used, max) => {
      if (max === 0) return { text: 'Plus', isFull: true };
      if (max === null || max === undefined) return { text: `${used} / ∞`, isFull: false };
      return { text: `${used}/${max}`, isFull: used >= max };
    };

    return [
      { key: 'users', icon: Users, label: isAr ? 'المستخدمون' : 'Users', ...fmt(vm.usage.activeUsersCount, activeQuotas.maxUsers) },
      { key: 'groups', icon: Layers, label: isAr ? 'المجموعات' : 'Groups', ...fmt(vm.usage.groupsCount, activeQuotas.maxGroups) },
      { key: 'rooms', icon: DoorOpen, label: isAr ? 'القاعات' : 'Halls', ...fmt(vm.usage.roomsCount, activeQuotas.maxRooms) },
      { key: 'branches', icon: Building2, label: isAr ? 'الفروع' : 'Branches', ...fmt(vm.usage.branchesCount, activeQuotas.maxBranches) },
      { key: 'teachers', icon: GraduationCap, label: isAr ? 'المعلمون' : 'Teachers', ...fmt(vm.usage.teachersCount, activeQuotas.maxTeachers) },
      { key: 'staff', icon: activeQuotas.maxStaff === 0 ? Lock : ShieldCheck, label: isAr ? 'الموظفون' : 'Staff', ...fmt(vm.usage.staffCount, activeQuotas.maxStaff) },
    ];
  }, [activeQuotas, isAr, vm.usage]);

  const cardBorder = isDark ? 'var(--border-subtle)' : '#C2DCF0';
  const headingColor = isDark ? 'var(--text-primary)' : '#06254E';

  if (authLoading) {
    return (
      <SPage maxWidth={1180}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <SSkeleton height={52} radius={12} />
          <SSkeleton height={150} radius={20} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '18px' }}>
            {[1, 2, 3].map((i) => (
              <SSkeleton key={i} height={400} radius={22} />
            ))}
          </div>
        </div>
      </SPage>
    );
  }

  if (!isAuthenticated || !hasActiveToken || currentUser?.role !== 'center') {
    return <Navigate to="/login" replace />;
  }

  return (
    <SPage maxWidth={1180}>
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
          paddingBottom: '48px',
          fontFamily: isRtl
            ? 'var(--font-arabic), "Cairo", system-ui, sans-serif'
            : 'var(--font-heading), "Outfit", sans-serif',
          minWidth: 0,
        }}
      >
        {/* Header + Duration Toggle */}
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
                    fontFamily: 'inherit',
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

        {/* Redirect Highlight Banner */}
        {requestedPlanInfo &&
          activeTier !== requestedPlanInfo.tier &&
          !(requestedPlanInfo.tier === 'plus' && activeTier === 'pro') && (
            <div
              role="status"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
                padding: '12px 16px',
                borderRadius: '14px',
                backgroundColor: 'var(--primary-surface)',
                border: '1.5px solid var(--primary)',
                color: 'var(--primary)',
                fontSize: '13px',
                fontWeight: '800',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Crown size={17} />
                <span>
                  {vm.mustCancelToSwitch
                    ? isAr
                      ? `ألغِ اشتراكك الحالي أولاً ثم اشترك في ${requestedPlanInfo.nameAr}.`
                      : `Cancel your current plan first, then subscribe to ${requestedPlanInfo.nameEn}.`
                    : isAr
                      ? `هذه الميزة تتطلب الترقية إلى ${requestedPlanInfo.nameAr}.`
                      : `This feature requires upgrading to ${requestedPlanInfo.nameEn}.`}
                </span>
              </div>

              {vm.mustCancelToSwitch && (
                <SButton
                  variant="danger"
                  size="sm"
                  onClick={() =>
                    vm.openCancelModal(
                      vm.plans.find((p) => p.tier === requestedPlanInfo.tier) || null
                    )
                  }
                >
                  {isAr ? 'إلغاء الاشتراك' : 'Cancel Plan'}
                </SButton>
              )}
            </div>
          )}

        {/* Notice Banner */}
        {vm.notice && (
          <div
            role="status"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '12px 16px',
              borderRadius: '12px',
              backgroundColor:
                vm.notice.type === 'success'
                  ? 'rgba(16, 185, 129, 0.1)'
                  : 'rgba(21, 136, 199, 0.08)',
              border: `1px solid ${
                vm.notice.type === 'success'
                  ? 'rgba(16, 185, 129, 0.35)'
                  : 'rgba(21, 136, 199, 0.28)'
              }`,
              color: vm.notice.type === 'success' ? 'var(--success, #059669)' : 'var(--primary)',
              fontSize: '13px',
              fontWeight: '700',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={16} />
              <span>{vm.notice.text}</span>
            </div>
            <button
              type="button"
              onClick={() => vm.setNotice(null)}
              style={{
                background: 'none',
                border: 'none',
                color: 'inherit',
                fontWeight: '800',
                cursor: 'pointer',
                fontSize: '12px',
                fontFamily: 'inherit',
              }}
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
              padding: '12px 16px',
              borderRadius: '12px',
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
            <SButton variant="ghost" size="sm" onClick={vm.handleRefresh}>
              {isAr ? 'إعادة المحاولة' : 'Retry'}
            </SButton>
          </div>
        )}

        {vm.loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <SSkeleton height={150} radius={20} />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '18px' }}>
              {[1, 2, 3].map((i) => (
                <SSkeleton key={i} height={400} radius={22} />
              ))}
            </div>
          </div>
        ) : (
          <>
            <ActiveSubscriptionBanner
              activeSub={vm.activeSub}
              lang={lang}
              isRtl={isRtl}
              subtitleOverride={centerBannerSubtitle}
              hideUpgrade={vm.mustCancelToSwitch || vm.hasPendingRequest}
              upgradeLabelOverride={isAr ? 'الترقية إلى بلس' : 'Upgrade to Plus'}
              onUpgrade={vm.mustCancelToSwitch || vm.hasPendingRequest ? undefined : vm.handleUpgradeFromBanner}
              onCancel={vm.mustCancelToSwitch ? () => vm.openCancelModal(null) : null}
              isCancelling={vm.isCancelling}
              cancelLabel={isAr ? 'إلغاء الاشتراك' : 'Cancel Plan'}
            />

            <SubscriptionRequestStatusBanner
              pendingRequest={vm.pendingRequest}
              latestRejectedRequest={vm.latestRejectedRequest}
              lang={lang}
              isRtl={isRtl}
              onCancelPending={() => vm.openCancelModal(null)}
              isCancelling={vm.isCancelling}
            />

            {/* Compact Usage Pills */}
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

            {/* Cancel-Before-Switch Policy Banner */}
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
                <SButton variant="danger" size="sm" onClick={() => vm.openCancelModal(null)}>
                  {isAr ? 'إلغاء الاشتراك' : 'Cancel Plan'}
                </SButton>
              </div>
            )}

            {/* 3 Plans Grid */}
            <div
              ref={plansGridRef}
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
                    isHighlighted={Boolean(
                      requestedPlanInfo && requestedPlanInfo.tier === plan.tier && !isCurrent
                    )}
                    switchBlocked={isSwitchBlocked}
                    switchBlockedLabel={
                      vm.hasPendingRequest
                        ? isAr ? 'ألغِ الطلب المعلّق أولاً' : 'Cancel pending request first'
                        : isAr ? 'ألغِ اشتراكك الحالي أولاً' : 'Cancel current plan first'
                    }
                    freeActionLabel={isAr ? 'مجانية' : 'Free'}
                    onSelectPlan={vm.handleSelectPlan}
                  />
                );
              })}
            </div>

            <BillingInvoicesList invoices={vm.invoices} lang={lang} isRtl={isRtl} />
          </>
        )}

        <CancelSubscriptionModal
          open={vm.cancelModalOpen}
          isRtl={isRtl}
          lang={lang}
          role="center"
          activeSub={vm.activeSub}
          pendingRequest={vm.pendingRequest}
          pendingSwitchTarget={vm.pendingSwitchTarget}
          isCancelling={vm.isCancelling}
          cancelError={vm.cancelError}
          onClose={vm.closeCancelModal}
          onConfirm={vm.handleConfirmCancel}
        />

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

export default CenterBillingView;
