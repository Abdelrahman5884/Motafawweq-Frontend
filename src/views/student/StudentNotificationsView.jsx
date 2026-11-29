import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Trash2,
  Settings,
  RefreshCw,
  Check,
  ExternalLink,
  Filter,
  Inbox,
} from 'lucide-react';
import { studentApi } from '../../services/studentApi';
import { useLanguage } from '../../context/LanguageContext';
import { useStudentNotifications } from '../../hooks/useStudentNotifications';
import {
  NOTIFICATION_CATEGORIES,
  getNotificationVisual,
  formatRelativeTime,
} from '../../constants/studentNotificationsMeta';
import { SPage, SPageHeader, SCard, SButton, SSkeleton } from '../../components/student/ui';

export const StudentNotificationsView = () => {
  const navigate = useNavigate();
  const { lang, isRtl } = useLanguage();
  const isAr = lang === 'ar';

  const {
    isLiveConnected,
    liveRevision,
    markRead: contextMarkRead,
    markAllRead: contextMarkAllRead,
    deleteNotification: contextDelete,
    clearRead: contextClearRead,
    syncUnreadMeta,
  } = useStudentNotifications();

  const [activeCategory, setActiveCategory] = useState('all');
  const [unreadOnly, setUnreadOnly] = useState(false);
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
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [busyAction, setBusyAction] = useState(false);

  const reqSeqRef = useRef(0);

  const applyListResponse = useCallback(
    (data, { page = 1, append = false } = {}) => {
      const nextItems = Array.isArray(data?.items) ? data.items : [];
      setItems((prev) => (append ? [...prev, ...nextItems] : nextItems));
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

    studentApi.notifications
      .list({
        category: activeCategory,
        unreadOnly,
        page: 1,
        perPage: 20,
      })
      .then((res) => {
        if (cancelled || seq !== reqSeqRef.current) return;
        applyListResponse(res?.data || {}, { page: 1, append: false });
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
  }, [activeCategory, unreadOnly, reloadNonce, liveRevision, applyListResponse]);

  const handleSelectCategory = useCallback((catKey) => {
    setActiveCategory((prev) => {
      if (prev === catKey) return prev;
      setLoading(true);
      setError(null);
      return catKey;
    });
  }, []);

  const handleToggleUnreadOnly = useCallback(() => {
    setLoading(true);
    setError(null);
    setUnreadOnly((prev) => !prev);
  }, []);

  const handleReload = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  const handleLoadMore = useCallback(async () => {
    if (loadingMore || !pagination.hasMore) return;
    const nextPage = pagination.currentPage + 1;
    const seq = ++reqSeqRef.current;
    setLoadingMore(true);

    try {
      const res = await studentApi.notifications.list({
        category: activeCategory,
        unreadOnly,
        page: nextPage,
        perPage: 20,
      });
      if (seq !== reqSeqRef.current) return;
      applyListResponse(res?.data || {}, { page: nextPage, append: true });
    } catch (err) {
      if (seq !== reqSeqRef.current) return;
      setError(err?.message || 'FETCH_ERROR');
    } finally {
      if (seq === reqSeqRef.current) {
        setLoadingMore(false);
      }
    }
  }, [activeCategory, unreadOnly, pagination, loadingMore, applyListResponse]);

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
    setItems((prev) => prev.filter((row) => row.id !== item.id));
    if (!item.isRead) {
      setUnreadCount((prev) => Math.max(0, prev - 1));
      setUnreadByCategory((prev) => ({
        ...prev,
        [item.category]: Math.max(0, Number(prev[item.category] || 0) - 1),
      }));
    }
    await contextDelete(item.id);
  };

  const handleMarkAllRead = async () => {
    if (busyAction || unreadCount === 0) return;
    setBusyAction(true);
    try {
      await contextMarkAllRead(activeCategory);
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
      handleReload();
    } finally {
      setBusyAction(false);
    }
  };

  const hasReadItems = items.some((item) => item.isRead);

  return (
    <SPage maxWidth={1020}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <SPageHeader
          title={isAr ? 'مركز الإشعارات والتنبيهات' : 'Notifications Center'}
          subtitle={
            isAr
              ? 'تابع جميع تنبيهات مجموعاتك، حصصك، امتحاناتك، واجباتك، ودورياتك في مكان واحد.'
              : 'Track all alerts for your cohorts, lessons, exams, homeworks, leagues, and security.'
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

              {hasReadItems && (
                <SButton
                  variant="ghost"
                  size="sm"
                  icon={<Trash2 size={15} />}
                  onClick={handleClearRead}
                  disabled={busyAction}
                >
                  {isAr ? 'مسح المقروء' : 'Clear Read'}
                </SButton>
              )}

              <SButton
                variant="ghost"
                size="sm"
                icon={<Settings size={15} />}
                onClick={() => navigate('/student/settings?tab=notifications')}
              >
                {isAr ? 'التفضيلات' : 'Preferences'}
              </SButton>
            </div>
          }
        />

        {/* Category Filter Strip + Unread-only toggle */}
        <SCard padding={14}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Filter size={15} color="var(--primary)" />
                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: '700',
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-arabic)',
                  }}
                >
                  {isAr ? 'تصفية حسب التصنيف' : 'Filter by Category'}
                </span>
                {unreadCount > 0 && (
                  <span
                    style={{
                      fontSize: '11.5px',
                      fontWeight: '800',
                      padding: '2px 9px',
                      borderRadius: '999px',
                      backgroundColor: 'var(--primary-surface)',
                      color: 'var(--primary)',
                    }}
                  >
                    {isAr ? `${unreadCount} غير مقروء` : `${unreadCount} unread`}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleToggleUnreadOnly}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '999px',
                  border: unreadOnly
                    ? '1.5px solid var(--primary)'
                    : '1px solid var(--border-medium)',
                  backgroundColor: unreadOnly ? 'var(--primary-surface)' : 'var(--bg-subtle)',
                  color: unreadOnly ? 'var(--primary)' : 'var(--text-secondary)',
                  fontSize: '12px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-arabic)',
                }}
              >
                <Bell size={13} />
                <span>{isAr ? 'غير المقروء فقط' : 'Unread Only'}</span>
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '7px',
                flexWrap: 'wrap',
              }}
            >
              {NOTIFICATION_CATEGORIES.map((cat) => {
                const CatIcon = cat.icon;
                const active = activeCategory === cat.key;
                const catUnread =
                  cat.key === 'all' ? unreadCount : Number(unreadByCategory[cat.key] || 0);

                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => handleSelectCategory(cat.key)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '7px 12px',
                      borderRadius: '10px',
                      border: active
                        ? '1.5px solid var(--primary)'
                        : '1px solid var(--border-subtle)',
                      backgroundColor: active ? 'var(--primary-surface)' : 'var(--bg-subtle)',
                      color: active ? 'var(--primary)' : 'var(--text-secondary)',
                      fontSize: '12.5px',
                      fontWeight: active ? '800' : '600',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      fontFamily: 'var(--font-arabic)',
                    }}
                  >
                    <CatIcon size={14} />
                    <span>{isAr ? cat.labelAr : cat.labelEn}</span>
                    {catUnread > 0 && (
                      <span
                        style={{
                          minWidth: '18px',
                          height: '18px',
                          padding: '0 5px',
                          borderRadius: '999px',
                          backgroundColor: active ? 'var(--primary)' : 'rgba(220, 38, 38, 0.14)',
                          color: active ? '#FFFFFF' : '#DC2626',
                          fontSize: '10.5px',
                          fontWeight: '800',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {catUnread > 99 ? '99+' : catUnread}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </SCard>

        {/* Notifications Feed */}
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[1, 2, 3, 4].map((n) => (
              <SSkeleton key={n} height={88} radius={14} />
            ))}
          </div>
        ) : error ? (
          <SCard padding={32} style={{ textAlign: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-secondary)' }}>
                {isAr ? 'تعذر تحميل الإشعارات حالياً.' : 'Failed to load notifications.'}
              </span>
              <SButton
                variant="primary"
                size="sm"
                icon={<RefreshCw size={14} />}
                onClick={handleReload}
              >
                {isAr ? 'إعادة المحاولة' : 'Retry'}
              </SButton>
            </div>
          </SCard>
        ) : items.length === 0 ? (
          <SCard padding={44} style={{ textAlign: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
              <div
                style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: '16px',
                  backgroundColor: 'var(--bg-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-muted)',
                }}
              >
                <Inbox size={26} />
              </div>
              <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-primary)' }}>
                {unreadOnly
                  ? isAr
                    ? 'رائع! لا توجد إشعارات غير مقروءة هنا'
                    : 'All caught up — no unread notifications'
                  : isAr
                  ? 'لا توجد إشعارات في هذا التصنيف حالياً'
                  : 'No notifications in this category yet'}
              </div>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)', maxWidth: '420px' }}>
                {isAr
                  ? 'ستصلك التنبيهات تلقائياً عند نشر حصة جديدة، امتحان، واجب، تصحيح درجة، أو تحديث لجدولك.'
                  : 'Notifications will arrive here automatically whenever lessons, exams, homeworks, grades, or schedule updates occur.'}
              </p>
            </div>
          </SCard>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {items.map((item) => {
              const visual = getNotificationVisual(item);
              const IconComp = visual.Icon;
              const title = isAr ? item.titleAr : item.titleEn || item.titleAr;
              const body = isAr ? item.bodyAr : item.bodyEn || item.bodyAr;
              const categoryLabel = isAr ? visual.categoryLabelAr : visual.categoryLabelEn;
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
                    backgroundColor: 'var(--bg-surface)',
                    border: item.isRead
                      ? '1px solid var(--border-subtle)'
                      : '1.5px solid var(--primary-light)',
                    [isRtl ? 'borderRight' : 'borderLeft']: !item.isRead
                      ? `4px solid ${isUrgent ? '#DC2626' : 'var(--primary)'}`
                      : undefined,
                    borderRadius: '14px',
                    padding: '15px 18px',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '14px',
                    cursor: 'pointer',
                    transition: 'box-shadow 0.15s ease, border-color 0.15s ease',
                  }}
                >
                  {/* Icon */}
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
                    <IconComp size={20} />
                  </div>

                  {/* Body */}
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
                            fontFamily: 'var(--font-arabic)',
                          }}
                        >
                          {title}
                        </span>
                        {isUrgent && (
                          <span
                            style={{
                              fontSize: '10.5px',
                              fontWeight: '800',
                              padding: '2px 7px',
                              borderRadius: '999px',
                              backgroundColor: 'rgba(220, 38, 38, 0.14)',
                              color: '#DC2626',
                            }}
                          >
                            {isAr ? 'عاجل' : 'Urgent'}
                          </span>
                        )}
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: '700',
                            padding: '2px 8px',
                            borderRadius: '999px',
                            backgroundColor: visual.softBg,
                            color: visual.color,
                          }}
                        >
                          {categoryLabel}
                        </span>
                      </div>

                      <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600' }}>
                        {formatRelativeTime(item.createdAt, lang)}
                      </span>
                    </div>

                    <p
                      style={{
                        margin: 0,
                        fontSize: '13.5px',
                        color: 'var(--text-secondary)',
                        lineHeight: 1.55,
                      }}
                    >
                      {body}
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
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '12px', color: 'var(--text-muted)' }}>
                        {item.actorName && (
                          <span style={{ fontWeight: '600' }}>
                            {isAr ? `بواسطة: ${item.actorName}` : `By: ${item.actorName}`}
                          </span>
                        )}
                        {item.actionUrl && (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              color: 'var(--primary)',
                              fontWeight: '700',
                            }}
                          >
                            <ExternalLink size={12} />
                            <span>{isAr ? 'فتح التفاصيل' : 'Open'}</span>
                          </span>
                        )}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {!item.isRead && (
                          <button
                            type="button"
                            onClick={(e) => handleMarkSingleRead(e, item)}
                            title={isAr ? 'تحديد كمقروء' : 'Mark as read'}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '4px 9px',
                              borderRadius: '8px',
                              border: '1px solid var(--border-subtle)',
                              backgroundColor: 'var(--bg-subtle)',
                              color: 'var(--primary)',
                              fontSize: '11.5px',
                              fontWeight: '700',
                              cursor: 'pointer',
                              fontFamily: 'var(--font-arabic)',
                            }}
                          >
                            <Check size={13} />
                            <span>{isAr ? 'مقروء' : 'Read'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => handleDeleteSingle(e, item)}
                          title={isAr ? 'حذف الإشعار' : 'Delete'}
                          aria-label={isAr ? 'حذف الإشعار' : 'Delete'}
                          style={{
                            width: '30px',
                            height: '30px',
                            borderRadius: '8px',
                            border: '1px solid var(--border-subtle)',
                            backgroundColor: 'transparent',
                            color: 'var(--text-muted)',
                            display: 'inline-flex',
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

            {pagination.hasMore && (
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: '8px' }}>
                <SButton
                  variant="ghost"
                  size="sm"
                  disabled={loadingMore}
                  onClick={handleLoadMore}
                >
                  {loadingMore
                    ? isAr
                      ? 'جاري التحميل...'
                      : 'Loading...'
                    : isAr
                    ? 'عرض المزيد من الإشعارات'
                    : 'Load More Notifications'}
                </SButton>
              </div>
            )}
          </div>
        )}
      </div>
    </SPage>
  );
};

export default StudentNotificationsView;
