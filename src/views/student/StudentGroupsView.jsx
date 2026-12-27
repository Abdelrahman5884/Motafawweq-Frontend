import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { useGroups } from '../../context/GroupsContext';
import { useAuth } from '../../context/AuthContext';
import { useSetBreadcrumbs } from '../../context/BreadcrumbContext';
import { copyTextToClipboard, extractGroupJoinCode } from '../../utils';
import {
  Building2,
  BookOpen,
  Calendar,
  MapPin,
  Coins,
  QrCode,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  UserCheck,
  Copy,
  Check,
  LogOut,
  AlertCircle,
  RefreshCw,
  CreditCard,
  KeyRound,
  X,
  Mail,
  Loader2,
  Users
} from 'lucide-react';
import { ClassQrModal } from '../../features/teacher/classes/ClassQrModal';
import { StudentWeeklySchedule } from '../../features/student/schedule';
import { StudentCenterQrPassModal } from '../../components/student/StudentCenterQrPassModal';
import { StudentGroupMembersModal } from '../../components/student/StudentGroupMembersModal';
import { Pagination } from '../../components/common';

export const StudentGroupsView = ({ defaultTab }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { lang, isRtl } = useLanguage();
  const { isDark } = useTheme();
  const isAr = lang === 'ar';
  const { currentUser } = useAuth();
  const {
    groups,
    loadingGroups,
    groupsError,
    refreshGroups,
    studentJoinByCode,
    studentAcceptInvitation,
    studentDeclineInvitation,
    studentLeaveGroup,
    studentStudySessions
  } = useGroups();

  const routeTab = useMemo(() => {
    if (defaultTab === 'schedule' || location.pathname.includes('/schedule') || searchParams.get('tab') === 'schedule') {
      return 'schedule';
    }
    return 'groups';
  }, [defaultTab, location.pathname, searchParams]);

  const [activeTab, setActiveTab] = useState(routeTab);
  const [revealedPasscodes, setRevealedPasscodes] = useState({});
  const [lastRouteTab, setLastRouteTab] = useState(routeTab);
  if (routeTab !== lastRouteTab) {
    setLastRouteTab(routeTab);
    setActiveTab(routeTab);
  }

  // Pre-fill group join code when opened from a scanned QR URL (/join-group/:code -> ?joinCode=...)
  const joinCodeParam = searchParams.get('joinCode') || '';
  const [inputCode, setInputCode] = useState(() => extractGroupJoinCode(joinCodeParam));
  const [lastJoinParam, setLastJoinParam] = useState(joinCodeParam);
  if (joinCodeParam && joinCodeParam !== lastJoinParam) {
    setLastJoinParam(joinCodeParam);
    const cleaned = extractGroupJoinCode(joinCodeParam);
    if (cleaned) {
      setInputCode(cleaned);
      setActiveTab('groups');
    }
  }
  const [isJoining, setIsJoining] = useState(false);
  const [joinResult, setJoinResult] = useState(null);

  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'enrolled' | 'pending'
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedGroupId, setCopiedGroupId] = useState('');

  const [selectedGroupForQr, setSelectedGroupForQr] = useState(null);
  const [selectedGroupForMembers, setSelectedGroupForMembers] = useState(null);
  const [isCenterQrPassOpen, setIsCenterQrPassOpen] = useState(false);
  const [passInitialGroupId, setPassInitialGroupId] = useState('all');

  const [leaveTargetGroup, setLeaveTargetGroup] = useState(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const [respondingInv, setRespondingInv] = useState(null); // { id, action: 'accept' | 'decline' }

  useEffect(() => {
    if (joinCodeParam) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('joinCode');
      setSearchParams(nextParams, { replace: true });
    }
  }, [joinCodeParam, searchParams, setSearchParams]);

  const studentNameAr = currentUser?.nameAr || currentUser?.name || '';
  const studentPhone = currentUser?.phone || '';

  // Authoritative student groups list from backend (uses explicit enrollmentStatus)
  const studentGroups = useMemo(() => {
    return (groups || [])
      .map((g) => ({
        ...g,
        isEnrolled: g.enrollmentStatus === 'enrolled',
        isPending: g.enrollmentStatus === 'pending',
        isTeacherInvite: Boolean(
          g.isTeacherInvite || (g.enrollmentStatus === 'pending' && g.joinMethod === 'teacher_invite')
        )
      }))
      .filter((g) => g.isEnrolled || g.isPending);
  }, [groups]);

  const teacherInvitations = useMemo(
    () => studentGroups.filter((g) => g.isPending && g.isTeacherInvite),
    [studentGroups]
  );

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return studentGroups.filter((g) => {
      if (statusFilter === 'enrolled' && !g.isEnrolled) return false;
      if (statusFilter === 'invitations' && !(g.isPending && g.isTeacherInvite)) return false;
      if (statusFilter === 'pending' && !g.isPending) return false;
      if (!q) return true;
      return (
        (g.nameAr || '').toLowerCase().includes(q) ||
        (g.nameEn || '').toLowerCase().includes(q) ||
        (g.subjectAr || '').toLowerCase().includes(q) ||
        (g.teacherName || '').toLowerCase().includes(q) ||
        (g.centerName || '').toLowerCase().includes(q) ||
        (g.joinCode || '').toLowerCase().includes(q)
      );
    });
  }, [studentGroups, statusFilter, searchQuery]);

  const [groupPage, setGroupPage] = useState(1);
  const [groupPageSize, setGroupPageSize] = useState(9);
  const groupFilterKey = `${statusFilter}|${searchQuery}`;
  const [prevGroupFilterKey, setPrevGroupFilterKey] = useState(groupFilterKey);
  if (groupFilterKey !== prevGroupFilterKey) {
    setPrevGroupFilterKey(groupFilterKey);
    setGroupPage(1);
  }

  const totalGroupPages = Math.max(1, Math.ceil(filteredGroups.length / groupPageSize));
  const safeGroupPage = Math.min(groupPage, totalGroupPages);
  const paginatedGroups = useMemo(
    () => filteredGroups.slice((safeGroupPage - 1) * groupPageSize, safeGroupPage * groupPageSize),
    [filteredGroups, safeGroupPage, groupPageSize]
  );

  // Today's session calculation
  const todayDayKey = useMemo(() => {
    const dayNum = new Date().getDay();
    const map = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    return map[dayNum] || 'tuesday';
  }, []);

  const todaySessionsCount = useMemo(() => {
    let centerCount = 0;
    studentGroups.forEach((g) => {
      const slots = g.scheduleSlots || [];
      centerCount += slots.filter((s) => (s.day || '').toLowerCase() === todayDayKey).length;
    });
    const studyCount = (studentStudySessions || []).filter(
      (s) => (s.day || '').toLowerCase() === todayDayKey && !s.isCompleted
    ).length;
    return centerCount + studyCount;
  }, [studentGroups, studentStudySessions, todayDayKey]);

  useSetBreadcrumbs(
    activeTab === 'schedule'
      ? [
          {
            labelAr: 'جدول المواعيد والمذاكرة الأسبوعي',
            labelEn: 'Weekly Schedule & Study Plan',
            onClick: () => {
              setActiveTab('schedule');
              navigate('/student/schedule');
            }
          }
        ]
      : []
  );

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    const cleaned = extractGroupJoinCode(inputCode);
    if (!cleaned || isJoining) return;

    setIsJoining(true);
    setJoinResult(null);
    try {
      const res = await studentJoinByCode(cleaned, {
        nameAr: studentNameAr,
        name: currentUser?.name || studentNameAr,
        phone: studentPhone,
        parentNameAr: currentUser?.parentNameAr || '',
        parentPhone: currentUser?.parentPhone || '',
        silentToast: true
      });
      setJoinResult(res);
      if (res?.success) {
        setInputCode('');
      }
    } finally {
      setIsJoining(false);
    }
  };

  const handleCopyGroupCode = async (group) => {
    if (!group?.joinCode) return;
    const ok = await copyTextToClipboard(group.joinCode);
    if (ok) {
      setCopiedGroupId(group.id);
      window.setTimeout(() => setCopiedGroupId(''), 2000);
    }
  };

  const handleConfirmLeaveGroup = async () => {
    if (!leaveTargetGroup || isLeaving) return;
    setIsLeaving(true);
    try {
      const res = await studentLeaveGroup(leaveTargetGroup.id);
      if (res?.success) {
        setLeaveTargetGroup(null);
      }
    } finally {
      setIsLeaving(false);
    }
  };

  const handleAcceptInvitation = async (group) => {
    const invId = group?.enrollmentId;
    if (!invId || respondingInv) return;
    setRespondingInv({ id: invId, action: 'accept' });
    try {
      await studentAcceptInvitation(invId);
    } finally {
      setRespondingInv(null);
    }
  };

  const handleDeclineInvitation = async (group) => {
    const invId = group?.enrollmentId;
    if (!invId || respondingInv) return;
    setRespondingInv({ id: invId, action: 'decline' });
    try {
      await studentDeclineInvitation(invId);
    } finally {
      setRespondingInv(null);
    }
  };

  const openPassForGroup = (groupId = 'all') => {
    setPassInitialGroupId(groupId);
    setIsCenterQrPassOpen(true);
  };

  return (
    <div style={{
      maxWidth: activeTab === 'schedule' ? '1380px' : '1120px',
      margin: '0 auto',
      padding: '28px 20px 80px',
      fontFamily: 'var(--font-arabic)',
      direction: isRtl ? 'rtl' : 'ltr',
      transition: 'max-width 0.2s ease'
    }}>
      {/* Header */}
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{
          fontSize: '22px',
          fontWeight: '900',
          color: 'var(--text-primary)',
          margin: 0,
          letterSpacing: '-0.3px'
        }}>
          {activeTab === 'schedule'
            ? (isAr ? 'الجدول' : 'Schedule')
            : (isAr ? 'المجموعات' : 'Groups')}
        </h1>
      </div>

      {/* Tab Switcher & Smart Center Pass Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
        marginBottom: '24px'
      }}>
        {/* Tab Switcher Pills */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          backgroundColor: isDark ? 'var(--bg-subtle)' : '#E7F3FC',
          padding: '4px',
          borderRadius: '12px',
          border: isDark ? '1px solid var(--border-subtle)' : '1px solid #C0DDF1',
          width: 'fit-content'
        }}>
          <button
            type="button"
            onClick={() => {
              setActiveTab('groups');
              navigate('/student/groups', { replace: true });
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '8px 16px',
              borderRadius: '9px',
              border: 'none',
              fontSize: '13px',
              fontWeight: activeTab === 'groups' ? '800' : '700',
              backgroundColor: activeTab === 'groups' ? (isDark ? 'var(--bg-surface)' : '#06254E') : 'transparent',
              color: activeTab === 'groups' ? (isDark ? 'var(--primary)' : '#FFFFFF') : (isDark ? 'var(--text-secondary)' : '#06254E'),
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Building2 size={15} />
            <span>{isAr ? 'المجموعات' : 'Groups'}</span>
            <span style={{
              fontSize: '11px',
              fontWeight: '800',
              padding: '1px 7px',
              borderRadius: '999px',
              backgroundColor: activeTab === 'groups'
                ? (isDark ? 'rgba(92, 182, 219, 0.18)' : 'rgba(255, 255, 255, 0.2)')
                : (isDark ? 'var(--border-subtle)' : '#CFE4F4'),
              color: activeTab === 'groups' ? '#FFFFFF' : (isDark ? 'var(--text-secondary)' : '#06254E')
            }}>
              {studentGroups.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('schedule');
              navigate('/student/schedule', { replace: true });
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '8px 16px',
              borderRadius: '9px',
              border: 'none',
              fontSize: '13px',
              fontWeight: activeTab === 'schedule' ? '800' : '700',
              backgroundColor: activeTab === 'schedule' ? (isDark ? 'var(--bg-surface)' : '#06254E') : 'transparent',
              color: activeTab === 'schedule' ? (isDark ? 'var(--primary)' : '#FFFFFF') : (isDark ? 'var(--text-secondary)' : '#06254E'),
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Calendar size={15} />
            <span>{isAr ? 'الجدول' : 'Schedule'}</span>
            {todaySessionsCount > 0 && (
              <span style={{
                fontSize: '11px',
                fontWeight: '800',
                padding: '1px 7px',
                borderRadius: '999px',
                backgroundColor: activeTab === 'schedule' && !isDark ? '#5CB6DB' : 'rgba(21, 136, 199, 0.15)',
                color: activeTab === 'schedule' && !isDark ? '#06254E' : 'var(--primary)',
              }}>
                {todaySessionsCount}
              </span>
            )}
          </button>
        </div>

        {/* Smart Student Pass Button */}
        <button
          type="button"
          onClick={() => openPassForGroup('all')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            padding: '9px 15px',
            borderRadius: '11px',
            border: 'none',
            backgroundColor: 'var(--primary)',
            color: '#FFFFFF',
            fontSize: '12.5px',
            fontWeight: '800',
            cursor: 'pointer',
          }}
        >
          <CreditCard size={15} />
          <span>{isAr ? 'بطاقة الحضور' : 'Attendance Pass'}</span>
        </button>
      </div>

      {/* API Error Alert with Retry */}
      {groupsError && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            padding: '12px 16px',
            borderRadius: '14px',
            backgroundColor: 'rgba(239, 68, 68, 0.08)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            color: '#EF4444',
            marginBottom: '20px',
            fontSize: '13px',
            fontWeight: '700'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={17} />
            <span>{groupsError}</span>
          </div>
          <button
            type="button"
            onClick={refreshGroups}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              backgroundColor: 'rgba(239, 68, 68, 0.12)',
              color: '#EF4444',
              fontSize: '12px',
              fontWeight: '800',
              cursor: 'pointer'
            }}
          >
            <RefreshCw size={13} />
            <span>{isAr ? 'إعادة المحاولة' : 'Retry'}</span>
          </button>
        </div>
      )}

      {/* Tab Body */}
      {activeTab === 'schedule' ? (
        <StudentWeeklySchedule />
      ) : (
        <>
          {/* Incoming Teacher Invitations Banner */}
          {teacherInvitations.length > 0 && (
            <div style={{
              backgroundColor: 'var(--primary-surface)',
              borderRadius: '14px',
              border: '1px solid rgba(21, 136, 199, 0.28)',
              padding: '14px 16px',
              marginBottom: '16px',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                <Mail size={16} color="var(--primary)" />
                <h2 style={{ fontSize: '14px', fontWeight: '900', color: 'var(--text-primary)', margin: 0 }}>
                  {isAr ? `دعوات انضمام (${teacherInvitations.length})` : `Invitations (${teacherInvitations.length})`}
                </h2>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {teacherInvitations.map((inv) => {
                  const isBusy = respondingInv?.id === inv.enrollmentId;
                  const busyAction = isBusy ? respondingInv.action : null;

                  return (
                    <div
                      key={inv.enrollmentId || inv.id}
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderRadius: '12px',
                        border: '1px solid var(--border-subtle)',
                        padding: '12px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '10px'
                      }}
                    >
                      <div style={{ minWidth: 0, flex: '1 1 220px' }}>
                        <div style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-primary)' }}>
                          {isAr ? inv.nameAr : (inv.nameEn || inv.nameAr)}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          {[inv.teacherNameAr || inv.teacherName, inv.subjectAr, inv.centerName].filter(Boolean).join(' • ')}
                        </div>
                      </div>

                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <button
                          type="button"
                          disabled={Boolean(respondingInv)}
                          onClick={() => handleAcceptInvitation(inv)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '7px 14px',
                            borderRadius: '9px',
                            border: 'none',
                            backgroundColor: '#10B981',
                            color: '#FFFFFF',
                            fontSize: '12px',
                            fontWeight: '800',
                            cursor: respondingInv ? 'wait' : 'pointer',
                            opacity: respondingInv && !isBusy ? 0.65 : 1,
                          }}
                        >
                          {busyAction === 'accept' ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                          <span>{isAr ? 'قبول' : 'Accept'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={Boolean(respondingInv)}
                          onClick={() => handleDeclineInvitation(inv)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '7px 12px',
                            borderRadius: '9px',
                            border: '1px solid rgba(239, 68, 68, 0.3)',
                            backgroundColor: 'transparent',
                            color: '#EF4444',
                            fontSize: '12px',
                            fontWeight: '800',
                            cursor: respondingInv ? 'wait' : 'pointer',
                            opacity: respondingInv && !isBusy ? 0.65 : 1
                          }}
                        >
                          {busyAction === 'decline' ? <Loader2 size={13} className="animate-spin" /> : <X size={13} />}
                          <span>{isAr ? 'رفض' : 'Decline'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Compact Join Bar + Status Filter */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
            marginBottom: '18px',
            padding: '12px 14px',
            borderRadius: '14px',
            backgroundColor: isDark ? 'var(--bg-surface)' : '#EAF4FC',
            border: isDark ? '1px solid var(--border-subtle)' : '1px solid #C4DFF2',
          }}>
            <form
              onSubmit={handleJoinSubmit}
              style={{
                display: 'flex',
                gap: '8px',
                flex: '1 1 280px',
                maxWidth: '460px',
                alignItems: 'stretch'
              }}
            >
              <input
                type="text"
                dir="ltr"
                placeholder={isAr ? 'كود المجموعة...' : 'Group code...'}
                value={inputCode}
                onChange={(e) => {
                  setInputCode(e.target.value);
                  setJoinResult(null);
                }}
                style={{
                  flex: 1,
                  minWidth: 0,
                  padding: '9px 12px',
                  borderRadius: '10px',
                  border: isDark ? '1px solid var(--border-subtle)' : '1.5px solid #B5D5EC',
                  backgroundColor: isDark ? 'var(--bg-subtle)' : '#FFFFFF',
                  color: 'var(--text-primary)',
                  fontSize: '13px',
                  fontWeight: '700',
                  fontFamily: 'monospace',
                  outline: 'none'
                }}
              />

              <button
                type="submit"
                disabled={!inputCode.trim() || isJoining}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '9px 16px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: (!inputCode.trim() || isJoining) ? (isDark ? 'var(--text-muted)' : '#94A3B8') : '#0E6BA8',
                  color: '#FFFFFF',
                  fontSize: '12.5px',
                  fontWeight: '800',
                  cursor: (!inputCode.trim() || isJoining) ? 'not-allowed' : 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                <Plus size={14} />
                <span>{isJoining ? '...' : (isAr ? 'انضمام' : 'Join')}</span>
              </button>
            </form>

            {studentGroups.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                {studentGroups.length > 4 && (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    backgroundColor: isDark ? 'var(--bg-subtle)' : '#FFFFFF',
                    border: isDark ? '1px solid var(--border-subtle)' : '1px solid #B5D5EC',
                    borderRadius: '10px',
                    padding: '6px 10px'
                  }}>
                    <Search size={13} color="var(--text-muted)" />
                    <input
                      type="text"
                      placeholder={isAr ? 'بحث...' : 'Search...'}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--text-primary)',
                        fontSize: '12px',
                        outline: 'none',
                        width: '130px',
                        fontFamily: 'inherit'
                      }}
                    />
                  </div>
                )}

                <div style={{
                  display: 'inline-flex',
                  backgroundColor: isDark ? 'var(--bg-subtle)' : '#FFFFFF',
                  padding: '3px',
                  borderRadius: '9px',
                  border: isDark ? '1px solid var(--border-subtle)' : '1px solid #C4DFF2'
                }}>
                  {[
                    { id: 'all', ar: 'الكل', en: 'All' },
                    { id: 'enrolled', ar: 'مقيد', en: 'Active' },
                    ...(teacherInvitations.length > 0
                      ? [{ id: 'invitations', ar: `دعوات (${teacherInvitations.length})`, en: `Invites (${teacherInvitations.length})` }]
                      : []),
                    { id: 'pending', ar: 'انتظار', en: 'Pending' }
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setStatusFilter(f.id)}
                      style={{
                        padding: '5px 10px',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: statusFilter === f.id ? (isDark ? 'var(--bg-surface)' : '#0E6BA8') : 'transparent',
                        color: statusFilter === f.id ? (isDark ? 'var(--primary)' : '#FFFFFF') : 'var(--text-secondary)',
                        fontSize: '11.5px',
                        fontWeight: statusFilter === f.id ? '800' : '600',
                        cursor: 'pointer'
                      }}
                    >
                      {isAr ? f.ar : f.en}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {joinResult && (
            <div style={{
              marginBottom: '16px',
              padding: '10px 14px',
              borderRadius: '10px',
              backgroundColor: joinResult.success ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
              border: `1px solid ${joinResult.success ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
              color: joinResult.success ? '#10B981' : '#EF4444',
              fontSize: '12.5px',
              fontWeight: '700',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {joinResult.success ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
                <span>
                  {joinResult.success
                    ? (joinResult.message || (isAr ? 'تم إرسال طلب الانضمام.' : 'Join request sent.'))
                    : (joinResult.error || joinResult.message)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setJoinResult(null)}
                style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: '2px' }}
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* Groups Grid / Skeleton / Empty States */}
          {loadingGroups ? (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
              gap: '20px'
            }}>
              {[0, 1].map((idx) => (
                <div
                  key={idx}
                  className="executive-skeleton"
                  style={{
                    height: '240px',
                    borderRadius: '18px',
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)'
                  }}
                />
              ))}
            </div>
          ) : studentGroups.length === 0 ? (
            <div style={{
              backgroundColor: isDark ? 'var(--bg-surface)' : '#F2F8FD',
              borderRadius: '16px',
              border: isDark ? '1px dashed var(--border-subtle)' : '1.5px dashed #A8CCE6',
              padding: '44px 20px',
              textAlign: 'center',
              color: 'var(--text-secondary)'
            }}>
              <Building2 size={38} color="var(--primary)" style={{ margin: '0 auto 10px', opacity: 0.65 }} />
              <h3 style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-primary)', margin: '0 0 4px' }}>
                {isAr ? 'لا توجد مجموعات بعد' : 'No groups yet'}
              </h3>
              <p style={{ fontSize: '12.5px', margin: 0 }}>
                {isAr ? 'أدخل كود المجموعة بالأعلى للانضمام.' : 'Enter a group code above to join.'}
              </p>
            </div>
          ) : filteredGroups.length === 0 ? (
            <div style={{
              backgroundColor: 'var(--bg-surface)',
              borderRadius: '16px',
              border: '1px dashed var(--border-subtle)',
              padding: '32px 20px',
              textAlign: 'center',
              color: 'var(--text-secondary)',
              fontSize: '13px',
              fontWeight: '700'
            }}>
              {isAr ? 'لا توجد مجموعات تطابق معايير البحث الحالية.' : 'No cohorts match your current filter.'}
            </div>
          ) : (
            <>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
                gap: '20px'
              }}>
                {paginatedGroups.map((g) => {
                const isCopied = copiedGroupId === g.id;
                const priceDisplay = Number(g.priceEgp || 0) > 0
                  ? `${g.priceEgp} ${isAr ? 'ج.م / شهرياً' : 'EGP / mo'}`
                  : (isAr ? 'مجانية' : 'Free');

                return (
                  <div
                    key={g.id}
                    style={{
                      backgroundColor: isDark ? 'var(--bg-surface)' : '#FFFFFF',
                      borderRadius: '16px',
                      border: isDark ? '1px solid var(--border-subtle)' : '1.5px solid #C2DCF0',
                      padding: '18px 20px',
                      boxShadow: isDark ? 'var(--shadow-xs)' : '0 4px 14px rgba(6, 37, 78, 0.06)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '14px',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <div>
                      {/* Brand-tinted Header Band */}
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        marginBottom: '12px',
                        marginInline: '-20px',
                        marginTop: '-18px',
                        padding: '12px 18px',
                        borderRadius: '14px 14px 0 0',
                        backgroundColor: isDark ? 'rgba(92, 182, 219, 0.08)' : '#EAF4FC',
                        borderBottom: isDark ? '1px solid var(--border-subtle)' : '1px solid #CCE2F3',
                      }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '4px 10px',
                          borderRadius: '8px',
                          backgroundColor: g.isEnrolled
                            ? 'rgba(16, 185, 129, 0.12)'
                            : g.isTeacherInvite
                            ? 'rgba(21, 136, 199, 0.12)'
                            : 'rgba(245, 158, 11, 0.12)',
                          color: g.isEnrolled ? '#10B981' : g.isTeacherInvite ? 'var(--primary)' : '#D97706',
                          border: `1px solid ${
                            g.isEnrolled
                              ? 'rgba(16, 185, 129, 0.28)'
                              : g.isTeacherInvite
                              ? 'rgba(21, 136, 199, 0.3)'
                              : 'rgba(245, 158, 11, 0.28)'
                          }`,
                          fontSize: '11px',
                          fontWeight: '800'
                        }}>
                          {g.isEnrolled ? <UserCheck size={12} /> : g.isTeacherInvite ? <Mail size={12} /> : <Clock size={12} />}
                          <span>
                            {g.isEnrolled
                              ? (isAr ? 'مقيد' : 'Active')
                              : g.isTeacherInvite
                              ? (isAr ? 'دعوة' : 'Invited')
                              : (isAr ? 'انتظار' : 'Pending')}
                          </span>
                        </span>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          {g.isEnrolled && (
                            <button
                              type="button"
                              onClick={() => setSelectedGroupForMembers(g)}
                              title={isAr ? 'فتح المجموعة وعرض الطلاب المسجلين بها' : 'Open group & view classmates'}
                              style={{
                                border: '1px solid rgba(16, 185, 129, 0.28)',
                                background: 'rgba(16, 185, 129, 0.08)',
                                borderRadius: '8px',
                                padding: '5px 9px',
                                cursor: 'pointer',
                                color: '#059669',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                fontSize: '11px',
                                fontWeight: '800'
                              }}
                            >
                              <Users size={13} />
                              <span>
                                {isAr ? 'الطلاب' : 'Members'}
                                {Number(g.enrolledCount || 0) > 0 ? ` (${g.enrolledCount})` : ''}
                              </span>
                            </button>
                          )}

                          {g.isEnrolled && (
                            <button
                              type="button"
                              onClick={() => openPassForGroup(g.id)}
                              title={isAr ? 'فتح بطاقة الحضور لهذه المجموعة' : 'Open Student Pass for this group'}
                              style={{
                                border: '1px solid rgba(21, 136, 199, 0.25)',
                                background: 'rgba(21, 136, 199, 0.08)',
                                borderRadius: '8px',
                                padding: '5px 8px',
                                cursor: 'pointer',
                                color: 'var(--primary)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                fontSize: '11px',
                                fontWeight: '800'
                              }}
                            >
                              <CreditCard size={13} />
                              <span>{isAr ? 'بطاقتي' : 'Pass'}</span>
                            </button>
                          )}

                          {g.joinCode && (
                            <button
                              type="button"
                              onClick={() => setSelectedGroupForQr(g)}
                              title={isAr ? 'عرض باركود الانضمام للمجموعة' : 'Show Group Join QR'}
                              style={{
                                border: '1px solid var(--border-subtle)',
                                background: 'var(--bg-subtle)',
                                borderRadius: '8px',
                                padding: '6px',
                                cursor: 'pointer',
                                color: 'var(--text-secondary)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                            >
                              <QrCode size={15} />
                            </button>
                          )}
                        </div>
                      </div>

                      <h3
                        onClick={() => g.isEnrolled && setSelectedGroupForMembers(g)}
                        title={g.isEnrolled ? (isAr ? 'اضغط لعرض طلاب المجموعة' : 'Click to view group members') : undefined}
                        style={{
                          fontSize: '16.5px',
                          fontWeight: '900',
                          color: 'var(--text-primary)',
                          margin: '0 0 8px 0',
                          lineHeight: 1.35,
                          cursor: g.isEnrolled ? 'pointer' : 'default'
                        }}
                      >
                        {isAr ? g.nameAr : (g.nameEn || g.nameAr)}
                      </h3>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '12px' }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '3px 9px',
                          borderRadius: '6px',
                          backgroundColor: 'var(--primary-surface)',
                          color: 'var(--primary)',
                          fontSize: '11.5px',
                          fontWeight: '800'
                        }}>
                          <BookOpen size={12} />
                          <span>{isAr ? g.subjectAr : (g.subjectEn || g.subjectAr)}</span>
                        </span>

                        {g.isEnrolled && Number(g.totalSessions ?? 0) > 0 && g.attendanceRate !== null && g.attendanceRate !== undefined && (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '3px 9px',
                            borderRadius: '6px',
                            backgroundColor: 'rgba(16, 185, 129, 0.1)',
                            color: '#10B981',
                            fontSize: '11px',
                            fontWeight: '800'
                          }}>
                            <CheckCircle2 size={11} />
                            <span>{isAr ? `حضور ${g.attendanceRate}%` : `${g.attendanceRate}%`}</span>
                          </span>
                        )}
                      </div>

                      {/* Group Details */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                        {(g.teacherNameAr || g.teacherName) && (
                          <div>
                            <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>
                              {isAr ? `المعلم: ${g.teacherNameAr || g.teacherName}` : `Teacher: ${g.teacherNameEn || g.teacherName}`}
                            </span>
                          </div>
                        )}

                        {(g.scheduleAr || g.scheduleEn) && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Calendar size={13} color="var(--primary)" style={{ flexShrink: 0 }} />
                            <span>{isAr ? g.scheduleAr : (g.scheduleEn || g.scheduleAr)}</span>
                          </div>
                        )}

                        {g.centerName && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <MapPin size={13} color="var(--primary)" style={{ flexShrink: 0 }} />
                            <span>
                              {g.centerName}{g.hallName ? ` — ${g.hallName}` : ''}
                            </span>
                          </div>
                        )}

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Coins size={13} color="var(--primary)" style={{ flexShrink: 0 }} />
                          <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>
                            {priceDisplay}
                          </span>
                        </div>

                        {g.isEnrolled && g.studentPasscode && (
                          <div style={{
                            marginTop: '4px',
                            padding: '7px 10px',
                            borderRadius: '9px',
                            backgroundColor: 'var(--bg-subtle)',
                            border: '1px solid var(--border-subtle)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            fontSize: '11.5px',
                            gap: '8px',
                          }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontWeight: '700', color: 'var(--text-secondary)' }}>
                              <KeyRound size={12} color="var(--primary)" />
                              {isAr ? 'كودك:' : 'Code:'}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedPasscodes((prev) => ({ ...prev, [g.id]: !prev[g.id] }))
                              }
                              style={{
                                border: 'none',
                                background: 'transparent',
                                padding: 0,
                                cursor: 'pointer',
                                fontFamily: 'monospace',
                                fontWeight: '900',
                                color: 'var(--primary)',
                                letterSpacing: '1.5px',
                                fontSize: '11.5px',
                              }}
                              title={isAr ? 'اضغط للإظهار أو الإخفاء' : 'Click to show/hide'}
                            >
                              {revealedPasscodes[g.id] ? g.studentPasscode : '••••••'}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Footer: Real Group Join Code + Copy + Leave/Cancel */}
                    <div style={{
                      paddingTop: '12px',
                      borderTop: '1px solid var(--border-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '8px'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => handleCopyGroupCode(g)}
                          disabled={!g.joinCode}
                          title={isAr ? 'نسخ كود المجموعة' : 'Copy code'}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '3px 9px',
                            borderRadius: '7px',
                            border: '1px dashed rgba(21, 136, 199, 0.45)',
                            backgroundColor: 'var(--primary-surface)',
                            color: 'var(--primary)',
                            fontFamily: 'monospace',
                            fontSize: '12px',
                            fontWeight: '900',
                            letterSpacing: '0.7px',
                            cursor: g.joinCode ? 'pointer' : 'default'
                          }}
                        >
                          <span dir="ltr">{g.joinCode || '—'}</span>
                          {g.joinCode && (isCopied ? <Check size={12} color="#10B981" /> : <Copy size={12} />)}
                        </button>
                      </div>

                      {g.isPending && g.isTeacherInvite ? (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <button
                            type="button"
                            disabled={Boolean(respondingInv)}
                            onClick={() => handleAcceptInvitation(g)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '5px 11px',
                              borderRadius: '8px',
                              border: 'none',
                              backgroundColor: '#10B981',
                              color: '#FFFFFF',
                              fontSize: '11.5px',
                              fontWeight: '800',
                              cursor: respondingInv ? 'wait' : 'pointer',
                              opacity: respondingInv && respondingInv.id !== g.enrollmentId ? 0.65 : 1
                            }}
                          >
                            {respondingInv?.id === g.enrollmentId && respondingInv?.action === 'accept'
                              ? <Loader2 size={12} className="animate-spin" />
                              : <Check size={12} />}
                            <span>{isAr ? 'قبول الدعوة' : 'Accept'}</span>
                          </button>

                          <button
                            type="button"
                            disabled={Boolean(respondingInv)}
                            onClick={() => handleDeclineInvitation(g)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '5px 10px',
                              borderRadius: '8px',
                              border: '1px solid rgba(239, 68, 68, 0.28)',
                              backgroundColor: 'rgba(239, 68, 68, 0.08)',
                              color: '#EF4444',
                              fontSize: '11.5px',
                              fontWeight: '700',
                              cursor: respondingInv ? 'wait' : 'pointer',
                              opacity: respondingInv && respondingInv.id !== g.enrollmentId ? 0.65 : 1
                            }}
                          >
                            {respondingInv?.id === g.enrollmentId && respondingInv?.action === 'decline'
                              ? <Loader2 size={12} className="animate-spin" />
                              : <X size={12} />}
                            <span>{isAr ? 'رفض' : 'Decline'}</span>
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setLeaveTargetGroup(g)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '5px 10px',
                            borderRadius: '8px',
                            border: '1px solid rgba(239, 68, 68, 0.25)',
                            backgroundColor: 'rgba(239, 68, 68, 0.06)',
                            color: '#EF4444',
                            fontSize: '11.5px',
                            fontWeight: '700',
                            cursor: 'pointer'
                          }}
                        >
                          <LogOut size={12} />
                          <span>
                            {g.isPending
                              ? (isAr ? 'إلغاء الطلب' : 'Cancel Request')
                              : (isAr ? 'مغادرة' : 'Leave')}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              </div>
              <Pagination
                currentPage={safeGroupPage}
                totalPages={totalGroupPages}
                totalItems={filteredGroups.length}
                pageSize={groupPageSize}
                onPageChange={setGroupPage}
                onPageSizeChange={(size) => {
                  setGroupPageSize(size);
                  setGroupPage(1);
                }}
                pageSizeOptions={[6, 9, 12, 24]}
                lang={lang}
              />
            </>
          )}
        </>
      )}

      {/* Confirm Leave / Cancel Request Modal */}
      {leaveTargetGroup && (
        <div
          onClick={() => !isLeaving && setLeaveTargetGroup(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(4, 20, 44, 0.72)',
            backdropFilter: 'blur(6px)',
            zIndex: 10002,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderRadius: '18px',
              border: '1px solid var(--border-subtle)',
              maxWidth: '420px',
              width: '100%',
              padding: '22px',
              boxShadow: '0 24px 60px rgba(0,0,0,0.35)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <div style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                backgroundColor: 'rgba(239, 68, 68, 0.12)',
                color: '#EF4444',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <LogOut size={18} />
              </div>
              <h3 style={{ fontSize: '16px', fontWeight: '900', color: 'var(--text-primary)', margin: 0 }}>
                {leaveTargetGroup.isPending
                  ? (isAr ? 'تأكيد إلغاء طلب الانضمام' : 'Cancel Join Request?')
                  : (isAr ? 'تأكيد مغادرة المجموعة' : 'Leave Study Group?')}
              </h3>
            </div>

            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 18px 0' }}>
              {leaveTargetGroup.isPending
                ? (isAr
                    ? `هل أنت متأكد من إلغاء طلب انضمامك إلى «${leaveTargetGroup.nameAr}»؟ يمكنك إعادة إرسال الطلب لاحقاً بنفس الكود.`
                    : `Cancel your pending join request for "${leaveTargetGroup.nameEn || leaveTargetGroup.nameAr}"?`)
                : (isAr
                    ? `هل أنت متأكد من مغادرة مجموعة «${leaveTargetGroup.nameAr}»؟ ستختفي مواعيدها من جدولك الأسبوعي.`
                    : `Are you sure you want to leave "${leaveTargetGroup.nameEn || leaveTargetGroup.nameAr}"? Its slots will be removed from your schedule.`)}
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                disabled={isLeaving}
                onClick={() => setLeaveTargetGroup(null)}
                style={{
                  padding: '9px 16px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-primary)',
                  fontSize: '13px',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                {isAr ? 'تراجع' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={isLeaving}
                onClick={handleConfirmLeaveGroup}
                style={{
                  padding: '9px 18px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: '#EF4444',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: '800',
                  cursor: isLeaving ? 'wait' : 'pointer',
                  opacity: isLeaving ? 0.7 : 1
                }}
              >
                {isLeaving
                  ? (isAr ? 'جاري التنفيذ...' : 'Processing...')
                  : (leaveTargetGroup.isPending ? (isAr ? 'إلغاء الطلب' : 'Cancel Request') : (isAr ? 'تأكيد المغادرة' : 'Leave Group'))}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Group Members Modal */}
      <StudentGroupMembersModal
        group={selectedGroupForMembers}
        lang={lang}
        onClose={() => setSelectedGroupForMembers(null)}
      />

      {/* QR Code Modal for Selected Group */}
      <ClassQrModal
        showQrModal={Boolean(selectedGroupForQr)}
        selectedClass={selectedGroupForQr}
        lang={lang}
        onClose={() => setSelectedGroupForQr(null)}
      />

      {/* Student Center Digital & Printable Smart Pass Modal */}
      <StudentCenterQrPassModal
        isOpen={isCenterQrPassOpen}
        onClose={() => setIsCenterQrPassOpen(false)}
        initialGroupId={passInitialGroupId}
        studentInfo={{
          name: studentNameAr,
          phone: studentPhone,
          code: currentUser?.studentCode || currentUser?.student_code || '',
          grade: currentUser?.grade || ''
        }}
      />
    </div>
  );
};
