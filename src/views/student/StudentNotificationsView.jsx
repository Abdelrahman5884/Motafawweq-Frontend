import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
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
import { studentApi } from '../../services/studentApi';
import { useLanguage } from '../../context/LanguageContext';
import { useStudentNotifications } from '../../hooks/useStudentNotifications';
import {
  NOTIFICATION_CATEGORIES,
  CATEGORY_MAP,
  getNotificationVisual,
  formatRelativeTime,
  cleanNotificationText,
  groupNotificationsByDate,
} from '../../constants/studentNotificationsMeta';
import { SPage, SButton, SSkeleton } from '../../components/student/ui';
import './StudentNotificationsView.css';

const PER_PAGE = 10;

function buildPageNumbers(current, last) {
  if (last <= 7) {
    return Array.from({ length: last }, (_, idx) => idx + 1);
  }
  const pages = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(last - 1, current + 1);

  if (start > 2) pages.push('ellipsis-start');
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < last - 1) pages.push('ellipsis-end');
  pages.push(last);
  return pages;
}

export const StudentNotificationsView = () => {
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
  } = useStudentNotifications();

  const [activeCategory, setActiveCategory] = useState('all');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadByCategory, setUnreadByCategory] = useState({});
  const [pagination, setPagination] = useState({
    currentPage: 1,
    lastPage: 1,
    perPage: PER_PAGE,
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
    (data, requestedPage = 1) => {
      const nextItems = Array.isArray(data?.items) ? data.items : [];
      const nextPagination = data?.pagination || {
        currentPage: requestedPage,
        lastPage: 1,
        perPage: PER_PAGE,
        total: nextItems.length,
        hasMore: false,
      };

      // If current page became empty after deletions/reads, step cleanly to the last valid page
      if (nextItems.length === 0 && requestedPage > 1 && nextPagination.lastPage < requestedPage) {
        setCurrentPage(Math.max(1, nextPagination.lastPage));
        return;
      }

      setItems(nextItems);
      const nextUnread = Number(data?.unreadCount ?? 0);
      const nextByCat = data?.unreadByCategory || {};
      setUnreadCount(nextUnread);
      setUnreadByCategory(nextByCat);
      setPagination(nextPagination);
      syncUnreadMeta(nextUnread, nextByCat);
      setError(null);
    },
    [syncUnreadMeta]
  );

  useEffect(() => {
    let cancelled = false;
    const seq = ++reqSeqRef.current;

    studentApi.notifications
      .list({
        category: activeCategory,
        unreadOnly,
        page: currentPage,
        perPage: PER_PAGE,
      })
      .then((res) => {
        if (cancelled || seq !== reqSeqRef.current) return;
        applyListResponse(res?.data || {}, currentPage);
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
  }, [activeCategory, unreadOnly, currentPage, reloadNonce, liveRevision, applyListResponse]);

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

  const handleGoToPage = useCallback((nextPage) => {
    if (nextPage === currentPage || nextPage < 1 || nextPage > pagination.lastPage) return;
    setLoading(true);
    setError(null);
    setCurrentPage(nextPage);
    feedTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [currentPage, pagination.lastPage]);

  const handleReload = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  const handleOpenItem = async (item) => {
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

  const handleMarkSingleRead = async (e, item) => {
    e.stopPropagation();
    if (item.isRead) return;

    setItems((prev) => {
      if (unreadOnly) {
        return prev.filter((row) => row.id !== item.id);
      }
      return prev.map((row) =>
        row.id === item.id ? { ...row, isRead: true, readAt: new Date().toISOString() } : row
      );
    });
    setUnreadCount((prev) => Math.max(0, prev - 1));
    setUnreadByCategory((prev) => ({
      ...prev,
      [item.category]: Math.max(0, Number(prev[item.category] || 0) - 1),
    }));
    await contextMarkRead(item.id);
  };

  const handleDeleteSingle = async (e, item) => {
    e.stopPropagation();
    const remainingOnPage = items.filter((row) => row.id !== item.id);
    setItems(remainingOnPage);
    setPagination((prev) => ({
      ...prev,
      total: Math.max(0, Number(prev.total || 0) - 1),
    }));
    if (!item.isRead) {
      setUnreadCount((prev) => Math.max(0, prev - 1));
      setUnreadByCategory((prev) => ({
        ...prev,
        [item.category]: Math.max(0, Number(prev[item.category] || 0) - 1),
      }));
    }
    await contextDelete(item.id);
    if (remainingOnPage.length === 0 && currentPage > 1) {
      setLoading(true);
      setCurrentPage((p) => Math.max(1, p - 1));
    } else if (pagination.lastPage > currentPage) {
      setReloadNonce((n) => n + 1);
    }
  };

  const handleMarkAllRead = async () => {
    if (busyAction || unreadCount === 0) return;
    setBusyAction(true);
    try {
      await contextMarkAllRead(activeCategory);
      setCurrentPage(1);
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
  const activeCatMeta = CATEGORY_MAP[activeCategory] || CATEGORY_MAP.all;
  const ActiveCatIcon = activeCatMeta.icon;
  const hasReadItems = items.some((item) => item.isRead);

  const pageNumbers = useMemo(
    () => buildPageNumbers(pagination.currentPage || 1, pagination.lastPage || 1),
    [pagination.currentPage, pagination.lastPage]
  );

  const rangeStart = pagination.total === 0 ? 0 : (pagination.currentPage - 1) * (pagination.perPage || PER_PAGE) + 1;
  const rangeEnd = Math.min(pagination.total, rangeStart + items.length - 1);

  return (
    <SPage maxWidth={960}>
      <div className="sn-shell" ref={feedTopRef}>
        {/* Editorial Hero Header */}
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
                  ? 'كل مستجدات مجموعاتك، حصصك، اختباراتك، وشهاداتك مرتبة حسب التوقيت.'
                  : 'All updates from your groups, lessons, exams, and certificates in one timeline.'}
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
              onClick={() => navigate('/student/settings?tab=notifications')}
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
                  {NOTIFICATION_CATEGORIES.map((cat) => {
                    const CatIcon = cat.icon;
                    const isSelected = activeCategory === cat.key;
                    const catUnread =
                      cat.key === 'all' ? unreadCount : Number(unreadByCategory[cat.key] || 0);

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
                          <span className="sn-dropdown-item-desc">
                            {isAr ? cat.descAr : cat.descEn}
                          </span>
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
            {[1, 2, 3, 4, 5].map((n) => (
              <SSkeleton key={n} height={86} radius={16} />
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
            <SButton
              variant="primary"
              size="sm"
              icon={<RefreshCw size={14} />}
              onClick={handleReload}
            >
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
                ? 'ستظهر هنا فور وصول أي حصة جديدة أو امتحان أو واجب أو تحديث من معلميك.'
                : 'New lessons, exams, homework grades, and updates from your teachers will show up here.'}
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
                      const visual = getNotificationVisual(item);
                      const IconComp = visual.Icon;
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

            {/* Numbered Pagination Footer */}
            {pagination.total > 0 && (
              <nav
                className="sn-pagination"
                aria-label={isAr ? 'التنقل بين صفحات الإشعارات' : 'Notifications pagination'}
              >
                <span className="sn-page-info">
                  {isAr
                    ? `عرض ${rangeStart} – ${rangeEnd} من أصل ${pagination.total} إشعار`
                    : `Showing ${rangeStart}–${rangeEnd} of ${pagination.total} notifications`}
                </span>

                {pagination.lastPage > 1 && (
                  <div className="sn-page-controls">
                    <button
                      type="button"
                      className="sn-page-nav"
                      disabled={pagination.currentPage <= 1}
                      onClick={() => handleGoToPage(pagination.currentPage - 1)}
                    >
                      {isRtl ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
                      <span>{isAr ? 'السابق' : 'Previous'}</span>
                    </button>

                    {pageNumbers.map((entry) =>
                      typeof entry === 'string' ? (
                        <span key={entry} className="sn-page-ellipsis" aria-hidden="true">
                          ...
                        </span>
                      ) : (
                        <button
                          key={entry}
                          type="button"
                          className={`sn-page-num ${entry === pagination.currentPage ? 'active' : ''}`}
                          aria-current={entry === pagination.currentPage ? 'page' : undefined}
                          onClick={() => handleGoToPage(entry)}
                        >
                          {entry}
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      className="sn-page-nav"
                      disabled={pagination.currentPage >= pagination.lastPage}
                      onClick={() => handleGoToPage(pagination.currentPage + 1)}
                    >
                      <span>{isAr ? 'التالي' : 'Next'}</span>
                      {isRtl ? <ChevronLeft size={15} /> : <ChevronRight size={15} />}
                    </button>
                  </div>
                )}
              </nav>
            )}
          </>
        )}
      </div>
    </SPage>
  );
};

export default StudentNotificationsView;
