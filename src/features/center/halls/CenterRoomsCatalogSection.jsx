import React, { useMemo, useState } from 'react';
import {
  Activity,
  Building2,
  Calendar,
  Check,
  ExternalLink,
  Layers,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  Wrench,
} from 'lucide-react';
import { SBadge, SButton, SCard } from '../../../components/student/ui';
import { computeRoomCohortsAndEfficiency } from './centerHallsUtils';

export const CenterRoomsCatalogSection = ({
  rooms = [],
  groups = [],
  enrolledStudents = {},
  onOpenAddRoom,
  onOpenEditRoom,
  onDeleteRoom,
  onToggleRoomAvailability,
  onOpenRoomSchedule,
  onOpenGroupDetail,
  onScheduleCohortInRoom,
  lang = 'ar',
}) => {
  const isAr = lang === 'ar';
  const [searchTerm, setSearchTerm] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [togglingRoomId, setTogglingRoomId] = useState(null);

  const enrichedRooms = useMemo(() => {
    return rooms.map((room) => {
      const { assignedCohorts, efficiencyPct } = computeRoomCohortsAndEfficiency(
        room,
        groups,
        enrolledStudents
      );
      return {
        ...room,
        isAvailable: room.isAvailable !== false,
        equipped: Array.isArray(room.equipped)
          ? room.equipped
          : Array.isArray(room.equipment)
            ? room.equipment
            : [],
        assignedCohorts,
        efficiencyPct,
      };
    });
  }, [rooms, groups, enrolledStudents]);

  const kpis = useMemo(() => {
    const totalRooms = enrichedRooms.length;
    const availableRooms = enrichedRooms.filter((r) => r.isAvailable).length;
    const totalSeats = enrichedRooms.reduce((sum, r) => sum + (Number(r.capacity) || 0), 0);
    const activeRoomsWithCohorts = enrichedRooms.filter((r) => r.assignedCohorts.length > 0);
    const totalAssignedCohorts = enrichedRooms.reduce(
      (sum, r) => sum + r.assignedCohorts.length,
      0
    );
    const avgEfficiency =
      activeRoomsWithCohorts.length > 0
        ? Math.round(
            activeRoomsWithCohorts.reduce((sum, r) => sum + r.efficiencyPct, 0) /
              activeRoomsWithCohorts.length
          )
        : 0;

    return { totalRooms, availableRooms, totalSeats, totalAssignedCohorts, avgEfficiency };
  }, [enrichedRooms]);

  const filteredRooms = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return enrichedRooms.filter((r) => {
      if (availabilityFilter === 'available' && !r.isAvailable) return false;
      if (availabilityFilter === 'maintenance' && r.isAvailable) return false;
      if (!q) return true;
      return (
        (r.nameAr || '').toLowerCase().includes(q) ||
        (r.nameEn || '').toLowerCase().includes(q) ||
        (r.floor || '').toLowerCase().includes(q) ||
        (r.branchNameAr || '').toLowerCase().includes(q) ||
        r.equipped.some((eq) => String(eq).toLowerCase().includes(q))
      );
    });
  }, [enrichedRooms, searchTerm, availabilityFilter]);

  const handleToggleAvailability = async (room) => {
    if (!onToggleRoomAvailability || togglingRoomId) return;
    setTogglingRoomId(room.id);
    try {
      await onToggleRoomAvailability(room, !room.isAvailable);
    } finally {
      setTogglingRoomId(null);
    }
  };

  const pillStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    borderRadius: '10px',
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-subtle)',
    fontSize: '12px',
    fontWeight: '800',
    color: 'var(--text-primary)',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {enrichedRooms.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <span style={pillStyle}>
            <Building2 size={13} color="var(--primary)" />
            <span style={{ color: 'var(--text-secondary)' }}>{isAr ? 'المتاحة:' : 'Active:'}</span>
            <span>{kpis.availableRooms}/{kpis.totalRooms}</span>
          </span>
          <span style={pillStyle}>
            <Users size={13} color="var(--success, #10B981)" />
            <span style={{ color: 'var(--text-secondary)' }}>{isAr ? 'السعة:' : 'Seats:'}</span>
            <span>{kpis.totalSeats.toLocaleString()}</span>
          </span>
          <span style={pillStyle}>
            <Layers size={13} color="#8B5CF6" />
            <span style={{ color: 'var(--text-secondary)' }}>{isAr ? 'المجموعات:' : 'Groups:'}</span>
            <span>{kpis.totalAssignedCohorts}</span>
          </span>
          <span style={pillStyle}>
            <Activity size={13} color="#D97706" />
            <span style={{ color: 'var(--text-secondary)' }}>{isAr ? 'الإشغال:' : 'Usage:'}</span>
            <span style={{ color: 'var(--primary)' }}>{kpis.avgEfficiency}%</span>
          </span>
        </div>
      )}

      {enrichedRooms.length > 0 && (
        <div className="ch-toolbar">
          <div className="ch-search-wrap">
            <Search size={15} className="ch-search-icon" />
            <input
              type="text"
              className="ch-search-input"
              placeholder={isAr ? 'بحث في القاعات...' : 'Search halls...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="ch-seg-group">
            {[
              { id: 'all', labelAr: `الكل (${enrichedRooms.length})`, labelEn: `All (${enrichedRooms.length})` },
              { id: 'available', labelAr: `متاحة (${kpis.availableRooms})`, labelEn: `Active (${kpis.availableRooms})` },
              { id: 'maintenance', labelAr: `صيانة (${kpis.totalRooms - kpis.availableRooms})`, labelEn: `Maint. (${kpis.totalRooms - kpis.availableRooms})` },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setAvailabilityFilter(item.id)}
                className={`ch-seg-btn ${availabilityFilter === item.id ? 'subtle-active' : ''}`}
              >
                {isAr ? item.labelAr : item.labelEn}
              </button>
            ))}
          </div>
        </div>
      )}

      {enrichedRooms.length === 0 ? (
        <SCard padding={36}>
          <div style={{ textAlign: 'center' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '14px',
                backgroundColor: 'var(--primary-surface)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--primary)',
                margin: '0 auto 12px',
              }}
            >
              <Building2 size={23} />
            </div>
            <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-primary)', margin: '0 0 14px' }}>
              {isAr ? 'لا توجد قاعات بعد' : 'No halls yet'}
            </h3>
            <SButton variant="primary" size="md" icon={<Plus size={15} />} onClick={onOpenAddRoom}>
              {isAr ? 'قاعة جديدة' : 'New Hall'}
            </SButton>
          </div>
        </SCard>
      ) : filteredRooms.length === 0 ? (
        <SCard padding={28}>
          <div style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13.5px', fontWeight: '700' }}>
            {isAr ? 'لا توجد قاعات مطابقة' : 'No matching halls'}
          </div>
        </SCard>
      ) : (
        <div className="ch-rooms-grid">
          {filteredRooms.map((room) => {
            const isToggling = togglingRoomId === room.id;
            const fillColor =
              room.efficiencyPct >= 90
                ? 'var(--danger, #EF4444)'
                : room.efficiencyPct >= 70
                  ? '#F59E0B'
                  : 'var(--primary)';

            return (
              <div
                key={room.id}
                className={`ch-room-card ${!room.isAvailable ? 'is-maintenance' : ''}`}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {/* Header */}
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '6px' }}>
                        <SBadge variant={room.isAvailable ? 'success' : 'warning'} size="xs">
                          {room.isAvailable ? <Check size={11} /> : <Wrench size={11} />}
                          <span>{room.isAvailable ? (isAr ? 'متاحة' : 'Active') : (isAr ? 'صيانة' : 'Maint.')}</span>
                        </SBadge>
                        {room.branchNameAr && <SBadge variant="default" size="xs">{room.branchNameAr}</SBadge>}
                      </div>

                      <h3 style={{ fontSize: '16px', fontWeight: '900', color: 'var(--text-primary)', margin: 0 }}>
                        {isAr ? room.nameAr : room.nameEn || room.nameAr}
                      </h3>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px', fontWeight: '600' }}>
                        {room.floor || (isAr ? 'الطابق الأول' : 'Floor 1')} •{' '}
                        <strong style={{ color: 'var(--text-primary)' }}>
                          {room.capacity} {isAr ? 'مقعد' : 'seats'}
                        </strong>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0 }}>
                      <button
                        type="button"
                        className="ch-icon-btn"
                        disabled={isToggling}
                        onClick={() => handleToggleAvailability(room)}
                        title={room.isAvailable ? (isAr ? 'تحويل للصيانة' : 'Set maintenance') : (isAr ? 'تفعيل' : 'Activate')}
                        aria-label={room.isAvailable ? (isAr ? 'تحويل للصيانة' : 'Set maintenance') : (isAr ? 'تفعيل' : 'Activate')}
                      >
                        {room.isAvailable ? <Wrench size={14} /> : <Check size={14} />}
                      </button>
                      <button
                        type="button"
                        className="ch-icon-btn"
                        onClick={(e) => onOpenEditRoom?.(room, e)}
                        title={isAr ? 'تعديل' : 'Edit'}
                        aria-label={isAr ? 'تعديل' : 'Edit'}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="ch-icon-btn danger"
                        onClick={() => onDeleteRoom?.(room)}
                        title={isAr ? 'حذف' : 'Delete'}
                        aria-label={isAr ? 'حذف' : 'Delete'}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Flat Utilization Bar */}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11.5px', fontWeight: '700', marginBottom: '5px' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>{isAr ? 'الإشغال' : 'Usage'}</span>
                      <span style={{ color: fillColor, fontWeight: '800' }}>{room.efficiencyPct}%</span>
                    </div>
                    <div style={{ height: '5px', width: '100%', borderRadius: '999px', backgroundColor: 'var(--bg-subtle)', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${Math.min(100, Math.max(0, room.efficiencyPct))}%`, backgroundColor: fillColor, borderRadius: '999px' }} />
                    </div>
                  </div>

                  {/* Equipment Chips */}
                  {room.equipped.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                      {room.equipped.slice(0, 3).map((eq, idx) => (
                        <span
                          key={`${eq}-${idx}`}
                          style={{
                            fontSize: '10.5px',
                            fontWeight: '700',
                            padding: '2px 7px',
                            borderRadius: '6px',
                            backgroundColor: 'var(--bg-subtle)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {eq}
                        </span>
                      ))}
                      {room.equipped.length > 3 && (
                        <span
                          style={{
                            fontSize: '10.5px',
                            fontWeight: '800',
                            padding: '2px 7px',
                            borderRadius: '6px',
                            backgroundColor: 'var(--primary-surface)',
                            color: 'var(--primary)',
                          }}
                        >
                          +{room.equipped.length - 3}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Flat Assigned Cohorts List */}
                  <div style={{ paddingTop: '10px', borderTop: '1px solid var(--border-subtle)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: room.assignedCohorts.length > 0 ? '6px' : 0, fontSize: '11.5px' }}>
                      <span style={{ fontWeight: '700', color: 'var(--text-secondary)' }}>
                        {isAr ? 'المجموعات' : 'Groups'}
                      </span>
                      <span style={{ fontWeight: '800', color: 'var(--primary)' }}>
                        {room.assignedCohorts.length}
                      </span>
                    </div>

                    {room.assignedCohorts.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                        {room.assignedCohorts.slice(0, 3).map((cohort) => (
                          <button
                            key={cohort.id}
                            type="button"
                            onClick={() => onOpenGroupDetail?.(cohort.id)}
                            style={{
                              width: '100%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '8px',
                              padding: '5px 8px',
                              borderRadius: '7px',
                              border: 'none',
                              backgroundColor: 'var(--bg-app)',
                              color: 'var(--text-primary)',
                              cursor: 'pointer',
                              textAlign: 'inherit',
                              fontFamily: 'inherit',
                            }}
                          >
                            <span style={{ fontSize: '12px', fontWeight: '700', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {cohort.nameAr}
                            </span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: 'var(--text-secondary)', flexShrink: 0 }}>
                              <span>{cohort.enrolledCount}/{cohort.capacity}</span>
                              <ExternalLink size={11} color="var(--primary)" />
                            </span>
                          </button>
                        ))}
                        {room.assignedCohorts.length > 3 && (
                          <button
                            type="button"
                            onClick={() => onOpenRoomSchedule?.(room)}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: 'var(--primary)',
                              fontSize: '11px',
                              fontWeight: '800',
                              cursor: 'pointer',
                              padding: '2px 0',
                              fontFamily: 'inherit',
                              textAlign: 'start',
                            }}
                          >
                            +{room.assignedCohorts.length - 3} {isAr ? 'أخرى' : 'more'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Actions */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <SButton variant="ghost" size="sm" icon={<Calendar size={14} />} onClick={() => onOpenRoomSchedule?.(room)}>
                    {isAr ? 'الجدول' : 'Schedule'}
                  </SButton>
                  <SButton variant="primary" size="sm" disabled={!room.isAvailable} icon={<Plus size={14} />} onClick={() => onScheduleCohortInRoom?.(room)}>
                    {isAr ? 'حجز مجموعة' : 'Book'}
                  </SButton>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
