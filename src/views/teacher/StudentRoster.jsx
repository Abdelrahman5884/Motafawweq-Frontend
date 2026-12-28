import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Clock,
  ArrowRight,
  BookOpen,
  Calendar,
  MapPin,
  Search,
  X,
  UserPlus,
  Copy,
  Check,
  RefreshCw,
  AlertCircle,
  Plus,
  Lock,
  Building2,
  FileText,
  ClipboardList,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useSetBreadcrumbs } from '../../context/BreadcrumbContext';
import { useGroups } from '../../context/GroupsContext';
import { useTeacherNotifications } from '../../hooks/useTeacherNotifications';
import { useLiveSync } from '../../hooks/useLiveSync';
import {
  RosterTable,
  PendingStudentsTable,
  InviteStudentModal,
  QuickAttendanceBar,
} from '../../features/teacher/roster';

function getLocalTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const StudentRoster = () => {
  const navigate = useNavigate();
  const { lang, isRtl } = useLanguage();
  const { isDark } = useTheme();
  const { teacherPlanQuotas } = useAuth();
  const isAr = lang === 'ar';
  const cardBorder = isDark ? 'var(--border-subtle)' : '#C2DCF0';
  const headingColor = isDark ? 'var(--text-primary)' : '#06254E';
  const brandBlue = isDark ? 'var(--primary)' : '#0E6BA8';

  const {
    groups,
    loadingGroups,
    groupsError,
    refreshGroups,
    activeGroupId,
    setActiveGroupId,
    getActiveGroup,
    enrolledStudents,
    pendingStudents,
    loadingRoster,
    rosterError,
    fetchGroupRoster,
    showToast,
  } = useGroups();

  const [isMobile, setIsMobile] = useState(
    () => (typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false)
  );
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = (e) => setIsMobile(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const [activeTab, setActiveTab] = useState('enrolled'); // 'enrolled' | 'pending'
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'top' | 'attention' | 'present' | 'absent'
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const todayStr = useMemo(() => getLocalTodayIso(), []);
  const [attendanceDate, setAttendanceDate] = useState(() => getLocalTodayIso());

  const breadcrumbs = useMemo(
    () => [
      {
        labelAr: activeTab === 'pending' ? 'طلبات الانضمام' : 'الطلاب المقيدون',
        labelEn: activeTab === 'pending' ? 'Pending Requests' : 'Enrolled Students',
        onClick: () => setActiveTab('enrolled'),
      },
    ],
    [activeTab]
  );
  useSetBreadcrumbs(breadcrumbs);

  const activeGroup = getActiveGroup();
  const { liveRevision } = useTeacherNotifications();

  useLiveSync(
    () => {
      if (activeGroup?.id && !loadingRoster) {
        fetchGroupRoster(activeGroup.id, attendanceDate);
      }
    },
    { enabled: Boolean(activeGroup?.id), intervalMs: 45000, revision: liveRevision }
  );
  const activeId = activeGroup?.id || activeGroupId || '';

  const currentEnrolled = useMemo(
    () => (activeId && Array.isArray(enrolledStudents[activeId]) ? enrolledStudents[activeId] : []),
    [activeId, enrolledStudents]
  );
  const currentPending = useMemo(
    () => (activeId && Array.isArray(pendingStudents[activeId]) ? pendingStudents[activeId] : []),
    [activeId, pendingStudents]
  );

  const matchesSearch = (s, q) => {
    if (!q) return true;
    return (
      String(s.nameAr || '').toLowerCase().includes(q) ||
      String(s.name || '').toLowerCase().includes(q) ||
      String(s.studentCode || '').toLowerCase().includes(q) ||
      String(s.phone || '').toLowerCase().includes(q) ||
      String(s.email || '').toLowerCase().includes(q) ||
      String(s.parentNameAr || '').toLowerCase().includes(q) ||
      String(s.parentPhone || '').toLowerCase().includes(q) ||
      String(s.studentBarcode || '').toLowerCase().includes(q)
    );
  };

  const filteredEnrolled = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return currentEnrolled.filter((s) => {
      if (!matchesSearch(s, q)) return false;
      const st = s.status || s.academicStatus || 'Good';
      if (statusFilter === 'top') return st === 'Top 1%' || st === 'Excellence';
      if (statusFilter === 'attention') return st === 'Needs Support';
      if (statusFilter === 'present') {
        return s.todayAttendanceStatus === 'present' || s.todayAttendanceStatus === 'late';
      }
      if (statusFilter === 'absent') {
        return s.todayAttendanceStatus !== 'present' && s.todayAttendanceStatus !== 'late';
      }
      return true;
    });
  }, [currentEnrolled, searchQuery, statusFilter]);

  const handleChangeAttendanceDate = (nextDate) => {
    setAttendanceDate(nextDate);
    if (activeId) {
      fetchGroupRoster(activeId, nextDate);
    }
  };

  const filteredPending = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return currentPending.filter((s) => matchesSearch(s, q));
  }, [currentPending, searchQuery]);

  const handleCopyJoinCode = () => {
    if (!activeGroup?.joinCode) return;
    navigator.clipboard?.writeText(activeGroup.joinCode).catch(() => {});
    setCopiedCode(true);
    showToast(isAr ? `تم نسخ كود المجموعة: ${activeGroup.joinCode}` : `Copied code: ${activeGroup.joinCode}`);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const planStudentCap = teacherPlanQuotas?.maxStudentsPerGroup ?? null;
  const effectiveMaxStudents = activeGroup
    ? planStudentCap !== null
      ? Math.min(Number(activeGroup.maxStudents || planStudentCap), planStudentCap)
      : Number(activeGroup.maxStudents || 50)
    : planStudentCap ?? 50;
  const isPlanStudentLimitReached =
    planStudentCap !== null && currentEnrolled.length >= planStudentCap;
  const isCapacityFull =
    activeGroup && effectiveMaxStudents > 0 && currentEnrolled.length >= effectiveMaxStudents;

  return (
    <div
      style={{
        maxWidth: '1240px',
        margin: '0 auto',
        padding: isMobile ? '16px 14px 60px' : '26px 24px 80px',
        fontFamily: 'var(--font-arabic)',
        direction: isRtl ? 'rtl' : 'ltr',
      }}
    >
      {/* Top Bar: Back + Group Switcher + Refresh */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '18px',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        <button
          type="button"
          onClick={() => navigate('/teacher/classes')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '7px 14px',
            borderRadius: '10px',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-secondary)',
            fontSize: '12.5px',
            fontWeight: '700',
            cursor: 'pointer',
          }}
        >
          <ArrowRight size={14} style={{ transform: isRtl ? 'none' : 'rotate(180deg)' }} />
          <span>{isAr ? 'المجموعات' : 'Groups'}</span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {groups.length > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: '700' }}>
                {isAr ? 'المجموعة:' : 'Cohort:'}
              </span>
              <select
                value={activeGroup?.id || ''}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setActiveGroupId(nextId);
                  setSearchQuery('');
                  setStatusFilter('all');
                  if (attendanceDate !== todayStr) {
                    setAttendanceDate(todayStr);
                  }
                }}
                style={{
                  padding: '7px 12px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-medium)',
                  color: 'var(--text-primary)',
                  fontSize: '12.5px',
                  fontWeight: '700',
                  fontFamily: 'inherit',
                  outline: 'none',
                  cursor: 'pointer',
                }}
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {isAr ? g.nameAr : g.nameEn || g.nameAr}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Loading / Error / Empty Groups States */}
      {loadingGroups ? (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderRadius: '18px',
            border: '1px solid var(--border-subtle)',
            padding: '48px 20px',
            textAlign: 'center',
            color: 'var(--text-secondary)',
            fontSize: '13.5px',
            fontWeight: '700',
          }}
        >
          {isAr ? 'جاري تحميل المجموعات وسجل الطلاب...' : 'Loading study groups and roster...'}
        </div>
      ) : groupsError ? (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderRadius: '18px',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            padding: '36px 20px',
            textAlign: 'center',
          }}
        >
          <AlertCircle size={30} color="#EF4444" style={{ marginBottom: '8px' }} />
          <div style={{ fontSize: '14.5px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '12px' }}>
            {groupsError}
          </div>
          <button
            type="button"
            onClick={refreshGroups}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 18px',
              borderRadius: '10px',
              backgroundColor: 'var(--primary)',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '13px',
              fontWeight: '800',
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={14} />
            <span>{isAr ? 'إعادة المحاولة' : 'Retry'}</span>
          </button>
        </div>
      ) : !activeGroup ? (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderRadius: '20px',
            border: '1.5px dashed var(--border-medium)',
            padding: '48px 24px',
            textAlign: 'center',
          }}
        >
          <Users size={38} color="var(--primary)" style={{ marginBottom: '10px', opacity: 0.7 }} />
          <h2 style={{ fontSize: '18px', fontWeight: '900', color: 'var(--text-primary)', margin: '0 0 8px' }}>
            {isAr ? 'لا توجد مجموعات دراسية بعد' : 'No Study Groups Yet'}
          </h2>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '0 auto 18px', maxWidth: '440px', lineHeight: 1.6 }}>
            {isAr
              ? 'أنشئ أول مجموعة دراسية من صفحة المجموعات والقاعات لتتمكن من استقبال طلبات انضمام الطلاب وإدارة سجلهم.'
              : 'Create your first study group to manage enrolled students and join requests.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/teacher/classes')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '10px 20px',
              borderRadius: '12px',
              backgroundColor: 'var(--primary)',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '13px',
              fontWeight: '800',
              cursor: 'pointer',
            }}
          >
            <Plus size={15} />
            <span>{isAr ? 'إنشاء مجموعة دراسية' : 'Create Study Group'}</span>
          </button>
        </div>
      ) : (
        <>
          {/* Group Header Banner */}
          <div
            style={{
              backgroundColor: isDark ? 'var(--bg-surface)' : '#FFFFFF',
              borderRadius: '14px',
              border: `1px solid ${cardBorder}`,
              padding: isMobile ? '16px' : '18px 22px',
              marginBottom: '16px',
              display: 'flex',
              alignItems: isMobile ? 'stretch' : 'center',
              justifyContent: 'space-between',
              flexDirection: isMobile ? 'column' : 'row',
              gap: '14px',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px', flexWrap: 'wrap' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '3px 9px',
                    borderRadius: '7px',
                    backgroundColor: isDark ? 'rgba(21, 136, 199, 0.14)' : '#EAF4FC',
                    color: brandBlue,
                    fontSize: '11px',
                    fontWeight: '800',
                  }}
                >
                  <BookOpen size={12} />
                  <span>{isAr ? activeGroup.subjectAr : activeGroup.subjectEn || activeGroup.subjectAr}</span>
                </span>

                {activeGroup.isCenterGroup && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '3px 9px',
                      borderRadius: '7px',
                      backgroundColor: 'rgba(124, 58, 237, 0.12)',
                      color: '#7C3AED',
                      fontSize: '11px',
                      fontWeight: '800',
                    }}
                  >
                    <Building2 size={11} />
                    <span>{activeGroup.centerName}</span>
                  </span>
                )}

                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: '700',
                    padding: '3px 8px',
                    borderRadius: '7px',
                    backgroundColor: isDark ? 'var(--bg-subtle)' : '#F1F7FC',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {isAr ? activeGroup.gradeAr : activeGroup.gradeEn || activeGroup.gradeAr}
                </span>

                {activeGroup.joinCode && (
                  <button
                    type="button"
                    onClick={handleCopyJoinCode}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '11px',
                      fontWeight: '800',
                      padding: '3px 8px',
                      borderRadius: '7px',
                      backgroundColor: isDark ? 'var(--bg-subtle)' : '#EAF4FC',
                      border: `1px solid ${cardBorder}`,
                      color: copiedCode ? '#10B981' : brandBlue,
                      fontFamily: 'monospace',
                      cursor: 'pointer',
                    }}
                  >
                    <span>{activeGroup.joinCode}</span>
                    {copiedCode ? <Check size={11} /> : <Copy size={11} />}
                  </button>
                )}

                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: '800',
                    padding: '3px 8px',
                    borderRadius: '7px',
                    backgroundColor: isCapacityFull ? 'rgba(239, 68, 68, 0.12)' : 'rgba(16, 185, 129, 0.12)',
                    color: isCapacityFull ? '#EF4444' : '#059669',
                  }}
                >
                  {currentEnrolled.length} / {effectiveMaxStudents}
                </span>
              </div>

              <h1
                style={{
                  fontSize: isMobile ? '18px' : '21px',
                  fontWeight: '900',
                  color: headingColor,
                  margin: '0 0 6px 0',
                }}
              >
                {isAr ? activeGroup.nameAr : (activeGroup.nameEn || activeGroup.nameAr)}
              </h1>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  fontSize: '12px',
                  color: 'var(--text-secondary)',
                  flexWrap: 'wrap',
                }}
              >
                {activeGroup.scheduleAr && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Calendar size={13} color={brandBlue} />
                    <span>{isAr ? activeGroup.scheduleAr : activeGroup.scheduleEn || activeGroup.scheduleAr}</span>
                  </div>
                )}
                {activeGroup.centerName && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <MapPin size={13} color={brandBlue} />
                    <span>{activeGroup.centerName}</span>
                  </div>
                )}
              </div>
            </div>

            {activeGroup.isCenterGroup ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={() => navigate(`/teacher/homework?create=1&groupId=${encodeURIComponent(activeGroup.id)}`)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: '9px 14px',
                    borderRadius: '10px',
                    backgroundColor: brandBlue,
                    color: '#FFFFFF',
                    border: 'none',
                    fontSize: '12px',
                    fontWeight: '800',
                    cursor: 'pointer',
                  }}
                >
                  <FileText size={14} />
                  <span>{isAr ? 'واجب' : 'Homework'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/teacher/exams?create=1&groupId=${encodeURIComponent(activeGroup.id)}`)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: '9px 14px',
                    borderRadius: '10px',
                    backgroundColor: 'rgba(124, 58, 237, 0.1)',
                    color: '#7C3AED',
                    border: '1px solid rgba(124, 58, 237, 0.28)',
                    fontSize: '12px',
                    fontWeight: '800',
                    cursor: 'pointer',
                  }}
                >
                  <ClipboardList size={14} />
                  <span>{isAr ? 'امتحان' : 'Exam'}</span>
                </button>
              </div>
            ) : isPlanStudentLimitReached ? (
              <button
                type="button"
                onClick={() => navigate('/teacher/billing?plan=plus')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '9px 16px',
                  borderRadius: '10px',
                  backgroundColor: '#FEF3C7',
                  color: '#92400E',
                  border: '1px solid #F59E0B',
                  fontSize: '12px',
                  fontWeight: '800',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <Lock size={14} />
                <span>{isAr ? `حد الباقة (${planStudentCap}) — ترقية` : `Limit (${planStudentCap}) — Upgrade`}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setInviteModalOpen(true)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '9px 16px',
                  borderRadius: '10px',
                  backgroundColor: brandBlue,
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '12.5px',
                  fontWeight: '800',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <UserPlus size={15} />
                <span>{isAr ? 'إضافة طالب' : 'Add Student'}</span>
              </button>
            )}
          </div>

          {/* Tabs, Status Filter & Search Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
              marginBottom: '16px',
            }}
          >
            {/* Tabs */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                backgroundColor: isDark ? 'var(--bg-surface)' : '#EAF4FC',
                padding: '4px',
                borderRadius: '11px',
                border: `1px solid ${cardBorder}`,
                width: isMobile ? '100%' : 'auto',
              }}
            >
              <button
                type="button"
                onClick={() => setActiveTab('enrolled')}
                style={{
                  flex: isMobile ? 1 : 'initial',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '7px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: activeTab === 'enrolled' ? (isDark ? 'var(--primary)' : '#06254E') : 'transparent',
                  color: activeTab === 'enrolled' ? '#FFFFFF' : headingColor,
                  fontSize: '12.5px',
                  fontWeight: '800',
                  cursor: 'pointer',
                }}
              >
                <Users size={13} />
                <span>{isAr ? 'الطلاب' : 'Students'}</span>
                <span
                  style={{
                    padding: '1px 6px',
                    borderRadius: '6px',
                    backgroundColor: activeTab === 'enrolled' ? 'rgba(255,255,255,0.2)' : (isDark ? 'var(--bg-subtle)' : '#FFFFFF'),
                    color: activeTab === 'enrolled' ? '#FFFFFF' : brandBlue,
                    fontSize: '11px',
                    fontWeight: '900',
                  }}
                >
                  {currentEnrolled.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('pending')}
                style={{
                  flex: isMobile ? 1 : 'initial',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '7px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: activeTab === 'pending' ? (isDark ? 'var(--primary)' : '#06254E') : 'transparent',
                  color: activeTab === 'pending' ? '#FFFFFF' : headingColor,
                  fontSize: '12.5px',
                  fontWeight: '800',
                  cursor: 'pointer',
                }}
              >
                <Clock size={13} />
                <span>{isAr ? 'الطلبات' : 'Requests'}</span>
                <span
                  style={{
                    padding: '1px 6px',
                    borderRadius: '6px',
                    backgroundColor:
                      activeTab === 'pending'
                        ? 'rgba(255,255,255,0.25)'
                        : currentPending.length > 0
                          ? 'rgba(245, 158, 11, 0.16)'
                          : 'var(--bg-subtle)',
                    color:
                      activeTab === 'pending'
                        ? '#FFFFFF'
                        : currentPending.length > 0
                          ? '#D97706'
                          : 'var(--text-secondary)',
                    fontSize: '11px',
                    fontWeight: '900',
                  }}
                >
                  {currentPending.length}
                </span>
              </button>
            </div>

            {/* Search + Academic Filter */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', flex: '1 1 260px', justifyContent: 'flex-end' }}>
              {activeTab === 'enrolled' && (
                <div
                  style={{
                    display: 'inline-flex',
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '10px',
                    padding: '3px',
                    gap: '2px',
                  }}
                >
                  {[
                    { id: 'all', label: isAr ? 'الكل' : 'All' },
                    { id: 'present', label: isAr ? 'حاضر' : 'Present' },
                    { id: 'absent', label: isAr ? 'غائب' : 'Absent' },
                    { id: 'top', label: isAr ? 'متفوق' : 'Top' },
                    { id: 'attention', label: isAr ? 'متابعة' : 'Support' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setStatusFilter(f.id)}
                      style={{
                        border: 'none',
                        borderRadius: '7px',
                        padding: '5px 10px',
                        fontSize: '11.5px',
                        fontWeight: statusFilter === f.id ? '800' : '600',
                        backgroundColor: statusFilter === f.id ? 'var(--primary)' : 'transparent',
                        color: statusFilter === f.id ? '#FFFFFF' : 'var(--text-secondary)',
                        cursor: 'pointer',
                      }}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 12px',
                  borderRadius: '11px',
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  flex: '1 1 220px',
                  maxWidth: isMobile ? '100%' : '340px',
                }}
              >
                <Search size={15} color="var(--text-secondary)" />
                <input
                  type="text"
                  placeholder={isAr ? 'ابحث بالاسم أو الكود أو الهاتف...' : 'Search name, code, or phone...'}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    border: 'none',
                    outline: 'none',
                    backgroundColor: 'transparent',
                    fontSize: '12.5px',
                    color: 'var(--text-primary)',
                    width: '100%',
                    fontFamily: 'inherit',
                  }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '2px' }}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Roster Error / Loading / Tables */}
          {rosterError ? (
            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderRadius: '16px',
                border: '1px solid rgba(239, 68, 68, 0.35)',
                padding: '32px 20px',
                textAlign: 'center',
              }}
            >
              <AlertCircle size={28} color="#EF4444" style={{ marginBottom: '8px' }} />
              <div style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '10px' }}>
                {rosterError}
              </div>
              <button
                type="button"
                onClick={() => fetchGroupRoster(activeId, attendanceDate)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--primary)',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '12.5px',
                  fontWeight: '800',
                  cursor: 'pointer',
                }}
              >
                {isAr ? 'إعادة التحميل' : 'Retry'}
              </button>
            </div>
          ) : loadingRoster && currentEnrolled.length === 0 && currentPending.length === 0 ? (
            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderRadius: '16px',
                border: '1px solid var(--border-subtle)',
                padding: '44px 20px',
                textAlign: 'center',
                color: 'var(--text-secondary)',
                fontSize: '13.5px',
                fontWeight: '700',
              }}
            >
              {isAr ? 'جاري تحميل قائمة طلاب المجموعة...' : 'Loading cohort students...'}
            </div>
          ) : activeTab === 'enrolled' ? (
            <>
              {currentEnrolled.length > 0 && (
                <QuickAttendanceBar
                  groupId={activeId}
                  students={currentEnrolled}
                  attendanceDate={attendanceDate}
                  todayStr={todayStr}
                  onChangeDate={handleChangeAttendanceDate}
                  lang={lang}
                  isRtl={isRtl}
                  isMobile={isMobile}
                />
              )}
              <RosterTable
                groupId={activeId}
                students={filteredEnrolled}
                attendanceDate={attendanceDate}
                hasFilters={Boolean(searchQuery.trim() || statusFilter !== 'all')}
                readOnlyRoster={Boolean(activeGroup.isCenterGroup)}
                lang={lang}
                isRtl={isRtl}
                isMobile={isMobile}
                onOpenInviteModal={activeGroup.isCenterGroup ? null : () => setInviteModalOpen(true)}
                onResetFilters={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                }}
              />
            </>
          ) : (
            <PendingStudentsTable
              groupId={activeId}
              pendingStudents={filteredPending}
              joinCode={activeGroup.joinCode}
              lang={lang}
              isRtl={isRtl}
              isMobile={isMobile}
              onOpenInviteModal={() => setInviteModalOpen(true)}
            />
          )}

          <InviteStudentModal
            isOpen={inviteModalOpen}
            groupId={activeId}
            groupName={isAr ? activeGroup.nameAr : activeGroup.nameEn || activeGroup.nameAr}
            lang={lang}
            isRtl={isRtl}
            onClose={() => setInviteModalOpen(false)}
            onInvited={() => setActiveTab('pending')}
          />
        </>
      )}
    </div>
  );
};
