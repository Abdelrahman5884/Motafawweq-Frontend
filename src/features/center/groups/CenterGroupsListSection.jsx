import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  Check,
  Clock,
  Copy,
  GraduationCap,
  Layers,
  Pencil,
  Plus,
  QrCode,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { SBadge, SButton, SCard, SPageHeader } from '../../../components/student/ui';
import { formatTimeTo12h } from './centerGroupsUtils';

export const CenterGroupsListSection = ({
  groups = [],
  groupsMeta = null,
  enrolledStudents = {},
  pendingStudents = {},
  branches = [],
  rooms = [],
  loadingGroups = false,
  onOpenSchedule,
  onOpenAddCohort,
  onOpenEditCohort,
  onDeleteCohort,
  onOpenGroupStudents,
  lang = 'ar',
  isRtl = true,
}) => {
  const isAr = lang === 'ar';

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBranch, setSelectedBranch] = useState('ALL');
  const [selectedSubject, setSelectedSubject] = useState('ALL');
  const [selectedTeacher, setSelectedTeacher] = useState('ALL');
  const [copiedCodeId, setCopiedCodeId] = useState(null);

  const handleCopyCode = (code, id, e) => {
    if (e) e.stopPropagation();
    if (!code) return;
    navigator.clipboard?.writeText(code);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 1800);
  };

  const metrics = useMemo(() => {
    const totalEnrolled = groups.reduce(
      (acc, g) => acc + (enrolledStudents[g.id]?.length ?? g.enrolledCount ?? 0),
      0
    );
    const totalPending = groups.reduce(
      (acc, g) => acc + (pendingStudents[g.id]?.length ?? g.pendingCount ?? 0),
      0
    );
    const avgAttendanceRate = Number(groupsMeta?.averageAttendanceRate ?? 0);
    return { totalEnrolled, totalPending, avgAttendanceRate };
  }, [groups, enrolledStudents, pendingStudents, groupsMeta]);

  const allSubjects = useMemo(
    () => Array.from(new Set(groups.map((g) => g.subjectAr).filter(Boolean))),
    [groups]
  );
  const allTeachers = useMemo(
    () => Array.from(new Set(groups.map((g) => g.teacherNameAr).filter(Boolean))),
    [groups]
  );

  const filteredGroups = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return groups.filter((g) => {
      const matchSearch =
        !q ||
        (g.nameAr || '').toLowerCase().includes(q) ||
        (g.teacherNameAr || '').toLowerCase().includes(q) ||
        (g.subjectAr || '').toLowerCase().includes(q) ||
        (g.gradeAr || '').toLowerCase().includes(q) ||
        (g.joinCode || '').toLowerCase().includes(q) ||
        (g.hallName || '').toLowerCase().includes(q);

      const matchBranch =
        selectedBranch === 'ALL' ||
        String(g.branchId || '') === String(selectedBranch) ||
        g.centerName === selectedBranch;
      const matchSubject = selectedSubject === 'ALL' || g.subjectAr === selectedSubject;
      const matchTeacher = selectedTeacher === 'ALL' || g.teacherNameAr === selectedTeacher;

      return matchSearch && matchBranch && matchSubject && matchTeacher;
    });
  }, [groups, searchTerm, selectedBranch, selectedSubject, selectedTeacher]);

  const hasActiveFilters =
    Boolean(searchTerm.trim()) ||
    selectedBranch !== 'ALL' ||
    selectedSubject !== 'ALL' ||
    selectedTeacher !== 'ALL';

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedBranch('ALL');
    setSelectedSubject('ALL');
    setSelectedTeacher('ALL');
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
      <SPageHeader
        title={isAr ? 'المجموعات' : 'Groups'}
        action={
          <div className="mobile-header-actions" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {onOpenSchedule && (
              <SButton variant="ghost" size="sm" icon={<Calendar size={14} />} onClick={onOpenSchedule}>
                {isAr ? 'الجدول' : 'Schedule'}
              </SButton>
            )}
            <SButton variant="primary" size="sm" icon={<Plus size={15} />} onClick={onOpenAddCohort}>
              {isAr ? 'مجموعة جديدة' : 'New Group'}
            </SButton>
          </div>
        }
      />

      {groups.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <span style={pillStyle}>
            <Layers size={13} color="var(--primary)" />
            <span style={{ color: 'var(--text-secondary)' }}>{isAr ? 'المجموعات:' : 'Groups:'}</span>
            <span>{groups.length}</span>
          </span>
          <span style={pillStyle}>
            <Users size={13} color="var(--success, #10B981)" />
            <span style={{ color: 'var(--text-secondary)' }}>{isAr ? 'الطلاب:' : 'Students:'}</span>
            <span>{metrics.totalEnrolled.toLocaleString()}</span>
            {metrics.totalPending > 0 && (
              <SBadge variant="warning" size="xs">+{metrics.totalPending}</SBadge>
            )}
          </span>
          <span style={pillStyle}>
            <QrCode size={13} color="#D97706" />
            <span style={{ color: 'var(--text-secondary)' }}>{isAr ? 'الحضور:' : 'Attendance:'}</span>
            <span style={{ color: 'var(--primary)' }}>{metrics.avgAttendanceRate}%</span>
          </span>
        </div>
      )}

      {groups.length > 0 && (
        <div className="cg-toolbar">
          <div className="cg-search-wrap">
            <Search size={15} className="cg-search-icon" />
            <input
              type="text"
              className="cg-search-input"
              placeholder={isAr ? 'بحث في المجموعات...' : 'Search groups...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {branches.length > 1 && (
              <select
                aria-label={isAr ? 'الفرع' : 'Branch'}
                className="cg-select"
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
              >
                <option value="ALL">{isAr ? 'كل الفروع' : 'All Branches'}</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {isAr ? b.nameAr : b.nameEn || b.nameAr}
                  </option>
                ))}
              </select>
            )}

            {allSubjects.length > 1 && (
              <select
                aria-label={isAr ? 'المادة' : 'Subject'}
                className="cg-select"
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
              >
                <option value="ALL">{isAr ? 'كل المواد' : 'All Subjects'}</option>
                {allSubjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            )}

            {allTeachers.length > 1 && (
              <select
                aria-label={isAr ? 'المعلم' : 'Teacher'}
                className="cg-select"
                value={selectedTeacher}
                onChange={(e) => setSelectedTeacher(e.target.value)}
              >
                <option value="ALL">{isAr ? 'كل المعلمين' : 'All Teachers'}</option>
                {allTeachers.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            )}

            {hasActiveFilters && (
              <SButton variant="ghost" size="sm" icon={<X size={13} />} onClick={resetFilters}>
                {isAr ? 'مسح' : 'Clear'}
              </SButton>
            )}
          </div>
        </div>
      )}

      {loadingGroups && groups.length === 0 ? (
        <SCard padding={28}>
          <div style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13px', fontWeight: '700' }}>
            {isAr ? 'جاري التحميل...' : 'Loading...'}
          </div>
        </SCard>
      ) : groups.length === 0 ? (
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
              <Layers size={23} />
            </div>
            <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-primary)', margin: '0 0 14px' }}>
              {isAr ? 'لا توجد مجموعات بعد' : 'No groups yet'}
            </h3>
            <SButton variant="primary" size="md" icon={<Plus size={15} />} onClick={onOpenAddCohort}>
              {isAr ? 'مجموعة جديدة' : 'New Group'}
            </SButton>
          </div>
        </SCard>
      ) : filteredGroups.length === 0 ? (
        <SCard padding={28}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '12px' }}>
              {isAr ? 'لا توجد نتائج مطابقة' : 'No matching groups'}
            </div>
            <SButton variant="ghost" size="sm" onClick={resetFilters}>
              {isAr ? 'عرض الكل' : 'Show All'}
            </SButton>
          </div>
        </SCard>
      ) : (
        <div className="cg-grid">
          {filteredGroups.map((group) => {
            const room = rooms.find(
              (r) =>
                String(r.id) === String(group.roomId) ||
                r.nameAr === group.hallName ||
                String(r.id) === String(group.hallName)
            ) || {
              nameAr: group.hallName || (isAr ? 'القاعة الرئيسية' : 'Main Hall'),
              capacity: group.maxStudents || 50,
            };

            const groupEnrolledCount =
              enrolledStudents[group.id]?.length ?? group.enrolledCount ?? 0;
            const groupPendingCount =
              pendingStudents[group.id]?.length ?? group.pendingCount ?? 0;
            const maxCap = Math.max(1, Number(group.maxStudents || room.capacity) || 50);
            const fillPct = Math.min(100, Math.round((groupEnrolledCount / maxCap) * 100));
            const fillColor =
              fillPct >= 95
                ? 'var(--danger, #EF4444)'
                : fillPct >= 80
                  ? '#F59E0B'
                  : 'var(--primary)';
            const groupSlots = group.scheduleSlots || group.slots || [];

            return (
              <div
                key={group.id}
                className="cg-cohort-card"
                onClick={() => onOpenGroupStudents?.(group.id)}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {/* Top Badges + Actions */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      {group.subjectAr && <SBadge variant="primary" size="xs">{group.subjectAr}</SBadge>}
                      {group.gradeAr && <SBadge variant="default" size="xs">{group.gradeAr}</SBadge>}
                    </div>

                    <div
                      style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        className="cg-icon-btn"
                        onClick={(e) => onOpenEditCohort?.(group, e)}
                        title={isAr ? 'تعديل' : 'Edit'}
                        aria-label={isAr ? 'تعديل' : 'Edit'}
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        className="cg-icon-btn danger"
                        onClick={() => onDeleteCohort?.(group)}
                        title={isAr ? 'حذف' : 'Delete'}
                        aria-label={isAr ? 'حذف' : 'Delete'}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {/* Title */}
                  <h3 style={{ fontSize: '15.5px', fontWeight: '900', color: 'var(--text-primary)', margin: 0, lineHeight: 1.35 }}>
                    {isAr ? group.nameAr : group.nameEn || group.nameAr}
                  </h3>

                  {/* Compact Meta Row: Teacher · Hall · Price */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '10px',
                      fontSize: '12px',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <GraduationCap size={13} color="var(--primary)" />
                      <strong style={{ color: 'var(--text-primary)', fontWeight: '700' }}>
                        {group.teacherNameAr || (isAr ? 'معلم السنتر' : 'Teacher')}
                      </strong>
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Building2 size={13} color="var(--text-muted)" />
                      <span>{room.nameAr}</span>
                    </span>
                    <span style={{ fontWeight: '800', color: 'var(--success, #10B981)', marginInlineStart: 'auto' }}>
                      {Number(group.priceEgp ?? 0).toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                    </span>
                  </div>

                  {/* Schedule + Join Code */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                      {groupSlots.length > 0 ? (
                        groupSlots.map((slot, sIdx) => (
                          <span
                            key={slot.id || sIdx}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '11px',
                              fontWeight: '700',
                              padding: '3px 7px',
                              borderRadius: '6px',
                              backgroundColor: 'var(--primary-surface)',
                              color: 'var(--primary)',
                            }}
                          >
                            <Clock size={10} />
                            <span>
                              {slot.dayAr || slot.day} {formatTimeTo12h(slot.startTime, isAr)}
                            </span>
                          </span>
                        ))
                      ) : (
                        <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                          {group.scheduleAr || (isAr ? 'بدون مواعيد' : 'Unscheduled')}
                        </span>
                      )}
                    </div>

                    {group.joinCode && (
                      <button
                        type="button"
                        onClick={(e) => handleCopyCode(group.joinCode, group.id, e)}
                        title={isAr ? 'نسخ الكود' : 'Copy code'}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '3px 7px',
                          borderRadius: '6px',
                          border: '1px solid var(--border-subtle)',
                          backgroundColor: 'var(--bg-app)',
                          color: copiedCodeId === group.id ? 'var(--success, #10B981)' : 'var(--text-secondary)',
                          fontSize: '11px',
                          fontFamily: 'monospace',
                          fontWeight: '800',
                          cursor: 'pointer',
                        }}
                      >
                        {copiedCodeId === group.id ? <Check size={11} /> : <Copy size={11} />}
                        <span>{group.joinCode}</span>
                      </button>
                    )}
                  </div>

                  {/* Flat Enrollment Progress */}
                  <div style={{ paddingTop: '6px', borderTop: '1px solid var(--border-subtle)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '5px', fontSize: '11.5px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: 'var(--text-secondary)', fontWeight: '700' }}>
                        <Users size={12} color="var(--primary)" />
                        <span>{isAr ? 'الطلاب' : 'Students'}</span>
                      </span>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        {groupPendingCount > 0 && (
                          <SBadge variant="warning" size="xs">+{groupPendingCount}</SBadge>
                        )}
                        <span style={{ fontWeight: '800', color: fillColor }}>
                          {groupEnrolledCount}/{maxCap}
                        </span>
                      </div>
                    </div>
                    <div style={{ height: '4px', width: '100%', borderRadius: '999px', backgroundColor: 'var(--bg-subtle)', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${fillPct}%`, backgroundColor: fillColor, borderRadius: '999px' }} />
                    </div>
                  </div>
                </div>

                <SButton
                  variant="primary"
                  size="sm"
                  fullWidth
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenGroupStudents?.(group.id);
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <span>{isAr ? 'الطلاب والحضور' : 'Students & Attendance'}</span>
                    {isRtl ? <ArrowLeft size={14} /> : <ArrowRight size={14} />}
                  </span>
                </SButton>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
