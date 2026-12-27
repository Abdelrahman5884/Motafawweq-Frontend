import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { teacherApi } from '../../services/teacherApi';
import { CreditCard } from 'lucide-react';
import {
  FinancialsOverviewCards,
  TransactionsHistoryList
} from '../../features/teacher/financials';

export const TeacherFinancials = () => {
  const navigate = useNavigate();
  const { lang, isRtl } = useLanguage();
  const { isDark } = useTheme();
  const isAr = lang === 'ar';

  const [earnings, setEarnings] = useState({
    totalRevenueEgp: 0,
    confirmedStudentsCount: 0,
    activePurchasesCount: 0,
    activeCoursesCount: 0,
  });
  const [directPayments, setDirectPayments] = useState([]);

  const fetchFinancials = useCallback(async () => {
    try {
      const res = await teacherApi.financials.getOverview();
      if (res?.data) {
        setEarnings(res.data.earnings || {
          totalRevenueEgp: 0,
          confirmedStudentsCount: 0,
          activePurchasesCount: 0,
          activeCoursesCount: 0,
        });
        setDirectPayments(res.data.transactions || []);
      }
    } catch (err) {
      console.warn('Teacher financials load error:', err);
    }
  }, []);

  useEffect(() => {
    let active = true;
    teacherApi.financials.getOverview()
      .then((res) => {
        if (!active || !res?.data) return;
        setEarnings(res.data.earnings || {
          totalRevenueEgp: 0,
          confirmedStudentsCount: 0,
          activePurchasesCount: 0,
          activeCoursesCount: 0,
        });
        setDirectPayments(res.data.transactions || []);
      })
      .catch((err) => {
        console.warn('Teacher financials load error:', err);
      });
    return () => { active = false; };
  }, []);

  const handleConfirmPayment = async (uuid) => {
    try {
      await teacherApi.financials.confirmPayment(uuid);
      await fetchFinancials();
    } catch (err) {
      console.warn('Confirm payment error:', err);
    }
  };

  const handleRejectPayment = async (uuid, reason = '') => {
    try {
      await teacherApi.financials.rejectPayment(uuid, { reason });
      await fetchFinancials();
    } catch (err) {
      console.warn('Reject payment error:', err);
    }
  };

  return (
    <div
      style={{
        maxWidth: '1060px',
        margin: '0 auto',
        padding: '36px 20px 80px',
        direction: isRtl ? 'rtl' : 'ltr',
        fontFamily: isRtl ? 'var(--font-arabic), "Cairo", system-ui, sans-serif' : 'var(--font-heading), "Outfit", sans-serif'
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '22px',
          flexWrap: 'wrap',
          gap: '12px'
        }}
      >
        <h1
          style={{
            fontSize: '22px',
            fontWeight: '900',
            color: isDark ? 'var(--text-primary)' : '#06254E',
            margin: 0,
            letterSpacing: '-0.2px'
          }}
        >
          {isAr ? 'الأرباح والمدفوعات' : 'Earnings & Payments'}
        </h1>

        <div className="mobile-header-actions" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => navigate('/teacher/billing')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 15px',
              borderRadius: '10px',
              backgroundColor: isDark ? 'var(--bg-surface)' : '#EAF4FC',
              color: isDark ? 'var(--primary)' : '#0E6BA8',
              border: `1px solid ${isDark ? 'var(--primary)' : '#C2DCF0'}`,
              fontSize: '12.5px',
              fontWeight: '800',
              cursor: 'pointer',
            }}
          >
            <CreditCard size={14} />
            <span>{isAr ? 'الباقة' : 'Plan'}</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/teacher/settings?tab=payouts')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: '10px',
              backgroundColor: isDark ? 'var(--primary)' : '#0E6BA8',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '12.5px',
              fontWeight: '800',
              cursor: 'pointer',
            }}
          >
            <CreditCard size={14} />
            <span>{isAr ? 'حسابات الاستلام' : 'Payout Accounts'}</span>
          </button>
        </div>
      </div>

      {/* 3 Overview Cards */}
      <FinancialsOverviewCards earnings={earnings} lang={lang} />

      {/* Transactions History Table */}
      <TransactionsHistoryList
        transactions={directPayments}
        lang={lang}
        isRtl={isRtl}
        onConfirmPayment={handleConfirmPayment}
        onRejectPayment={handleRejectPayment}
      />
    </div>
  );
};

export default TeacherFinancials;
