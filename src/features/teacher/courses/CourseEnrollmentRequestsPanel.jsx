import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Users,
  BookOpen,
  Phone,
  Hash,
  RefreshCw,
  AlertTriangle,
  Loader2,
  UserCheck,
} from 'lucide-react';
import { FilterToolbar, Pagination } from '../../../components/common';

const REQUEST_STATUS_TABS = [
  { id: 'all', labelAr: 'الكل', labelEn: 'All' },
  { id: 'pending', labelAr: 'قيد الانتظار', labelEn: 'Pending' },
  { id: 'confirmed', labelAr: 'مقبول', labelEn: 'Approved' },
  { id: 'rejected', labelAr: 'مرفوض', labelEn: 'Rejected' },
];

export const CourseEnrollmentRequestsPanel = ({
  requests = [],
  counts = { total: 0, pendingCount: 0, confirmedCount: 0, rejectedCount: 0 },
  courses = [],
  groups = [],
  courseFilter = 'all',
  onCourseFilterChange,
  isLoading = false,
  error = '',
  onRetry,
  onApprove,
  onReject,
  lang = 'ar',
  isDark = false,
}) => {
  const isAr = lang === 'ar';
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Per-request target group selection override & busy / reject reason state
  const [selectedGroupMap, setSelectedGroupMap] = useState({});
  const [busyMap, setBusyMap] = useState({});
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const courseLinkedGroupsMap = useMemo(() => {
    const map = {};
    (courses || []).forEach((c) => {
      map[c.uuid || c.id] = Array.isArray(c.linkedGroups) ? c.linkedGroups : [];
    });
    return map;
  }, [courses]);

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (requests || []).filter((req) => {
      if (statusFilter !== 'all' && req.status !== statusFilter) return false;
      if (courseFilter !== 'all' && req.courseId !== courseFilter) return false;
      if (!q) return true;
      return (
        String(req.studentNameAr || '').toLowerCase().includes(q) ||
        String(req.studentNameEn || '').toLowerCase().includes(q) ||
        String(req.studentCode || '').toLowerCase().includes(q) ||
        String(req.studentPhone || '').toLowerCase().includes(q) ||
        String(req.courseNameAr || '').toLowerCase().includes(q) ||
        String(req.referenceNum || '').toLowerCase().includes(q)
      );
    });
  }, [requests, statusFilter, courseFilter, searchQuery]);

  const filterKey = `${statusFilter}|${courseFilter}|${searchQuery}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey);
    setPage(1);
  }

  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRequests = useMemo(
    () => filteredRequests.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredRequests, safePage, pageSize]
  );

  const resolveDefaultGroupId = (req) => {
    if (selectedGroupMap[req.id] !== undefined) return selectedGroupMap[req.id];
    if (req.studyGroupId) return req.studyGroupId;
    const courseGroups = courseLinkedGroupsMap[req.courseId] || [];
    return courseGroups[0]?.id || '';
  };

  const handleApproveClick = async (req) => {
    if (busyMap[req.id]) return;
    setBusyMap((prev) => ({ ...prev, [req.id]: 'approve' }));
    try {
      const targetGroupUuid = resolveDefaultGroupId(req);
      await onApprove(req.id, targetGroupUuid ? { study_group_uuid: targetGroupUuid } : {});
    } finally {
      setBusyMap((prev) => {
        const next = { ...prev };
        delete next[req.id];
        return next;
      });
    }
  };

  const handleConfirmReject = async (req) => {
    if (busyMap[req.id]) return;
    setBusyMap((prev) => ({ ...prev, [req.id]: 'reject' }));
    try {
      await onReject(req.id, rejectReason.trim());
      setRejectingId(null);
      setRejectReason('');
    } finally {
      setBusyMap((prev) => {
        const next = { ...prev };
        delete next[req.id];
        return next;
      });
    }
  };

  const statusBadgeStyle = (status) => {
    if (status === 'confirmed') {
      return {
        label: isAr ? 'تم القبول' : 'Approved',
        bg: 'rgba(16, 185, 129, 0.12)',
        color: '#059669',
        border: 'rgba(16, 185, 129, 0.28)',
      };
    }
    if (status === 'rejected') {
      return {
        label: isAr ? 'مرفوض' : 'Rejected',
        bg: 'rgba(239, 68, 68, 0.1)',
        color: '#DC2626',
        border: 'rgba(239, 68, 68, 0.28)',
      };
    }
    return {
      label: isAr ? 'بانتظار موافقتك' : 'Pending Approval',
      bg: 'rgba(245, 158, 11, 0.12)',
      color: '#D97706',
      border: 'rgba(245, 158, 11, 0.32)',
    };
  };

  const selectStyle = {
    padding: '7px 11px',
    borderRadius: '8px',
    border: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--bg-subtle)',
    color: 'var(--text-primary)',
    fontSize: '12px',
    fontWeight: '700',
    fontFamily: 'inherit',
    outline: 'none',
    cursor: 'pointer',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <FilterToolbar
        lang={lang}
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={
          isAr
            ? 'بحث باسم الطالب، الكود، رقم الهاتف، أو المقرر...'
            : 'Search by student name, code, phone, or course...'
        }
        tabs={REQUEST_STATUS_TABS.map((tab) => ({
          id: tab.id,
          label: isAr ? tab.labelAr : tab.labelEn,
          count:
            tab.id === 'all'
              ? counts.total
              : tab.id === 'pending'
                ? counts.pendingCount
                : tab.id === 'confirmed'
                  ? counts.confirmedCount
                  : counts.rejectedCount,
        }))}
        activeTab={statusFilter}
        onTabChange={setStatusFilter}
        extraControls={
          courses.length > 0 ? (
            <select
              value={courseFilter}
              onChange={(e) => onCourseFilterChange?.(e.target.value)}
              aria-label={isAr ? 'تصفية حسب المقرر' : 'Filter by course'}
              style={selectStyle}
            >
              <option value="all">{isAr ? 'جميع المقررات' : 'All Courses'}</option>
              {courses.map((c) => (
                <option key={c.uuid} value={c.uuid}>
                  {isAr ? c.titleAr : c.titleEn || c.titleAr}
                </option>
              ))}
            </select>
          ) : null
        }
      />

      {error && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            padding: '14px 18px',
            borderRadius: '12px',
            backgroundColor: 'rgba(239, 68, 68, 0.08)',
            border: '1px solid rgba(239, 68, 68, 0.28)',
            color: 'var(--text-primary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: '700' }}>
            <AlertTriangle size={17} color="#EF4444" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={onRetry}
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

      {isLoading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              style={{
                height: '112px',
                borderRadius: '14px',
                backgroundColor: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                opacity: 0.7,
              }}
            />
          ))}
        </div>
      ) : filteredRequests.length === 0 ? (
        <div
          style={{
            backgroundColor: 'var(--bg-surface-elevated)',
            border: '1px dashed var(--border-medium, var(--border-subtle))',
            borderRadius: '16px',
            padding: '48px 24px',
            textAlign: 'center',
          }}
        >
          <UserCheck size={38} color="var(--text-muted)" style={{ opacity: 0.45, margin: '0 auto 12px', display: 'block' }} />
          <h3 style={{ fontSize: '15.5px', fontWeight: '800', color: 'var(--text-primary)', margin: '0 0 6px' }}>
            {requests.length === 0
              ? isAr
                ? 'لا توجد طلبات تسجيل في المقررات حتى الآن'
                : 'No course enrollment requests yet'
              : isAr
                ? 'لا توجد طلبات مطابقة للبحث أو الفلتر'
                : 'No requests match your current filter'}
          </h3>
          <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', margin: 0 }}>
            {isAr
              ? 'عندما يطلب أي طالب التسجيل في أحد مقرراتك سيظهر طلبه هنا لتتمكن من قبوله أو رفضه.'
              : 'Whenever a student requests to enroll in one of your courses, it will appear here for your approval.'}
          </p>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {paginatedRequests.map((req) => {
              const badge = statusBadgeStyle(req.status);
              const isPending = req.status === 'pending';
              const isFree = Boolean(req.isFree || Number(req.amountEgp || 0) <= 0);
              const busyAction = busyMap[req.id];
              const targetGroupId = resolveDefaultGroupId(req);
              const courseGroups = courseLinkedGroupsMap[req.courseId] || [];
              const selectableGroups = groups.length > 0 ? groups : courseGroups;

              return (
                <div
                  key={req.id}
                  style={{
                    backgroundColor: 'var(--bg-surface-elevated)',
                    border: isPending
                      ? '1.5px solid rgba(245, 158, 11, 0.35)'
                      : '1px solid var(--border-subtle)',
                    borderRadius: '16px',
                    padding: '18px 20px',
                    boxShadow: 'var(--shadow-xs)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '12px',
                    }}
                  >
                    {/* Student & Course Info */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: '220px', flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '15px', fontWeight: '900', color: 'var(--text-primary)' }}>
                          {isAr ? req.studentNameAr : req.studentNameEn || req.studentNameAr}
                        </span>

                        {req.studentCode && (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              fontSize: '11px',
                              fontWeight: '800',
                              padding: '2px 7px',
                              borderRadius: '6px',
                              backgroundColor: 'var(--bg-subtle)',
                              color: 'var(--text-secondary)',
                              border: '1px solid var(--border-subtle)',
                              fontFamily: 'monospace',
                            }}
                          >
                            <Hash size={10} />
                            {req.studentCode}
                          </span>
                        )}

                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: '800',
                            padding: '2px 9px',
                            borderRadius: '999px',
                            backgroundColor: badge.bg,
                            color: badge.color,
                            border: `1px solid ${badge.border}`,
                          }}
                        >
                          {badge.label}
                        </span>

                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: '800',
                            padding: '2px 8px',
                            borderRadius: '6px',
                            backgroundColor: isFree
                              ? isDark
                                ? 'rgba(16, 185, 129, 0.2)'
                                : '#ECFDF5'
                              : 'rgba(0, 102, 204, 0.1)',
                            color: isFree ? '#059669' : 'var(--primary)',
                          }}
                        >
                          {isFree
                            ? isAr
                              ? 'مقرر مجاني'
                              : 'Free Course'
                            : `${Number(req.amountEgp).toLocaleString()} ${isAr ? 'ج.م' : 'EGP'}`}
                        </span>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '12px',
                          fontSize: '12.5px',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontWeight: '700', color: 'var(--text-primary)' }}>
                          <BookOpen size={13} color="var(--primary)" />
                          {isAr ? req.courseNameAr : req.courseNameEn || req.courseNameAr}
                        </span>

                        {req.studyGroupNameAr && (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '11.5px',
                              fontWeight: '700',
                              padding: '2px 8px',
                              borderRadius: '6px',
                              backgroundColor: 'var(--primary-surface)',
                              color: 'var(--primary)',
                            }}
                          >
                            <Users size={12} />
                            {isAr ? req.studyGroupNameAr : req.studyGroupNameEn || req.studyGroupNameAr}
                          </span>
                        )}

                        {req.studentPhone && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }} dir="ltr">
                            <Phone size={12} color="var(--text-muted)" />
                            {req.studentPhone}
                          </span>
                        )}

                        {req.paidAt && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--text-muted)' }}>
                            <Clock size={12} />
                            {req.paidAt}
                          </span>
                        )}
                      </div>

                      {req.notes && (
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          <strong style={{ color: 'var(--text-primary)' }}>
                            {isAr ? 'ملاحظات الطالب:' : 'Student notes:'}
                          </strong>{' '}
                          {req.notes}
                        </div>
                      )}

                      {req.status === 'rejected' && req.rejectionReason && (
                        <div style={{ fontSize: '12px', color: '#DC2626', fontWeight: '600' }}>
                          {isAr ? 'سبب الرفض:' : 'Reason:'} {req.rejectionReason}
                        </div>
                      )}
                    </div>

                    {/* Teacher Controls (for Pending Requests) */}
                    {isPending && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '8px',
                        }}
                      >
                        {selectableGroups.length > 0 && (
                          <select
                            value={targetGroupId}
                            onChange={(e) =>
                              setSelectedGroupMap((prev) => ({ ...prev, [req.id]: e.target.value }))
                            }
                            aria-label={isAr ? 'المجموعة المرتبطة' : 'Target study group'}
                            style={{ ...selectStyle, maxWidth: '210px' }}
                          >
                            <option value="">
                              {isAr ? 'بدون إضافة لمجموعة' : 'No group auto-enroll'}
                            </option>
                            {selectableGroups.map((g) => {
                              const gid = g.uuid || g.id;
                              const isCourseLinked = courseGroups.some((cg) => cg.id === gid);
                              return (
                                <option key={gid} value={gid}>
                                  {isAr ? g.nameAr : g.nameEn || g.nameAr}
                                  {isCourseLinked ? (isAr ? ' (مرتبطة بالمقرر)' : ' (linked)') : ''}
                                </option>
                              );
                            })}
                          </select>
                        )}

                        <button
                          type="button"
                          disabled={Boolean(busyAction)}
                          onClick={() => handleApproveClick(req)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '8px 15px',
                            borderRadius: '9px',
                            border: 'none',
                            backgroundColor: '#059669',
                            color: '#FFFFFF',
                            fontSize: '12.5px',
                            fontWeight: '800',
                            cursor: busyAction ? 'wait' : 'pointer',
                            opacity: busyAction ? 0.7 : 1,
                          }}
                        >
                          {busyAction === 'approve' ? (
                            <Loader2 size={14} className="spin" />
                          ) : (
                            <CheckCircle2 size={14} />
                          )}
                          <span>{isAr ? 'قبول الطالب' : 'Approve'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={Boolean(busyAction)}
                          onClick={() => {
                            setRejectingId(rejectingId === req.id ? null : req.id);
                            setRejectReason('');
                          }}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '8px 14px',
                            borderRadius: '9px',
                            border: '1px solid rgba(239, 68, 68, 0.35)',
                            backgroundColor: 'rgba(239, 68, 68, 0.08)',
                            color: '#DC2626',
                            fontSize: '12.5px',
                            fontWeight: '800',
                            cursor: busyAction ? 'not-allowed' : 'pointer',
                          }}
                        >
                          <XCircle size={14} />
                          <span>{isAr ? 'رفض' : 'Reject'}</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Inline Reject Reason Bar */}
                  {isPending && rejectingId === req.id && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '8px',
                        paddingTop: '10px',
                        borderTop: '1px dashed var(--border-subtle)',
                      }}
                    >
                      <input
                        type="text"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder={
                          isAr
                            ? 'سبب الرفض (اختياري)...'
                            : 'Optional rejection reason...'
                        }
                        style={{
                          flex: 1,
                          minWidth: '200px',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid var(--border-subtle)',
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-primary)',
                          fontSize: '12.5px',
                          fontFamily: 'inherit',
                          outline: 'none',
                        }}
                      />
                      <button
                        type="button"
                        disabled={Boolean(busyAction)}
                        onClick={() => handleConfirmReject(req)}
                        style={{
                          padding: '8px 14px',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: '#DC2626',
                          color: '#FFFFFF',
                          fontSize: '12px',
                          fontWeight: '800',
                          cursor: busyAction ? 'wait' : 'pointer',
                        }}
                      >
                        {busyAction === 'reject'
                          ? isAr
                            ? 'جاري الرفض...'
                            : 'Rejecting...'
                          : isAr
                            ? 'تأكيد الرفض'
                            : 'Confirm Reject'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRejectingId(null);
                          setRejectReason('');
                        }}
                        style={{
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid var(--border-subtle)',
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-secondary)',
                          fontSize: '12px',
                          fontWeight: '700',
                          cursor: 'pointer',
                        }}
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filteredRequests.length}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            pageSizeOptions={[10, 20, 50]}
            lang={lang}
          />
        </>
      )}
    </div>
  );
};
