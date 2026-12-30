import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Plus,
  RefreshCw,
  AlertTriangle,
  Sparkles,
  Lock,
  UserCheck,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { useGroups } from '../../context/GroupsContext';
import { teacherApi } from '../../services/teacherApi';
import { FilterToolbar, Pagination } from '../../components/common';
import {
  CourseCard,
  CourseFormModal,
  DeleteCourseModal,
  CourseEnrollmentRequestsPanel,
  COURSE_STATUS_META,
  mapCourseFromApi,
} from '../../features/teacher/courses';

const STATUS_FILTERS = [
  { id: 'all', labelAr: 'الكل', labelEn: 'All' },
  { id: 'published', labelAr: COURSE_STATUS_META.published.labelAr, labelEn: COURSE_STATUS_META.published.labelEn },
  { id: 'draft', labelAr: COURSE_STATUS_META.draft.labelAr, labelEn: COURSE_STATUS_META.draft.labelEn },
  { id: 'archived', labelAr: COURSE_STATUS_META.archived.labelAr, labelEn: COURSE_STATUS_META.archived.labelEn },
];

export const TeacherCoursesView = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { teacherPlanTier, teacherPlanQuotas } = useAuth();
  const { lang, isRtl } = useLanguage();
  const { isDark } = useTheme();
  const { groups, refreshGroups } = useGroups();
  const isAr = lang === 'ar';

  const activeView = searchParams.get('tab') === 'requests' ? 'requests' : 'courses';
  const setActiveView = useCallback(
    (nextTab) => {
      const next = new URLSearchParams(searchParams);
      if (nextTab === 'requests') {
        next.set('tab', 'requests');
      } else {
        next.delete('tab');
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const [courses, setCourses] = useState([]);
  const [meta, setMeta] = useState(() => ({
    activeCoursesCount: 0,
    maxCourses: teacherPlanQuotas?.maxCourses ?? null,
    planTier: teacherPlanTier || 'free',
    defaultSubjectAr: '',
    defaultSubjectEn: '',
    pendingEnrollmentRequestsCount: 0,
  }));
  const [enrollmentRequests, setEnrollmentRequests] = useState([]);
  const [requestCounts, setRequestCounts] = useState({
    total: 0,
    pendingCount: 0,
    confirmedCount: 0,
    rejectedCount: 0,
  });
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [requestsError, setRequestsError] = useState('');
  const [requestCourseFilter, setRequestCourseFilter] = useState('all');
  const [actionToast, setActionToast] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [coursePage, setCoursePage] = useState(1);
  const [coursePageSize, setCoursePageSize] = useState(9);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Modal states
  const [modalMode, setModalMode] = useState(null); // null | 'create' | 'edit'
  const [editingCourse, setEditingCourse] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [isQuotaError, setIsQuotaError] = useState(false);

  const [courseToDelete, setCourseToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Description expansion state
  const [expandedDescriptions, setExpandedDescriptions] = useState({});

  const showActionToast = useCallback((msg) => {
    setActionToast(msg);
    window.setTimeout(() => {
      setActionToast((prev) => (prev === msg ? '' : prev));
    }, 3500);
  }, []);

  const fetchEnrollmentRequests = useCallback(async () => {
    setLoadingRequests(true);
    setRequestsError('');
    try {
      const res = await teacherApi.courses.enrollmentRequests();
      const list = Array.isArray(res?.data) ? res.data : [];
      setEnrollmentRequests(list);
      if (res?.meta) {
        const nextCounts = {
          total: Number(res.meta.total ?? list.length),
          pendingCount: Number(res.meta.pendingCount ?? 0),
          confirmedCount: Number(res.meta.confirmedCount ?? 0),
          rejectedCount: Number(res.meta.rejectedCount ?? 0),
        };
        setRequestCounts(nextCounts);
        setMeta((prev) => ({ ...prev, pendingEnrollmentRequestsCount: nextCounts.pendingCount }));
      }
    } catch (err) {
      setRequestsError(
        err?.message ||
          (isAr
            ? 'تعذر تحميل طلبات التسجيل في المقررات حالياً.'
            : 'Failed to load course enrollment requests.')
      );
    } finally {
      setLoadingRequests(false);
    }
  }, [isAr]);

  const fetchCourses = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const res = await teacherApi.courses.list();
      const rawList = Array.isArray(res?.data) ? res.data : [];
      setCourses(rawList.map(mapCourseFromApi));
      if (res?.meta) {
        setMeta((prev) => ({
          ...prev,
          activeCoursesCount: Number(res.meta.activeCoursesCount ?? rawList.length),
          maxCourses: res.meta.maxCourses ?? null,
          planTier: res.meta.planTier || prev.planTier,
          defaultSubjectAr: res.meta.defaultSubjectAr || prev.defaultSubjectAr,
          defaultSubjectEn: res.meta.defaultSubjectEn || prev.defaultSubjectEn,
          pendingEnrollmentRequestsCount: Number(
            res.meta.pendingEnrollmentRequestsCount ?? prev.pendingEnrollmentRequestsCount ?? 0
          ),
        }));
      }
    } catch (err) {
      setLoadError(
        err?.message ||
          (isAr ? 'تعذر تحميل قائمة المقررات حالياً. يرجى إعادة المحاولة.' : 'Failed to load courses. Please try again.')
      );
    } finally {
      setIsLoading(false);
    }
  }, [isAr]);

  useEffect(() => {
    let active = true;
    const loadInitial = async () => {
      try {
        const res = await teacherApi.courses.list();
        if (!active) return;
        const rawList = Array.isArray(res?.data) ? res.data : [];
        setCourses(rawList.map(mapCourseFromApi));
        if (res?.meta) {
          setMeta({
            activeCoursesCount: Number(res.meta.activeCoursesCount ?? rawList.length),
            maxCourses: res.meta.maxCourses ?? null,
            planTier: res.meta.planTier || 'free',
            defaultSubjectAr: res.meta.defaultSubjectAr || '',
            defaultSubjectEn: res.meta.defaultSubjectEn || '',
            pendingEnrollmentRequestsCount: Number(res.meta.pendingEnrollmentRequestsCount ?? 0),
          });
        }
      } catch (err) {
        if (active) {
          setLoadError(
            err?.message ||
              (isAr ? 'تعذر تحميل قائمة المقررات حالياً. يرجى إعادة المحاولة.' : 'Failed to load courses. Please try again.')
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    loadInitial();
    return () => { active = false; };
  }, [isAr]);

  useEffect(() => {
    const onAssistantRefresh = (e) => {
      const scope = e?.detail?.scope;
      if (scope === 'teacher_courses' || scope === 'all') {
        fetchCourses();
        if (activeView === 'requests') {
          fetchEnrollmentRequests();
        }
      }
    };
    window.addEventListener('motafawweq:assistant-refresh', onAssistantRefresh);
    return () => window.removeEventListener('motafawweq:assistant-refresh', onAssistantRefresh);
  }, [fetchCourses, fetchEnrollmentRequests, activeView]);

  useEffect(() => {
    if (activeView !== 'requests') return undefined;
    let active = true;
    teacherApi.courses
      .enrollmentRequests()
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.data) ? res.data : [];
        setEnrollmentRequests(list);
        setRequestsError('');
        if (res?.meta) {
          const nextCounts = {
            total: Number(res.meta.total ?? list.length),
            pendingCount: Number(res.meta.pendingCount ?? 0),
            confirmedCount: Number(res.meta.confirmedCount ?? 0),
            rejectedCount: Number(res.meta.rejectedCount ?? 0),
          };
          setRequestCounts(nextCounts);
          setMeta((prev) => ({ ...prev, pendingEnrollmentRequestsCount: nextCounts.pendingCount }));
        }
      })
      .catch((err) => {
        if (!active) return;
        setRequestsError(
          err?.message ||
            (isAr
              ? 'تعذر تحميل طلبات التسجيل في المقررات حالياً.'
              : 'Failed to load course enrollment requests.')
        );
      })
      .finally(() => {
        if (active) setLoadingRequests(false);
      });
    return () => {
      active = false;
    };
  }, [activeView, isAr]);

  const handleApproveRequest = async (uuid, payload = {}) => {
    try {
      await teacherApi.courses.approveEnrollment(uuid, payload);
      showActionToast(
        isAr
          ? 'تم قبول تسجيل الطالب في المقرر بنجاح!'
          : 'Student course enrollment approved!'
      );
      await Promise.all([fetchEnrollmentRequests(), fetchCourses()]);
      refreshGroups?.();
    } catch (err) {
      setRequestsError(
        err?.message ||
          (isAr ? 'تعذر قبول الطلب حالياً.' : 'Failed to approve enrollment request.')
      );
    }
  };

  const handleRejectRequest = async (uuid, reason = '') => {
    try {
      await teacherApi.courses.rejectEnrollment(uuid, reason);
      showActionToast(
        isAr ? 'تم رفض طلب التسجيل.' : 'Enrollment request declined.'
      );
      await Promise.all([fetchEnrollmentRequests(), fetchCourses()]);
    } catch (err) {
      setRequestsError(
        err?.message ||
          (isAr ? 'تعذر رفض الطلب حالياً.' : 'Failed to reject enrollment request.')
      );
    }
  };

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courses.filter((course) => {
      const matchStatus = statusFilter === 'all' || course.status === statusFilter;
      if (!matchStatus) return false;
      if (!q) return true;
      return (
        course.titleAr.toLowerCase().includes(q) ||
        course.titleEn.toLowerCase().includes(q) ||
        course.gradeAr.toLowerCase().includes(q) ||
        course.subjectAr.toLowerCase().includes(q) ||
        course.descriptionAr.toLowerCase().includes(q)
      );
    });
  }, [courses, searchQuery, statusFilter]);

  const effectiveMaxCourses = meta.maxCourses !== undefined ? meta.maxCourses : (teacherPlanQuotas?.maxCourses ?? null);
  const isQuotaReached = effectiveMaxCourses !== null && courses.length >= effectiveMaxCourses;

  const openCreateModal = () => {
    if (isQuotaReached) {
      navigate('/teacher/billing?plan=plus');
      return;
    }
    setFormError('');
    setIsQuotaError(false);
    setEditingCourse(null);
    setModalMode('create');
  };

  const openEditModal = (course) => {
    setFormError('');
    setIsQuotaError(false);
    setEditingCourse(course);
    setModalMode('edit');
  };

  const closeFormModal = () => {
    if (isSaving) return;
    setModalMode(null);
    setEditingCourse(null);
    setFormError('');
    setIsQuotaError(false);
  };

  const handleSaveCourse = async (payload) => {
    setIsSaving(true);
    setFormError('');
    setIsQuotaError(false);

    try {
      if (modalMode === 'edit' && editingCourse?.uuid) {
        const res = await teacherApi.courses.update(editingCourse.uuid, payload);
        if (res?.data) {
          const updated = mapCourseFromApi(res.data);
          setCourses((prev) => prev.map((c) => (c.uuid === updated.uuid ? updated : c)));
        }
      } else {
        const res = await teacherApi.courses.create(payload);
        if (res?.data) {
          const created = mapCourseFromApi(res.data);
          setCourses((prev) => [created, ...prev]);
          setMeta((prev) => ({
            ...prev,
            activeCoursesCount: prev.activeCoursesCount + 1,
          }));
        }
      }
      setModalMode(null);
      setEditingCourse(null);
      refreshGroups?.();
    } catch (err) {
      const quotaHit = err?.status === 403 || err?.data?.error_code === 'PLAN_QUOTA_EXCEEDED';
      setIsQuotaError(quotaHit);
      setFormError(
        err?.message ||
          (modalMode === 'edit'
            ? (isAr ? 'فشل تحديث بيانات الكورس.' : 'Failed to update course.')
            : (isAr ? 'فشل إنشاء الكورس.' : 'Failed to create course.'))
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!courseToDelete?.uuid || isDeleting) return;
    setIsDeleting(true);
    setDeleteError('');

    try {
      await teacherApi.courses.delete(courseToDelete.uuid);
      setCourses((prev) => prev.filter((c) => c.uuid !== courseToDelete.uuid));
      setMeta((prev) => ({
        ...prev,
        activeCoursesCount: Math.max(0, prev.activeCoursesCount - 1),
      }));
      setCourseToDelete(null);
    } catch (err) {
      setDeleteError(
        err?.message || (isAr ? 'تعذر حذف المقرر حالياً. يرجى المحاولة مجدداً.' : 'Failed to delete course. Please try again.')
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleDescription = (courseId) => {
    setExpandedDescriptions((prev) => ({ ...prev, [courseId]: !prev[courseId] }));
  };

  const defaultSubject = isAr ? meta.defaultSubjectAr : (meta.defaultSubjectEn || meta.defaultSubjectAr);
  const totalCoursePages = Math.max(1, Math.ceil(filteredCourses.length / coursePageSize));
  const safeCoursePage = Math.min(coursePage, totalCoursePages);

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      style={{
        maxWidth: '1240px',
        margin: '0 auto',
        padding: '28px 24px 110px',
        fontFamily: 'var(--font-arabic)',
        boxSizing: 'border-box',
      }}
    >
      {/* ── TOP HEADER ── */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
        marginBottom: '18px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <h1 style={{
            fontSize: '22px',
            fontWeight: '900',
            color: isDark ? 'var(--text-primary)' : '#06254E',
            margin: 0,
            fontFamily: 'var(--font-heading), var(--font-arabic)',
          }}>
            {isAr ? 'المقررات' : 'Courses'}
          </h1>

          {meta.maxCourses !== null && (
            <span style={{
              fontSize: '11.5px',
              fontWeight: '800',
              padding: '3px 9px',
              borderRadius: '8px',
              backgroundColor: isQuotaReached
                ? 'rgba(245, 158, 11, 0.14)'
                : (isDark ? 'var(--bg-subtle)' : '#EAF4FC'),
              color: isQuotaReached ? '#D97706' : (isDark ? 'var(--text-secondary)' : '#0E6BA8'),
              border: `1px solid ${isQuotaReached ? 'rgba(245, 158, 11, 0.35)' : (isDark ? 'var(--border-subtle)' : '#C2DCF0')}`,
            }}>
              {courses.length} / {meta.maxCourses}
            </span>
          )}
        </div>

        <div className="responsive-full-width-mobile" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {isQuotaReached ? (
            <button
              type="button"
              className="mobile-header-cta"
              onClick={() => navigate('/teacher/billing?plan=plus')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '9px 16px',
                borderRadius: '10px',
                backgroundColor: 'rgba(245, 158, 11, 0.14)',
                color: '#B45309',
                border: '1.5px solid rgba(245, 158, 11, 0.45)',
                fontSize: '12.5px',
                fontWeight: '800',
                cursor: 'pointer',
              }}
            >
              <Lock size={14} />
              <span>{isAr ? 'ترقية الباقة' : 'Upgrade Plan'}</span>
            </button>
          ) : (
            <button
              type="button"
              className="mobile-header-cta"
              onClick={openCreateModal}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '9px 18px',
                borderRadius: '10px',
                backgroundColor: isDark ? 'var(--primary)' : '#0E6BA8',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: '800',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <Plus size={16} />
              <span>{isAr ? 'كورس جديد' : 'New Course'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Free Tier Course Limit Banner */}
      {isQuotaReached && (
        <div
          style={{
            marginBottom: '16px',
            padding: '12px 16px',
            borderRadius: '12px',
            backgroundColor: 'rgba(245, 158, 11, 0.09)',
            border: '1px solid rgba(245, 158, 11, 0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', fontWeight: '800', color: '#B45309' }}>
            <Lock size={15} style={{ flexShrink: 0 }} />
            <span>
              {isAr
                ? `وصلت لحد الباقة المجانية (${effectiveMaxCourses} كورس). رقّي باقتك لكورسات غير محدودة.`
                : `Free plan limit reached (${effectiveMaxCourses} course). Upgrade for unlimited courses.`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/teacher/billing?plan=plus')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '7px 13px',
              borderRadius: '9px',
              backgroundColor: isDark ? 'var(--primary)' : '#0E6BA8',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '12px',
              fontWeight: '800',
              cursor: 'pointer',
            }}
          >
            <Sparkles size={13} />
            <span>{isAr ? 'ترقية' : 'Upgrade'}</span>
          </button>
        </div>
      )}

      {/* ── INLINE TOAST ── */}
      {actionToast && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            bottom: '24px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 9999,
            backgroundColor: '#059669',
            color: '#FFFFFF',
            padding: '11px 18px',
            borderRadius: '12px',
            boxShadow: '0 10px 28px rgba(5, 150, 105, 0.35)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '13px',
            fontWeight: '800',
          }}
        >
          <CheckCircle2 size={16} />
          <span>{actionToast}</span>
        </div>
      )}

      {/* ── VIEW SWITCHER (Courses vs Enrollment Requests) ── */}
      <div
        className="mobile-scroll-tabs"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          padding: '4px',
          borderRadius: '12px',
          backgroundColor: isDark ? 'var(--bg-subtle)' : '#EAF4FC',
          border: `1px solid ${isDark ? 'var(--border-subtle)' : '#C2DCF0'}`,
          marginBottom: '16px',
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveView('courses')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            padding: '7px 14px',
            borderRadius: '9px',
            border: 'none',
            backgroundColor: activeView === 'courses'
              ? (isDark ? 'var(--bg-surface-elevated)' : '#06254E')
              : 'transparent',
            color: activeView === 'courses'
              ? (isDark ? 'var(--primary)' : '#FFFFFF')
              : (isDark ? 'var(--text-secondary)' : '#06254E'),
            fontSize: '12.5px',
            fontWeight: '800',
            cursor: 'pointer',
          }}
        >
          <BookOpen size={14} />
          <span>{isAr ? 'المقررات' : 'Courses'}</span>
          <span style={{
            fontSize: '11px',
            fontWeight: '800',
            padding: '1px 7px',
            borderRadius: '999px',
            backgroundColor: activeView === 'courses'
              ? (isDark ? 'var(--primary-surface)' : 'rgba(255,255,255,0.2)')
              : (isDark ? 'var(--bg-surface)' : '#FFFFFF'),
            color: activeView === 'courses'
              ? (isDark ? 'var(--primary)' : '#FFFFFF')
              : (isDark ? 'var(--text-muted)' : '#0E6BA8'),
          }}>
            {courses.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('requests')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            padding: '7px 14px',
            borderRadius: '9px',
            border: 'none',
            backgroundColor: activeView === 'requests'
              ? (isDark ? 'var(--bg-surface-elevated)' : '#06254E')
              : 'transparent',
            color: activeView === 'requests'
              ? (isDark ? 'var(--primary)' : '#FFFFFF')
              : (isDark ? 'var(--text-secondary)' : '#06254E'),
            fontSize: '12.5px',
            fontWeight: '800',
            cursor: 'pointer',
          }}
        >
          <UserCheck size={14} />
          <span>{isAr ? 'طلبات التسجيل' : 'Requests'}</span>
          {meta.pendingEnrollmentRequestsCount > 0 && (
            <span style={{
              fontSize: '11px',
              fontWeight: '900',
              padding: '1px 7px',
              borderRadius: '999px',
              backgroundColor: 'rgba(245, 158, 11, 0.2)',
              color: activeView === 'requests' && !isDark ? '#FDE68A' : '#B45309',
            }}>
              {meta.pendingEnrollmentRequestsCount}
            </span>
          )}
        </button>
      </div>

      {activeView === 'requests' ? (
        <CourseEnrollmentRequestsPanel
          requests={enrollmentRequests}
          counts={requestCounts}
          courses={courses}
          groups={groups}
          courseFilter={requestCourseFilter}
          onCourseFilterChange={setRequestCourseFilter}
          isLoading={loadingRequests}
          error={requestsError}
          onRetry={fetchEnrollmentRequests}
          onApprove={handleApproveRequest}
          onReject={handleRejectRequest}
          lang={lang}
          isDark={isDark}
        />
      ) : (
        <>
      {/* ── SEARCH & STATUS FILTER BAR ── */}
      <FilterToolbar
        lang={lang}
        searchValue={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setCoursePage(1);
        }}
        searchPlaceholder={isAr ? 'بحث في المقررات...' : 'Search courses...'}
        tabs={STATUS_FILTERS.map((tab) => ({
          id: tab.id,
          label: isAr ? tab.labelAr : tab.labelEn,
          count: tab.id === 'all' ? courses.length : courses.filter((c) => c.status === tab.id).length,
        }))}
        activeTab={statusFilter}
        onTabChange={(id) => {
          setStatusFilter(id);
          setCoursePage(1);
        }}
      />

      {/* ── ERROR STATE ── */}
      {loadError && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            padding: '16px 20px',
            marginBottom: '20px',
            borderRadius: 'var(--radius-lg)',
            backgroundColor: 'rgba(239, 68, 68, 0.08)',
            border: '1px solid rgba(239, 68, 68, 0.28)',
            color: 'var(--text-primary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', fontWeight: '700' }}>
            <AlertTriangle size={18} color="#EF4444" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={fetchCourses}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 14px',
              borderRadius: '8px',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              fontSize: '12px',
              fontWeight: '700',
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={13} />
            <span>{isAr ? 'إعادة المحاولة' : 'Retry'}</span>
          </button>
        </div>
      )}

      {/* ── LOADING SKELETON ── */}
      {isLoading ? (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
          gap: '18px',
        }}>
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              style={{
                height: '250px',
                borderRadius: 'var(--radius-xl)',
                backgroundColor: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                opacity: 0.7,
              }}
            />
          ))}
        </div>
      ) : filteredCourses.length === 0 ? (
        /* ── EMPTY STATES ── */
        <div style={{
          backgroundColor: 'var(--bg-surface-elevated)',
          border: '1px dashed var(--border-medium, var(--border-subtle))',
          borderRadius: 'var(--radius-xl)',
          padding: '52px 24px',
          textAlign: 'center',
        }}>
          <BookOpen size={40} color="var(--text-muted)" style={{ opacity: 0.4, margin: '0 auto 12px', display: 'block' }} />
          <h3 style={{ fontSize: '15.5px', fontWeight: '800', color: isDark ? 'var(--text-primary)' : '#06254E', margin: '0 0 14px' }}>
            {courses.length === 0
              ? (isAr ? 'لا توجد مقررات بعد' : 'No courses yet')
              : (isAr ? 'لا توجد نتائج مطابقة' : 'No matching courses')}
          </h3>

          {courses.length === 0 ? (
            <button
              type="button"
              onClick={openCreateModal}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '9px 18px',
                borderRadius: '10px',
                backgroundColor: isDark ? 'var(--primary)' : '#0E6BA8',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: '800',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <Plus size={16} />
              <span>{isAr ? 'كورس جديد' : 'New Course'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
              }}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                backgroundColor: isDark ? 'var(--bg-subtle)' : '#EAF4FC',
                color: isDark ? 'var(--text-primary)' : '#06254E',
                fontSize: '12.5px',
                fontWeight: '700',
                border: `1px solid ${isDark ? 'var(--border-subtle)' : '#C2DCF0'}`,
                cursor: 'pointer',
              }}
            >
              {isAr ? 'مسح الفلاتر' : 'Reset'}
            </button>
          )}
        </div>
      ) : (
        /* ── COURSES GRID + PAGINATION ── */
        <>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
            gap: '18px',
          }}>
            {filteredCourses
              .slice((safeCoursePage - 1) * coursePageSize, safeCoursePage * coursePageSize)
              .map((course) => (
              <CourseCard
                key={course.uuid}
                course={course}
                isAr={isAr}
                isDark={isDark}
                isExpanded={Boolean(expandedDescriptions[course.id])}
                onToggleDescription={toggleDescription}
                onEdit={openEditModal}
                onDelete={(c) => {
                  setDeleteError('');
                  setCourseToDelete(c);
                }}
                onOpenWorkspace={(courseId) => navigate(`/teacher/workspace?courseId=${encodeURIComponent(courseId)}`)}
                onOpenStudio={(courseId) => navigate(`/teacher/studio?courseId=${encodeURIComponent(courseId)}`)}
                onOpenRequests={(c) => {
                  setRequestCourseFilter(c.uuid);
                  setActiveView('requests');
                }}
              />
            ))}
          </div>
          {filteredCourses.length > 0 && (
            <Pagination
              currentPage={safeCoursePage}
              totalPages={totalCoursePages}
              totalItems={filteredCourses.length}
              pageSize={coursePageSize}
              onPageChange={setCoursePage}
              onPageSizeChange={(size) => {
                setCoursePageSize(size);
                setCoursePage(1);
              }}
              pageSizeOptions={[6, 9, 12, 24]}
              lang={lang}
            />
          )}
        </>
      )}
        </>
      )}

      {/* ── CREATE / EDIT COURSE MODAL ── */}
      {modalMode && (
        <CourseFormModal
          key={modalMode === 'edit' ? `edit-${editingCourse?.uuid}` : 'create-new'}
          mode={modalMode}
          initialCourse={editingCourse}
          availableGroups={groups}
          defaultSubject={defaultSubject}
          isAr={isAr}
          isSubmitting={isSaving}
          error={formError}
          isQuotaError={isQuotaError}
          onClose={closeFormModal}
          onSubmit={handleSaveCourse}
          onOpenBilling={() => {
            closeFormModal();
            navigate('/teacher/billing?plan=plus');
          }}
        />
      )}

      {/* ── DELETE CONFIRMATION MODAL ── */}
      <DeleteCourseModal
        course={courseToDelete}
        isAr={isAr}
        isDark={isDark}
        isDeleting={isDeleting}
        error={deleteError}
        onCancel={() => !isDeleting && setCourseToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};

export default TeacherCoursesView;
