import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  BellRing,
  BellOff,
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
  Lock,
  Play,
} from 'lucide-react';
import { adminApi } from '../../services/adminApi';
import { useLanguage } from '../../context/LanguageContext';
import { useAdminNotifications } from '../../hooks/useAdminNotifications';
import {
  ADMIN_NOTIFICATION_CATEGORIES,
  getAdminNotificationVisual,
  formatRelativeTime,
} from '../../constants/adminNotificationsMeta';
import { SPage, SPageHeader, SCard, SButton, SSkeleton } from '../../components/student/ui';

export const AdminNotificationsView = () => {
  const navigate = useNavigate();
  const { lang, isRtl } = useLanguage();
  const isAr = lang === 'ar';

  const {
    isLiveConnected,
    liveRevision,
    hasActiveAlarm,
    activeAlarmCount,
    isAlarmRinging,
    soundEnabled,
    subscriptionAlarmEnabled,
    preferences,
    toggleSound,
    toggleSubscriptionAlarm,
    playTestSound,
    playTestAlarm,
    stopAlarm,
    markRead: contextMarkRead,
    markAllRead: contextMarkAllRead,
    deleteNotification: contextDelete,
    clearRead: contextClearRead,
    loadPreferences,
    updatePreferences,
    syncUnreadMeta,
  } = useAdminNotifications();

  const [activeCategory, setActiveCategory] = useState('all');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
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
  const [savingPrefKey, setSavingPrefKey] = useState(null);

  const reqSeqRef = useRef(0);

  useEffect(() => {
    loadPreferences();
  }, [loadPreferences]);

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
      syncUnreadMeta(nextUnread, nextByCat, {
        hasActiveAlarm: Boolean(data?.hasActiveAlarm),
        activeAlarmCount: Number(data?.activeAlarmCount ?? 0),
        activeAlarmItem: data?.activeAlarmItem || null,
      });
      setError(null);
    },
    [syncUnreadMeta]
  );

  // Refreshes automatically on filter changes AND live realtime updates
  useEffect(() => {
    let cancelled = false;
    const seq = ++reqSeqRef.current;

    adminApi.notifications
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
      const res = await adminApi.notifications.list({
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

    if (item.isAlarm || item.priority === 'alarm') {
      stopAlarm({ acknowledgeOnServer: false });
    }

    if (item.actionUrl && item.actionUrl.startsWith('/')) {
      navigate(item.actionUrl);
    }
  };

  const handleMarkSingleRead = (e, item) => {
    e.stopPropagation();
    if (item.isRead) return;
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
  };

  const handleDelete = (e, item) => {
    e.stopPropagation();
    setItems((prev) => prev.filter((row) => row.id !== item.id));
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
      const targetCat = activeCategory === 'all' ? null : activeCategory;
      await contextMarkAllRead(targetCat);
      setReloadNonce((n) => n + 1);
    } finally {
      setBusyAction(false);
    }
  };

  const handleClearRead = async () => {
    if (busyAction) return;
    setBusyAction(true);
    try {
      await contextClearRead();
      setReloadNonce((n) => n + 1);
    } finally {
      setBusyAction(false);
    }
  };

  const handleToggleCategoryPref = async (catKey) => {
    if (catKey === 'security' || savingPrefKey) return;
    setSavingPrefKey(catKey);
    try {
      await updatePreferences({ [catKey]: !preferences[catKey] });
    } catch {
      // Context already rolls back on failure
    } finally {
      setSavingPrefKey(null);
    }
  };

  const alarmActive = hasActiveAlarm || isAlarmRinging;

  return (
    <SPage>
      <SPageHeader
        title={isAr ? 'مركز إشعارات السوبر أدمن والمنبه المباشر' : 'Super Admin Notifications & Live Alarm'}
        subtitle={
          isAr
            ? 'متابعة فورية لطلبات الاشتراك (برنين منبه مستمر)، السحوبات المالية، تسجيلات المعلمين والسناتر، والأمان.'
            : 'Real-time command inbox for subscription requests (with continuous alarm), payouts, KYC & security.'
        }
        badge={
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {isLiveConnected && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  fontSize: '12px',
                  fontWeight: '800',
                  backgroundColor: 'rgba(16, 185, 129, 0.14)',
                  color: '#059669',
                }}
              >
                <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#10B981' }} />
                {isAr ? 'متصل مباشر' : 'Live Sync'}
              </span>
            )}
            {unreadCount > 0 && (
              <span
                style={{
                  padding: '4px 10px',
                  borderRadius: '999px',
                  fontSize: '12px',
                  fontWeight: '800',
                  backgroundColor: 'rgba(220, 38, 38, 0.12)',
                  color: '#DC2626',
                }}
              >
                {isAr ? `${unreadCount} غير مقروء` : `${unreadCount} unread`}
              </span>
            )}
          </div>
        }
        actions={
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {alarmActive && (
              <SButton
                variant="danger"
                size="sm"
                onClick={() => stopAlarm({ acknowledgeOnServer: true })}
              >
                <BellOff size={15} />
                <span>{isAr ? `إيقاف المنبه (${activeAlarmCount || 1})` : `Stop Alarm (${activeAlarmCount || 1})`}</span>
              </SButton>
            )}
            <SButton
              variant={showPrefs ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setShowPrefs((v) => !v)}
            >
              <Settings size={15} />
              <span>{isAr ? 'إعدادات الصوت والمنبه' : 'Sound & Alarm Settings'}</span>
            </SButton>
          </div>
        }
      />

      {/* Sound, Continuous Alarm & Category Preferences Panel */}
      {showPrefs && (
        <SCard style={{ marginBottom: '18px', padding: '18px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: '800', color: 'var(--text-primary)' }}>
                  {isAr ? 'التحكم في الصوت ومنبه طلبات الاشتراك المستمر' : 'Audio & Continuous Subscription Alarm Controls'}
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-secondary)' }}>
                  {isAr
                    ? 'عند إرسال أي طالب أو معلم أو سنتر لطلب اشتراك جديد، يرن المنبه باستمرار حتى تضغط «إيقاف المنبه» أو تراجع الطلب.'
                    : 'Whenever a Student, Teacher, or Center submits a subscription request, the alarm rings continuously until stopped or reviewed.'}
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <SButton variant="secondary" size="sm" onClick={() => playTestSound('normal')}>
                  <Play size={13} />
                  <span>{isAr ? 'تجربة العادي' : 'Test Normal'}</span>
                </SButton>
                <SButton variant="secondary" size="sm" onClick={() => playTestSound('urgent')}>
                  <Play size={13} />
                  <span>{isAr ? 'تجربة العاجل' : 'Test Urgent'}</span>
                </SButton>
                <SButton
                  variant="danger"
                  size="sm"
                  onClick={() => playTestAlarm()}
                >
                  <BellRing size={14} />
                  <span>{isAr ? 'تجربة رنين المنبه' : 'Test Alarm Ring'}</span>
                </SButton>
              </div>
            </div>

            {/* Two master audio switches */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '12px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-subtle)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  {soundEnabled ? <Volume2 size={18} color="var(--primary)" /> : <VolumeX size={18} color="var(--text-muted)" />}
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: '800', color: 'var(--text-primary)' }}>
                      {isAr ? 'أصوات الإشعارات المباشرة' : 'Live Notification Sounds'}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      {isAr ? 'تشغيل نغمة عند وصول إشعارات جديدة' : 'Play chimes on incoming notifications'}
                    </div>
                  </div>
                </div>
                <SButton variant={soundEnabled ? 'primary' : 'secondary'} size="sm" onClick={() => toggleSound()}>
                  {soundEnabled ? (isAr ? 'مفعّل' : 'ON') : isAr ? 'مكتوم' : 'OFF'}
                </SButton>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  border: subscriptionAlarmEnabled
                    ? '1px solid rgba(220, 38, 38, 0.35)'
                    : '1px solid var(--border-subtle)',
                  backgroundColor: subscriptionAlarmEnabled
                    ? 'rgba(220, 38, 38, 0.06)'
                    : 'var(--bg-subtle)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <BellRing size={18} color={subscriptionAlarmEnabled ? '#DC2626' : 'var(--text-muted)'} />
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: '800', color: 'var(--text-primary)' }}>
                      {isAr ? 'منبه رنين مستمر لطلبات الاشتراك' : 'Continuous Subscription Alarm'}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      {isAr ? 'يفضل يرن حتى إيقافه أو اعتماد الطلب' : 'Keeps ringing until acknowledged or approved'}
                    </div>
                  </div>
                </div>
                <SButton
                  variant={subscriptionAlarmEnabled ? 'danger' : 'secondary'}
                  size="sm"
                  onClick={() => toggleSubscriptionAlarm()}
                >
                  {subscriptionAlarmEnabled ? (isAr ? 'مفعّل' : 'ON') : isAr ? 'متوقف' : 'OFF'}
                </SButton>
              </div>
            </div>

            {/* Category Preferences */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '10px' }}>
              {ADMIN_NOTIFICATION_CATEGORIES.filter((c) => c.key !== 'all').map((cat) => {
                const enabled = cat.locked ? true : Boolean(preferences[cat.key]);
                return (
                  <div
                    key={cat.key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid var(--border-subtle)',
                      backgroundColor: 'var(--bg-surface)',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <span>{isAr ? cat.ar : cat.en}</span>
                        {cat.locked && <Lock size={12} color="var(--text-muted)" />}
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {isAr ? cat.descAr : cat.descEn}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={cat.locked || savingPrefKey === cat.key}
                      onClick={() => handleToggleCategoryPref(cat.key)}
                      style={{
                        border: 'none',
                        borderRadius: '999px',
                        padding: '4px 10px',
                        fontSize: '11.5px',
                        fontWeight: '800',
                        cursor: cat.locked ? 'not-allowed' : 'pointer',
                        backgroundColor: enabled ? 'rgba(16, 185, 129, 0.16)' : 'var(--bg-subtle)',
                        color: enabled ? '#059669' : 'var(--text-muted)',
                        flexShrink: 0,
                      }}
                    >
                      {cat.locked
                        ? isAr
                          ? 'إلزامي'
                          : 'Locked'
                        : enabled
                        ? isAr
                          ? 'مفعّل'
                          : 'On'
                        : isAr
                        ? 'مكتوم'
                        : 'Muted'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </SCard>
      )}

      {/* Filter Tabs & Bulk Actions */}
      <SCard style={{ marginBottom: '16px', padding: '14px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {ADMIN_NOTIFICATION_CATEGORIES.map((cat) => {
              const active = activeCategory === cat.key;
              const catUnread =
                cat.key === 'all' ? unreadCount : Number(unreadByCategory?.[cat.key] || 0);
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
                    border: active ? '1.5px solid var(--primary)' : '1px solid var(--border-subtle)',
                    backgroundColor: active ? 'var(--primary-surface)' : 'var(--bg-surface)',
                    color: active ? 'var(--primary)' : 'var(--text-secondary)',
                    fontSize: '12.5px',
                    fontWeight: active ? '800' : '700',
                    cursor: 'pointer',
                  }}
                >
                  <span>{isAr ? cat.ar : cat.en}</span>
                  {catUnread > 0 && (
                    <span
                      style={{
                        minWidth: '18px',
                        height: '18px',
                        padding: '0 5px',
                        borderRadius: '999px',
                        backgroundColor: cat.key === 'subscriptions' ? '#DC2626' : 'var(--primary)',
                        color: '#FFFFFF',
                        fontSize: '10.5px',
                        fontWeight: '800',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {catUnread}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleToggleUnreadOnly}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 11px',
                borderRadius: '9px',
                border: unreadOnly ? '1.5px solid var(--primary)' : '1px solid var(--border-subtle)',
                backgroundColor: unreadOnly ? 'var(--primary-surface)' : 'var(--bg-subtle)',
                color: unreadOnly ? 'var(--primary)' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: '700',
                cursor: 'pointer',
              }}
            >
              <Filter size={13} />
              <span>{isAr ? 'غير المقروء فقط' : 'Unread only'}</span>
            </button>

            <SButton
              variant="secondary"
              size="sm"
              onClick={handleMarkAllRead}
              disabled={busyAction || unreadCount === 0}
            >
              <CheckCheck size={14} />
              <span>{isAr ? 'تحديد الكل كمقروء' : 'Mark all read'}</span>
            </SButton>

            <SButton variant="ghost" size="sm" onClick={handleClearRead} disabled={busyAction}>
              <Trash2 size={14} />
              <span>{isAr ? 'مسح المقروء' : 'Clear read'}</span>
            </SButton>
          </div>
        </div>
      </SCard>

      {/* Notifications List */}
      <SCard style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[1, 2, 3, 4].map((i) => (
              <SSkeleton key={i} height="74px" />
            ))}
          </div>
        ) : error ? (
          <div style={{ padding: '36px 20px', textAlign: 'center' }}>
            <p style={{ margin: '0 0 12px', color: 'var(--text-secondary)', fontSize: '14px' }}>
              {isAr ? 'حدث خطأ أثناء تحميل الإشعارات.' : 'Failed to load notifications.'}
            </p>
            <SButton variant="primary" size="sm" onClick={handleReload}>
              <RefreshCw size={14} />
              <span>{isAr ? 'إعادة المحاولة' : 'Try Again'}</span>
            </SButton>
          </div>
        ) : items.length === 0 ? (
          <div style={{ padding: '54px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
            <Inbox size={38} style={{ margin: '0 auto 10px', opacity: 0.45 }} />
            <div style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-secondary)' }}>
              {unreadOnly
                ? isAr
                  ? 'لا توجد إشعارات غير مقروءة في هذا التصنيف'
                  : 'No unread notifications in this category'
                : isAr
                ? 'صندوق إشعارات السوبر أدمن فارغ حالياً'
                : 'No Super Admin notifications yet'}
            </div>
          </div>
        ) : (
          <div>
            {items.map((item) => {
              const visual = getAdminNotificationVisual(item.type);
              const Icon = visual.icon;
              const isItemAlarm = Boolean(item.isAlarm || item.priority === 'alarm');
              const title = isAr ? item.titleAr || item.titleEn : item.titleEn || item.titleAr;
              const body = isAr ? item.bodyAr || item.bodyEn : item.bodyEn || item.bodyAr;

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
                  dir={isRtl ? 'rtl' : 'ltr'}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '14px',
                    padding: '16px 18px',
                    borderBottom: '1px solid var(--border-subtle)',
                    borderInlineStart: isItemAlarm && !item.isRead
                      ? '4px solid #DC2626'
                      : !item.isRead
                      ? '4px solid var(--primary)'
                      : '4px solid transparent',
                    backgroundColor: isItemAlarm && !item.isRead
                      ? 'rgba(220, 38, 38, 0.055)'
                      : !item.isRead
                      ? 'var(--primary-surface)'
                      : 'transparent',
                    cursor: 'pointer',
                  }}
                >
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '13px',
                      backgroundColor: visual.bg,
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          fontSize: '14.5px',
                          fontWeight: item.isRead ? '700' : '800',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {title}
                      </span>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: '700',
                          padding: '2px 8px',
                          borderRadius: '999px',
                          backgroundColor: visual.bg,
                          color: visual.color,
                        }}
                      >
                        {isAr ? visual.labelAr : visual.labelEn}
                      </span>
                      {isItemAlarm && !item.isRead && (
                        <span
                          style={{
                            fontSize: '10.5px',
                            fontWeight: '800',
                            padding: '2px 8px',
                            borderRadius: '999px',
                            backgroundColor: '#DC2626',
                            color: '#FFFFFF',
                          }}
                        >
                          {isAr ? 'منبه نشط' : 'Active Alarm'}
                        </span>
                      )}
                    </div>

                    <p
                      style={{
                        margin: '6px 0 8px',
                        fontSize: '13px',
                        lineHeight: 1.55,
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {body}
                    </p>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        flexWrap: 'wrap',
                        fontSize: '11.5px',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span>{formatRelativeTime(item.createdAt, isAr)}</span>
                        {item.actorName && <span>• {item.actorName}</span>}
                        {item.actionUrl && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: 'var(--primary)', fontWeight: '700' }}>
                            <ExternalLink size={12} />
                            {isAr ? 'فتح الصفحة' : 'Open'}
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
                              borderRadius: '7px',
                              border: '1px solid var(--border-subtle)',
                              backgroundColor: 'var(--bg-surface)',
                              color: 'var(--text-secondary)',
                              fontSize: '11.5px',
                              fontWeight: '700',
                              cursor: 'pointer',
                            }}
                          >
                            <Check size={12} />
                            <span>{isAr ? 'تمت القراءة' : 'Read'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => handleDelete(e, item)}
                          title={isAr ? 'حذف' : 'Delete'}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '28px',
                            height: '28px',
                            borderRadius: '7px',
                            border: '1px solid var(--border-subtle)',
                            backgroundColor: 'var(--bg-surface)',
                            color: 'var(--text-muted)',
                            cursor: 'pointer',
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {pagination.hasMore && (
              <div style={{ padding: '16px', textAlign: 'center' }}>
                <SButton variant="secondary" size="sm" onClick={handleLoadMore} disabled={loadingMore}>
                  <Bell size={14} />
                  <span>{loadingMore ? (isAr ? 'جاري التحميل...' : 'Loading...') : isAr ? 'تحميل المزيد' : 'Load More'}</span>
                </SButton>
              </div>
            )}
          </div>
        )}
      </SCard>
    </SPage>
  );
};
