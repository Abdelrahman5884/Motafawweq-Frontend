import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Trash2,
  Settings,
  RefreshCw,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { teacherApi } from '../../services/teacherApi';
import { useLanguage } from '../../context/LanguageContext';
import { useTeacherNotifications } from '../../hooks/useTeacherNotifications';
import {
  TEACHER_NOTIFICATION_CATEGORIES,
  getTeacherNotificationVisual,
  formatRelativeTime,
  cleanNotificationText,
  groupNotificationsByDate,
} from '../../constants/teacherNotificationsMeta';
import { SPage, SButton, SSkeleton } from '../../components/student/ui';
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

  const dateGroups = useMemo(() => groupNotificationsByDate(items, lang), [items, lang]);
  const hasReadItems = items.some((item) => item.isRead);

  return (
    <SPage maxWidth={960}>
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
        {/* Editorial Hero Header — identical to Student Notifications */}
        <header className="sn-hero">
          <div className="sn-hero-lead">
            <div className="sn-hero-icon" aria-hidden="true">
              <Bell size={22} strokeWidth={2.1} />
            </div>
            <div>
              <div className="sn-hero-title-row">
                <h1 className="sn-hero-title">{isAr ? 'الإشعارات' : 'Notifications'}</h1>
                {unreadCount > 0 && (
                  <span className="sn-unread-pill">
                    {isAr ? `${unreadCount} غير مقروء` : `${unreadCount} unread`}
                  </span>
                )}
                {isLiveConnected && (
                  <span className="sn-live-chip">
                    <span className="sn-live-dot" aria-hidden="true" />
                    {isAr ? 'تحديث مباشر' : 'Live'}
                  </span>
                )}
              </div>
              <p className="sn-hero-subtitle">
                {isAr
                  ? 'كل مستجدات طلابك، تصحيح الامتحانات والواجبات، الماليات، والسناتر مرتبة حسب التوقيت.'
                  : 'All student requests, exam & homework grading, payouts, and center updates in one timeline.'}
              </p>
            </div>
          </div>

          <div className="sn-hero-actions">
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

            <button
              type="button"
              className={`sn-icon-btn ${soundEnabled ? 'active' : ''}`}
              onClick={() => toggleSound()}
              title={
                soundEnabled
                  ? isAr
                    ? 'إيقاف صوت الإشعارات'
                    : 'Mute alert sound'
                  : isAr
                    ? 'تفعيل صوت الإشعارات'
                    : 'Enable alert sound'
              }
              aria-label={isAr ? 'التحكم في صوت الإشعارات' : 'Toggle notification sound'}
            >
              {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>

            <button
              type="button"
              className="sn-icon-btn"
              onClick={() => navigate('/teacher/settings?tab=notifications')}
              title={isAr ? 'إعدادات الإشعارات' : 'Notification settings'}
              aria-label={isAr ? 'إعدادات الإشعارات' : 'Notification settings'}
            >
              <Settings size={16} />
            </button>
          </div>
        </header>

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
          </div>
        </div>

        {/* Notifications Content */}
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {[1, 2, 3, 4, 5].map((k) => (
              <SSkeleton key={k} height={86} radius={16} />
            ))}
          </div>
        ) : error ? (
          <div className="sn-state-card">
            <div className="sn-state-icon">
              <RefreshCw size={22} />
            </div>
            <h2 className="sn-state-title">
              {isAr ? 'تعذر تحميل الإشعارات حالياً' : 'Unable to load notifications'}
            </h2>
            <p className="sn-state-desc">
              {isAr
                ? 'تحقق من اتصالك بالإنترنت ثم حاول مرة أخرى.'
                : 'Please check your connection and try again.'}
            </p>
            <SButton variant="primary" size="sm" icon={<RefreshCw size={14} />} onClick={handleReload}>
              {isAr ? 'إعادة المحاولة' : 'Retry'}
            </SButton>
          </div>
        ) : items.length === 0 ? (
          <div className="sn-state-card">
            <div className="sn-state-icon">
              <Inbox size={24} />
            </div>
            <h2 className="sn-state-title">
              {unreadOnly
                ? isAr
                  ? 'لا توجد إشعارات غير مقروءة'
                  : 'No unread notifications'
                : activeCategory !== 'all'
                  ? isAr
                    ? `لا توجد إشعارات في قسم ${activeCatMeta.labelAr}`
                    : `No notifications in ${activeCatMeta.labelEn}`
                  : isAr
                    ? 'صندوق الإشعارات فارغ حالياً'
                    : 'Your inbox is currently empty'}
            </h2>
            <p className="sn-state-desc">
              {isAr
                ? 'بمجرد وصول طلب انضمام، تسليم امتحان أو واجب، إيصال دفع، أو دعوة سنتر ستظهر هنا فوراً.'
                : 'As soon as a student joins, submits an exam/homework, sends a payment, or a center invites you, it will appear here.'}
            </p>
            {(unreadOnly || activeCategory !== 'all') && (
              <SButton
                variant="ghost"
                size="sm"
                onClick={() => {
                  setLoading(true);
                  setUnreadOnly(false);
                  setActiveCategory('all');
                  setCurrentPage(1);
                }}
              >
                {isAr ? 'عرض جميع الإشعارات' : 'View All Notifications'}
              </SButton>
            )}
          </div>
        ) : (
          <>
            <div className="sn-groups">
              {dateGroups.map((group) => (
                <section key={group.key} className="sn-date-group" aria-label={group.label}>
                  <div className="sn-date-heading">
                    <span className="sn-date-label">{group.label}</span>
                    <span className="sn-date-line" aria-hidden="true" />
                  </div>

                  <div className="sn-group-panel">
                    {group.items.map((item) => {
                      const visual = getTeacherNotificationVisual(item);
                      const IconComp = visual.icon;
                      const title = cleanNotificationText(isAr ? item.titleAr : item.titleEn || item.titleAr);
                      const body = cleanNotificationText(isAr ? item.bodyAr : item.bodyEn || item.bodyAr);
                      const categoryLabel = isAr ? visual.categoryLabelAr : visual.categoryLabelEn;
                      const isUrgent = item.priority === 'urgent';

                      return (
                        <div
                          key={item.id}
                          role="button"
                          tabIndex={0}
                          className={`sn-row ${!item.isRead ? 'unread' : ''}`}
                          onClick={() => handleOpenItem(item)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleOpenItem(item);
                            }
                          }}
                        >
                          {!item.isRead && (
                            <span
                              className={`sn-unread-bar ${isUrgent ? 'urgent' : ''}`}
                              aria-hidden="true"
                            />
                          )}

                          <div
                            className="sn-row-icon"
                            style={{ backgroundColor: visual.softBg, color: visual.color }}
                          >
                            <IconComp size={19} />
                          </div>

                          <div className="sn-row-content">
                            <div className="sn-row-top">
                              <div className="sn-row-title-group">
                                <span className="sn-row-title">{title}</span>
                                {isUrgent && (
                                  <span className="sn-urgent-tag">
                                    {isAr ? 'عاجل' : 'Urgent'}
                                  </span>
                                )}
                                <span
                                  className="sn-cat-tag"
                                  style={{ backgroundColor: visual.softBg, color: visual.color }}
                                >
                                  {categoryLabel}
                                </span>
                              </div>
                              <span className="sn-row-time">
                                {formatRelativeTime(item.createdAt, lang)}
                              </span>
                            </div>

                            <p className="sn-row-body">{body}</p>

                            <div className="sn-row-foot">
                              <div className="sn-row-meta">
                                {item.actorName && (
                                  <span className="sn-actor-chip">{item.actorName}</span>
                                )}
                                {item.actionUrl && (
                                  <span className="sn-open-link">
                                    <span>{isAr ? 'عرض التفاصيل' : 'View details'}</span>
                                    {isRtl ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
                                  </span>
                                )}
                              </div>

                              <div className="sn-row-actions">
                                {!item.isRead && (
                                  <button
                                    type="button"
                                    className="sn-mini-btn"
                                    onClick={(e) => handleMarkSingleRead(e, item)}
                                    title={isAr ? 'تحديد كمقروء' : 'Mark as read'}
                                  >
                                    <Check size={13} />
                                    <span>{isAr ? 'كمقروء' : 'Read'}</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="sn-mini-del"
                                  onClick={(e) => handleDeleteSingle(e, item)}
                                  title={isAr ? 'حذف الإشعار' : 'Delete notification'}
                                  aria-label={isAr ? 'حذف الإشعار' : 'Delete notification'}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>

            <Pagination
              currentPage={currentPage}
              totalPages={Math.max(1, Number(pagination.lastPage || 1))}
              totalItems={Number(pagination.total ?? items.length)}
              pageSize={perPage}
              onPageChange={handleGoToPage}
              onPageSizeChange={handlePageSizeChange}
              pageSizeOptions={[10, 20, 30, 50]}
              lang={lang}
              style={{ marginTop: '14px' }}
            />
          </>
        )}
      </div>
    </SPage>
  );
};

export default TeacherNotificationsView;
