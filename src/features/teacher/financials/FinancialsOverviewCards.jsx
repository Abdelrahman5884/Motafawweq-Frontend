import React from 'react';
import { useTheme } from '../../../context/ThemeContext';

export const FinancialsOverviewCards = ({ earnings, lang }) => {
  const { isDark } = useTheme();
  const isAr = lang === 'ar';
  const cardBorder = isDark ? 'var(--border-subtle)' : '#C2DCF0';
  const cardBg = isDark ? 'var(--bg-surface-elevated)' : '#FFFFFF';
  const headingColor = isDark ? 'var(--text-primary)' : '#06254E';

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
      gap: '14px',
      marginBottom: '24px'
    }}>
      <div style={{
        backgroundColor: cardBg,
        border: `1px solid ${cardBorder}`,
        borderRadius: '14px',
        padding: '18px 20px',
      }}>
        <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-secondary)', marginBottom: '6px' }}>
          {isAr ? 'إجمالي التحويلات' : 'Total Received'}
        </div>
        <div style={{ fontSize: '26px', fontWeight: '900', color: 'var(--success)', fontFamily: 'var(--font-heading)' }}>
          {(earnings?.totalRevenueEgp ?? 0).toLocaleString()} <span style={{ fontSize: '13px' }}>{isAr ? 'ج.م' : 'EGP'}</span>
        </div>
      </div>

      <div style={{
        backgroundColor: cardBg,
        border: `1px solid ${cardBorder}`,
        borderRadius: '14px',
        padding: '18px 20px',
      }}>
        <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-secondary)', marginBottom: '6px' }}>
          {isAr ? 'الطلاب المشتركون' : 'Paid Students'}
        </div>
        <div style={{ fontSize: '26px', fontWeight: '900', color: isDark ? 'var(--primary)' : '#0E6BA8', fontFamily: 'var(--font-heading)' }}>
          {(earnings?.confirmedStudentsCount ?? earnings?.activePurchasesCount ?? 0).toLocaleString()}
        </div>
      </div>

      <div style={{
        backgroundColor: cardBg,
        border: `1px solid ${cardBorder}`,
        borderRadius: '14px',
        padding: '18px 20px',
      }}>
        <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-secondary)', marginBottom: '6px' }}>
          {isAr ? 'الكورسات المدفوعة' : 'Paid Courses'}
        </div>
        <div style={{ fontSize: '26px', fontWeight: '900', color: headingColor, fontFamily: 'var(--font-heading)' }}>
          {(earnings?.activeCoursesCount ?? 0).toLocaleString()}
        </div>
      </div>
    </div>
  );
};
