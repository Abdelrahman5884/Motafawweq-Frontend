import React from 'react';
import { ArrowUpRight, Building2, GraduationCap, Layers, Users } from 'lucide-react';

const BADGE_STYLES = {
  positive: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    color: 'var(--success, #10B981)',
    border: '1px solid rgba(16, 185, 129, 0.25)',
  },
  accent: {
    backgroundColor: 'rgba(21, 136, 199, 0.12)',
    color: 'var(--primary)',
    border: '1px solid rgba(21, 136, 199, 0.25)',
  },
  neutral: {
    backgroundColor: 'var(--bg-subtle)',
    color: 'var(--text-secondary)',
    border: '1px solid var(--border-subtle)',
  },
};

export const CenterKpiCards = ({
  kpis = {},
  isAr = true,
  onNavigate,
}) => {
  const activeStudents = Number(kpis.activeStudents ?? 0);
  const totalRegistered = Number(kpis.totalRegisteredStudents ?? 0);
  const activeStudentsPct = Number(kpis.activeStudentsPct ?? 0);
  const roomsCount = Number(kpis.roomsCount ?? 0);
  const totalCapacity = Number(kpis.totalCapacity ?? 0);
  const overallOccupancyPct = Number(kpis.overallOccupancyPct ?? 0);
  const activeGroupsCount = Number(kpis.activeGroupsCount ?? 0);
  const teachersCount = Number(kpis.teachersCount ?? 0);

  const cards = [
    {
      id: 'students',
      to: '/center/groups',
      icon: Users,
      title: isAr ? 'الحضور' : 'Attendance',
      value: activeStudents.toLocaleString(),
      badge: `${activeStudentsPct}%`,
      badgeType: activeStudentsPct > 0 ? 'accent' : 'neutral',
      note: isAr ? `من ${totalRegistered.toLocaleString()} طالب` : `of ${totalRegistered.toLocaleString()} students`,
    },
    {
      id: 'halls',
      to: '/center/halls',
      icon: Building2,
      title: isAr ? 'إشغال القاعات' : 'Occupancy',
      value: `${overallOccupancyPct}%`,
      badge: isAr ? `${roomsCount} قاعة` : `${roomsCount} halls`,
      badgeType: overallOccupancyPct > 0 ? 'positive' : 'neutral',
      note: isAr ? `${totalCapacity.toLocaleString()} مقعد` : `${totalCapacity.toLocaleString()} seats`,
    },
    {
      id: 'groups',
      to: '/center/groups',
      icon: Layers,
      title: isAr ? 'المجموعات' : 'Groups',
      value: activeGroupsCount.toLocaleString(),
      badge: activeGroupsCount > 0 ? (isAr ? 'نشط' : 'Active') : null,
      badgeType: 'accent',
      note: isAr ? `${totalRegistered.toLocaleString()} طالب` : `${totalRegistered.toLocaleString()} enrolled`,
    },
    {
      id: 'teachers',
      to: '/center/operations?tab=teachers',
      icon: GraduationCap,
      title: isAr ? 'المعلمون' : 'Teachers',
      value: teachersCount.toLocaleString(),
      badge: null,
      badgeType: 'neutral',
      note: isAr ? 'الفروع والمعلمون' : 'Branches & teachers',
    },
  ];

  return (
    <div
      className="mobile-kpi-grid"
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
        gap: '12px',
      }}
    >
      {cards.map((card) => {
        const Icon = card.icon;
        const badgeStyle = BADGE_STYLES[card.badgeType] || BADGE_STYLES.neutral;
        return (
          <button
            key={card.id}
            type="button"
            className="mobile-kpi-card dash-kpi-card"
            onClick={() => onNavigate?.(card.to)}
            style={{
              backgroundColor: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '14px',
              padding: '14px 16px',
              cursor: 'pointer',
              transition: 'border-color 0.16s ease, transform 0.16s ease',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '10px',
              textAlign: isAr ? 'right' : 'left',
              fontFamily: 'inherit',
              width: '100%',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--primary)';
              e.currentTarget.style.transform = 'translateY(-1px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--border-subtle)';
              e.currentTarget.style.transform = 'none';
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', width: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                <div
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--bg-subtle)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--primary)',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={15} />
                </div>
                <span style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-primary)' }}>
                  {card.title}
                </span>
              </div>

              {card.badge && (
                <span
                  className="dash-kpi-badge"
                  style={{
                    fontSize: '10.5px',
                    fontWeight: '700',
                    padding: '2px 7px',
                    borderRadius: '6px',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    ...badgeStyle,
                  }}
                >
                  {card.badge}
                </span>
              )}
            </div>

            <div
              className="dash-kpi-val"
              style={{
                fontSize: '24px',
                fontWeight: '900',
                color: 'var(--text-primary)',
                fontFamily: 'var(--font-heading), var(--font-arabic)',
                fontVariantNumeric: 'tabular-nums',
                letterSpacing: '-0.02em',
                lineHeight: 1.1,
              }}
            >
              {card.value}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                width: '100%',
                fontSize: '11.5px',
                paddingTop: '8px',
                borderTop: '1px solid var(--border-subtle)',
                color: 'var(--text-muted)',
              }}
            >
              <span className="dash-kpi-note" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {card.note}
              </span>
              <ArrowUpRight size={14} color="var(--primary)" style={{ flexShrink: 0 }} />
            </div>
          </button>
        );
      })}
    </div>
  );
};
