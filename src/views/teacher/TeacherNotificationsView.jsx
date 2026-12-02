import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Trash2,
  Settings,
  RefreshCw,
  Check,
  ExternalLink,
  Inbox,
  Volume2,
  VolumeX,
  ChevronDown,
  X,
} from 'lucide-react';
import { teacherApi } from '../../services/teacherApi';
import { useLanguage } from '../../context/LanguageContext';
import { useTeacherNotifications } from '../../hooks/useTeacherNotifications';
import {
  TEACHER_NOTIFICATION_CATEGORIES,
  getTeacherNotificationVisual,
  formatRelativeTime,
} from '../../constants/teacherNotificationsMeta';
import { SPage, SPageHeader, SCard, SButton, SSkeleton } from '../../components/student/ui';
import { Pagination } from '../../components/common';
import '../student/StudentNotificationsView.css';

export const TeacherNotificationsView = () => {
  const navigate = useNavigate();
  const { lang, isRtl } = useLanguage();
  const isAr = lang === 'ar';

  const {
    isLiveConnected,
    liveRevision,
    soundEnabled,
    toggleSound,
    markRead: contextMarkRead,
    markAllRead: contextMarkAllRead,
    deleteNotification: contextDelete,
    clearRead: contextClearRead,
    syncUnreadMeta,
  } = useTeacherNotifications();

  const [activeCategory, setActiveCategory] = useState('all');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadByCategory, setUnreadByCategory] = useState({});
  const [pagination, setPagination] = useState({
    currentPage: 1,
    lastPage: 1,
    total: 0,
    hasMore: false,
  });
  const [reloadNonce, setReloadNonce] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyAction, setBusyAction] = useState(false);

  const reqSeqRef = useRef(0);
  const dropdownRef = useRef(null);
  const feedTopRef = useRef(null);

  const applyListResponse = useCallback(
    (data, { page = 1 } = {}) => {
      const nextItems = Array.isArray(data?.items) ? data.items : [];
      setItems(nextItems);
      const nextUnread = Number(data?.unreadCount ?? 0);
      const nextByCat = data?.unreadByCategory || {};
      setUnreadCount(nextUnread);
      setUnreadByCategory(nextByCat);
      setPagination(
        data?.pagination || {
          currentPage: page,
          lastPage: page,
          total: nextItems.length,
          hasMore: false,
        }
      );
      syncUnreadMeta(nextUnread, nextByCat);
      setError(null);
    },
    [syncUnreadMeta]
  );

  useEffect(() => {
    let cancelled = false;
    const seq = ++reqSeqRef.current;

    teacherApi.notifications
      .list({
        category: activeCategory,
        unreadOnly,
        page: currentPage,
        perPage,
      })
      .then((res) => {
        if (cancelled || seq !== reqSeqRef.current) return;
        applyListResponse(res?.data || {}, { page: currentPage });
      })
      .catch((err) => {
        if (cancelled || seq !== reqSeqRef.current) return;
        setError(err?.message || 'FETCH_ERROR');
      })
      .finally(() => {
        if (!cancelled && seq === reqSeqRef.current) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeCategory, unreadOnly, currentPage, perPage, reloadNonce, liveRevision, applyListResponse]);

  // Close category dropdown on outside click or Escape
  useEffect(() => {
    if (!dropdownOpen) return undefined;

    const onPointerDown = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [dropdownOpen]);

  const activeCatMeta = useMemo(
    () =>
      TEACHER_NOTIFICATION_CATEGORIES.find((c) => c.key === activeCategory) ||
      TEACHER_NOTIFICATION_CATEGORIES[0],
    [activeCategory]
  );
  const ActiveCatIcon = activeCatMeta.icon;

  const handleSelectCategory = useCallback((catKey) => {
    setDropdownOpen(false);
    setActiveCategory((prev) => {
      if (prev === catKey) return prev;
      setLoading(true);
      setError(null);
      setCurrentPage(1);
      return catKey;
    });
  }, []);

  const handleSetReadScope = useCallback((onlyUnread) => {
    setUnreadOnly((prev) => {
      if (prev === onlyUnread) return prev;
      setLoading(true);
      setError(null);
      setCurrentPage(1);
      return onlyUnread;
    });
  }, []);

  const handleGoToPage = useCallback(
    (nextPage) => {
      if (nextPage === currentPage || nextPage < 1 || nextPage > pagination.lastPage) return;
      setLoading(true);
      setError(null);
      setCurrentPage(nextPage);
      feedTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [currentPage, pagination.lastPage]
  );

  const handlePageSizeChange = useCallback((nextSize) => {
    setLoading(true);
    setError(null);
    setPerPage(nextSize);
    setCurrentPage(1);
  }, []);

  const handleReload = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  const handleOpenItem = (item) => {
    if (!item.isRead) {
      setItems((prev) =>
        prev.map((row) =>
          row.id === item.id ? { ...row, isRead: true, readAt: new Date().toISOString() } : row
        )
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      setUnreadByCategory((prev) => ({
        ...prev,
        [item.category]: Math.max(0, Number(prev[item.category] || 0) - 1),
      }));
      contextMarkRead(item.id);
    }

    if (item.actionUrl && item.actionUrl.startsWith('/')) {
      navigate(item.actionUrl);
    }
  };

  const handleMarkSingleRead = (e, item) => {
    e.stopPropagation();
    if (item.isRead) return;
    setItems((prev) =>
      unreadOnly
        ? prev.filter((row) => row.id !== item.id)
        : prev.map((row) =>
            row.id === item.id ? { ...row, isRead: true, readAt: new Date().toISOString() } : row
          )
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    setUnreadByCategory((prev) => ({
      ...prev,
      [item.category]: Math.max(0, Number(prev[item.category] || 0) - 1),
    }));
    contextMarkRead(item.id);
  };

  const handleDeleteSingle = (e, item) => {
    e.stopPropagation();
    setItems((prev) => prev.filter((row) => row.id !== item.id));
    setPagination((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
    if (!item.isRead) {
      setUnreadCount((prev) => Math.max(0, prev - 1));
      setUnreadByCategory((prev) => ({
        ...prev,
        [item.category]: Math.max(0, Number(prev[item.category] || 0) - 1),
      }));
    }
    contextDelete(item.id);
  };

  const handleMarkAllRead = async () => {
    if (busyAction || unreadCount === 0) return;
    setBusyAction(true);
    try {
      const catArg = activeCategory !== 'all' ? activeCategory : null;
      await contextMarkAllRead(catArg);
      handleReload();
    } finally {
      setBusyAction(false);
    }
  };

  const handleClearRead = async () => {
    if (busyAction) return;
    setBusyAction(true);
    try {
      await contextClearRead();
      setCurrentPage(1);
      handleReload();
    } finally {
      setBusyAction(false);
    }
  };

  const hasReadItems = items.some((item) => item.isRead);

  return (
    <SPage maxWidth={1060}>
      <div
        ref={feedTopRef}
        className="sn-shell"
        style={{
          direction: isRtl ? 'rtl' : 'ltr',
          fontFamily: isRtl
            ? 'var(--font-arabic), "Cairo", system-ui, sans-serif'
            : 'var(--font-heading), "Outfit", sans-serif',
        }}
      >
        <SPageHeader
          title={isAr ? 'مركز إشعارات المعلم' : 'Teacher Notifications Center'}
          subtitle={
            isAr
              ? 'تابع طلبات الطلاب، تصحيح الامتحانات والواجبات، الماليات، السناتر، وتنبيهات الأمان في مكان واحد.'
              : 'Track student requests, exam & homework grading, payouts, center updates, and security alerts in one hub.'
          }
          action={
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              {isLiveConnected && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '12px',
                    fontWeight: '800',
                    padding: '6px 11px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(16, 185, 129, 0.14)',
                    color: '#059669',
                  }}
                >
                  <span
                    style={{
                      width: '7px',
                      height: '7px',
                      borderRadius: '50%',
                      backgroundColor: '#10B981',
                    }}
                  />
                  {isAr ? 'متصل مباشر' : 'Live Sync'}
                </span>
              )}

              <SButton
                variant="ghost"
                size="sm"
                icon={soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
                onClick={() => toggleSound()}
              >
                {soundEnabled
                  ? isAr
                    ? 'الصوت مفعّل'
                    : 'Sound On'
                  : isAr
                  ? 'الصوت مكتوم'
                  : 'Sound Muted'}
              </SButton>

              {unreadCount > 0 && (
                <SButton
                  variant="primary"
                  size="sm"
                  icon={<CheckCheck size={15} />}
                  onClick={handleMarkAllRead}
                  disabled={busyAction}
                >
                  {isAr ? 'تحديد الكل كمقروء' : 'Mark All Read'}
                </SButton>
              )}

              <SButton
                variant="ghost"
                size="sm"
                icon={<Settings size={15} />}
                onClick={() => navigate('/teacher/settings?tab=notifications')}
              >
                {isAr ? 'تخصيص التنبيهات' : 'Preferences'}
              </SButton>
            </div>
          }
        />

        {/* Sleek Single-Line Command Dock with Roll-Down Category Picker */}
        <div className="sn-toolbar">
          <div className="sn-segmented" role="tablist" aria-label={isAr ? 'حالة القراءة' : 'Read state'}>
            <button
              type="button"
              role="tab"
              aria-selected={!unreadOnly}
              className={`sn-seg-btn ${!unreadOnly ? 'active' : ''}`}
              onClick={() => handleSetReadScope(false)}
            >
              <span>{isAr ? 'الكل' : 'All'}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={unreadOnly}
              className={`sn-seg-btn ${unreadOnly ? 'active' : ''}`}
              onClick={() => handleSetReadScope(true)}
            >
              <span>{isAr ? 'غير المقروء' : 'Unread'}</span>
              {unreadCount > 0 && (
                <span className="sn-seg-count">{unreadCount > 99 ? '99+' : unreadCount}</span>
              )}
            </button>
          </div>

          <div className="sn-toolbar-end">
            {activeCategory !== 'all' && (
              <button
                type="button"
                className="sn-reset-chip"
                onClick={() => handleSelectCategory('all')}
              >
                <X size={13} />
                <span>{isAr ? 'عرض الكل' : 'Show all'}</span>
              </button>
            )}

            {/* Custom Roll-Down Category Selector */}
            <div className="sn-dropdown-wrap" ref={dropdownRef}>
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={dropdownOpen}
                className={`sn-dropdown-trigger ${dropdownOpen ? 'open' : ''} ${
                  activeCategory !== 'all' ? 'filtered' : ''
                }`}
                onClick={() => setDropdownOpen((o) => !o)}
              >
                <span
                  className="sn-dropdown-dot"
                  style={{ backgroundColor: activeCatMeta.softBg, color: activeCatMeta.color }}
                >
                  <ActiveCatIcon size={14} />
                </span>
                <span>
                  {activeCategory === 'all'
                    ? isAr
                      ? 'القسم: الكل'
                      : 'Section: All'
                    : isAr
                      ? activeCatMeta.labelAr
                      : activeCatMeta.labelEn}
                </span>
                <ChevronDown size={15} className="sn-dropdown-chevron" />
              </button>

              {dropdownOpen && (
                <div
                  className="sn-dropdown-menu"
                  role="listbox"
                  aria-label={isAr ? 'اختر قسم الإشعارات' : 'Select notification section'}
                >
                  {TEACHER_NOTIFICATION_CATEGORIES.map((cat) => {
                    const CatIcon = cat.icon;
                    const isSelected = activeCategory === cat.key;
                    const catUnread =
                      cat.key === 'all' ? unreadCount : Number(unreadByCategory[cat.key] || 0);
                    const descText =
                      cat.key === 'all'
                        ? isAr
                          ? 'جميع إشعارات المعلم في كل الأقسام'
                          : 'All teacher notifications across every section'
                        : isAr
                          ? cat.descAr
                          : cat.descEn;

                    return (
                      <button
                        key={cat.key}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={`sn-dropdown-item ${isSelected ? 'selected' : ''}`}
                        onClick={() => handleSelectCategory(cat.key)}
                      >
                        <span
                          className="sn-dropdown-item-icon"
                          style={{ backgroundColor: cat.softBg, color: cat.color }}
                        >
                          <CatIcon size={15} />
                        </span>
                        <span className="sn-dropdown-item-copy">
                          <span className="sn-dropdown-item-label">
                            {isAr ? cat.labelAr : cat.labelEn}
                          </span>
                          {descText && <span className="sn-dropdown-item-desc">{descText}</span>}
                        </span>
                        {catUnread > 0 && (
                          <span className="sn-dropdown-badge">
                            {catUnread > 99 ? '99+' : catUnread}
                          </span>
                        )}
                        {isSelected && <Check size={15} color="var(--primary)" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {hasReadItems && (
              <button
                type="button"
                className="sn-clear-btn"
                onClick={handleClearRead}
                disabled={busyAction}
                title={isAr ? 'حذف الإشعارات المقروءة' : 'Clear read notifications'}
              >
                <Trash2 size={14} />
                <span>{isAr ? 'مسح المقروء' : 'Clear Read'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleReload}
              title={isAr ? 'تحديث' : 'Refresh'}
              aria-label={isAr ? 'تحديث' : 'Refresh'}
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '11px',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-secondary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <RefreshCw size={15} />
            </button>
          </div>
        </div>

        {/* Notifications List */}
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {[1, 2, 3, 4].map((k) => (
              <SSkeleton key={k} height={88} radius={14} />
            ))}
          </div>
        ) : error ? (
          <SCard padding={32}>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '12px',
                textAlign: 'center',
              }}
            >
              <Bell size={28} color="var(--text-muted)" />
              <div style={{ fontSize: '14.5px', fontWeight: '800', color: 'var(--text-primary)' }}>
                {isAr ? 'تعذر تحميل قائمة الإشعارات' : 'Failed to load notifications'}
              </div>
              <SButton variant="primary" size="sm" icon={<RefreshCw size={14} />} onClick={handleReload}>
                {isAr ? 'إعادة المحاولة' : 'Try Again'}
              </SButton>
            </div>
          </SCard>
        ) : items.length === 0 ? (
          <SCard padding={44}>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '10px',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: '16px',
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Inbox size={26} />
              </div>
              <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-primary)' }}>
                {unreadOnly
                  ? isAr
                    ? 'رائع! لا توجد إشعارات غير مقروءة'
                    : 'All caught up — no unread notifications'
                  : isAr
                  ? 'لا توجد إشعارات في هذا القسم بعد'
                  : 'No notifications in this category yet'}
              </div>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)', maxWidth: '420px' }}>
                {isAr
                  ? 'بمجرد وصول طلب انضمام، تسليم امتحان أو واجب، إيصال دفع، أو دعوة سنتر ستظهر هنا فوراً.'
                  : 'As soon as a student joins, submits an exam/homework, sends a payment, or a center invites you, it will appear here.'}
              </p>
            </div>
          </SCard>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {items.map((item) => {
              const visual = getTeacherNotificationVisual(item);
              const Icon = visual.icon;
              const isUrgent = item.priority === 'urgent';

              return (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleOpenItem(item)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleOpenItem(item);
                    }
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '14px',
                    padding: '15px 18px',
                    borderRadius: '14px',
                    backgroundColor: 'var(--bg-surface)',
                    border: item.isRead
                      ? '1px solid var(--border-subtle)'
                      : isUrgent
                      ? '1.5px solid rgba(220, 38, 38, 0.45)'
                      : '1.5px solid rgba(21, 136, 199, 0.35)',
                    boxShadow: item.isRead ? 'none' : '0 4px 14px rgba(15, 23, 42, 0.05)',
                    cursor: 'pointer',
                    transition: 'border-color 0.16s ease, transform 0.14s ease',
                  }}
                >
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '12px',
                      backgroundColor: visual.softBg,
                      color: visual.color,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={20} />
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        flexWrap: 'wrap',
                        marginBottom: '4px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            fontSize: '14.5px',
                            fontWeight: item.isRead ? '700' : '800',
                            color: 'var(--text-primary)',
                          }}
                        >
                          {isAr ? item.titleAr : item.titleEn || item.titleAr}
                        </span>

                        {!item.isRead && (
                          <span
                            style={{
                              fontSize: '10.5px',
                              fontWeight: '800',
                              padding: '2px 7px',
                              borderRadius: '999px',
                              backgroundColor: isUrgent
                                ? 'rgba(220, 38, 38, 0.12)'
                                : 'var(--primary-surface)',
                              color: isUrgent ? '#DC2626' : 'var(--primary)',
                            }}
                          >
                            {isUrgent ? (isAr ? 'عاجل' : 'Urgent') : isAr ? 'جديد' : 'New'}
                          </span>
                        )}
                      </div>

                      <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: '600' }}>
                        {formatRelativeTime(item.createdAt, lang)}
                      </span>
                    </div>

                    <p
                      style={{
                        margin: 0,
                        fontSize: '13.5px',
                        lineHeight: 1.6,
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {isAr ? item.bodyAr : item.bodyEn || item.bodyAr}
                    </p>

                    <div
                      style={{
                        marginTop: '10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {item.actorName && (
                          <span
                            style={{
                              fontSize: '11.5px',
                              fontWeight: '700',
                              color: 'var(--text-muted)',
                            }}
                          >
                            {item.actorName}
                          </span>
                        )}
                        {item.actionUrl && (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '12px',
                              fontWeight: '700',
                              color: 'var(--primary)',
                            }}
                          >
                            <ExternalLink size={12} />
                            <span>{isAr ? 'الانتقال للتفاصيل' : 'Open details'}</span>
                          </span>
                        )}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {!item.isRead && (
                          <button
                            type="button"
                            onClick={(e) => handleMarkSingleRead(e, item)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '5px 9px',
                              borderRadius: '8px',
                              border: '1px solid var(--border-subtle)',
                              backgroundColor: 'var(--bg-subtle)',
                              color: 'var(--text-secondary)',
                              fontSize: '11.5px',
                              fontWeight: '700',
                              cursor: 'pointer',
                              fontFamily: 'inherit',
                            }}
                          >
                            <Check size={13} />
                            <span>{isAr ? 'مقروء' : 'Mark read'}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={(e) => handleDeleteSingle(e, item)}
                          title={isAr ? 'حذف الإشعار' : 'Delete notification'}
                          aria-label={isAr ? 'حذف الإشعار' : 'Delete notification'}
                          style={{
                            width: '30px',
                            height: '30px',
                            borderRadius: '8px',
                            border: '1px solid var(--border-subtle)',
                            backgroundColor: 'transparent',
                            color: 'var(--text-muted)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            <Pagination
              currentPage={currentPage}
              totalPages={Math.max(1, Number(pagination.lastPage || 1))}
              totalItems={Number(pagination.total ?? items.length)}
              pageSize={perPage}
              onPageChange={handleGoToPage}
              onPageSizeChange={handlePageSizeChange}
              pageSizeOptions={[10, 20, 30, 50]}
              lang={lang}
              style={{ marginTop: '6px' }}
            />
          </div>
        )}
      </div>
    </SPage>
  );
};

export default TeacherNotificationsView;
