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
  Volume2,
  VolumeX,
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

    teacherApi.notifications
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
      const res = await teacherApi.notifications.list({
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
      handleReload();
    } finally {
      setBusyAction(false);
    }
  };

  const hasReadItems = items.some((item) => item.isRead);

  return (
    <SPage maxWidth={1060}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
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

              {hasReadItems && (
                <SButton
                  variant="ghost"
                  size="sm"
                  icon={<Trash2 size={15} />}
                  onClick={handleClearRead}
                  disabled={busyAction}
                >
                  {isAr ? 'مسح المقروءة' : 'Clear Read'}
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

        {/* Category Filter Strip + Unread Toggle */}
        <SCard padding={14}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                flexWrap: 'wrap',
              }}
            >
              {TEACHER_NOTIFICATION_CATEGORIES.map((cat) => {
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
                        ? `1.5px solid ${cat.color}`
                        : '1px solid var(--border-subtle)',
                      backgroundColor: active ? cat.softBg : 'var(--bg-subtle)',
                      color: active ? cat.color : 'var(--text-secondary)',
                      fontSize: '12.5px',
                      fontWeight: active ? '800' : '600',
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                      transition: 'all 0.14s ease',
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
                          backgroundColor: active ? cat.color : 'var(--border-medium)',
                          color: active ? '#FFFFFF' : 'var(--text-primary)',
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

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                onClick={handleToggleUnreadOnly}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 12px',
                  borderRadius: '10px',
                  border: unreadOnly
                    ? '1.5px solid var(--primary)'
                    : '1px solid var(--border-subtle)',
                  backgroundColor: unreadOnly ? 'var(--primary-surface)' : 'transparent',
                  color: unreadOnly ? 'var(--primary)' : 'var(--text-secondary)',
                  fontSize: '12.5px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                <Filter size={13} />
                <span>{isAr ? 'غير المقروءة فقط' : 'Unread only'}</span>
              </button>

              <button
                type="button"
                onClick={handleReload}
                title={isAr ? 'تحديث' : 'Refresh'}
                aria-label={isAr ? 'تحديث' : 'Refresh'}
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '9px',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <RefreshCw size={15} />
              </button>
            </div>
          </div>
        </SCard>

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

            {pagination.hasMore && (
              <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '8px' }}>
                <SButton
                  variant="ghost"
                  size="sm"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                >
                  {loadingMore
                    ? isAr
                      ? 'جاري التحميل...'
                      : 'Loading...'
                    : isAr
                    ? 'عرض المزيد من الإشعارات'
                    : 'Load more notifications'}
                </SButton>
              </div>
            )}
          </div>
        )}
      </div>
    </SPage>
  );
};

export default TeacherNotificationsView;
