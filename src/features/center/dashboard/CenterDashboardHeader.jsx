import React from 'react';
import { Building2, Calendar, ShieldCheck } from 'lucide-react';

const PERIOD_OPTIONS = [
  { key: 'today', labelAr: 'اليوم', labelEn: 'Today' },
  { key: 'month', labelAr: 'الشهر', labelEn: 'Month' },
  { key: 'year', labelAr: 'السنة', labelEn: 'Year' },
];

export const CenterDashboardHeader = ({
  center,
  managerName = '',
  branches = [],
  selectedBranchId = 'all',
  onSelectBranch,
  period = 'today',
  onSelectPeriod,
  isAr = true,
  isRtl = true,
  isDark = false,
  themeAccent = '#1588C7',
}) => {
  const rawCenterName = isAr
    ? center?.nameAr || center?.nameEn || ''
    : center?.nameEn || center?.nameAr || '';

  const centerTitle = rawCenterName || (isAr ? 'السنتر التعليمي' : 'Center');

  const planBadge = isAr
    ? center?.planNameAr || center?.planTier || ''
    : center?.planNameEn || center?.planTier || '';

  const formattedDate = new Date().toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
    day: 'numeric',
    month: 'short',
  });

  const formatBranchLabel = (branch) => {
    const base = isAr ? branch.nameAr : branch.nameEn || branch.nameAr;
    if (!branch.isMain) return base;
    if (String(base).includes('رئيسي') || String(base).toLowerCase().includes('main')) {
      return base;
    }
    return isAr ? `${base} (الرئيسي)` : `${base} (Main)`;
  };

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-surface-elevated)',
        border: '1px solid var(--border-subtle)',
        borderRadius: '14px',
        padding: '16px 20px',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: '1 1 260px' }}>
        <div
          style={{
            width: '44px',
            height: '44px',
            borderRadius: '12px',
            backgroundColor: isDark ? 'rgba(56, 189, 248, 0.14)' : 'rgba(21, 136, 199, 0.1)',
            color: themeAccent,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <Building2 size={21} />
        </div>

        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <h1
              style={{
                margin: 0,
                fontSize: '18px',
                fontWeight: '900',
                color: 'var(--text-primary)',
                fontFamily: 'var(--font-heading), var(--font-arabic)',
                letterSpacing: isRtl ? 0 : '-0.02em',
              }}
            >
              {centerTitle}
            </h1>

            {center?.isVerified && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  padding: '2px 7px',
                  borderRadius: '6px',
                  backgroundColor: 'rgba(16, 185, 129, 0.12)',
                  color: '#10B981',
                  fontSize: '11px',
                  fontWeight: '800',
                }}
              >
                <ShieldCheck size={12} />
                <span>{isAr ? 'معتمد' : 'Verified'}</span>
              </span>
            )}

            {planBadge && (
              <span
                style={{
                  padding: '2px 7px',
                  borderRadius: '6px',
                  backgroundColor: 'var(--bg-subtle)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-secondary)',
                  fontSize: '11px',
                  fontWeight: '700',
                }}
              >
                {planBadge}
              </span>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
              marginTop: '3px',
              fontSize: '12px',
              color: 'var(--text-secondary)',
            }}
          >
            {managerName && <span>{managerName}</span>}
            {managerName && <span style={{ opacity: 0.45 }}>•</span>}
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--text-muted)' }}>
              <Calendar size={12} style={{ color: themeAccent }} />
              <span>{formattedDate}</span>
            </span>
          </div>
        </div>
      </div>

      <div className="center-dash-filters" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
        {branches.length > 1 && (
          <select
            aria-label={isAr ? 'الفرع' : 'Branch'}
            value={selectedBranchId}
            onChange={(e) => onSelectBranch?.(e.target.value)}
            style={{
              height: '36px',
              padding: '0 10px',
              borderRadius: '9px',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-primary)',
              fontSize: '12px',
              fontWeight: '700',
              cursor: 'pointer',
              minWidth: '140px',
            }}
          >
            <option value="all">{isAr ? 'كل الفروع' : 'All Branches'}</option>
            {branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {formatBranchLabel(branch)}
              </option>
            ))}
          </select>
        )}

        <div
          className="center-dash-periods"
          style={{
            height: '36px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '3px',
            padding: '3px',
            borderRadius: '9px',
            backgroundColor: 'var(--bg-subtle)',
            border: '1px solid var(--border-subtle)',
            boxSizing: 'border-box',
          }}
        >
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              className={`executive-filter-btn ${period === opt.key ? 'active' : ''}`}
              onClick={() => onSelectPeriod?.(opt.key)}
              style={{
                height: '28px',
                padding: '0 11px',
                borderRadius: '7px',
                border: 'none',
                fontSize: '12px',
                fontWeight: '700',
              }}
            >
              {isAr ? opt.labelAr : opt.labelEn}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
