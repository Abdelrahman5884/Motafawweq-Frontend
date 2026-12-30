import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCenter } from '../../context/CenterContext';
import { useGroups } from '../../context/GroupsContext';
import { useLanguage } from '../../context/LanguageContext';
import { useCenterNotifications } from '../../hooks/useCenterNotifications';
import { useLiveSync } from '../../hooks/useLiveSync';
import { useSetBreadcrumbs } from '../../context/BreadcrumbContext';
import { SButton, SCard, SPage, SSkeleton } from '../../components/student/ui';
import { CenterQuotaLimitBanner } from '../../components/center/CenterSubscriptionGate';
import { getCenterPlanQuotas } from '../../constants/centerPlanFeatures';
import {
  CenterAddStudentModal,
  CenterCohortFormModal,
  CenterDeleteCohortModal,
  CenterGroupDetailSection,
  CenterGroupsListSection,
  CenterStudentCardModal,
} from '../../features/center/groups';
import '../../features/center/groups/groups.css';

export const CenterGroupsView = () => {
  const navigate = useNavigate();
  const { groupId: routeGroupId } = useParams();
  const { authLoading, isAuthenticated, hasActiveToken, currentUser, centerPlanTier, centerPlanQuotas } = useAuth();
  const { lang, isRtl } = useLanguage();
  const isAr = lang === 'ar';
  const activeQuotas = centerPlanQuotas || getCenterPlanQuotas(centerPlanTier);

  const {
    isBackendCenter,
    branches = [],
    rooms = [],
    centerTeachers = [],
    staff = [],
    centerSettings,
    checkScheduleConflict,
    loadCoreCenterData,
  } = useCenter();

  const {
    groups = [],
    groupsMeta,
    loadingGroups,
    groupsError,
    refreshGroups,
    addGroup,
    updateGroup,
    deleteGroup,
    regenerateGroupJoinCode,
    enrolledStudents = {},
    pendingStudents = {},
    rosterStats = {},
    rosterSessions = {},
    rosterActiveSession = {},
    loadingRoster,
    fetchGroupRoster,
    enrollStudentDirectly,
    acceptPendingStudent,
    rejectPendingStudent,
    removeStudentFromGroup,
    updateSessionPayment,
    startGroupSession,
    endGroupSession,
    toggleStudentAttendance,
    recordStudentAttendanceByCode,
    showToast,
  } = useGroups();
  const { liveRevision } = useCenterNotifications();

  const [selectedSessionByGroup, setSelectedSessionByGroup] = useState({});
  const selectedSessionDate = routeGroupId ? (selectedSessionByGroup[routeGroupId] || null) : null;
  const activeRosterSession = routeGroupId ? (rosterActiveSession[routeGroupId] || null) : null;
  const activeRosterSessions = routeGroupId ? (rosterSessions[routeGroupId] || []) : [];
  const activeRosterStats = routeGroupId ? (rosterStats[routeGroupId] || null) : null;
  const effectiveSessionDate = selectedSessionDate || activeRosterSession?.date || null;

  useLiveSync(
    () => {
      if (loadingGroups) return;
      refreshGroups?.();
      if (routeGroupId && fetchGroupRoster) {
        fetchGroupRoster(routeGroupId, effectiveSessionDate);
      }
    },
    { enabled: Boolean(isBackendCenter), intervalMs: 45000, revision: liveRevision }
  );

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  const [isAddCohortOpen, setIsAddCohortOpen] = useState(false);
  const [editingCohort, setEditingCohort] = useState(null);
  const [deleteConfirmCohort, setDeleteConfirmCohort] = useState(null);
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [studentCardModal, setStudentCardModal] = useState(null);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!routeGroupId || !fetchGroupRoster) return undefined;
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchGroupRoster(routeGroupId, selectedSessionDate);
    });
    return () => {
      active = false;
    };
  }, [routeGroupId, selectedSessionDate, fetchGroupRoster]);

  const handleSelectSessionDate = useCallback(
    (nextDate) => {
      if (!routeGroupId) return;
      setSelectedSessionByGroup((prev) => ({
        ...prev,
        [routeGroupId]: nextDate || null,
      }));
    },
    [routeGroupId]
  );

  const handleToggleAttendanceForSession = useCallback(
    (groupId, enrollmentId, targetStatus = null, explicitDate = null) =>
      toggleStudentAttendance(groupId, enrollmentId, targetStatus, explicitDate || effectiveSessionDate),
    [toggleStudentAttendance, effectiveSessionDate]
  );

  const handleScanCodeForSession = useCallback(
    (groupId, code, explicitDate = null) =>
      recordStudentAttendanceByCode(groupId, code, explicitDate || effectiveSessionDate),
    [recordStudentAttendanceByCode, effectiveSessionDate]
  );

  const handleUpdateSessionPaymentForSession = useCallback(
    (groupId, enrollmentId, paymentData = {}, explicitDate = null) =>
      updateSessionPayment(groupId, enrollmentId, paymentData, explicitDate || effectiveSessionDate),
    [updateSessionPayment, effectiveSessionDate]
  );

  const handleStartSessionForDate = useCallback(
    (groupId, explicitDate = null) =>
      startGroupSession(groupId, explicitDate || effectiveSessionDate),
    [startGroupSession, effectiveSessionDate]
  );

  const handleEndSessionForDate = useCallback(
    (groupId, explicitDate = null) =>
      endGroupSession(groupId, explicitDate || effectiveSessionDate),
    [endGroupSession, effectiveSessionDate]
  );

  const activeGroup = routeGroupId
    ? groups.find((g) => g.id === routeGroupId) || null
    : null;

  const handleOpenGroupStudents = useCallback(
    (groupId) => {
      if (!groupId) return;
      navigate(`/center/groups/${groupId}`);
    },
    [navigate]
  );

  const handleBackToGroups = useCallback(() => {
    navigate('/center/groups');
  }, [navigate]);

  const handleOpenSchedule = useCallback(() => {
    navigate('/center/halls?tab=schedule');
  }, [navigate]);

  const breadcrumbs = useMemo(
    () =>
      activeGroup
        ? [
            {
              labelAr: activeGroup.nameAr,
              labelEn: activeGroup.nameEn || activeGroup.nameAr,
              onClick: handleBackToGroups,
            },
          ]
        : [],
    [activeGroup, handleBackToGroups]
  );
  useSetBreadcrumbs(breadcrumbs);

  const handleOpenAddCohort = useCallback(() => {
    const maxGroups = activeQuotas?.maxGroups;
    if (maxGroups !== null && maxGroups !== undefined && groups.length >= maxGroups) {
      showToast?.(
        isAr
          ? `وصلت للحد الأقصى للمجموعات (${maxGroups}). قم بترقية الباقة للمزيد.`
          : `Cohort limit reached (${maxGroups}). Upgrade to add more.`,
        'warning'
      );
      navigate('/center/billing?plan=plus');
      return;
    }
    setEditingCohort(null);
    setIsAddCohortOpen(true);
  }, [activeQuotas?.maxGroups, groups.length, showToast, isAr, navigate]);

  const handleOpenEditCohort = useCallback((cohort, e) => {
    if (e) e.stopPropagation();
    setEditingCohort(cohort);
    setIsAddCohortOpen(true);
  }, []);

  const handleSaveCohort = useCallback(
    async (cohortPayload) => {
      if (editingCohort) {
        await updateGroup(editingCohort.id, cohortPayload);
        setEditingCohort(null);
        setIsAddCohortOpen(false);
      } else {
        const created = await addGroup(cohortPayload);
        setIsAddCohortOpen(false);
        if (created?.id) {
          navigate(`/center/groups/${created.id}`);
        }
      }
    },
    [editingCohort, updateGroup, addGroup, navigate]
  );

  const handleConfirmDeleteCohort = useCallback(async () => {
    if (!deleteConfirmCohort) return;
    const deletedId = deleteConfirmCohort.id;
    await deleteGroup(deletedId);
    setDeleteConfirmCohort(null);
    if (routeGroupId === deletedId) {
      navigate('/center/groups');
    }
  }, [deleteConfirmCohort, deleteGroup, routeGroupId, navigate]);

  const handleEnrollExisting = useCallback(
    async (student) => {
      if (!routeGroupId) return;
      const res = await enrollStudentDirectly(routeGroupId, student);
      if (res?.success) {
        setIsAddStudentOpen(false);
      }
    },
    [routeGroupId, enrollStudentDirectly]
  );

  const handleEnrollManual = useCallback(
    async (studentPayload) => {
      if (!routeGroupId) return;
      const res = await enrollStudentDirectly(routeGroupId, studentPayload);
      if (res?.success) {
        setIsAddStudentOpen(false);
      }
    },
    [routeGroupId, enrollStudentDirectly]
  );

  const handleRefreshAll = useCallback(async () => {
    await Promise.all([
      refreshGroups?.(),
      loadCoreCenterData?.({ force: true }),
      routeGroupId ? fetchGroupRoster?.(routeGroupId, effectiveSessionDate) : Promise.resolve(),
    ]);
  }, [refreshGroups, loadCoreCenterData, routeGroupId, fetchGroupRoster, effectiveSessionDate]);

  if (authLoading) {
    return (
      <SPage maxWidth={1240}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <SSkeleton height={88} radius={16} />
          <div className="cg-kpi-grid">
            {[1, 2, 3, 4].map((i) => (
              <SSkeleton key={i} height={82} radius={16} />
            ))}
          </div>
          <SSkeleton height={360} radius={16} />
        </div>
      </SPage>
    );
  }

  if (!isAuthenticated || !hasActiveToken || currentUser?.role !== 'center') {
    return <Navigate to="/login" replace />;
  }

  const centerNameAr =
    centerSettings?.nameAr ||
    currentUser?.centerNameAr ||
    currentUser?.center ||
    (isAr ? 'السنتر التعليمي' : 'Educational Center');

  const activeGroupStudents = activeGroup ? enrolledStudents[activeGroup.id] || [] : [];
  const activeGroupPending = activeGroup ? pendingStudents[activeGroup.id] || [] : [];

  const totalEnrolledAllGroups = groups.reduce(
    (sum, g) => sum + (enrolledStudents[g.id]?.length ?? g.enrolledCount ?? 0),
    0
  );
  const estimatedActiveUsers = totalEnrolledAllGroups + centerTeachers.length + staff.length;

  return (
    <SPage maxWidth={1240}>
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
        }}
      >
        <CenterQuotaLimitBanner
          resourceLabelAr="المستخدمون النشطون"
          resourceLabelEn="Active Users"
          used={estimatedActiveUsers}
          limit={activeQuotas?.maxUsers}
          planTier={centerPlanTier}
          lang={lang}
          isRtl={isRtl}
        />

        {!routeGroupId && (
          <CenterQuotaLimitBanner
            resourceLabelAr="المجموعات الدراسية"
            resourceLabelEn="Study Cohorts"
            used={groups.length}
            limit={activeQuotas?.maxGroups}
            planTier={centerPlanTier}
            lang={lang}
            isRtl={isRtl}
          />
        )}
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
              backgroundColor: 'rgba(220, 38, 38, 0.08)',
              border: '1px solid rgba(220, 38, 38, 0.3)',
              color: 'var(--danger, #DC2626)',
              fontSize: '13px',
              fontWeight: '700',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle size={16} />
              <span>{groupsError}</span>
            </span>
            <SButton
              variant="ghost"
              size="sm"
              icon={<RefreshCw size={13} />}
              onClick={handleRefreshAll}
            >
              {isAr ? 'إعادة المحاولة' : 'Retry'}
            </SButton>
          </div>
        )}

        {!routeGroupId ? (
          <CenterGroupsListSection
            groups={groups}
            groupsMeta={groupsMeta}
            enrolledStudents={enrolledStudents}
            pendingStudents={pendingStudents}
            branches={branches}
            rooms={rooms}
            centerNameAr={centerNameAr}
            loadingGroups={loadingGroups}
            onRefresh={handleRefreshAll}
            onOpenSchedule={handleOpenSchedule}
            onOpenAddCohort={handleOpenAddCohort}
            onOpenEditCohort={handleOpenEditCohort}
            onDeleteCohort={setDeleteConfirmCohort}
            onOpenGroupStudents={handleOpenGroupStudents}
            onRegenerateJoinCode={regenerateGroupJoinCode}
            lang={lang}
            isRtl={isRtl}
          />
        ) : loadingGroups && !activeGroup ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <SSkeleton height={72} radius={16} />
            <SSkeleton height={180} radius={16} />
            <SSkeleton height={320} radius={16} />
          </div>
        ) : !activeGroup ? (
          <SCard padding={32}>
            <div style={{ textAlign: 'center', padding: '12px 16px' }}>
              <h2 style={{ fontSize: '17px', fontWeight: '900', color: 'var(--text-primary)', margin: '0 0 14px' }}>
                {isAr ? 'المجموعة غير موجودة' : 'Group not found'}
              </h2>
              <SButton
                variant="primary"
                size="md"
                icon={isRtl ? <ArrowRight size={15} /> : <ArrowLeft size={15} />}
                onClick={handleBackToGroups}
              >
                {isAr ? 'العودة للمجموعات' : 'Back to Groups'}
              </SButton>
            </div>
          </SCard>
        ) : (
          <CenterGroupDetailSection
            activeGroup={activeGroup}
            groups={groups}
            rooms={rooms}
            activeGroupStudents={activeGroupStudents}
            pendingStudentsList={activeGroupPending}
            activeSession={activeRosterSession}
            sessionsList={activeRosterSessions}
            sessionStats={activeRosterStats}
            onSelectSessionDate={handleSelectSessionDate}
            loadingRoster={loadingRoster}
            isMobile={isMobile}
            onBackToGroups={handleBackToGroups}
            onSelectGroup={handleOpenGroupStudents}
            onEditCohort={handleOpenEditCohort}
            onDeleteCohort={setDeleteConfirmCohort}
            onRegenerateJoinCode={regenerateGroupJoinCode}
            onOpenAddStudent={() => setIsAddStudentOpen(true)}
            onOpenStudentCard={setStudentCardModal}
            onToggleAttendance={handleToggleAttendanceForSession}
            onScanCode={handleScanCodeForSession}
            onAcceptPending={acceptPendingStudent}
            onRejectPending={rejectPendingStudent}
            onRemoveStudent={removeStudentFromGroup}
            onUpdateSessionPayment={handleUpdateSessionPaymentForSession}
            onStartSession={handleStartSessionForDate}
            onEndSession={handleEndSessionForDate}
            showToast={showToast}
            lang={lang}
            isRtl={isRtl}
          />
        )}

        {isAddCohortOpen && (
          <CenterCohortFormModal
            key={editingCohort?.id || 'create-cohort'}
            isOpen={isAddCohortOpen}
            editingCohort={editingCohort}
            onClose={() => {
              setIsAddCohortOpen(false);
              setEditingCohort(null);
            }}
            onSave={handleSaveCohort}
            branches={branches}
            rooms={rooms}
            centerTeachers={centerTeachers}
            checkScheduleConflict={checkScheduleConflict}
            lang={lang}
          />
        )}

        {deleteConfirmCohort && (
          <CenterDeleteCohortModal
            cohort={deleteConfirmCohort}
            enrolledCount={
              enrolledStudents[deleteConfirmCohort.id]?.length ??
              deleteConfirmCohort.enrolledCount ??
              0
            }
            onConfirm={handleConfirmDeleteCohort}
            onCancel={() => setDeleteConfirmCohort(null)}
            lang={lang}
          />
        )}

        {isAddStudentOpen && activeGroup && (
          <CenterAddStudentModal
            key={activeGroup.id}
            isOpen={isAddStudentOpen}
            onClose={() => setIsAddStudentOpen(false)}
            activeGroup={activeGroup}
            activeGroupStudents={activeGroupStudents}
            activeGroupPending={activeGroupPending}
            onEnrollExisting={handleEnrollExisting}
            onEnrollManual={handleEnrollManual}
            isBackendCenter={isBackendCenter}
            lang={lang}
          />
        )}

        {studentCardModal && (
          <CenterStudentCardModal
            key={studentCardModal.id || studentCardModal.enrollmentId}
            student={studentCardModal}
            activeGroup={activeGroup}
            centerNameAr={centerNameAr}
            onClose={() => setStudentCardModal(null)}
            isBackendCenter={isBackendCenter}
            lang={lang}
          />
        )}
      </div>
    </SPage>
  );
};
