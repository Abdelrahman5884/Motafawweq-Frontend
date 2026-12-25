import React, { useMemo, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Crown,
  BookOpen,
  Mic,
  Building2,
  Users,
  Lock,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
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
  { id: 'monthly', labelAr: 'شهرياً', labelEn: 'Monthly', badgeAr: null, badgeEn: null },
  { id: 'term', labelAr: 'نصف سنة (5 شهور)', labelEn: 'Semester (5 Mo)', badgeAr: null, badgeEn: null },
  { id: 'annual', labelAr: 'سنة دراسية (10 شهور)', labelEn: 'Full Year (10 Mo)', badgeAr: null, badgeEn: null },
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
  const isAr = lang === 'ar';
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
    if (activeTier === 'pro') {
      return isAr
        ? 'تمتلك كامل صلاحيات باقة المعلم برو (299 ج.م/شهر): 300 كريدت ذكاء اصطناعي شهرياً + مجموعات وكورسات وحصص غير محدودة + إمكانية شراء كريدت إضافي.'
        : 'Teacher Pro active (299 EGP/mo): 300 monthly AI credits + unlimited study groups, courses & lessons + extra credit top-ups.';
    }
    if (activeTier === 'plus') {
      return isAr
        ? 'تمتلك صلاحيات باقة المعلم بلس (199 ج.م/شهر): 150 كريدت ذكاء اصطناعي شهرياً + حتى 12 مجموعة دراسية + كورسات وحصص غير محدودة + الامتحانات والماليات.'
        : 'Teacher Plus active (199 EGP/mo): 150 monthly AI credits + up to 12 study groups, unlimited courses & lessons, exams & financials.';
    }
    return isAr
      ? 'حسابك مفعّل على الباقة المجانية للمعلم (0 كريدت AI، كورس واحد، 3 حصص، ومجموعة واحدة) — اشترك في بلس (199 ج.م • 150 كريدت) أو برو (299 ج.م • 300 كريدت).'
      : 'Your account is on Teacher Free (0 AI credits, 1 course, 3 lessons, 1 group) — upgrade to Plus (199 EGP • 150 cr) or Pro (299 EGP • 300 cr) anytime.';
  }, [activeTier, isAr]);

  const quotaCards = useMemo(() => {
    const formatLimit = (used, max) => {
      if (max === null || max === undefined) {
        return {
          text: isAr ? `${used} / غير محدود` : `${used} / Unlimited`,
          ratio: 0,
          isFull: false,
        };
      }
      return {
        text: `${used} / ${max}`,
        ratio: Math.min(100, Math.round((used / Math.max(1, max)) * 100)),
        isFull: used >= max,
      };
    };

    const coursesMeta = formatLimit(vm.usage.coursesCount, activeQuotas.maxCourses);
    const lessonsMeta = formatLimit(vm.usage.lessonsCount, activeQuotas.maxLessons);
    const groupsMeta = formatLimit(vm.usage.groupsCount, activeQuotas.maxGroups);
    const studentsMeta = formatLimit(vm.usage.studentsCount, activeQuotas.maxStudents);

    return [
      {
        key: 'courses',
        icon: BookOpen,
        label: isAr ? 'الكورسات' : 'Courses',
        ...coursesMeta,
      },
      {
        key: 'lessons',
        icon: Mic,
        label: isAr ? 'الحصص المسجلة' : 'Lessons',
        ...lessonsMeta,
      },
      {
        key: 'groups',
        icon: Building2,
        label: isAr ? 'المجموعات الدراسية' : 'Study Groups',
        ...groupsMeta,
      },
      {
        key: 'students',
        icon: Users,
        label: isAr ? 'الطلاب المقيدون' : 'Enrolled Students',
        ...studentsMeta,
      },
      {
        key: 'ai',
        icon: activeQuotas.allowsAi ? Sparkles : Lock,
        label: isAr ? 'كريدت AI ضمن الباقة' : 'Plan AI Credits',
        text: activeQuotas.allowsAi
          ? `${Number(vm.aiCredits?.remainingCredits ?? activeQuotas.monthlyAiCredits ?? 0)} ${isAr ? 'كريدت متبقٍ' : 'cr left'}`
          : isAr ? 'غير مشمول (مجاني)' : 'Not included (Free)',
        ratio: 0,
        isFull: !activeQuotas.allowsAi || Number(vm.aiCredits?.remainingCredits ?? 0) <= 0,
        isAiCard: true,
      },
    ];
  }, [activeQuotas, isAr, vm.usage, vm.aiCredits]);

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
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            paddingBottom: '16px',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: '900', color: 'var(--text-primary)', margin: '0 0 6px 0', letterSpacing: '-0.3px' }}>
              {isAr ? 'باقات واشتراكات المعلم' : 'Teacher Plans & Subscriptions'}
            </h1>
            <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>
              {isAr
                ? 'إدارة باقتك الحالية ورصيد كريدت الذكاء الاصطناعي المدمج فيها (مجاني 0 كريدت • بلس 199 ج.م / 150 كريدت • برو 299 ج.م / 300 كريدت)'
                : 'Manage your plan and its included AI credits (Free 0 cr • Plus 199 EGP / 150 cr • Pro 299 EGP / 300 cr)'}
            </p>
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

            {/* 2. Live Quota Consumption Strip */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 195px), 1fr))',
                gap: '12px',
              }}
            >
              {quotaCards.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.key}
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: `1px solid ${item.isFull ? 'rgba(245, 158, 11, 0.4)' : 'var(--border-subtle)'}`,
                      borderRadius: '16px',
                      padding: '14px 16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-secondary)' }}>
                        {item.label}
                      </span>
                      <Icon
                        size={15}
                        color={item.isAiCard ? (activeQuotas.allowsAi ? 'var(--primary)' : '#D97706') : item.isFull ? '#D97706' : 'var(--primary)'}
                      />
                    </div>
                    <div
                      style={{
                        fontSize: item.isAiCard ? '13.5px' : '16px',
                        fontWeight: '900',
                        color: item.isFull ? '#D97706' : 'var(--text-primary)',
                      }}
                    >
                      {item.text}
                    </div>
                    {!item.isAiCard && item.ratio > 0 && (
                      <div style={{ height: '5px', borderRadius: '99px', backgroundColor: 'var(--bg-subtle)', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${item.ratio}%`,
                            height: '100%',
                            backgroundColor: item.isFull ? '#D97706' : 'var(--primary)',
                            borderRadius: '99px',
                          }}
                        />
                      </div>
                    )}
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
                  borderRadius: '16px',
                  padding: '14px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px',
                  fontSize: '13px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-primary)', fontWeight: '700' }}>
                  <Lock size={17} color="#D97706" style={{ flexShrink: 0 }} />
                  <span>
                    {isAr
                      ? 'للانتقال من اشتراكك الحالي إلى باقة أخرى (أو تغيير مدة الفوترة)، يجب إلغاء اشتراكك الحالي أولاً ثم الاشتراك في الباقة الجديدة.'
                      : 'To switch from your current active plan to another plan (or change billing period), you must cancel your current subscription first.'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => vm.openCancelModal(null)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '10px',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid rgba(239, 68, 68, 0.35)',
                    color: '#DC2626',
                    fontSize: '12px',
                    fontWeight: '800',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {isAr ? 'إلغاء الاشتراك الحالي' : 'Cancel Current Plan'}
                </button>
              </div>
            )}

            {/* 4. Three Official Teacher Tiers (Free / Plus 120 / Pro 150) */}
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '18px',
                  flexWrap: 'wrap',
                  gap: '14px',
                }}
              >
                <div>
                  <h3 style={{ fontSize: '20px', fontWeight: '900', color: 'var(--text-primary)', margin: 0 }}>
                    {isAr ? 'باقات الاشتراك المعتمدة للمعلم' : 'Official Teacher Subscription Tiers'}
                  </h3>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    {isAr
                      ? 'مجاني (0 كريدت) • بلس (199 ج.م/شهر — 150 كريدت AI) • برو (299 ج.م/شهر — 300 كريدت AI ومجموعات مفتوحة)'
                      : 'Free (0 cr) • Plus (199 EGP/mo — 150 AI cr) • Pro (299 EGP/mo — 300 AI cr & unlimited groups)'}
                  </div>
                </div>

                {/* Duration Toggle */}
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    backgroundColor: 'var(--bg-app)',
                    border: '1.5px solid var(--border-subtle)',
                    borderRadius: '99px',
                    padding: '4px',
                    gap: '4px',
                    maxWidth: '100%',
                    overflowX: 'auto',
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
                          padding: '8px 15px',
                          borderRadius: '99px',
                          border: 'none',
                          backgroundColor: isSelected ? 'var(--primary)' : 'transparent',
                          color: isSelected ? '#FFFFFF' : 'var(--text-secondary)',
                          fontWeight: isSelected ? '900' : '700',
                          fontSize: '12.5px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <span>{isAr ? dur.labelAr : dur.labelEn}</span>
                        {dur.badgeAr && (
                          <span
                            style={{
                              fontSize: '10px',
                              fontWeight: '900',
                              padding: '1px 6px',
                              borderRadius: '6px',
                              backgroundColor: isSelected ? 'rgba(255, 255, 255, 0.22)' : 'rgba(21, 136, 199, 0.12)',
                              color: isSelected ? '#FFFFFF' : 'var(--primary)',
                            }}
                          >
                            {isAr ? dur.badgeAr : dur.badgeEn}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* AI Note Strip */}
              <div
                style={{
                  backgroundColor: 'rgba(21, 136, 199, 0.06)',
                  border: '1px solid rgba(21, 136, 199, 0.18)',
                  borderRadius: '14px',
                  padding: '11px 16px',
                  marginBottom: '22px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '12.5px',
                  color: 'var(--text-primary)',
                  fontWeight: '700',
                }}
              >
                <Sparkles size={15} color="var(--primary)" style={{ flexShrink: 0 }} />
                <span>
                  {isAr
                    ? 'نظام الكريدت: 1 كريدت = دقيقة صوت واحدة (تفريغ وملخص وكويز) • صفحة 100 كلمة = 0.13 كريدت. بلس تمنحك 150 كريدت وبرو 300 كريدت مع إمكانية شراء 150 كريدت بـ 69 ج.م أو 600 كريدت بـ 249 ج.م.'
                    : 'AI Credits: 1 credit = 1 audio minute (transcription, summary & quiz) • 100-word page = 0.13 credit. Plus includes 150 credits, Pro includes 300 credits, plus extra packs (150 for 69 EGP / 600 for 249 EGP).'}
                </span>
              </div>

              {/* 3 Plans Grid */}
              <div
                ref={plansGridRef}
                className="teacher-billing-plans-grid"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))',
                  gap: '22px',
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
                          ? isAr ? 'ألغِ الطلب المعلّق أولاً للتبديل' : 'Cancel pending request first'
                          : plan.tier === 'free'
                            ? isAr ? 'ألغِ اشتراكك للعودة للمجاني' : 'Cancel plan to return to Free'
                            : isAr ? 'ألغِ اشتراكك الحالي أولاً للتبديل' : 'Cancel active plan first to switch'
                      }
                      freeActionLabel={isAr ? 'باقتك المجانية الافتراضية' : 'Default Free Tier'}
                      onSelectPlan={vm.handleSelectPlan}
                      showCreditsCallout
                      onOpenTopUp={handleOpenTopUp}
                    />
                  );
                })}
              </div>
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
